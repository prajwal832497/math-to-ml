'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { getQuizForTopic, TOPIC_NODES } from '@/data/curriculum';
import { authenticateStudent, StudentCredentials } from '@/data/auth';
import {
  ActiveStage,
  CapabilityProfile,
  DiagnosticResultRecord,
  LostSignalEvent,
  MasteryResult,
  MasteryStatus,
  PortalState,
  StudentSession,
  TopicId,
  TopicNode,
} from '@/types/portal';

const STORAGE_KEY = 'math_to_ml_portal_v2';
const GROQ_KEY_STORAGE_KEY = 'math_to_ml_groq_key';
const STORAGE_EVENT = 'math_to_ml_storage_sync';
const GROQ_KEY_EVENT = 'math_to_ml_groq_key_sync';

const FOUNDATION_NODES = TOPIC_NODES.filter((n) => n.kind === 'math-foundation');

const INITIAL_NODE_MASTERY: Record<string, MasteryStatus> = Object.fromEntries(
  TOPIC_NODES.map((node) => [node.id, 'unchecked' as MasteryStatus])
);

const VALID_STAGES = new Set<ActiveStage>(['topics', 'quiz1', 'studio', 'quiz2']);
const VALID_VIEWS = new Set<PortalState['activeView']>(['dashboard', 'studio']);
const VALID_TOPIC_IDS = new Set<string>(TOPIC_NODES.map((n) => n.id));
const VALID_MASTERY_STATUSES = new Set<MasteryStatus>(['unchecked', 'needs-refresh', 'solid']);
const noopSubscribe = () => () => {};

const INITIAL_STATE: PortalState = {
  session: null,
  activeStage: 'topics',
  activeView: 'dashboard',
  selectedTopicId: 'gradient-descent',
  nodeMastery: INITIAL_NODE_MASTERY,
  capabilityProfiles: {},
  masteryResults: {},
  quiz1Deadlines: {},
  completedDiagnostics: [],
  diagnosticHistory: {},
  lostSignals: [],
  sidebarCollapsed: false,
};

let cachedRaw: string | null | undefined;
let cachedParsedState: PortalState = INITIAL_STATE;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeSession(value: unknown): StudentSession | null {
  if (!isPlainObject(value)) return null;
  if (
    typeof value.studentId === 'string' &&
    typeof value.name === 'string' &&
    typeof value.email === 'string' &&
    typeof value.loggedInAt === 'string'
  ) {
    return {
      studentId: value.studentId,
      name: value.name,
      email: value.email,
      loggedInAt: value.loggedInAt,
    };
  }
  return null;
}

function sanitizePlainRecord<T>(value: unknown): Record<string, T> {
  if (!isPlainObject(value)) return {};
  const result: Record<string, T> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (isPlainObject(entry)) {
      result[key] = entry as T;
    }
  }
  return result;
}

