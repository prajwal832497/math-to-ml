import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { isVerifiedMmlRef, resolveMmlSectionsFromRef } from '@/data/mmlCatalog';
import { CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR } from '@/data/syllabus';
import { deriveGroundingRefs } from '@/lib/lessonFallback';
import { directPrereqs, directUses } from '@/lib/graph';
import {
  CURRENT_LESSON_SCHEMA_VERSION,
  type BookRef,
  type CodeMatch,
  type CoreConcept,
  type DistractorDiagnosis,
  type Lesson,
  type QuickCheckQ,
  type VerificationCheck,
} from '@/lib/types';

export const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODELS = [
  'openai/gpt-oss-120b',
  'openai/gpt-oss-20b',
  'llama-3.3-70b-versatile',
] as const;
export const DEFAULT_GROQ_MODEL = GROQ_MODELS[0];

export function resolveGroqKey(reqHeaderKey?: string | null): string | null {
  const fromHeader = reqHeaderKey?.trim();
  if (fromHeader && fromHeader.length >= 6 && /^[\x21-\x7e]+$/.test(fromHeader)) {
    return fromHeader;
  }
  const fromEnv = process.env.GROQ_API_KEY?.trim();
  return fromEnv && fromEnv.length >= 6 ? fromEnv : null;
}

