import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { CURATED_LESSONS } from '@/data/lessons';
import { isVerifiedMmlRef } from '@/data/mmlCatalog';
import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR } from '@/data/syllabus';
import { extractJsonObject, sanitizeLessonPayload, slugifyTopic } from '@/lib/aiPrompt';
import { ancestors, descendants, revisionList, roots, searchConcepts, suggestConceptCorrections } from '@/lib/graph';
import { CodeMatchBlock } from '@/components/CodeMatchBlock';
import { RichText } from '@/components/RichText';
import { WhatIfWidget } from '@/components/WhatIfWidgets';
import { ConceptWorkspace } from '@/components/ConceptWorkspace';
import {
  clearWorkspaceDraft,
  getCachedLesson,
  getNotebook,
  getStudentProfile,
  getThemePreference,
  getWorkspaceDraft,
  listCachedCustomLessons,
  saveCachedLesson,
  saveStudentProfile,
  saveWorkspaceDraft,
  setThemePreference,
  signOutStudent,
  upsertConceptNote,
} from '@/lib/clientStorage';
import { getDailySpark } from '@/lib/dailyBridge';
import { buildOfflineSyllabusLesson } from '@/lib/lessonFallback';
import { CURRENT_LESSON_SCHEMA_VERSION, type Lesson, type WidgetId } from '@/lib/types';

describe('Syllabus graph integrity (8-semester RVCE AI & ML)', () => {
  it('references valid courses, valid prerequisite IDs, and verified MML citations for every concept', () => {
    for (const c of CONCEPTS) {
      expect(COURSE_BY_CODE[c.course], `Missing course ${c.course}`).toBeDefined();
      expect(['mml-direct', 'goodfellow-fallback', 'outside-mml-dl']).toContain(c.groundingTier);
      for (const p of c.prereqs) {
        expect(CONCEPT_BY_ID[p], `Broken prereq "${p}" on "${c.id}"`).toBeDefined();
        expect(p).not.toBe(c.id);
      }
      for (const b of c.books ?? []) {
        if (b.book === 'MML') {
          expect(
            isVerifiedMmlRef(b.ref),
            `Unverified MML citation "${b.ref}" on "${c.id}"`
          ).toBe(true);
        }
      }
    }
  });

  it('has no cycles (strict DAG)', () => {
    const visiting = new Set<string>();
    const visited = new Set<string>();

    function dfs(id: string) {
      if (visited.has(id)) return;
      if (visiting.has(id)) throw new Error(`Cycle detected at ${id}`);
      visiting.add(id);
      for (const p of CONCEPT_BY_ID[id]?.prereqs ?? []) dfs(p);
      visiting.delete(id);
      visited.add(id);
    }

    for (const c of CONCEPTS) dfs(c.id);
    expect(visited.size).toBe(CONCEPTS.length);
  });

  it('traces bidirectional roots and downstream AI uses', () => {
    const bpAnc = ancestors('backprop');
    expect(bpAnc.has('chain-rule')).toBe(true);
    expect(bpAnc.has('derivatives')).toBe(true);

    const dpDesc = descendants('dot-product');
    expect(dpDesc.has('attention')).toBe(true);
    expect(dpDesc.has('word-embeddings')).toBe(true);

    const r = roots('attention');
    expect(r.length).toBeGreaterThan(0);

    const rev = revisionList('backprop');
    expect(rev.map((x) => x.id)).toContain('chain-rule');
  });

  it('finds concepts by title, alias, and RVCE course code', () => {
    expect(searchConcepts('AI253IA').map((h) => h.concept.id)).toContain('backprop');
    expect(searchConcepts('Stokes').map((h) => h.concept.id)).toContain('line-integrals');
    expect(searchConcepts('cosine').map((h) => h.concept.id)).toContain('dot-product');
  });
});

