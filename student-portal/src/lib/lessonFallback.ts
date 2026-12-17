import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { formatBookDisplayName, resolveMmlSectionsFromRef } from '@/data/mmlCatalog';
import { CONCEPTS, CONCEPT_BY_ID, COURSES, WIDGET_FOR } from '@/data/syllabus';
import {
  CURRENT_LESSON_SCHEMA_VERSION,
  type BookRef,
  type Concept,
  type CoreConcept,
  type DistractorDiagnosis,
  type GroundingTier,
  type Lesson,
  type QuickCheckQ,
} from './types';

function dedupeBookRefs(refs: BookRef[]): BookRef[] {
  const seen = new Set<string>();
  const out: BookRef[] = [];
  for (const r of refs) {
    const key = `${r.book}::${r.ref}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push(r);
    }
  }
  return out;
}

export function deriveGroundingRefs(concept: Concept): {
  groundingTier: GroundingTier;
  mathSubstrateRefs: BookRef[];
  domainSourceRefs: BookRef[];
} {
  const ownBooks = concept.books ?? [];
  const mathSubstrateRefs: BookRef[] = ownBooks.filter(
    (b) => b.book === 'MML' || b.book === 'Strang' || b.book === 'Ross'
  );
  const domainSourceRefs: BookRef[] = ownBooks.filter(
    (b) => b.book === 'DL' || b.book === 'Other'
  );

  // Also gather math substrate books from immediate prerequisites when an AI topic builds on MML.
  for (const pId of concept.prereqs) {
    const prereq = CONCEPT_BY_ID[pId];
    if (!prereq?.books) continue;
    for (const b of prereq.books) {
      if (b.book === 'MML' || b.book === 'Strang' || b.book === 'Ross') {
        mathSubstrateRefs.push(b);
      }
    }
  }

  const course = COURSES.find((cr) => cr.code === concept.course);
  if (domainSourceRefs.length === 0 && course) {
    domainSourceRefs.push({
      book: 'Other',
      ref: `RVCE Sem ${concept.semester} ${course.code} — ${course.name}`,
    });
  }

  const groundingTier: GroundingTier =
    concept.groundingTier ??
    (ownBooks.some((b) => b.book === 'MML')
      ? 'mml-direct'
      : ownBooks.some((b) => b.book === 'DL')
        ? 'goodfellow-fallback'
        : 'outside-mml-dl');

  return {
    groundingTier,
    mathSubstrateRefs: dedupeBookRefs(mathSubstrateRefs).slice(0, 4),
    domainSourceRefs: dedupeBookRefs(domainSourceRefs).slice(0, 3),
  };
}

function deterministicPick<T>(pool: T[], seedStr: string, count: number): T[] {
  if (pool.length <= count) return pool.slice(0, count);
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const picked: T[] = [];
  const used = new Set<number>();
  let idx = hash % pool.length;
  while (picked.length < count && used.size < pool.length) {
    if (!used.has(idx)) {
      used.add(idx);
      picked.push(pool[idx]);
    }
    idx = (idx + 7) % pool.length;
  }
  return picked;
}

function pickCodeMatch(concept: Concept, coreConcepts: CoreConcept[]): Lesson['codeMatch'] {
  const idLower = concept.id.toLowerCase();
  const textBlob = `${idLower} ${concept.title.toLowerCase()} ${concept.prereqs.join(' ')}`;

  if (/prob|bayes|distrib|normal|gaussian|gauss|entropy|kl|markov|mle|variance|sampling|hypothes/.test(textBlob)) {
    return {
      library: 'NumPy',
      equation: coreConcepts[0]?.keyEquation ?? String.raw`\hat{\mu} = \frac{1}{n}\sum_{i=1}^n x_i,\quad \log L = \sum_{i=1}^n \log p(x_i \mid \theta)`,
      parts: [
        {
          latex: String.raw`\frac{1}{n}\sum x_i`,
          code: 'np.mean(samples)',
          why: 'Computes the sample average estimating the distribution expectation.',
        },
        {
          latex: String.raw`\log p(x_i)`,
          code: 'np.log(probs + 1e-12)',
          why: 'Converts probability products into numerically stable additive log-scores.',
        },
      ],
      code: [
        'import numpy as np',
        '',
        `# Quick numerical probe for ${concept.title}`,
        'samples = np.array([1.2, 0.8, 1.5, 0.9])',
        'probs = np.clip(samples / samples.sum(), 1e-12, 1.0)',
        'mean_est = np.mean(samples)',
        'log_score = np.sum(np.log(probs + 1e-12))',
      ].join('\n'),
      hiddenWork: `Code uses log-domain sums and small epsilons instead of raw products so floating-point underflow never zeroes out ${concept.title}.`,
    };
  }

  if (/deriv|grad|taylor|chain|backprop|extrema|lagrange|newton|optim|relu|activation|curvature|descent/.test(textBlob)) {
    return {
      library: 'Python / NumPy',
      equation: coreConcepts[0]?.keyEquation ?? String.raw`\theta_{t+1} = \theta_t - \eta \nabla L(\theta_t)`,
      parts: [
        {
          latex: String.raw`\nabla L(\theta)`,
          code: '(loss_plus - loss_minus) / (2 * eps)',
          why: 'Finite-difference sensitivity check verifying analytical gradient slopes.',
        },
        {
          latex: String.raw`\theta - \eta \nabla L`,
          code: 'theta = theta - lr * grad',
          why: 'Shifts parameters opposite the uphill gradient to decrease error.',
        },
      ],
      code: [
        `# Finite-difference check & update step for ${concept.title}`,
        'eps, lr = 1e-5, 0.1',
        'loss = lambda w: (w - 3.0) ** 2',
        'theta = 0.0',
        'loss_plus, loss_minus = loss(theta + eps), loss(theta - eps)',
        'grad = (loss_plus - loss_minus) / (2 * eps)',
        'theta = theta - lr * grad',
      ].join('\n'),
      hiddenWork: `Autograd frameworks cache forward intermediates to evaluate exact chain-rule slopes across millions of parameters at the cost of a single forward pass.`,
    };
  }

  return {
    library: 'NumPy',
    equation: coreConcepts[0]?.keyEquation ?? String.raw`\mathbf{y} = A\mathbf{x} + \mathbf{b}`,
    parts: [
      {
        latex: String.raw`A\mathbf{x}`,
        code: 'A @ x',
        why: 'Executes row-by-column dot products mapping input coordinates through linear operator A.',
      },
      {
        latex: String.raw`\|A\mathbf{x} - \mathbf{b}\|_2`,
        code: 'np.linalg.norm(A @ x - b)',
        why: 'Measures vector distance residual cleanly in Euclidean space.',
      },
    ],
    code: [
      'import numpy as np',
      '',
      `# Concrete 2D sanity script for ${concept.title}`,
      'A = np.array([[2.0, 1.0], [1.0, 3.0]])',
      'x = np.array([1.0, 1.0])',
      'b = np.array([3.0, 4.0])',
      'residual = np.linalg.norm(A @ x - b)',
    ].join('\n'),
    hiddenWork: `BLAS/LAPACK kernels behind '@' vectorize inner products across CPU/GPU blocks rather than looping entry by entry in Python.`,
  };
}

