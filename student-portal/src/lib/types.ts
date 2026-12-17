export type ExplanationMode = 'intuition' | 'balanced' | 'exam';

export type LearnerPersona =
  | 'intuition_first'
  | 'builder'
  | 'exam_sprint'
  | 'pre_class';

export type SymbolComfort = 'anxious' | 'comfortable' | 'proof_ready';

export type SelfLevel = 'beginner' | 'intermediate' | 'expert';

export type AcademicYear = 1 | 2 | 3 | 4;

export type MathDomain =
  | 'Linear Algebra'
  | 'Multivariable Calculus'
  | 'Probability & Info Theory'
  | 'Optimization'
  | 'ML & Deep Learning';

export type MasteryStatus = 'refresh' | 'getting_clear' | 'solid';

export type VizType =
  | 'gd'
  | 'dot'
  | 'activation'
  | 'backprop'
  | 'softmax'
  | 'attention'
  | 'pca';

export interface CoreConcept {
  title: string;
  desc: string;
}

export interface SymbolMeaning {
  symbol: string;
  name: string;
  layman: string;
}

export interface ConceptResource {
  type: 'Book' | 'Video';
  source: string;
  ref: string;
  focus: string;
  url: string;
  needsReview?: boolean;
}

export interface QuizQuestion {
  q: string;
  opts: string[];
  ans: number;
  rootId: string;
  explain: string;
  probableAssumption?: string;
}

export interface PracticeDrill {
  prompt: string;
  hints: [string, string, string];
  answer: string;
}

export interface Concept {
  id: string;
  sem: number;
  col: number;
  course: string;
  domain: MathDomain;
  category: 'Core Math' | 'AI & ML';
  title: string;
  summary: string;
  prereqs: string[];
  vizType: VizType;
  supports3D?: boolean;
  requiresNumPyXRay?: boolean;
  coreConcepts: CoreConcept[];
  mathFormula: string;
  mathLatex: string;
  mlFormula: string;
  mlLatex: string;
  symbols?: SymbolMeaning[];
  explanations: Record<ExplanationMode, string>;
  code: string;
  codeNotes: string;
  practice?: PracticeDrill;
  resources: ConceptResource[];
  quiz?: QuizQuestion[];
}

export interface WeakPrerequisiteItem {
  rootId: string;
  conceptId: string;
  sourceQuiz: string;
  createdAt: string;
}

export interface MistakeRecord {
  id: string;
  conceptId: string;
  rootId: string;
  question: string;
  chosenOption: string;
  correctOption: string;
  thinkingError: string;
  probableAssumption: string;
  createdAt: string;
}

export interface CaliberAttempt {
  conceptId: string;
  selfLevel: SelfLevel | 'skipped';
  score: number;
  total: number;
  tierLabel: string;
  completedAt: string;
}

export interface ConceptNote {
  conceptId: string;
  body: string;
  updatedAt: string;
}

export interface UserPreferences {
  displayName: string;
  year: AcademicYear;
  semester: number;
  mode: ExplanationMode;
  persona: LearnerPersona;
  symbolComfort: SymbolComfort;
  lastConceptId?: string | null;
  passwordSet?: boolean;
  setupDone: boolean;
}

export interface PortalStatus {
  supabaseConfigured: boolean;
  aiConfigured: boolean;
  googleOAuthEnabled: boolean;
  contactUrl: string | null;
}

export interface AuthSessionUser {
  id: string;
  email: string;
  displayName: string;
  isOAuth?: boolean;
}