export function extractJsonObject(raw: string): Record<string, unknown> | null {
  const trimmed = raw.trim();
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const start = unfenced.indexOf('{');
  const end = unfenced.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  const candidate = unfenced.slice(start, end + 1);
  try {
    const parsed = JSON.parse(candidate);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    // Repair common single-backslash LaTeX escapes (e.g. \int, \omega, \sigma) emitted inside JSON strings
    try {
      const repaired = candidate.replace(/\\(?!["\\/bfnrtu])/g, '\\\\');
      const parsed = JSON.parse(repaired);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : null;
    } catch {
      return null;
    }
  }
}

export interface LessonGenerationInput {
  conceptId?: string;
  customTopic?: string;
  studentContext?: string;
}

function collectVerifiedMmlContext(conceptId?: string): {
  allowedSections: string[];
  bookSummaryLines: string[];
} {
  if (!conceptId) return { allowedSections: [], bookSummaryLines: [] };
  const concept = CONCEPT_BY_ID[conceptId];
  if (!concept) return { allowedSections: [], bookSummaryLines: [] };

  const seen = new Set<string>();
  const lines: string[] = [];

  for (const b of concept.books ?? []) {
    if (b.book !== 'MML') continue;
    for (const sec of resolveMmlSectionsFromRef(b.ref)) {
      if (!seen.has(sec.section)) {
        seen.add(sec.section);
        lines.push(`- MML §${sec.section} "${sec.title}" (PDF p.${sec.pdfPage}): ${sec.summary}`);
      }
    }
  }

  for (const p of directPrereqs(concept.id)) {
    for (const b of p.books ?? []) {
      if (b.book !== 'MML') continue;
      for (const sec of resolveMmlSectionsFromRef(b.ref)) {
        if (!seen.has(sec.section)) {
          seen.add(sec.section);
          lines.push(`- [Prereq ${p.title}] MML §${sec.section} "${sec.title}": ${sec.summary}`);
        }
      }
    }
  }

  return { allowedSections: [...seen], bookSummaryLines: lines };
}

export function buildLessonPrompt(input: LessonGenerationInput): {
  system: string;
  user: string;
  targetId: string;
  title: string;
  widget?: Lesson['whatIf']['widget'];
} {
  const concept = input.conceptId ? CONCEPT_BY_ID[input.conceptId] : undefined;
  const title = concept?.title ?? input.customTopic?.trim() ?? 'Linear Algebra';
  const targetId = concept?.id ?? slugifyTopic(title);
  const course = concept ? COURSE_BY_CODE[concept.course] : undefined;
  const prereqs = concept ? directPrereqs(concept.id) : [];
  const uses = concept ? directUses(concept.id).map((u) => u.title) : [];
  const books = (concept?.books ?? []).map((b) => `${b.book}: ${b.ref}`);
  const { allowedSections, bookSummaryLines } = collectVerifiedMmlContext(concept?.id);

  const system = [
    'You are building an interactive, student-friendly Schema v2 lesson for an RVCE B.E. AI & ML engineering student.',
    'Core pedagogy: plain English intuition BEFORE heavy symbols, break complex ideas into 3–4 bite-sized Core Concepts, give concrete tiny-number examples, and connect Sem 1-4 foundational math to Sem 4-8 AI/ML implementations.',
    'Textbook Grounding Rule: Deisenroth, Faisal & Ong ("Mathematics for Machine Learning", Chapters 1–12 up to §12.6) and Goodfellow ("Deep Learning") are our anchors. NEVER invent MML chapter or section numbers; ONLY cite verified MML sections explicitly provided or verified.',
    'Return ONLY a valid JSON object matching the exact schema requested. Do not wrap in markdown or prose.',
    'Use standard KaTeX-compatible LaTeX wrapped in single $...$ inside text strings, and RAW LaTeX WITHOUT $...$ inside dedicated latex fields (coreConcepts.keyEquation, translator.symbol, cheatSheet.formulas.latex, codeMatch.equation, codeMatch.parts.latex).',
    'In JSON strings, escape backslashes properly (e.g. \\\\nabla) so JSON.parse succeeds.',
  ].join('\n');

  const user = `Generate a complete Schema v2 student lesson JSON for:
Topic: ${title}
${course ? `RVCE Course: ${course.code} — ${course.name} (Semester ${concept?.semester})` : 'Custom / Open Math Topic requested by student'}
${concept ? `Summary: ${concept.plain}` : ''}
${prereqs.length ? `Built on prerequisites (valid IDs): ${prereqs.map((p) => `${p.title} [id=${p.id}]`).join(', ')}` : ''}
${uses.length ? `Used later in AI/ML for: ${uses.join(', ')}` : ''}
${books.length ? `Listed syllabus books: ${books.join('; ')}` : ''}
${bookSummaryLines.length ? `Verified MML textbook anchors (ONLY cite these § numbers for MML):\n${bookSummaryLines.join('\n')}` : 'Note: if topic sits outside MML Ch.1-12, cite Goodfellow DL / Strang / Ross / RVCE course rather than fabricating MML sections.'}
${input.studentContext ? `Student stuck point / note: ${input.studentContext}` : ''}

Return strictly valid JSON with these exact keys:
{
  "hook": "1-2 vivid sentences on why this matters in real AI/ML or engineering",
  "intuition": "3-5 clear sentences explaining the core math in plain English first",
  "coreConcepts": [
    {
      "id": "kebab-case-id",
      "title": "Short intuitive Core Concept title (3-6 words)",
      "oneLine": "1 sentence quick-scan takeaway",
      "plainEnglish": "2-3 sentences of plain English before heavy formulas",
      "keyEquation": "optional raw LaTeX without $...$",
      "tinyExample": "tiny concrete 2-3 number calculation ($...$ ok)",
      "bookSection": "${allowedSections[0] ? `MML §${allowedSections[0]}` : 'optional book reference'}",
      "prereqConceptId": "optional exact prerequisite id from Built-on list"
    }
  ],
  "quickCheck": [
    {
      "q": "short diagnostic question (string, $...$ ok)",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answer": 0,
      "why": "1-2 sentence explanation",
      "coreConceptId": "matching id from coreConcepts above",
      "diagnoses": {
        "1": {
          "misconceptionTag": "kebab-tag",
          "whatWentWrong": "1 clear sentence diagnosing why wrong choice 1 happened",
          "plainFix": "1-2 sentence plain-English repair",
          "prereqConceptId": "optional exact prereq id",
          "bookSectionHint": "optional verified section e.g. MML §3.2.1"
        }
      },
      "followUpCheck": {
        "q": "1 quick verification MCQ checking if repair stuck",
        "options": ["Choice A", "Choice B", "Choice C"],
        "answer": 0,
        "why": "1 sentence confirmation"
      }
    }
  ],
  "translator": [
    { "symbol": "raw LaTeX symbol e.g. \\\\nabla f", "plain": "how to read it aloud", "why": "concrete reason AI/ML uses it" }
  ],
  "useCase": { "title": "concrete real AI/ML or engineering use case", "story": "4-5 sentences walking through how the math runs inside it" },
  "whatIf": { "question": "What if you skipped this concept?", "failure": "3 sentences on what breaks in the long run" },
  "cheatSheet": {
    "formulas": [{ "latex": "raw LaTeX", "label": "short name" }],
    "keyIdeas": ["3-4 concise takeaways"],
    "pitfalls": ["2-3 common exam or coding mistakes"]
  },
  "demo": [
    { "title": "Step title", "body": "concrete example with real small numbers", "seconds": 45 }
  ],
  "codeMatch": {
    "library": "NumPy or PyTorch or Python",
    "equation": "raw LaTeX of the main equation",
    "code": "8-14 lines of clean runnable Python matching the equation",
    "parts": [
      { "latex": "raw LaTeX fragment", "code": "EXACT substring from the code field above", "why": "why this code matches this math part" }
    ],
    "hiddenWork": "2-3 sentences explaining what the library does under the hood"
  },
  "practice": {
    "problem": "One well-calibrated problem useful for both math understanding and AI intuition",
    "answer": "final answer clearly stated",
    "hint": "one helpful nudge without giving away the answer",
    "steps": [
      { "title": "Step 1", "body": "clear step" }
    ]
  },
  "extraResources": {
    "books": [{ "book": "MML", "ref": "Verified § section only, or use DL / Strang / Ross / Other" }],
    "videoQuery": "best YouTube search query e.g. 3Blue1Brown or StatQuest topic"
  }
}

Constraints:
- coreConcepts: exactly 3 concise pieces (keep strings tight, 1-2 sentences each so the full JSON fits comfortably).
- quickCheck: exactly 3 questions; include "diagnoses" entries for at least the 2 most common wrong option indices per question.
- translator: 3 symbols.
- demo: 3 steps summing to roughly 180 seconds.
- codeMatch.parts: 3 parts where EVERY "code" string is a verbatim substring of "codeMatch.code".
- practice.steps: 4 clear steps.`;

  return {
    system,
    user,
    targetId,
    title,
    widget: concept ? WIDGET_FOR[concept.id] : undefined,
  };
}

export function slugifyTopic(topic: string): string {
  return (
    'custom-' +
    topic
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 48)
  );
}

function asStr(v: unknown, fallback = ''): string {
  return typeof v === 'string' && v.trim() ? v.trim() : fallback;
}

function asStrArr(v: unknown, fallback: string[]): string[] {
  if (!Array.isArray(v)) return fallback;
  const clean = v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean);
  return clean.length ? clean : fallback;
}

function sanitizeBookRef(rawBook: unknown, ref: string): BookRef | null {
  if (!ref.trim()) return null;
  const bookStr = asStr(rawBook, 'Other');
  if (bookStr === 'MML') {
    if (!isVerifiedMmlRef(ref)) {
      return { book: 'Other', ref: `Reference topic: ${ref}` };
    }
    return { book: 'MML', ref };
  }
  const book: BookRef['book'] =
    bookStr === 'DL' || bookStr === 'Strang' || bookStr === 'Ross' ? bookStr : 'Other';
  return { book, ref };
}

function sanitizeCoreConcepts(raw: unknown, targetId: string, title: string): CoreConcept[] {
  const arr = Array.isArray(raw) ? raw : [];
  const parsed: CoreConcept[] = [];
  const seenIds = new Set<string>();

  for (let i = 0; i < arr.length; i++) {
    const item = arr[i];
    if (!item || typeof item !== 'object') continue;
    const o = item as Record<string, unknown>;
    const ccTitle = asStr(o.title);
    const oneLine = asStr(o.oneLine);
    const plainEnglish = asStr(o.plainEnglish);
    if (!ccTitle || (!oneLine && !plainEnglish)) continue;

    let ccId = asStr(o.id)
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (!ccId || seenIds.has(ccId)) {
      ccId = `${targetId}-core-${i + 1}`;
    }
    seenIds.add(ccId);

    const prereqCandidate = asStr(o.prereqConceptId);
    const prereqConceptId = prereqCandidate && CONCEPT_BY_ID[prereqCandidate] ? prereqCandidate : undefined;

    let bookRef: BookRef | undefined;
    const bs = asStr(o.bookSection);
    if (bs) {
      if (isVerifiedMmlRef(bs)) {
        bookRef = { book: 'MML', ref: bs.replace(/^MML\s*/i, '') };
      } else if (/^DL\b/i.test(bs)) {
        bookRef = { book: 'DL', ref: bs.replace(/^DL\s*/i, '') };
      } else {
        bookRef = { book: 'Other', ref: bs };
      }
    }

    parsed.push({
      id: ccId,
      title: ccTitle,
      oneLine: oneLine || plainEnglish,
      plainEnglish: plainEnglish || oneLine,
      ...(asStr(o.keyEquation) ? { keyEquation: asStr(o.keyEquation) } : {}),
      tinyExample: asStr(o.tinyExample, `Plug small integers into ${ccTitle} first to see the pattern clearly.`),
      ...(bookRef ? { bookRef } : {}),
      ...(prereqConceptId ? { prereqConceptId } : {}),
    });
  }

  if (parsed.length >= 2) return parsed.slice(0, 5);
  if (CONCEPT_BY_ID[targetId]) return getCoreConceptsForTopic(targetId);

  return [
    {
      id: `${targetId}-core-1`,
      title: `${title}: Core Intuition`,
      oneLine: `What ${title} measures or transforms in plain words.`,
      plainEnglish: `${title} breaks complex relationships into concrete calculations you can verify on small numbers.`,
      tinyExample: `Start with a 2-variable numeric input before scaling up.`,
    },
    {
      id: `${targetId}-core-2`,
      title: `How ${title} Shows Up in AI/ML`,
      oneLine: `Connects foundational math behavior to reliable model updates or probability checks.`,
      plainEnglish: `Modern ML libraries wrap ${title} inside fast array code — understanding its invariants helps you debug errors.`,
      tinyExample: `Verify dimensions, bounds, and signs before trusting output metrics.`,
    },
  ];
}

function sanitizeDiagnosis(raw: unknown, title: string): DistractorDiagnosis | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const whatWentWrong = asStr(o.whatWentWrong);
  const plainFix = asStr(o.plainFix);
  if (!whatWentWrong && !plainFix) return null;
  const prereqCandidate = asStr(o.prereqConceptId);
  const prereqConceptId = prereqCandidate && CONCEPT_BY_ID[prereqCandidate] ? prereqCandidate : undefined;

  let bookSectionHint = asStr(o.bookSectionHint) || undefined;
  if (bookSectionHint && /MML|§/i.test(bookSectionHint) && !isVerifiedMmlRef(bookSectionHint)) {
    bookSectionHint = undefined;
  }

  return {
    misconceptionTag: asStr(o.misconceptionTag, `review-${slugifyTopic(title).replace(/^custom-/, '')}`),
    whatWentWrong: whatWentWrong || `That choice reflects a mix-up inside ${title}.`,
    plainFix: plainFix || `Re-read the matching Core Concept above using a small concrete example.`,
    ...(prereqConceptId ? { prereqConceptId } : {}),
    ...(bookSectionHint ? { bookSectionHint } : {}),
  };
}

