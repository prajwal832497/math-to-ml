export type NodeKind = 'ml-target' | 'math-foundation';
export type TopicDepth = 'full' | 'preview';
export type MasteryStatus = 'unchecked' | 'needs-refresh' | 'solid';
export type XRayAccentHex = '#2563EB' | '#059669' | '#D97706' | '#DB2777';

export type TopicId =
  | 'partial-derivatives'
  | 'chain-rule'
  | 'matrix-mult-transpose'
  | 'dot-product-projections'
  | 'variance-covariance'
  | 'eigen-basics'
  | 'log-probability'
  | 'gradient-descent'
  | 'eigenvalues-pca'
  | 'softmax-cross-entropy';

export interface StudentSession {
  studentId: string;
  name: string;
  email: string;
  loggedInAt: string;
}

export type ActiveStage = 'topics' | 'quiz1' | 'studio' | 'quiz2';
export type TutorMode = 'lesson' | 'qa' | 'explain-back';
export type CapabilityLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface CapabilityProfile {
  topicId: TopicId;
  score: number;
  total: number;
  percentage: number;
  level: CapabilityLevel;
  weakConcepts: string[];
  strongConcepts: string[];
  timeSpentSeconds: number;
  submittedVia: 'manual' | 'timeout';
  completedAt: string;
}

export interface MasteryResult {
  topicId: TopicId;
  score: number;
  total: number;
  percentage: number;
  passed: boolean;
  verdict: 'Mastered' | 'Needs Review';
  deltaVsQuiz1: number | null;
  weakConcepts: string[];
  questionResults: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
  completedAt: string;
}

export interface QuizQuestion {
  id: string;
  topicId: TopicId;
  conceptTag: string;
  prerequisiteNodeId?: TopicId;
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface MathSymbolGlossary {
  id: string;
  latex: string;
  plainEnglish: string;
  sem1Equivalent: string;
  meaningInCode: string;
}

export interface ExpandableAlgebraStep {
  id: string;
  label: string;
  collapsedLatex: string;
  expandedStepsLatex: string[];
  explanation: string;
}

export interface LearningLadder {
  simpleRule: {
    title: string;
    latex: string;
    summary: string;
  };
  numericalExample: {
    title: string;
    input: string;
    calculationLatex: string;
    output: string;
  };
  visualIntuition: {
    title: string;
    caption: string;
    takeaway: string;
  };
  realWorldAI: {
    title: string;
    domain: string;
    summary: string;
  };
}

export interface VideoHelperCard {
  id: string;
  title: string;
  creator: string;
  duration: string;
  url: string;
  timestamps: Array<{ time: string; label: string }>;
}

export interface AudioRecapScript {
  id: string;
  title: string;
  durationLabel: string;
  audioUrl?: string;
  segments: Array<{
    id: string;
    text: string;
    visualCue: string;
  }>;
}

export interface MathCodePair {
  tokenId: string;
  label: string;
  katexFragment: string;
  pythonLines: number[];
  pytorchLines?: number[];
  accentHex: XRayAccentHex;
  plainEnglish: string;
  sem1Bridge: string;
}

export interface DiagnosticQuestion {
  id: string;
  prerequisiteNodeId: string;
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  remediationSummary: string;
}

export interface DiagnosticQuiz {
  id: string;
  topicId: string;
  estimatedMinutes: number;
  questions: [DiagnosticQuestion, DiagnosticQuestion, DiagnosticQuestion];
}

export interface VivaCard {
  id: string;
  question: string;
  trapAnswer: string;
  intuitionAnswer: string;
}

export interface RecheckQuestion {
  prompt: string;
  latexPrompt?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface FormulaPipelineStep {
  stepNumber: number;
  title: string;
  latex: string;
  plainEnglish: string;
  linkedTokenId?: string;
}

export interface ExplainBackGuide {
  prompt: string;
  checkpoints: Array<{
    id: string;
    label: string;
    keywords: string[];
  }>;
}

export interface CodeOperatorHelp {
  token: string;
  signature: string;
  mathRule: string;
  latexRule: string;
  shapeFlow: string;
}

export interface TopicNode {
  id: TopicId;
  title: string;
  shortTitle: string;
  kind: NodeKind;
  depth: TopicDepth;
  semesterTag: string;
  prerequisites: TopicId[];
  position: { x: number; y: number };
  summary: string;
  mathSymbols: MathSymbolGlossary[];
  expandableSteps: ExpandableAlgebraStep[];
  pipelineSteps: FormulaPipelineStep[];
  explainBack: ExplainBackGuide;
  ladder: LearningLadder;
  audioRecap: AudioRecapScript;
  videoCards: VideoHelperCard[];
  mathCodePairs: MathCodePair[];
  numpyCode: string[];
  pytorchCode?: string[];
  vivaCards: VivaCard[];
  recheckQuestion?: RecheckQuestion;
}

export interface FacultyMappingRow {
  id: string;
  topicId: string;
  category: 'Linear Algebra' | 'Calculus' | 'Optimization' | 'Probability';
  sem1Term: string;
  sem1Latex: string;
  mlTerm: string;
  mlLatex: string;
  plainBridge: string;
  classroomExample: string;
}

export interface RealLifeHookDemo {
  id: string;
  topicId: string;
  title: string;
  domain: string;
  hookMinutes: string;
  question: string;
  takeaway: string;
}

export interface LostSignalEvent {
  id: string;
  topicId: string;
  stepId: string;
  symbol: string;
  timestamp: string;
}

export interface DiagnosticResultRecord {
  score: number;
  missedNodeIds: string[];
  timestamp: string;
}

export interface PortalState {
  session: StudentSession | null;
  activeStage: ActiveStage;
  activeView: 'dashboard' | 'studio';
  selectedTopicId: TopicId;
  nodeMastery: Record<string, MasteryStatus>;
  capabilityProfiles: Record<string, CapabilityProfile>;
  masteryResults: Record<string, MasteryResult>;
  quiz1Deadlines: Record<string, number>;
  completedDiagnostics: string[];
  diagnosticHistory: Record<string, DiagnosticResultRecord>;
  lostSignals: LostSignalEvent[];
  sidebarCollapsed: boolean;
}