function readPortalSnapshot(): PortalState {
  if (typeof window === 'undefined') return INITIAL_STATE;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsedState;
    if (!raw) {
      cachedRaw = raw;
      cachedParsedState = INITIAL_STATE;
      return cachedParsedState;
    }

    const parsed: unknown = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      throw new Error('Invalid portal state');
    }

    const activeStage: ActiveStage =
      typeof parsed.activeStage === 'string' && VALID_STAGES.has(parsed.activeStage as ActiveStage)
        ? (parsed.activeStage as ActiveStage)
        : 'topics';
    const activeView: PortalState['activeView'] =
      typeof parsed.activeView === 'string' &&
      VALID_VIEWS.has(parsed.activeView as PortalState['activeView'])
        ? (parsed.activeView as PortalState['activeView'])
        : activeStage === 'studio' || activeStage === 'quiz2'
        ? 'studio'
        : 'dashboard';
    const selectedTopicId: TopicId =
      typeof parsed.selectedTopicId === 'string' && VALID_TOPIC_IDS.has(parsed.selectedTopicId)
        ? (parsed.selectedTopicId as TopicId)
        : 'gradient-descent';

    const nodeMastery: Record<string, MasteryStatus> = { ...INITIAL_NODE_MASTERY };
    if (isPlainObject(parsed.nodeMastery)) {
      for (const [key, val] of Object.entries(parsed.nodeMastery)) {
        if (
          VALID_TOPIC_IDS.has(key) &&
          typeof val === 'string' &&
          VALID_MASTERY_STATUSES.has(val as MasteryStatus)
        ) {
          nodeMastery[key] = val as MasteryStatus;
        }
      }
    }

    const quiz1Deadlines: Record<string, number> = {};
    if (isPlainObject(parsed.quiz1Deadlines)) {
      for (const [key, val] of Object.entries(parsed.quiz1Deadlines)) {
        if (typeof val === 'number' && Number.isFinite(val)) {
          quiz1Deadlines[key] = val;
        }
      }
    }

    const nextState: PortalState = {
      session: sanitizeSession(parsed.session),
      activeStage,
      activeView,
      selectedTopicId,
      nodeMastery,
      capabilityProfiles: sanitizePlainRecord<CapabilityProfile>(parsed.capabilityProfiles),
      masteryResults: sanitizePlainRecord<MasteryResult>(parsed.masteryResults),
      quiz1Deadlines,
      completedDiagnostics: Array.isArray(parsed.completedDiagnostics)
        ? parsed.completedDiagnostics.filter((item): item is string => typeof item === 'string')
        : [],
      diagnosticHistory: sanitizePlainRecord<DiagnosticResultRecord>(parsed.diagnosticHistory),
      lostSignals: Array.isArray(parsed.lostSignals)
        ? parsed.lostSignals.filter((item): item is LostSignalEvent => isPlainObject(item))
        : [],
      sidebarCollapsed: parsed.sidebarCollapsed === true,
    };

    cachedRaw = raw;
    cachedParsedState = nextState;
    return cachedParsedState;
  } catch {
    cachedRaw = raw;
    cachedParsedState = INITIAL_STATE;
    return cachedParsedState;
  }
}

function writePortalState(next: PortalState) {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(next);
    cachedRaw = serialized;
    cachedParsedState = next;
    window.localStorage.setItem(STORAGE_KEY, serialized);
    window.dispatchEvent(new Event(STORAGE_EVENT));
  } catch {
    // Ignore storage quota errors in sandboxed tabs
  }
}

function subscribePortalStore(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  window.addEventListener('storage', onChange);
  window.addEventListener(STORAGE_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(STORAGE_EVENT, onChange);
  };
}

