import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { resolveMmlSectionsFromRef } from '@/data/mmlCatalog';
import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { CONCEPT_BY_ID, COURSE_BY_CODE } from '@/data/syllabus';
import { callGroqChat, resolveGroqKey } from '@/lib/aiPrompt';
import { directPrereqs, directUses } from '@/lib/graph';

export const dynamic = 'force-dynamic';

type TutorMode = 'diagnose' | 'review-breakdown' | 'qa';

interface QuickCheckAttempt {
  question: string;
  chosenOption: string;
  correctOption: string;
  isCorrect: boolean;
  coreConceptTitle?: string;
  misconceptionTag?: string;
}

export async function POST(req: NextRequest) {
  const requestId = randomUUID().slice(0, 8);
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: { message: 'Invalid JSON request body.' } }, { status: 400 });
  }

  const apiKey = resolveGroqKey(req.headers.get('x-groq-api-key'));
  if (!apiKey) {
    return NextResponse.json(
      {
        error: {
          code: 'NO_API_KEY',
          message: 'No Groq API key configured. Add your Groq API key in the top bar to use custom AI explanations and feedback.',
        },
      },
      { status: 401 }
    );
  }

  const mode = (body.mode as TutorMode) || 'qa';
  const studyStyle =
    body.studyStyle === 'intuition' || body.studyStyle === 'exam' ? body.studyStyle : 'balanced';
  const conceptId = typeof body.conceptId === 'string' ? body.conceptId : undefined;
  const conceptTitle =
    (typeof body.conceptTitle === 'string' && body.conceptTitle.trim()) ||
    (conceptId ? CONCEPT_BY_ID[conceptId]?.title : undefined) ||
    'Mathematics Concept';

  const syllabusConcept = conceptId ? CONCEPT_BY_ID[conceptId] : undefined;
  const course = syllabusConcept ? COURSE_BY_CODE[syllabusConcept.course] : undefined;
  const prereqObjs = syllabusConcept ? directPrereqs(syllabusConcept.id) : [];
  const prereqs = prereqObjs.map((p) => p.title);
  const uses = syllabusConcept ? directUses(syllabusConcept.id).map((u) => u.title) : [];

  // Verified MML sections for active topic + its direct prerequisites (never fabricate MML section IDs)
  const verifiedMmlNotes: string[] = [];
  const seenSec = new Set<string>();
  const addBooks = (prefix: string, books?: { book: string; ref: string }[]) => {
    for (const b of books ?? []) {
      if (b.book !== 'MML') continue;
      for (const sec of resolveMmlSectionsFromRef(b.ref)) {
        if (!seenSec.has(sec.section)) {
          seenSec.add(sec.section);
          verifiedMmlNotes.push(`${prefix}MML §${sec.section} "${sec.title}": ${sec.summary}`);
        }
      }
    }
  };
  addBooks('', syllabusConcept?.books);
  for (const p of prereqObjs) {
    addBooks(`[Prereq ${p.title}] `, p.books);
  }

  const clientCores = Array.isArray(body.coreConcepts)
    ? (body.coreConcepts as { title?: string; oneLine?: string }[])
        .filter((c) => c && typeof c.title === 'string')
        .slice(0, 5)
        .map((c) => `- ${c.title}${c.oneLine ? `: ${c.oneLine}` : ''}`)
    : syllabusConcept
      ? getCoreConceptsForTopic(syllabusConcept).map((c) => `- ${c.title}: ${c.oneLine}`)
      : [];

  const attempts = Array.isArray(body.quickCheckResults)
    ? (body.quickCheckResults as QuickCheckAttempt[]).slice(0, 6)
    : [];

  const quizContextText = attempts.length
    ? attempts
        .map(
          (a, i) =>
            `Q${i + 1}${a.coreConceptTitle ? ` [${a.coreConceptTitle}]` : ''}: ${a.question}\n- Student picked: ${a.chosenOption} (${a.isCorrect ? 'CORRECT' : `WRONG${a.misconceptionTag ? ` (${a.misconceptionTag})` : ''} — correct is ${a.correctOption}`})`
        )
        .join('\n')
    : 'Student has not answered the quick check yet.';

  const system = [
    'You are a patient, surgical mathematics and AI/ML tutor for RVCE engineering students.',
    'Explain in clear, plain English BEFORE heavy symbols. Keep explanations compact, adaptable to the exact gap shown, and never scold.',
    'Keep math readable with $...$ inline LaTeX and $$...$$ display math where helpful (never emit raw HTML except optional <details><summary>Hint</summary>...</details>).',
    'Never invent Mathematics for Machine Learning (MML) chapter/section numbers; only cite verified MML sections listed below (or Goodfellow Deep Learning / Strang / course reasoning).',
    studyStyle === 'intuition'
      ? 'Student preference: prioritise plain-English intuition and geometric pictures first; keep notation light.'
      : studyStyle === 'exam'
      ? 'Student preference: include clean step-by-step exam-ready derivations alongside AI/ML motivation.'
      : 'Student preference: balance intuitive reasoning, tiny numeric check, and AI/ML context.',
    '',
    `Active Topic: ${conceptTitle}`,
    course ? `RVCE Syllabus Course: ${course.code} (${course.name}, Sem ${syllabusConcept?.semester})` : 'Custom / General Conceptual Math',
    prereqs.length ? `Built on: ${prereqs.join(', ')}` : '',
    uses.length ? `Powers in AI/ML: ${uses.join(', ')}` : '',
    clientCores.length ? `Core Concepts of "${conceptTitle}":\n${clientCores.join('\n')}` : '',
    verifiedMmlNotes.length ? `Verified MML Textbook Context:\n${verifiedMmlNotes.join('\n')}` : '',
    '',
    'Student Context (Quick Check Results):',
    quizContextText,
  ]
    .filter(Boolean)
    .join('\n');

  let userPrompt = '';
  let messages: { role: 'user' | 'assistant'; content: string }[] = [];

  if (mode === 'diagnose') {
    const stuckNote = typeof body.stuckNote === 'string' ? body.stuckNote.trim().slice(0, 800) : '';
    const missedCoreTitle =
      typeof body.missedCoreConceptTitle === 'string' ? body.missedCoreConceptTitle.trim().slice(0, 120) : '';
    const misconceptionTag =
      typeof body.misconceptionTag === 'string' ? body.misconceptionTag.trim().slice(0, 100) : '';
    const missedCount = attempts.filter((a) => !a.isCorrect).length;

    userPrompt = [
      `Adapt your explanation strictly to what this student is missing right now in "${conceptTitle}".`,
      missedCoreTitle ? `Targeted Core Concept needing repair: ${missedCoreTitle}` : '',
      misconceptionTag ? `Suspected misconception pattern: ${misconceptionTag}` : '',
      stuckNote ? `Student explicitly wrote where they feel stuck: "${stuckNote}"` : '',
      missedCount > 0 || stuckNote
        ? 'Do NOT repeat topics they already answered correctly. Zero in on repairing ONLY their exact missing step / wrong mental model using a 2-number concrete example, then link it to where that gap causes trouble in AI/ML or exams.'
        : 'The student passed cleanly — deepen their intuition with one subtle AI/ML failure mode or exam nuance.',
      'Format concisely under 4 crisp headings:',
      '1. **Pinpoint Diagnosis** (exact misconception or gap in 2 sentences)',
      '2. **Plain-English Repair & Tiny Example** (small numbers, zero fluff)',
      '3. **Where This Matters in AI/ML & Textbook Anchor** (link to MML/AI model impact)',
      '4. **1-Minute Check** (1 quick practice prompt + <details><summary>Hint</summary>...</details>)',
    ]
      .filter(Boolean)
      .join('\n');
    messages = [{ role: 'user', content: userPrompt }];
  } else if (mode === 'review-breakdown') {
    const problem = typeof body.problem === 'string' ? body.problem.trim().slice(0, 1000) : '';
    const expectedAnswer = typeof body.expectedAnswer === 'string' ? body.expectedAnswer.trim().slice(0, 500) : '';
    const studentBreakdown = typeof body.studentBreakdown === 'string' ? body.studentBreakdown.trim().slice(0, 2000) : '';

    if (!studentBreakdown) {
      return NextResponse.json({ error: { message: 'Write your step-by-step reasoning or explanation first.' } }, { status: 400 });
    }

    userPrompt = [
      `Problem given to student:\n${problem}`,
      expectedAnswer ? `Reference answer: ${expectedAnswer}` : '',
      `\nStudent's own breakdown / 60-second explanation:\n"${studentBreakdown}"`,
      '\nRespond briefly and constructively:',
      '1. **What you nailed** (confirm the accurate steps in their wording)',
      '2. **Where to tighten it** (any missing invariant, sign/shape slip, or confirm fully solid)',
      '3. **Bridge to formal math & AI** (connect their words to the core concept + one AI usage)',
      '4. **Next mini-check** (1 short follow-up check).',
    ]
      .filter(Boolean)
      .join('\n');
    messages = [{ role: 'user', content: userPrompt }];
  } else {
    const rawMsgs = Array.isArray(body.messages) ? body.messages : [];
    messages = rawMsgs
      .map((m) => {
        if (!m || typeof m !== 'object') return null;
        const o = m as Record<string, unknown>;
        const role = o.role === 'assistant' ? ('assistant' as const) : ('user' as const);
        const content = typeof o.content === 'string' ? o.content.trim().slice(0, 2500) : '';
        return content ? { role, content } : null;
      })
      .filter((x): x is { role: 'user' | 'assistant'; content: string } => x !== null)
      .slice(-12);

    if (!messages.length) {
      return NextResponse.json({ error: { message: 'Ask a question to start the tutor.' } }, { status: 400 });
    }
  }

  try {
    const { content, model } = await callGroqChat({
      apiKey,
      system,
      messages,
      temperature: mode === 'review-breakdown' ? 0.3 : 0.4,
      maxTokens: 2048,
      requestId,
    });
    return NextResponse.json({ content, model, requestId });
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 502;
    const message = err instanceof Error ? err.message : 'Tutor request failed.';
    return NextResponse.json({ error: { message }, requestId }, { status });
  }
}
