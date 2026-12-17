import { NextRequest, NextResponse } from 'next/server';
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
}

export async function POST(req: NextRequest) {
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
  const prereqs = syllabusConcept ? directPrereqs(syllabusConcept.id).map((p) => p.title) : [];
  const uses = syllabusConcept ? directUses(syllabusConcept.id).map((u) => u.title) : [];

  const attempts = Array.isArray(body.quickCheckResults)
    ? (body.quickCheckResults as QuickCheckAttempt[]).slice(0, 6)
    : [];

  const quizContextText = attempts.length
    ? attempts
        .map(
          (a, i) =>
            `Q${i + 1}: ${a.question}\n- Student picked: ${a.chosenOption} (${a.isCorrect ? 'CORRECT' : `WRONG — correct is ${a.correctOption}`})`
        )
        .join('\n')
    : 'Student has not answered the quick check yet.';

  const system = [
    'You are a patient, sharp mathematics and AI/ML tutor for RVCE engineering students.',
    'Explain in clear, plain English BEFORE heavy symbols. Avoid textbook fluff and never scold.',
    'Keep math readable with $...$ inline LaTeX and $$...$$ display math where helpful (avoid raw HTML tags except optional <details><summary>Hint</summary>...</details>).',
    'Connect core foundational math directly to how AI/ML algorithms work under the hood (referencing "Mathematics for Machine Learning" or Goodfellow "Deep Learning" ideas where useful), AND keep pure mathematical understanding solid for university exams too.',
    studyStyle === 'intuition'
      ? 'Student preference: prioritise plain-English intuition and geometric pictures first; keep heavy notation minimal.'
      : studyStyle === 'exam'
      ? 'Student preference: include clear step-by-step derivations suitable for university exams alongside AI/ML motivation.'
      : 'Student preference: balance intuitive reasoning, clean notation, and AI/ML code context.',
    '',
    `Active Topic: ${conceptTitle}`,
    course ? `RVCE Syllabus Course: ${course.code} (${course.name}, Sem ${syllabusConcept?.semester})` : 'Custom / General Conceptual Math',
    prereqs.length ? `Built on: ${prereqs.join(', ')}` : '',
    uses.length ? `Powers in AI/ML: ${uses.join(', ')}` : '',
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
    const missedCount = attempts.filter((a) => !a.isCorrect).length;
    userPrompt = [
      `Tailor a customised explanation and proper practice problem for "${conceptTitle}" based strictly on the Quick Check results above.`,
      stuckNote ? `Student specifically said what feels confusing: "${stuckNote}"` : '',
      missedCount > 0
        ? 'Focus directly on repairing the specific misconception(s) shown in the WRONG answer(s) first, using a tiny concrete numeric example.'
        : 'The student passed the Quick Check cleanly — deepen their core intuition and bridge into a trickier AI/ML or exam-level subtlety.',
      'Format cleanly with these 4 short headings:',
      '1. **What your Quick Check shows**',
      '2. **Custom Intuition & Step-by-Step Bridge**',
      '3. **How this shows up in AI/ML (and math exams)**',
      '4. **Practice Check for You** (1 targeted problem + a collapsible-friendly Hint at the bottom, without immediately spoiling the full answer)',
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
      '1. **What you nailed** (quote/confirm the correct parts of their thinking)',
      '2. **Where to tighten it** (any missing step, sign/shape detail, or conceptual gap — or confirm it is completely solid)',
      '3. **Bridge to the formal steps / AI use** (connect their own words back to the core math and one AI connection)',
      '4. **Optional next mini-question** to test the tightened idea.',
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
      temperature: mode === 'review-breakdown' ? 0.3 : 0.45,
      maxTokens: 2048,
    });
    return NextResponse.json({ content, model });
  } catch (err) {
    const status = (err as { status?: number })?.status ?? 502;
    const message = err instanceof Error ? err.message : 'Tutor request failed.';
    return NextResponse.json({ error: { message } }, { status });
  }
}