function sanitizeVerificationCheck(raw: unknown): VerificationCheck | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const o = raw as Record<string, unknown>;
  const q = asStr(o.q);
  const options = asStrArr(o.options, []);
  if (!q || options.length < 2) return undefined;
  const ansNum = typeof o.answer === 'number' && Number.isInteger(o.answer) ? o.answer : 0;
  return {
    q,
    options: options.slice(0, 4),
    answer: Math.max(0, Math.min(options.length - 1, ansNum)),
    why: asStr(o.why, 'Check your intuition against the Core Concept step.'),
  };
}

export function sanitizeLessonPayload(
  rawObj: Record<string, unknown>,
  targetId: string,
  title: string,
  widget?: Lesson['whatIf']['widget']
): { lesson: Lesson; extraBooks: BookRef[]; videoQuery?: string } {
  const coreConcepts = sanitizeCoreConcepts(rawObj.coreConcepts, targetId, title);
  const validCoreIds = new Set(coreConcepts.map((c) => c.id));

  const qcRaw = Array.isArray(rawObj.quickCheck) ? rawObj.quickCheck : [];
  const quickCheck: QuickCheckQ[] = qcRaw
    .map((item, qIdx) => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const options = asStrArr(o.options, []);
      const q = asStr(o.q);
      if (!q || options.length < 2) return null;
      const clippedOpts = options.slice(0, 4);
      const ansNum = typeof o.answer === 'number' && Number.isInteger(o.answer) ? o.answer : 0;
      const answer = Math.max(0, Math.min(clippedOpts.length - 1, ansNum));

      const ccCandidate = asStr(o.coreConceptId);
      const coreConceptId =
        ccCandidate && validCoreIds.has(ccCandidate)
          ? ccCandidate
          : coreConcepts[qIdx % coreConcepts.length]?.id;

      const rawDiag = o.diagnoses && typeof o.diagnoses === 'object' ? (o.diagnoses as Record<string, unknown>) : null;
      let diagnoses: Record<number, DistractorDiagnosis> | undefined;
      if (rawDiag) {
        const cleanDiag: Record<number, DistractorDiagnosis> = {};
        for (const [k, v] of Object.entries(rawDiag)) {
          const idx = Number(k);
          if (!Number.isInteger(idx) || idx < 0 || idx >= clippedOpts.length || idx === answer) continue;
          const d = sanitizeDiagnosis(v, title);
          if (d) cleanDiag[idx] = d;
        }
        if (Object.keys(cleanDiag).length > 0) diagnoses = cleanDiag;
      }

      const followUpCheck = sanitizeVerificationCheck(o.followUpCheck);

      return {
        q,
        options: clippedOpts,
        answer,
        why: asStr(o.why, 'Review this step in the Core Concepts breakdown above.'),
        ...(coreConceptId ? { coreConceptId } : {}),
        ...(diagnoses ? { diagnoses } : {}),
        ...(followUpCheck ? { followUpCheck } : {}),
      } satisfies QuickCheckQ;
    })
    .filter((x): x is QuickCheckQ => x !== null)
    .slice(0, 4);

  const trRaw = Array.isArray(rawObj.translator) ? rawObj.translator : [];
  const translator = trRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const symbol = asStr(o.symbol);
      const plain = asStr(o.plain);
      if (!symbol || !plain) return null;
      return { symbol, plain, why: asStr(o.why, `Used in ${title}.`) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const ucObj = (rawObj.useCase && typeof rawObj.useCase === 'object' ? rawObj.useCase : {}) as Record<string, unknown>;
  const wiObj = (rawObj.whatIf && typeof rawObj.whatIf === 'object' ? rawObj.whatIf : {}) as Record<string, unknown>;
  const csObj = (rawObj.cheatSheet && typeof rawObj.cheatSheet === 'object' ? rawObj.cheatSheet : {}) as Record<string, unknown>;
  const cmObj = (rawObj.codeMatch && typeof rawObj.codeMatch === 'object' ? rawObj.codeMatch : {}) as Record<string, unknown>;
  const prObj = (rawObj.practice && typeof rawObj.practice === 'object' ? rawObj.practice : {}) as Record<string, unknown>;

  const formulasRaw = Array.isArray(csObj.formulas) ? csObj.formulas : [];
  const formulas = formulasRaw
    .map((f) => {
      if (!f || typeof f !== 'object') return null;
      const o = f as Record<string, unknown>;
      const latex = asStr(o.latex);
      if (!latex) return null;
      return { latex, label: asStr(o.label, 'Key formula') };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const demoRaw = Array.isArray(rawObj.demo) ? rawObj.demo : [];
  const demo = demoRaw
    .map((d, idx) => {
      if (!d || typeof d !== 'object') return null;
      const o = d as Record<string, unknown>;
      const body = asStr(o.body);
      if (!body) return null;
      const seconds = typeof o.seconds === 'number' && o.seconds > 0 ? Math.min(90, Math.round(o.seconds)) : 45;
      return { title: asStr(o.title, `Step ${idx + 1}`), body, seconds };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const codeText = asStr(
    cmObj.code,
    `# Conceptual Python illustration for ${title}\nimport numpy as np\nx = np.array([1.0, 2.0, 3.0])\nprint(x.mean())`
  );
  const partsRaw = Array.isArray(cmObj.parts) ? cmObj.parts : [];
  const parts: CodeMatch['parts'] = partsRaw
    .map((p) => {
      if (!p || typeof p !== 'object') return null;
      const o = p as Record<string, unknown>;
      const latex = asStr(o.latex);
      const code = asStr(o.code);
      if (!latex || !code || !codeText.includes(code)) return null;
      return { latex, code, why: asStr(o.why, 'Maps the math symbol to executable code.') };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const stepsRaw = Array.isArray(prObj.steps) ? prObj.steps : [];
  const steps = stepsRaw
    .map((s, idx) => {
      if (!s || typeof s !== 'object') return null;
      const o = s as Record<string, unknown>;
      const body = asStr(o.body);
      if (!body) return null;
      return { title: asStr(o.title, `Step ${idx + 1}`), body };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const extraObj = (rawObj.extraResources && typeof rawObj.extraResources === 'object' ? rawObj.extraResources : {}) as Record<string, unknown>;
  const extraBooks: BookRef[] = Array.isArray(extraObj.books)
    ? extraObj.books
        .map((b) => {
          if (!b || typeof b !== 'object') return null;
          const o = b as Record<string, unknown>;
          return sanitizeBookRef(o.book, asStr(o.ref));
        })
        .filter((x): x is BookRef => x !== null)
    : [];

  const syllabusConcept = CONCEPT_BY_ID[targetId];
  const grounding = syllabusConcept
    ? deriveGroundingRefs(syllabusConcept)
    : {
        groundingTier: extraBooks.some((b) => b.book === 'MML')
          ? ('mml-direct' as const)
          : extraBooks.some((b) => b.book === 'DL')
            ? ('goodfellow-fallback' as const)
            : ('outside-mml-dl' as const),
        mathSubstrateRefs: extraBooks.filter((b) => b.book === 'MML' || b.book === 'Strang' || b.book === 'Ross'),
        domainSourceRefs: extraBooks.filter((b) => b.book === 'DL' || b.book === 'Other'),
      };

  const lesson: Lesson = {
    conceptId: targetId,
    schemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
    groundingTier: grounding.groundingTier,
    coreConcepts,
    mathSubstrateRefs: grounding.mathSubstrateRefs,
    domainSourceRefs: grounding.domainSourceRefs,
    source: 'ai',
    hook: asStr(rawObj.hook, `${title} is a building block linking foundational math directly to how AI models behave.`),
    intuition: asStr(rawObj.intuition, `At its core, ${title} translates structural rules into numbers we can compute and reason about.`),
    quickCheck: quickCheck.length
      ? quickCheck
      : [
          {
            q: `In plain words, what is the main role of ${title}?`,
            options: [
              'Organising or measuring a mathematical relationship used in problem solving',
              'Formatting source code comments',
              'Storing database passwords',
              'Only drawing UI borders',
            ],
            answer: 0,
            why: `${title} gives structure or quantitative measurement that downstream algorithms rely on.`,
            coreConceptId: coreConcepts[0]?.id,
          },
        ],
    translator: translator.length
      ? translator
      : [{ symbol: 'x', plain: 'Input quantity', why: `Represents data entering ${title}.` }],
    useCase: {
      title: asStr(ucObj.title, `How ${title} shows up in practice`),
      story: asStr(ucObj.story, `Engineers use ${title} to turn abstract assumptions into reliable steps inside larger systems.`),
    },
    whatIf: {
      question: asStr(wiObj.question, `What fails in the long run if you skip ${title}?`),
      failure: asStr(wiObj.failure, `Without ${title}, later topics become black-box recipes and debugging errors or unstable behaviour gets much harder.`),
      ...(widget ? { widget } : {}),
    },
    cheatSheet: {
      formulas: formulas.length ? formulas : [{ latex: String.raw`f(x)`, label: title }],
      keyIdeas: asStrArr(csObj.keyIdeas, [`Focus on what ${title} inputs, transforms, and guarantees.`]),
      pitfalls: asStrArr(csObj.pitfalls, ['Applying formulas blindly without checking assumptions or dimensions.']),
    },
    demo: demo.length
      ? demo
      : [{ title: 'Core idea', body: `Walk through ${title} with small concrete numbers first before generalising.`, seconds: 60 }],
    codeMatch: {
      library: asStr(cmObj.library, 'Python / NumPy'),
      equation: asStr(cmObj.equation, String.raw`y = f(x)`),
      code: codeText,
      parts,
      hiddenWork: asStr(cmObj.hiddenWork, 'Libraries vectorise these steps under the hood so large datasets run quickly.'),
    },
    practice: {
      problem: asStr(prObj.problem, `State a simple numeric example of ${title}, compute the output, and explain what one assumption controls.`),
      answer: asStr(prObj.answer, 'Verify each intermediate step numerically and check units/dimensions.'),
      hint: asStr(prObj.hint, 'Start with the smallest 2-element example you can write by hand.'),
      steps: steps.length
        ? steps
        : [
            { title: 'Identify known values', body: 'List the inputs and dimensions clearly.' },
            { title: 'Apply the core rule', body: `Substitute into the defining expression of ${title}.` },
            { title: 'Compute numerically', body: 'Work out the arithmetic carefully.' },
            { title: 'Sanity check', body: 'Check whether the magnitude and sign make intuitive sense.' },
          ],
    },
  };

  return {
    lesson,
    extraBooks,
    videoQuery: asStr(extraObj.videoQuery) || undefined,
  };
}

export async function callGroqChat(params: {
  apiKey: string;
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
  temperature?: number;
  maxTokens?: number;
  jsonMode?: boolean;
  requestId?: string;
}): Promise<{ content: string; model: string }> {
  let lastError: { status: number; message: string } = { status: 502, message: 'Groq request failed.' };

  for (const model of GROQ_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    const startedAt = Date.now();
    try {
      const payload: Record<string, unknown> = {
        model,
        messages: [{ role: 'system', content: params.system }, ...params.messages],
        temperature: params.temperature ?? 0.35,
        max_tokens: params.maxTokens ?? 6144,
      };
      if (params.jsonMode) {
        payload.response_format = { type: 'json_object' };
      }
      if (model.startsWith('openai/gpt-oss')) {
        payload.reasoning_effort = 'low';
      }

      const res = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${params.apiKey}`,
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);
      const durationMs = Date.now() - startedAt;
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;

      if (res.ok && data && Array.isArray(data.choices) && data.choices[0]) {
        const msg = (data.choices[0] as Record<string, unknown>).message as Record<string, unknown> | undefined;
        const content = typeof msg?.content === 'string' ? msg.content.trim() : '';
        if (content) {
          console.info(
            JSON.stringify({
              event: 'groq_chat_ok',
              requestId: params.requestId,
              model,
              durationMs,
            })
          );
          return { content, model };
        }
      }

      const errMsg =
        data && typeof data.error === 'object' && data.error !== null && typeof (data.error as Record<string, unknown>).message === 'string'
          ? String((data.error as Record<string, unknown>).message)
          : `Upstream error (${res.status})`;
      lastError = { status: res.status || 502, message: errMsg };
      console.warn(
        JSON.stringify({
          event: 'groq_chat_fallback',
          requestId: params.requestId,
          model,
          status: res.status,
          durationMs,
        })
      );
      if (res.status === 401 || res.status === 403) break;
    } catch (err) {
      clearTimeout(timer);
      lastError = {
        status: 504,
        message: err instanceof Error && err.name === 'AbortError' ? 'AI request timed out.' : 'Unable to reach Groq API.',
      };
      console.warn(
        JSON.stringify({
          event: 'groq_chat_error',
          requestId: params.requestId,
          model,
          error: lastError.message,
        })
      );
    }
  }

  throw Object.assign(new Error(lastError.message), { status: lastError.status });
}
