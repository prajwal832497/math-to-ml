// Core data shapes for the Math → AI/ML bridge (Schema v2).

export type ConceptKind = 'math' | 'ai';

export type GroundingTier = 'mml-direct' | 'goodfellow-fallback' | 'outside-mml-dl';

export interface BookRef {
  book: 'MML' | 'DL' | 'Strang' | 'Ross' | 'Other';
  /** Chapter / section, e.g. "§5.2 Partial Differentiation and Gradients" */
  ref: string;
}

export interface VideoRef {
  title: string;
  channel: string;
  url: string;
}

export interface Course {
  code: string;
  name: string;
  semester: number; // 1..8
  kind: ConceptKind;
}

export interface Concept {
  id: string;
  title: string;
  kind: ConceptKind;
  semester: number; // where the student first meets it (1..8)
  course: string; // course code, see COURSES
  /** One plain-English line: what it is, no jargon. */
  plain: string;
  /** Ids of concepts this one is built on (edges: prereq → this). */
  prereqs: string[];
  aliases?: string[];
  books?: BookRef[];
  /** Explicit coverage classification relative to MML and Goodfellow DL. */
  groundingTier?: GroundingTier;
  videos?: VideoRef[];
}

/* ---------------- Core Concepts & Adaptive Repair Metadata ---------------- */

export interface CoreConcept {
  id: string; // unique within lesson, e.g. "dot-product-sum"
  title: string;
  oneLine: string; // quick scan summary
  plainEnglish: string; // core understanding before symbols
  keyEquation?: string; // optional raw LaTeX
  tinyExample: string; // concrete small-number walkthrough ($...$ allowed)
  bookRef?: BookRef; // verified section link
  prereqConceptId?: string; // earlier RVCE syllabus concept ID if directly depended on
}

export interface DistractorDiagnosis {
  misconceptionTag: string; // e.g. "elementwise-vs-scalar"
  whatWentWrong: string; // why this wrong choice happened
  plainFix: string; // short targeted repair in plain English
  prereqConceptId?: string; // valid CONCEPTS id to refresh inline if still stuck
  bookSectionHint?: string; // e.g. "MML §3.2.1 Dot Product"
}

export interface VerificationCheck {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface QuickCheckQ {
  q: string; // may contain $inline latex$
  options: string[];
  answer: number; // index into options
  why: string;
  /** Links this diagnostic question to one CoreConcept inside the lesson. */
  coreConceptId?: string;
  /** Per-wrong-option deterministic diagnoses keyed by option index (0..options.length-1). */
  diagnoses?: Record<number, DistractorDiagnosis>;
  /** Single follow-up check shown inside the adaptive repair card after a wrong answer. */
  followUpCheck?: VerificationCheck;
}

export interface TranslatorRow {
  symbol: string; // latex
  plain: string; // read it aloud
  why: string; // why AI needs it
}

export interface CheatSheet {
  formulas: { latex: string; label: string }[];
  keyIdeas: string[];
  pitfalls: string[];
}

export interface DemoStep {
  title: string;
  body: string; // may contain $inline latex$
  seconds: number;
}

export interface CodePart {
  latex: string; // one piece of the equation
  code: string; // the exact code fragment that computes it
  why: string; // why this match exists
}

export interface CodeMatch {
  library: string; // e.g. "NumPy", "PyTorch"
  equation: string; // full equation latex
  parts: CodePart[];
  code: string; // full code listing; parts[i].code must appear inside it
  hiddenWork: string; // what the shortcut tool does under the hood
}

export interface Practice {
  problem: string; // may contain $inline latex$
  answer: string;
  hint: string;
  steps: { title: string; body: string }[]; // 4–5 steps
}

export interface WhatIf {
  question: string; // "What if this math didn't exist?"
  failure: string; // what breaks in the long run
  /** Id of a bespoke interactive slider widget, if one exists. */
  widget?: WidgetId;
}

export type WidgetId =
  | 'cosine'
  | 'gradient-descent'
  | 'pca'
  | 'softmax'
  | 'gaussian'
  | 'vanishing-gradient'
  | 'bayes'
  | 'least-squares'
  | 'matrix-transform';

export const CURRENT_LESSON_SCHEMA_VERSION = 2;

export interface Lesson {
  conceptId: string;
  schemaVersion?: number;
  groundingTier?: GroundingTier;
  coreConcepts?: CoreConcept[];
  mathSubstrateRefs?: BookRef[];
  domainSourceRefs?: BookRef[];
  hook: string; // why should I care, 1–2 sentences
  intuition: string; // core idea in plain English, 3–5 sentences
  quickCheck: QuickCheckQ[];
  translator: TranslatorRow[];
  useCase: { title: string; story: string };
  whatIf: WhatIf;
  cheatSheet: CheatSheet;
  demo: DemoStep[];
  codeMatch: CodeMatch;
  practice: Practice;
  source: 'curated' | 'ai' | 'offline-guide';
}