function buildDiagnosticQuestions(concept: Concept, coreConcepts: CoreConcept[]): QuickCheckQ[] {
  const shortTitle = concept.title.split('(')[0].trim();
  const prereqObjs = concept.prereqs
    .map((id) => CONCEPT_BY_ID[id])
    .filter((item): item is Concept => Boolean(item));
  const dependents = CONCEPTS.filter((item) => item.prereqs.includes(concept.id));
  const bookHint = concept.books?.[0]
    ? `${concept.books[0].book === 'MML' ? 'MML' : formatBookDisplayName(concept.books[0].book)} ${concept.books[0].ref}`
    : `Sem ${concept.semester} (${concept.course})`;

  // Question 1: Core Idea Meaning vs plausible sibling distractors
  const siblingConcepts = deterministicPick(
    CONCEPTS.filter(
      (x) => x.id !== concept.id && !concept.prereqs.includes(x.id) && x.plain !== concept.plain
    ),
    `${concept.id}-q1`,
    3
  );
  const q1Options = [
    concept.plain,
    siblingConcepts[0]?.plain ?? 'Counting syntax tokens without modeling structure.',
    siblingConcepts[1]?.plain ?? 'Hardcoding exact lookup answers for every training row.',
    siblingConcepts[2]?.plain ?? 'Replacing matrix shapes blindly without checking compatibility.',
  ];
  const q1Diagnoses: Record<number, DistractorDiagnosis> = {};
  [1, 2, 3].forEach((idx) => {
    const pickedConcept = siblingConcepts[idx - 1];
    q1Diagnoses[idx] = {
      misconceptionTag: `confused-with-${pickedConcept?.id ?? 'sibling'}`,
      whatWentWrong: pickedConcept
        ? `You picked the description of "${pickedConcept.title}" (${pickedConcept.course}), not "${shortTitle}".`
        : `That describes an unrelated operation rather than "${shortTitle}".`,
      plainFix: `Re-anchor "${shortTitle}": ${concept.plain}`,
      prereqConceptId: concept.prereqs[0],
      bookSectionHint: bookHint,
    };
  });

  const q1: QuickCheckQ = {
    q: `In plain English, what core job does **${shortTitle}** perform?`,
    options: q1Options,
    answer: 0,
    why: concept.plain,
    coreConceptId: coreConcepts[0]?.id,
    diagnoses: q1Diagnoses,
    followUpCheck: {
      q: `Quick verify: which keyword cluster belongs natively to ${shortTitle}?`,
      options: [
        concept.aliases?.slice(0, 3).join(', ') || shortTitle,
        siblingConcepts[0]?.aliases?.slice(0, 2).join(', ') || 'Unrelated solver trick',
        'Pure HTML DOM styling rule',
      ],
      answer: 0,
      why: `Right — ${shortTitle} connects directly to ${concept.aliases?.slice(0, 3).join(', ') || concept.course}.`,
    },
  };

  // Question 2: Prerequisite Foundation Bridge (or course structure if root concept)
  const qs: QuickCheckQ[] = [q1];
  if (prereqObjs.length > 0) {
    const primaryPrereq = prereqObjs[0];
    const unrelatedPool = deterministicPick(
      CONCEPTS.filter(
        (x) =>
          x.id !== concept.id &&
          x.id !== primaryPrereq.id &&
          !concept.prereqs.includes(x.id)
      ),
      `${concept.id}-q2`,
      3
    );
    const opts2 = [
      unrelatedPool[0]?.title ?? 'Propositional Logic Truth Tables',
      primaryPrereq.title,
      unrelatedPool[1]?.title ?? 'Huffman Prefix Trees',
      unrelatedPool[2]?.title ?? 'HTML Tokenization',
    ];
    const q2Diagnoses: Record<number, DistractorDiagnosis> = {};
    [0, 2, 3].forEach((idx) => {
      const decoy = unrelatedPool[idx === 0 ? 0 : idx - 1];
      q2Diagnoses[idx] = {
        misconceptionTag: `missed-prereq-${primaryPrereq.id}`,
        whatWentWrong: `"${decoy?.title ?? 'That option'}" comes from a different track and does not directly power ${shortTitle}.`,
        plainFix: `${shortTitle} stands directly on **${primaryPrereq.title}**: ${primaryPrereq.plain}`,
        prereqConceptId: primaryPrereq.id,
        bookSectionHint: primaryPrereq.books?.[0]
          ? `${primaryPrereq.books[0].book} ${primaryPrereq.books[0].ref}`
          : bookHint,
      };
    });
    qs.push({
      q: `If you get stuck inside **${shortTitle}**, which foundational prerequisite is it built directly on?`,
      options: opts2,
      answer: 1,
      why: `${shortTitle} relies directly on ${primaryPrereq.title} (${primaryPrereq.plain}).`,
      coreConceptId: coreConcepts[1]?.id ?? coreConcepts[0]?.id,
      diagnoses: q2Diagnoses,
      followUpCheck: {
        q: `What should you check first in ${primaryPrereq.title} before continuing ${shortTitle}?`,
        options: [
          'The number of colors in a slide deck',
          primaryPrereq.plain,
          'Compiler flag optimization level -O3',
        ],
        answer: 1,
        why: `Yes! Keeping "${primaryPrereq.plain}" clear unlocks ${shortTitle} immediately.`,
      },
    });
  } else {
    const decoyBooks = ['Operating Systems Kernel Scheduling', 'SQL Query Normalization', 'CSS Grid Layout'];
    const roleAnswer = `Building core mathematical intuition for Sem ${concept.semester} (${concept.course}): ${concept.plain}`;
    qs.push({
      q: `Why does **${shortTitle}** sit right at the root of the curriculum (${concept.course})?`,
      options: [decoyBooks[0], decoyBooks[1], roleAnswer, decoyBooks[2]],
      answer: 2,
      why: `${shortTitle} is a foundational building block with zero prior prerequisites.`,
      coreConceptId: coreConcepts[0]?.id,
      diagnoses: {
        0: {
          misconceptionTag: 'system-vs-math',
          whatWentWrong: 'That belongs to OS engineering, not mathematical foundations.',
          plainFix: `${shortTitle} anchors ${concept.course}: ${concept.plain}`,
          bookSectionHint: bookHint,
        },
        1: {
          misconceptionTag: 'db-vs-math',
          whatWentWrong: 'Database schemas are separate from foundational AI math.',
          plainFix: `Remember ${shortTitle} as a core math primitive: ${concept.plain}`,
          bookSectionHint: bookHint,
        },
        3: {
          misconceptionTag: 'ui-vs-math',
          whatWentWrong: 'Frontend layout has nothing to do with this mathematical concept.',
          plainFix: `${shortTitle} provides direct mathematical footing for later AI courses.`,
          bookSectionHint: bookHint,
        },
      },
    });
  }

  // Question 3: Forward AI/ML Connection
  if (dependents.length > 0) {
    const dep = dependents[0];
    const nonDeps = deterministicPick(
      CONCEPTS.filter((x) => x.id !== concept.id && !dependents.some((d) => d.id === x.id)),
      `${concept.id}-q3`,
      2
    );
    const q3Options = [
      `${nonDeps[0]?.title ?? 'Static Syntax Highlighting'} — ${nonDeps[0]?.plain ?? 'Checks source code syntax'}`,
      `${nonDeps[1]?.title ?? 'Sorting Fixed Integers'} — ${nonDeps[1]?.plain ?? 'Orders lists monotonically'}`,
      `${dep.title} — ${dep.plain}`,
      'None — this math topic stays completely isolated from AI/ML courses.',
    ];
    qs.push({
      q: `Which downstream topic directly breaks or stalls if **${shortTitle}** goes wrong?`,
      options: q3Options,
      answer: 2,
      why: `${dep.title} builds directly on top of ${shortTitle}.`,
      coreConceptId: coreConcepts[coreConcepts.length - 1]?.id ?? coreConcepts[0]?.id,
      diagnoses: {
        0: {
          misconceptionTag: 'wrong-downstream-link',
          whatWentWrong: `${nonDeps[0]?.title ?? 'That topic'} does not list ${shortTitle} as a direct foundation.`,
          plainFix: `Trace forward on the map: ${shortTitle} directly unlocks **${dep.title}**.`,
          prereqConceptId: concept.prereqs[0],
          bookSectionHint: bookHint,
        },
        1: {
          misconceptionTag: 'wrong-downstream-link',
          whatWentWrong: `${nonDeps[1]?.title ?? 'That topic'} does not rely directly on ${shortTitle}.`,
          plainFix: `${shortTitle} powers **${dep.title}** (${dep.course}).`,
          bookSectionHint: bookHint,
        },
        3: {
          misconceptionTag: 'isolated-myth',
          whatWentWrong: 'Almost every early math topic in this syllabus feeds later AI models.',
          plainFix: `${shortTitle} feeds directly into ${dep.title}.`,
          bookSectionHint: bookHint,
        },
      },
    });
  }

  return qs;
}