function readGroqKeySnapshot(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(GROQ_KEY_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function subscribeGroqKey(listener: () => void) {
  if (typeof window === 'undefined') return () => {};
  const onChange = () => listener();
  window.addEventListener('storage', onChange);
  window.addEventListener(GROQ_KEY_EVENT, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(GROQ_KEY_EVENT, onChange);
  };
}

interface PortalContextValue {
  state: PortalState;
  hydrated: boolean;
  groqApiKey: string;
  login: (
    email: string,
    password: string
  ) => { ok: true; student: Omit<StudentCredentials, 'password'> } | { ok: false; error: string };
  logout: () => void;
  selectTopic: (topicId: TopicId, stage?: ActiveStage) => void;
  setActiveStage: (stage: ActiveStage) => void;
  startQuiz1Timer: (topicId: TopicId, durationSeconds?: number) => number;
  clearQuiz1Timer: (topicId: TopicId) => void;
  setCapabilityProfile: (profile: CapabilityProfile) => void;
  setMasteryResult: (result: MasteryResult) => void;
  setGroqApiKey: (key: string) => void;
  resetProgress: () => void;
  resetDemoState: () => void;
  // Compatibility fields & actions for M2-M4 migration
  diagnosticModalTopicId: string | null;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  setActiveView: (view: PortalState['activeView']) => void;
  openTopicStudio: (topicId: string) => void;
  openDiagnostic: (topicId: string) => void;
  closeDiagnostic: () => void;
  submitDiagnostic: (topicId: string, selectedAnswers: number[]) => DiagnosticResultRecord;
  markNodeSolid: (nodeId: string) => void;
  logLostSignal: (topicId: string, stepId: string, symbol: string) => void;
  toggleSidebar: () => void;
  readinessScore: number;
  activeGapNodes: TopicNode[];
  recommendedTopic: TopicNode;
}

const PortalContext = createContext<PortalContextValue | null>(null);

function computeReadiness(mastery: Record<string, MasteryStatus>): number {
  const solidCount = FOUNDATION_NODES.filter((n) => mastery[n.id] === 'solid').length;
  return Math.round((solidCount / FOUNDATION_NODES.length) * 100);
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const state = useSyncExternalStore(
    subscribePortalStore,
    readPortalSnapshot,
    () => INITIAL_STATE
  );
  const groqApiKey = useSyncExternalStore(
    subscribeGroqKey,
    readGroqKeySnapshot,
    () => ''
  );
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  const [diagnosticModalTopicId, setDiagnosticModalTopicId] = useState<string | null>(null);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const updatePortalState = useCallback((updater: (prev: PortalState) => PortalState) => {
    const current = readPortalSnapshot();
    const next = updater(current);
    writePortalState(next);
  }, []);

  // Global Cmd+K / Ctrl+K listener
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const login = useCallback(
    (email: string, password: string) => {
      const result = authenticateStudent(email, password);
      if (!result.ok) {
        return result;
      }
      updatePortalState((prev) => ({
        ...prev,
        session: {
          ...result.student,
          loggedInAt: new Date().toISOString(),
        },
        activeStage: 'topics',
        activeView: 'dashboard',
      }));
      return result;
    },
    [updatePortalState]
  );

  const logout = useCallback(() => {
    updatePortalState((prev) => ({
      ...prev,
      session: null,
      activeStage: 'topics',
      activeView: 'dashboard',
    }));
  }, [updatePortalState]);

  const selectTopic = useCallback(
    (topicId: TopicId, stage: ActiveStage = 'quiz1') => {
      updatePortalState((prev) => ({
        ...prev,
        selectedTopicId: topicId,
        activeStage: stage,
        activeView: stage === 'studio' || stage === 'quiz2' ? 'studio' : 'dashboard',
      }));
    },
    [updatePortalState]
  );

  const setActiveStage = useCallback(
    (stage: ActiveStage) => {
      updatePortalState((prev) => ({
        ...prev,
        activeStage: stage,
        activeView: stage === 'studio' || stage === 'quiz2' ? 'studio' : 'dashboard',
      }));
    },
    [updatePortalState]
  );

  const startQuiz1Timer = useCallback(
    (topicId: TopicId, durationSeconds = 600): number => {
      const current = readPortalSnapshot();
      const existing = current.quiz1Deadlines[topicId];
      const now = Date.now();
      if (typeof existing === 'number' && existing > now) {
        return existing;
      }
      const deadline = now + durationSeconds * 1000;
      writePortalState({
        ...current,
        quiz1Deadlines: {
          ...current.quiz1Deadlines,
          [topicId]: deadline,
        },
      });
      return deadline;
    },
    []
  );

  const clearQuiz1Timer = useCallback(
    (topicId: TopicId) => {
      updatePortalState((prev) => {
        if (!(topicId in prev.quiz1Deadlines)) return prev;
        const nextDeadlines = { ...prev.quiz1Deadlines };
        delete nextDeadlines[topicId];
        return {
          ...prev,
          quiz1Deadlines: nextDeadlines,
        };
      });
    },
    [updatePortalState]
  );

  const setCapabilityProfile = useCallback(
    (profile: CapabilityProfile) => {
      updatePortalState((prev) => {
        const nextDeadlines = { ...prev.quiz1Deadlines };
        delete nextDeadlines[profile.topicId];
        const masteredAlready =
          prev.nodeMastery[profile.topicId] === 'solid' ||
          prev.masteryResults[profile.topicId]?.passed === true;
        const nextStatus: MasteryStatus = masteredAlready
          ? 'solid'
          : profile.level === 'Advanced'
          ? prev.nodeMastery[profile.topicId] === 'needs-refresh'
            ? 'needs-refresh'
            : 'unchecked'
          : 'needs-refresh';

        return {
          ...prev,
          capabilityProfiles: {
            ...prev.capabilityProfiles,
            [profile.topicId]: profile,
          },
          quiz1Deadlines: nextDeadlines,
          nodeMastery: {
            ...prev.nodeMastery,
            [profile.topicId]: nextStatus,
          },
        };
      });
    },
    [updatePortalState]
  );

  const setMasteryResult = useCallback(
    (result: MasteryResult) => {
      updatePortalState((prev) => ({
        ...prev,
        masteryResults: {
          ...prev.masteryResults,
          [result.topicId]: result,
        },
        nodeMastery: {
          ...prev.nodeMastery,
          [result.topicId]: result.passed ? 'solid' : 'needs-refresh',
        },
      }));
    },
    [updatePortalState]
  );

  const setGroqApiKey = useCallback((key: string) => {
    if (typeof window === 'undefined') return;
    try {
      const trimmed = key.trim();
      if (trimmed) {
        window.sessionStorage.setItem(GROQ_KEY_STORAGE_KEY, trimmed);
      } else {
        window.sessionStorage.removeItem(GROQ_KEY_STORAGE_KEY);
      }
      window.dispatchEvent(new Event(GROQ_KEY_EVENT));
    } catch {
      // Ignore storage errors in sandboxed tabs
    }
  }, []);

  const resetProgress = useCallback(() => {
    updatePortalState((prev) => ({
      ...INITIAL_STATE,
      session: prev.session,
      sidebarCollapsed: prev.sidebarCollapsed,
    }));
  }, [updatePortalState]);

  const setActiveView = useCallback(
    (view: PortalState['activeView']) => {
      updatePortalState((prev) => ({
        ...prev,
        activeView: view,
        activeStage: view === 'studio' ? 'studio' : 'topics',
      }));
    },
    [updatePortalState]
  );

  const openTopicStudio = useCallback(
    (topicId: string) => {
      const safeId: TopicId = VALID_TOPIC_IDS.has(topicId)
        ? (topicId as TopicId)
        : 'gradient-descent';
      updatePortalState((prev) => ({
        ...prev,
        activeView: 'studio',
        activeStage: 'studio',
        selectedTopicId: safeId,
      }));
    },
    [updatePortalState]
  );

  const openDiagnostic = useCallback((topicId: string) => {
    setDiagnosticModalTopicId(topicId);
  }, []);

  const closeDiagnostic = useCallback(() => {
    setDiagnosticModalTopicId(null);
  }, []);

  const submitDiagnostic = useCallback(
    (topicId: string, selectedAnswers: number[]): DiagnosticResultRecord => {
      const quiz = getQuizForTopic(topicId);
      const missedNodeIds: string[] = [];
      let score = 0;

      if (quiz) {
        quiz.questions.forEach((q, idx) => {
          if (selectedAnswers[idx] === q.correctIndex) {
            score += 1;
          } else {
            missedNodeIds.push(q.prerequisiteNodeId);
          }
        });
      }

      const record: DiagnosticResultRecord = {
        score,
        missedNodeIds,
        timestamp: new Date().toISOString(),
      };

      updatePortalState((prev) => {
        const nextMastery = { ...prev.nodeMastery };
        if (quiz) {
          quiz.questions.forEach((q, idx) => {
            nextMastery[q.prerequisiteNodeId] =
              selectedAnswers[idx] === q.correctIndex ? 'solid' : 'needs-refresh';
          });
        }
        nextMastery[topicId] = missedNodeIds.length === 0 ? 'solid' : 'needs-refresh';
        const alreadyDone = prev.completedDiagnostics.includes(topicId);

        return {
          ...prev,
          nodeMastery: nextMastery,
          completedDiagnostics: alreadyDone
            ? prev.completedDiagnostics
            : [...prev.completedDiagnostics, topicId],
          diagnosticHistory: {
            ...prev.diagnosticHistory,
            [topicId]: record,
          },
        };
      });

      return record;
    },
    [updatePortalState]
  );

  const markNodeSolid = useCallback(
    (nodeId: string) => {
      updatePortalState((prev) => {
        const nextMastery: Record<string, MasteryStatus> = {
          ...prev.nodeMastery,
          [nodeId]: 'solid',
        };
        TOPIC_NODES.filter((t) => t.kind === 'ml-target').forEach((mlNode) => {
          if (
            mlNode.prerequisites.every((p) => nextMastery[p] === 'solid') &&
            prev.completedDiagnostics.includes(mlNode.id)
          ) {
            nextMastery[mlNode.id] = 'solid';
          }
        });
        return {
          ...prev,
          nodeMastery: nextMastery,
        };
      });
    },
    [updatePortalState]
  );

  const logLostSignal = useCallback(
    (topicId: string, stepId: string, symbol: string) => {
      updatePortalState((prev) => ({
        ...prev,
        lostSignals: [
          ...prev.lostSignals,
          {
            id: `sig-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            topicId,
            stepId,
            symbol,
            timestamp: new Date().toISOString(),
          },
        ],
      }));
    },
    [updatePortalState]
  );

  const toggleSidebar = useCallback(() => {
    updatePortalState((prev) => ({ ...prev, sidebarCollapsed: !prev.sidebarCollapsed }));
  }, [updatePortalState]);

  const resetDemoState = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        cachedRaw = null;
        cachedParsedState = INITIAL_STATE;
        window.localStorage.removeItem(STORAGE_KEY);
        window.dispatchEvent(new Event(STORAGE_EVENT));
        window.sessionStorage.removeItem(GROQ_KEY_STORAGE_KEY);
        window.dispatchEvent(new Event(GROQ_KEY_EVENT));
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const readinessScore = useMemo(() => computeReadiness(state.nodeMastery), [state.nodeMastery]);

  const activeGapNodes = useMemo(
    () => FOUNDATION_NODES.filter((node) => state.nodeMastery[node.id] === 'needs-refresh'),
    [state.nodeMastery]
  );

  const recommendedTopic = useMemo(() => {
    const mlTargets = TOPIC_NODES.filter((n) => n.kind === 'ml-target');
    const uncheckedFull = mlTargets.find(
      (t) => t.depth === 'full' && !state.completedDiagnostics.includes(t.id)
    );
    if (uncheckedFull) return uncheckedFull;
    const withGap = mlTargets.find((t) =>
      t.prerequisites.some((p) => state.nodeMastery[p] === 'needs-refresh')
    );
    return withGap ?? mlTargets[0];
  }, [state.completedDiagnostics, state.nodeMastery]);

  const value: PortalContextValue = {
    state,
    hydrated,
    groqApiKey,
    login,
    logout,
    selectTopic,
    setActiveStage,
    startQuiz1Timer,
    clearQuiz1Timer,
    setCapabilityProfile,
    setMasteryResult,
    setGroqApiKey,
    resetProgress,
    resetDemoState,
    diagnosticModalTopicId,
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveView,
    openTopicStudio,
    openDiagnostic,
    closeDiagnostic,
    submitDiagnostic,
    markNodeSolid,
    logLostSignal,
    toggleSidebar,
    readinessScore,
    activeGapNodes,
    recommendedTopic,
  };

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortal must be used inside PortalProvider');
  return ctx;
}