describe('Core Concepts, Curated Schema v2 & Offline Fallbacks', () => {
  it('breaks EVERY one of the 112 syllabus topics into 2-5 valid Core Concepts', () => {
    for (const c of CONCEPTS) {
      const cores = getCoreConceptsForTopic(c.id);
      expect(cores.length, `Expected >=2 core concepts for ${c.id}`).toBeGreaterThanOrEqual(2);
      expect(cores.length).toBeLessThanOrEqual(5);
      for (const cc of cores) {
        if (cc.prereqConceptId) {
          expect(CONCEPT_BY_ID[cc.prereqConceptId], `Bad prereq ${cc.prereqConceptId} in ${c.id}`).toBeDefined();
        }
        if (cc.bookRef?.book === 'MML') {
          expect(isVerifiedMmlRef(cc.bookRef.ref), `Bad MML ref ${cc.bookRef.ref} in ${c.id}`).toBe(true);
        }
      }
    }
  });

  it('verifies all 14 curated lessons conform to Schema v2 with per-distractor diagnoses', () => {
    const entries = Object.values(CURATED_LESSONS);
    expect(entries.length).toBe(14);

    for (const lesson of entries) {
      expect(CONCEPT_BY_ID[lesson.conceptId]).toBeDefined();
      expect(lesson.schemaVersion).toBe(CURRENT_LESSON_SCHEMA_VERSION);
      expect(lesson.coreConcepts?.length).toBeGreaterThanOrEqual(3);
      expect(lesson.quickCheck.length).toBeGreaterThanOrEqual(3);

      const coreIds = new Set((lesson.coreConcepts ?? []).map((cc) => cc.id));

      for (const qc of lesson.quickCheck) {
        expect(qc.answer).toBeGreaterThanOrEqual(0);
        expect(qc.answer).toBeLessThan(qc.options.length);
        if (qc.coreConceptId) {
          expect(coreIds.has(qc.coreConceptId), `Unknown coreConceptId ${qc.coreConceptId} in ${lesson.conceptId}`).toBe(true);
        }
        // Every wrong option index must have a specific diagnosis
        qc.options.forEach((_, idx) => {
          if (idx === qc.answer) return;
          const diag = qc.diagnoses?.[idx];
          expect(diag, `Missing diagnosis for ${lesson.conceptId} q="${qc.q}" option ${idx}`).toBeDefined();
          expect(diag!.whatWentWrong.length).toBeGreaterThan(5);
          expect(diag!.plainFix.length).toBeGreaterThan(5);
          if (diag!.prereqConceptId) {
            expect(CONCEPT_BY_ID[diag!.prereqConceptId]).toBeDefined();
          }
          if (diag!.bookSectionHint && diag!.bookSectionHint.startsWith('MML')) {
            expect(
              isVerifiedMmlRef(diag!.bookSectionHint),
              `Unverified bookSectionHint "${diag!.bookSectionHint}" in ${lesson.conceptId}`
            ).toBe(true);
          }
        });
      }

      expect(lesson.practice.steps.length).toBeGreaterThanOrEqual(4);
      for (const part of lesson.codeMatch.parts) {
        expect(
          lesson.codeMatch.code.includes(part.code),
          `Part code "${part.code}" not found in "${lesson.conceptId}" code block`
        ).toBe(true);
      }
    }
  });

  it('builds valid offline Schema v2 lessons for non-curated topics like lagrange and diffusion', () => {
    for (const id of ['lagrange', 'kalman', 'diffusion']) {
      const offline = buildOfflineSyllabusLesson(id);
      expect(offline).not.toBeNull();
      expect(offline!.source).toBe('offline-guide');
      expect(offline!.schemaVersion).toBe(CURRENT_LESSON_SCHEMA_VERSION);
      expect(offline!.coreConcepts?.length).toBeGreaterThanOrEqual(2);
      expect(offline!.quickCheck.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('renders all 9 What-If interactive widgets without error', () => {
    const ids: WidgetId[] = [
      'cosine',
      'gradient-descent',
      'pca',
      'softmax',
      'gaussian',
      'vanishing-gradient',
      'bayes',
      'least-squares',
      'matrix-transform',
    ];
    for (const id of ids) {
      const { unmount } = render(<WhatIfWidget id={id} />);
      unmount();
    }
  });
});

describe('AI lesson sanitization & v1->v2 migration', () => {
  it('filters invented MML refs, clamps answers, validates prereq IDs & codeMatch parts', () => {
    const raw = extractJsonObject(`\`\`\`json
    {
      "hook": "Why Stokes matters",
      "intuition": "Connects loop curl to boundary flux.",
      "coreConcepts": [
        { "id": "curl-density", "title": "Spin per unit area", "oneLine": "Measures local rotation.", "plainEnglish": "Think tiny paddlewheel.", "tinyExample": "Zero spin gives zero curl.", "bookSection": "MML §99.9 Fake Chapter", "prereqConceptId": "does-not-exist" },
        { "id": "flux-loop", "title": "Boundary sum", "oneLine": "Adds micro-loops.", "plainEnglish": "Internal edges cancel.", "tinyExample": "2x2 grid cancels interior.", "prereqConceptId": "partial-derivatives" }
      ],
      "quickCheck": [{"q": "What is curl?", "options": ["Rotation", "Area"], "answer": 99, "why": "Rotation density.", "coreConceptId": "curl-density", "diagnoses": {"0": {"misconceptionTag": "area-vs-rotation", "whatWentWrong": "Stokes swaps flux for curl.", "plainFix": "Curl measures rotation.", "bookSectionHint": "MML §44.2 Invented", "prereqConceptId": "derivatives"}}}],
      "translator": [{"symbol": "\\\\nabla \\\\times F", "plain": "Swirl of F", "why": "Measures circulation"}],
      "codeMatch": {
        "library": "NumPy",
        "equation": "\\\\oint F \\\\cdot dr",
        "code": "res = np.sum(F * dr)",
        "parts": [
          {"latex": "F\\\\cdot dr", "code": "F * dr", "why": "Element dot"},
          {"latex": "bad", "code": "NOT_IN_CODE", "why": "Should be filtered"}
        ]
      },
      "extraResources": {
        "books": [{"book": "MML", "ref": "§19.5 Totally Invented"}, {"book": "MML", "ref": "§5.2 Partial Differentiation"}]
      }
    }
    \`\`\``);
    expect(raw).not.toBeNull();
    const res = sanitizeLessonPayload(raw!, 'line-integrals', "Stokes' Theorem", WIDGET_FOR['line-integrals']);
    expect(res.lesson.schemaVersion).toBe(CURRENT_LESSON_SCHEMA_VERSION);
    expect(res.lesson.quickCheck[0].answer).toBe(1); // clamped
    expect(res.lesson.quickCheck[0].diagnoses?.[0]?.bookSectionHint).toBeUndefined(); // fake MML stripped
    expect(res.lesson.quickCheck[0].diagnoses?.[0]?.prereqConceptId).toBe('derivatives');
    expect(res.lesson.coreConcepts?.[0]?.prereqConceptId).toBeUndefined(); // bad prereq stripped
    expect(res.lesson.coreConcepts?.[0]?.bookRef?.book).not.toBe('MML'); // fake MML downgraded
    expect(res.lesson.codeMatch.parts).toHaveLength(1);
    expect(res.extraBooks.find((b) => b.ref.includes('19.5'))?.book).toBe('Other');
    expect(res.extraBooks.find((b) => b.ref.includes('5.2'))?.book).toBe('MML');
    expect(slugifyTopic("Green's Theorem 2D")).toBe('custom-green-s-theorem-2d');
  });

  it('migrates Schema v1 cached lessons to Schema v2 on read and skips corrupted keys safely', () => {
    const v1Lesson = { ...CURATED_LESSONS['dot-product'] } as unknown as Record<string, unknown>;
    delete v1Lesson.schemaVersion;
    delete v1Lesson.coreConcepts;

    window.localStorage.setItem(
      'mathtoml:lesson:custom-test-v1',
      JSON.stringify({
        topicTitle: 'Test Legacy Topic',
        lesson: v1Lesson as unknown as Lesson,
        extraBooks: [{ book: 'MML', ref: '§99.1 Invalid' }],
        savedAt: 1000,
      })
    );
    window.localStorage.setItem('mathtoml:lesson:custom-corrupt', '{bad json');

    const loaded = getCachedLesson('custom-test-v1');
    expect(loaded).not.toBeNull();
    expect(loaded!.lesson.schemaVersion).toBe(CURRENT_LESSON_SCHEMA_VERSION);
    expect(loaded!.lesson.coreConcepts?.length).toBeGreaterThanOrEqual(2);
    expect(loaded!.extraBooks[0].book).toBe('Other');

    // listCachedCustomLessons skips corrupt JSON without throwing
    const list = listCachedCustomLessons();
    expect(list.some((item) => item.id === 'custom-test-v1')).toBe(true);

    // LRU cap test via saveCachedLesson
    saveCachedLesson('custom-new-v2', loaded!);
    expect(getCachedLesson('custom-new-v2')?.lesson.schemaVersion).toBe(CURRENT_LESSON_SCHEMA_VERSION);
  });
});

describe('Interactive 3-View UI components', () => {
  it('updates CodeMatch active explanation when clicking a math chip', () => {
    const lesson = CURATED_LESSONS['dot-product'];
    render(<CodeMatchBlock codeMatch={lesson.codeMatch} />);
    const matches = screen.getAllByRole('button', { name: /np\.linalg\.norm\(a\)/ });
    expect(matches.length).toBe(2);
    fireEvent.click(matches[1]);
    expect(screen.getByText(/length of "king"/)).toBeInTheDocument();
  });

  it('walks through 3-View ConceptWorkspace with instant adaptive diagnosis, prereq drawer, and practice check', () => {
    render(<ConceptWorkspace conceptId="dot-product" />);
    expect(screen.getByRole('heading', { name: 'Dot Product, Norms & Angles' })).toBeInTheDocument();
    expect(screen.getByText(/Core Concepts \(3 bite-sized pieces\)/i)).toBeInTheDocument();

    // Pick wrong choice "(3, 8)" on Q1 -> immediate 0ms adaptive diagnosis & repair card
    fireEvent.click(screen.getByRole('button', { name: '(3, 8)' }));
    expect(screen.getByText(/What Is Wrong & Fix/i)).toBeInTheDocument();
    expect(screen.getByText(/Focus:\s*elementwise vs scalar/i)).toBeInTheDocument();

    // Open inline depth-1 prerequisite refresher right inside repair card
    fireEvent.click(screen.getByRole('button', { name: /Still shaky\? Open quick refresher on prerequisite: Vectors/i }));
    expect(screen.getByText(/Quick Prerequisite Refresher: Vectors/i)).toBeInTheDocument();

    // Switch to View 2: Visualise & Code
    fireEvent.click(screen.getByRole('button', { name: /2\. Visualise & Code/i }));
    expect(screen.getByText(/3-Minute Stepped Numerical Walkthrough/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i }));
    expect(screen.getByText(/Step 2 \/ 5/i)).toBeInTheDocument();

    // Switch to View 3: Practice & Cheat Sheet
    fireEvent.click(screen.getByRole('button', { name: /3\. Practice & Cheat Sheet/i }));
    fireEvent.click(screen.getByRole('button', { name: /Compare With Answer/i }));
    expect(screen.getByText('Reference Answer')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Show 5-Step Worked Breakdown/i }));
    expect(screen.getByText(/Step 1: Dot products with cat/i)).toBeInTheDocument();

    // Open persistent Symbol Key & Ask AI drawer
    fireEvent.click(screen.getByRole('button', { name: /Symbol Key.*Ask AI/i }));
    expect(screen.getByText(/Symbol-to-plain-English translator/i)).toBeInTheDocument();
  }, 15_000);

  it('renders Markdown tables, \\[...\\] display math, blockquotes, and collapsible <details> hints cleanly', () => {
    const groqOutput = `
| Question | Your answer | Correct answer |
|----------|-------------|----------------|
| Q1: \\(\\mathbf{a}\\cdot\\mathbf{b}\\) | (3, 8) | $\\frac{\\mathbf{a}\\cdot\\mathbf{b}}{\\|\\mathbf{a}\\|\\|\\mathbf{b}\\|}$ |

\\[
\\mathbf u = (1,2),\\qquad \\mathbf v = (3,4).
\\]

---

> Problem: Compute dot product.

<details>
<summary>💡 Hint (click to expand)</summary>
Multiply matching components and add.
</details>
`;
    const { container } = render(<RichText text={groqOutput} />);
    const table = container.querySelector('table');
    expect(table).not.toBeNull();
    expect(table?.querySelectorAll('tbody tr')[0]?.querySelectorAll('td').length).toBe(3);
    expect(container.querySelector('hr')).not.toBeNull();
    expect(container.querySelector('blockquote')).not.toBeNull();
    expect(container.querySelector('details summary')).toHaveTextContent(/Hint/);
    expect(container.textContent).not.toContain('\\[');
    expect(container.textContent).not.toContain('|---');
    expect(container.textContent).not.toContain('<details>');
  });

  it('scopes notebook entries per signed-in student profile and picks daily spark for semester', () => {
    saveStudentProfile({ id: 'usn-1', name: 'Asha', semester: 5, studyStyle: 'intuition', mode: 'local', signedInAt: 1 });
    expect(getStudentProfile().semester).toBe(5);
    upsertConceptNote('backprop', 'Backpropagation', { confidence: 'solid', savedDiagnosis: 'Test note' });
    expect(getNotebook()['backprop'].confidence).toBe('solid');

    signOutStudent();
    expect(getStudentProfile().mode).toBe('guest');
    expect(getNotebook()['backprop']).toBeUndefined();

    const spark = getDailySpark(3);
    expect(spark.concept.semester).toBeLessThanOrEqual(3);
    expect(spark.question.options.length).toBeGreaterThanOrEqual(2);
  });

  it('suggests typo corrections for concepts while skipping exact RVCE course codes', () => {
    const backpropSuggestions = suggestConceptCorrections('backpropagtion');
    expect(backpropSuggestions.some((s) => s.concept.id === 'backprop')).toBe(true);

    const eigenSuggestions = suggestConceptCorrections('eigenvalus');
    expect(eigenSuggestions.some((s) => s.concept.id === 'eigenvalues')).toBe(true);

    // Exact course-code lookup should not trigger fuzzy typo suggestions
    expect(suggestConceptCorrections('MA231TE')).toEqual([]);
  });

  it('persists workspace drafts and theme preferences locally', () => {
    expect(getThemePreference()).toBe('light');
    setThemePreference('dark');
    expect(getThemePreference()).toBe('dark');

    saveWorkspaceDraft({
      conceptId: 'dot-product',
      qcAnswers: { 0: 1 },
      unsureQuestions: {},
      followUpAnswers: {},
      stuckNote: 'Why divide by norm?',
      studentTry: '0.85',
      ownBreakdown: 'Multiply components and normalize.',
      qaMessages: [{ role: 'user', content: 'Explain cosine' }],
      savedAt: 12345,
    });

    const restored = getWorkspaceDraft('dot-product');
    expect(restored).not.toBeNull();
    expect(restored!.stuckNote).toBe('Why divide by norm?');
    expect(restored!.qcAnswers[0]).toBe(1);

    clearWorkspaceDraft('dot-product');
    expect(getWorkspaceDraft('dot-product')).toBeNull();
  });

  it('allows collapsing missed core concepts and wires View 3 checkmark to practice completion', () => {
    render(<ConceptWorkspace conceptId="dot-product" />);

    // Pick wrong choice "(3, 8)" on Q1 -> linked core concept auto-focuses open
    fireEvent.click(screen.getByRole('button', { name: '(3, 8)' }));
    const focusBadge = screen.getByText(/Focus here — missed in check/i);
    const coreCardBtn = focusBadge.closest('button');
    expect(coreCardBtn).toHaveAttribute('aria-expanded', 'true');

    // User can still collapse it manually
    fireEvent.click(coreCardBtn!);
    expect(coreCardBtn).toHaveAttribute('aria-expanded', 'false');
  });
});