/**
 * Deterministically synthesizes a rich, valid Schema v2 Lesson for any syllabus topic
 * without needing an AI API key, grounded in verified MML/DL sections and prerequisites.
 */
export function buildOfflineSyllabusLesson(conceptId: string): Lesson | null {
  const concept = CONCEPT_BY_ID[conceptId];
  if (!concept) return null;

  const coreConcepts = getCoreConceptsForTopic(concept);
  const { groundingTier, mathSubstrateRefs, domainSourceRefs } = deriveGroundingRefs(concept);
  const mmlSections = mathSubstrateRefs
    .filter((b) => b.book === 'MML')
    .flatMap((b) => resolveMmlSectionsFromRef(b.ref));
  const dependents = CONCEPTS.filter((item) => item.prereqs.includes(concept.id));
  const prereqTitles = concept.prereqs
    .map((id) => CONCEPT_BY_ID[id]?.title)
    .filter((t): t is string => Boolean(t));

  const translator: Lesson['translator'] = coreConcepts.slice(0, 4).map((cc) => ({
    symbol: cc.keyEquation ?? `\\text{${cc.title.split(':')[0].slice(0, 24).replace(/[{}$\\]/g, '')}}`,
    plain: cc.title,
    why: cc.oneLine,
  }));

  const formulas = coreConcepts
    .filter((cc) => Boolean(cc.keyEquation))
    .map((cc) => ({ latex: cc.keyEquation!, label: cc.title }));
  if (formulas.length === 0) {
    formulas.push({
      latex: String.raw`\text{Core Check: verify dimensions, sign, and edge cases first.}`,
      label: concept.title,
    });
  }

  const courseName = COURSES.find((c) => c.code === concept.course)?.name ?? concept.course;
  const primaryMml = mmlSections[0];

  return {
    conceptId: concept.id,
    schemaVersion: CURRENT_LESSON_SCHEMA_VERSION,
    groundingTier,
    coreConcepts,
    mathSubstrateRefs,
    domainSourceRefs,
    hook:
      dependents.length > 0
        ? `Why learn ${concept.title}? Without it, ${dependents.slice(0, 2).map((d) => d.title).join(' and ')} become opaque black boxes instead of tools you can debug.`
        : `Why learn ${concept.title}? It gives you clear intuition and hand-checkable tools inside Semester ${concept.semester} (${courseName}).`,
    intuition: primaryMml
      ? `${concept.plain} In *Mathematics for Machine Learning* (§${primaryMml.section} ${primaryMml.title}), this idea centers on: ${primaryMml.summary}${prereqTitles.length ? ` It stands directly on ${prereqTitles.join(', ')}.` : ''}`
      : `${concept.plain} Encountered in Semester ${concept.semester} (${concept.course} — ${courseName}), break this into small concrete 2D examples first.${prereqTitles.length ? ` Whenever symbols feel fuzzy, revisit ${prereqTitles.join(' and ')}.` : ''}`,
    quickCheck: buildDiagnosticQuestions(concept, coreConcepts),
    translator,
    useCase: {
      title:
        dependents.length > 0
          ? `Powering ${dependents[0].title}`
          : `Applying ${concept.title} in ${concept.course}`,
      story:
        dependents.length > 0
          ? `When engineers debug ${dependents[0].title}, subtle shape bugs, scaling failures, or wrong assumptions almost always trace straight back to ${concept.title}. Knowing its plain-English invariants lets you spot mistakes in seconds.`
          : `Used directly across ${courseName} coursework and real ML implementations to verify mathematical assumptions before writing model code.`,
    },
    whatIf: {
      question: `What breaks in the long run if you skip ${concept.title}?`,
      failure:
        dependents.length > 0
          ? `Skipping ${concept.title} leaves you guessing hyperparameters blindly when ${dependents[0].title} diverges, explodes, or produces silent wrong numbers.`
          : `Without ${concept.title}, equations become fragile recipes you memorize instead of tools you can adapt when exam or codebase conditions change.`,
      widget: WIDGET_FOR[concept.id],
    },
    cheatSheet: {
      formulas: formulas.slice(0, 4),
      keyIdeas: coreConcepts.map((cc) => `${cc.title}: ${cc.oneLine}`),
      pitfalls: [
        prereqTitles.length > 0
          ? `Jumping into symbols before confirming the underlying prerequisite (${prereqTitles[0]}).`
          : `Memorizing notation without checking units, shape, or sign on a tiny 2-number case.`,
        'Assuming standard AI library defaults handle edge cases automatically without verification.',
      ],
    },
    demo: [
      {
        title: '1. State what the math is doing in plain English',
        body: concept.plain,
        seconds: 60,
      },
      {
        title: '2. Test on a tiny 2-number / 2D example',
        body: coreConcepts[0]?.tinyExample ?? 'Plug small clean integers (0, 1, 2) in by hand before reading multi-term equations.',
        seconds: 60,
      },
      {
        title: '3. Connect directly to its downstream AI payoff',
        body:
          dependents.length > 0
            ? `Verify how ${concept.title} slots into ${dependents[0].title} (${dependents[0].plain}).`
            : `Check your result against the physical/probabilistic invariant (sign, bounds, or matrix dimensions).`,
        seconds: 60,
      },
    ],
    codeMatch: pickCodeMatch(concept, coreConcepts),
    practice: {
      problem: `Concept drill for **${concept.title}**: Take core card #1 (*${coreConcepts[0]?.title ?? concept.title}*). Using a tiny numeric example (${coreConcepts[0]?.tinyExample ?? 'small test values'}), state the expected output sign/size AND explain which downstream AI topic uses it.`,
      answer: `${coreConcepts[0]?.oneLine ?? concept.plain}${dependents.length ? ` Feeds into ${dependents[0].title}.` : ''}`,
      hint: coreConcepts[0]?.plainEnglish ?? concept.plain,
      steps: [
        {
          title: 'Check prerequisites first',
          body:
            prereqTitles.length > 0
              ? `Verify you remember: ${prereqTitles.join(', ')}.`
              : 'No earlier prerequisite needed — check units and definitions directly.',
        },
        {
          title: 'Apply the Core Idea',
          body: coreConcepts[0]?.plainEnglish ?? concept.plain,
        },
        {
          title: 'Verify with small numbers',
          body: coreConcepts[0]?.tinyExample ?? 'Check 2D inputs by hand so no dimension mismatch hides.',
        },
        {
          title: 'Connect forward to AI & Exam use',
          body:
            dependents.length > 0
              ? `Trace where this output feeds directly into ${dependents[0].title}.`
              : `Confirm the boundary/edge-case check passes without NaN or domain errors.`,
        },
      ],
    },
    source: 'offline-guide',
  };
}
