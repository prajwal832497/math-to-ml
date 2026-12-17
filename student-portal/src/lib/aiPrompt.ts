import { CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR } from '@/data/syllabus';
import { directPrereqs, directUses } from '@/lib/graph';
import type { BookRef, CodeMatch, Lesson } from '@/lib/types';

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
    return null;
  }
}

export interface LessonGenerationInput {
  conceptId?: string;
  customTopic?: string;
  studentContext?: string;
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
  const prereqs = concept ? directPrereqs(concept.id).map((p) => p.title) : [];
  const uses = concept ? directUses(concept.id).map((u) => u.title) : [];
  const books = (concept?.books ?? []).map((b) => `${b.book}: ${b.ref}`);

  const system = [
    'You are building an interactive lesson for an RVCE B.E. AI & ML engineering student.',
    'Core pedagogy: plain English first before formal symbols, visual/geometric intuition, concrete numbers, and exact links between Sem 1-4 core math and Sem 4-8 AI/ML implementations.',
    'Ground mathematical rigor and notation in "Mathematics for Machine Learning" (Deisenroth, Faisal, Ong) and "Deep Learning" (Goodfellow, Bengio, Courville) wherever relevant.',
    'Return ONLY a valid JSON object matching the exact schema requested. Do not wrap in markdown or prose.',
    'Use standard KaTeX-compatible LaTeX wrapped in single $...$ inside text strings (quickCheck.q, quickCheck.why, intuition, demo.body, practice.problem, practice.steps.body), and RAW LaTeX WITHOUT $...$ inside dedicated latex fields (translator.symbol, cheatSheet.formulas.latex, codeMatch.equation, codeMatch.parts.latex).',
    'In TypeScript/JSON strings, escape backslashes properly so JSON.parse succeeds.',
  ].join('\n');

  const user = `Generate a complete 4-block student lesson JSON for:
Topic: ${title}
${course ? `RVCE Course: ${course.code} — ${course.name} (Semester ${concept?.semester})` : 'Custom / Open Math Topic requested by student'}
${concept ? `Summary: ${concept.plain}` : ''}
${prereqs.length ? `Built on prerequisites: ${prereqs.join(', ')}` : ''}
${uses.length ? `Used later in AI/ML for: ${uses.join(', ')}` : ''}
${books.length ? `Textbook references: ${books.join('; ')}` : ''}
${input.studentContext ? `Student stuck point / note: ${input.studentContext}` : ''}

Return strictly valid JSON with these exact keys:
{
  "hook": "1-2 vivid sentences on why this matters in real AI/ML or engineering",
  "intuition": "3-5 clear sentences explaining the core math in plain English first, then connecting to the formal idea",
  "quickCheck": [
    { "q": "short diagnostic question (string, $...$ ok)", "options": ["A", "B", "C", "D"], "answer": 0, "why": "1-2 sentence explanation" }
  ],
  "translator": [
    { "symbol": "raw LaTeX symbol e.g. \\\\nabla f", "plain": "how to read it aloud in plain English", "why": "concrete reason AI/ML uses it" }
  ],
  "useCase": { "title": "concrete real AI/ML or engineering use case", "story": "4-5 sentences walking through how the math runs inside it" },
  "whatIf": { "question": "What if you skipped this concept?", "failure": "3 sentences on what breaks in the long run in AI/ML or math" },
  "cheatSheet": {
    "formulas": [{ "latex": "raw LaTeX", "label": "short name" }],
    "keyIdeas": ["3-4 concise takeaways"],
    "pitfalls": ["2-3 common exam or coding mistakes"]
  },
  "demo": [
    { "title": "Step title", "body": "concrete example with real small numbers", "seconds": 35 }
  ],
  "codeMatch": {
    "library": "NumPy or PyTorch or Python",
    "equation": "raw LaTeX of the main equation",
    "code": "8-14 lines of clean runnable Python matching the equation",
    "parts": [
      { "latex": "raw LaTeX fragment", "code": "EXACT substring from the code field above", "why": "why this code matches this math part and how it is used" }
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
    "books": [{ "book": "MML", "ref": "Chapter/section name if applicable" }],
    "videoQuery": "best YouTube search query e.g. 3Blue1Brown or StatQuest topic"
  }
}

Constraints:
- quickCheck: exactly 3 questions.
- translator: 3 to 4 symbols.
- demo: 4 to 5 steps summing to roughly 180 seconds.
- codeMatch.parts: 3 to 4 parts where EVERY "code" string is a verbatim substring of "codeMatch.code".
- practice.steps: 4 to 5 clear steps.`;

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

export function sanitizeLessonPayload(
  rawObj: Record<string, unknown>,
  targetId: string,
  title: string,
  widget?: Lesson['whatIf']['widget']
): { lesson: Lesson; extraBooks: BookRef[]; videoQuery?: string } {
  const qcRaw = Array.isArray(rawObj.quickCheck) ? rawObj.quickCheck : [];
  const quickCheck = qcRaw
    .map((item) => {
      if (!item || typeof item !== 'object') return null;
      const o = item as Record<string, unknown>;
      const options = asStrArr(o.options, []);
      const q = asStr(o.q);
      if (!q || options.length < 2) return null;
      const ansNum = typeof o.answer === 'number' && Number.isInteger(o.answer) ? o.answer : 0;
      const answer = Math.max(0, Math.min(options.length - 1, ansNum));
      return { q, options: options.slice(0, 4), answer, why: asStr(o.why, 'Review this step in the intuition section below.') };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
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
      const seconds = typeof o.seconds === 'number' && o.seconds > 0 ? Math.min(90, Math.round(o.seconds)) : 35;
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
          const rawBook = asStr(o.book, 'Other');
          const book: BookRef['book'] =
            rawBook === 'MML' || rawBook === 'DL' || rawBook === 'Strang' || rawBook === 'Ross' ? rawBook : 'Other';
          const ref = asStr(o.ref);
          return ref ? { book, ref } : null;
        })
        .filter((x): x is BookRef => x !== null)
    : [];

  const lesson: Lesson = {
    conceptId: targetId,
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
}): Promise<{ content: string; model: string }> {
  let lastError: { status: number; message: string } = { status: 502, message: 'Groq request failed.' };

  for (const model of GROQ_MODELS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 35_000);
    try {
      const payload: Record<string, unknown> = {
        model,
        messages: [{ role: 'system', content: params.system }, ...params.messages],
        temperature: params.temperature ?? 0.35,
        max_tokens: params.maxTokens ?? 4096,
      };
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
      const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;

      if (res.ok && data && Array.isArray(data.choices) && data.choices[0]) {
        const msg = (data.choices[0] as Record<string, unknown>).message as Record<string, unknown> | undefined;
        const content = typeof msg?.content === 'string' ? msg.content.trim() : '';
        if (content) return { content, model };
      }

      const errMsg =
        data && typeof data.error === 'object' && data.error !== null && typeof (data.error as Record<string, unknown>).message === 'string'
          ? String((data.error as Record<string, unknown>).message)
          : `Upstream error (${res.status})`;
      lastError = { status: res.status || 502, message: errMsg };
      if (res.status === 401 || res.status === 403) break;
    } catch (err) {
      clearTimeout(timer);
      lastError = {
        status: 504,
        message: err instanceof Error && err.name === 'AbortError' ? 'AI request timed out.' : 'Unable to reach Groq API.',
      };
    }
  }

  throw Object.assign(new Error(lastError.message), { status: lastError.status });
}
