import React from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR } from '@/data/syllabus';
import { CURATED_LESSONS } from '@/data/lessons';
import { ancestors, descendants, revisionList, roots, searchConcepts } from '@/lib/graph';
import { extractJsonObject, sanitizeLessonPayload, slugifyTopic } from '@/lib/aiPrompt';
import { CodeMatchBlock } from '@/components/CodeMatchBlock';
import { RichText } from '@/components/RichText';
import { WhatIfWidget } from '@/components/WhatIfWidgets';
import { ConceptWorkspace } from '@/components/ConceptWorkspace';
import {
  getNotebook,
  getStudentProfile,
  saveStudentProfile,
  signOutStudent,
  upsertConceptNote,
} from '@/lib/clientStorage';
import { getDailySpark } from '@/lib/dailyBridge';
import type { WidgetId } from '@/lib/types';

describe('Syllabus graph integrity (8-semester RVCE AI & ML)', () => {
  it('references valid courses and valid prerequisite IDs for every concept', () => {
    for (const c of CONCEPTS) {
      expect(COURSE_BY_CODE[c.course], `Missing course ${c.course}`).toBeDefined();
      for (const p of c.prereqs) {
        expect(CONCEPT_BY_ID[p], `Broken prereq "${p}" on "${c.id}"`).toBeDefined();
        expect(p).not.toBe(c.id);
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

describe('Curated lessons & interactive widgets', () => {
  it('verifies every curated lesson has valid quick checks and verbatim code match parts', () => {
    const entries = Object.values(CURATED_LESSONS);
    expect(entries.length).toBe(14);

    for (const lesson of entries) {
      expect(CONCEPT_BY_ID[lesson.conceptId]).toBeDefined();
      expect(lesson.quickCheck.length).toBeGreaterThanOrEqual(3);
      for (const qc of lesson.quickCheck) {
        expect(qc.answer).toBeGreaterThanOrEqual(0);
        expect(qc.answer).toBeLessThan(qc.options.length);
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

describe('AI lesson sanitization', () => {
  it('strips code fences and validates generated lesson payloads', () => {
    const raw = extractJsonObject(`\`\`\`json
    {
      "hook": "Why Stokes matters",
      "intuition": "Connects loop curl to boundary flux.",
      "quickCheck": [{"q": "What is curl?", "options": ["Rotation", "Area"], "answer": 99, "why": "Rotation density."}],
      "translator": [{"symbol": "\\\\nabla \\\\times F", "plain": "Swirl of F", "why": "Measures circulation"}],
      "codeMatch": {
        "library": "NumPy",
        "equation": "\\\\oint F \\\\cdot dr",
        "code": "res = np.sum(F * dr)",
        "parts": [
          {"latex": "F\\\\cdot dr", "code": "F * dr", "why": "Element dot"},
          {"latex": "bad", "code": "NOT_IN_CODE", "why": "Should be filtered"}
        ]
      }
    }
    \`\`\``);
    expect(raw).not.toBeNull();
    const res = sanitizeLessonPayload(raw!, 'line-integrals', "Stokes' Theorem", WIDGET_FOR['line-integrals']);
    expect(res.lesson.quickCheck[0].answer).toBe(1); // clamped to valid range
    expect(res.lesson.codeMatch.parts).toHaveLength(1); // unmatched token dropped
    expect(slugifyTopic("Green's Theorem 2D")).toBe('custom-green-s-theorem-2d');
  });
});

describe('Interactive UI components', () => {
  it('updates CodeMatch active explanation when clicking a math chip', () => {
    const lesson = CURATED_LESSONS['dot-product'];
    render(<CodeMatchBlock codeMatch={lesson.codeMatch} />);
    const matches = screen.getAllByRole('button', { name: /np\.linalg\.norm\(a\)/ });
    expect(matches.length).toBe(2); // math chip + highlighted code token
    fireEvent.click(matches[1]);
    expect(screen.getByText(/length of "king"/)).toBeInTheDocument();
  });

  it('renders ConceptWorkspace with Quick Check feedback and 4-5 step practice', () => {
    render(<ConceptWorkspace conceptId="dot-product" />);
    expect(screen.getByText('Dot Product, Norms & Angles')).toBeInTheDocument();

    // Answer Q1 correctly ('11')
    fireEvent.click(screen.getByRole('button', { name: '11' }));
    expect(screen.getByText(/answer is one number, not a vector/)).toBeInTheDocument();

    // Reveal practice steps
    fireEvent.click(screen.getByRole('button', { name: /Show 5-Step Breakdown/ }));
    expect(screen.getByText(/Step 1: Dot products with cat/)).toBeInTheDocument();
  });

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
});
