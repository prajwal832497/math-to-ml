import type {
  CaliberAttempt,
  ConceptNote,
  MasteryStatus,
  MistakeRecord,
  UserPreferences,
  WeakPrerequisiteItem,
} from '@/lib/types';

export interface LocalWorkspaceState {
  preferences: UserPreferences;
  progress: Record<string, MasteryStatus>;
  weakQueue: WeakPrerequisiteItem[];
  mistakes: MistakeRecord[];
  caliberAttempts: Record<string, CaliberAttempt>;
  notes: Record<string, ConceptNote>;
}

const LOCAL_STORAGE_KEY = 'mathtoml:workspace:v2';
const CHANGE_EVENT = 'mathtoml:workspace-changed';

export const DEFAULT_WORKSPACE_STATE: LocalWorkspaceState = {
  preferences: {
    displayName: '',
    year: 3,
    semester: 5,
    mode: 'balanced',
    persona: 'intuition_first',
    symbolComfort: 'comfortable',
    lastConceptId: null,
    passwordSet: false,
    setupDone: false,
  },
  progress: {},
  weakQueue: [],
  mistakes: [],
  caliberAttempts: {},
  notes: {},
};

let cachedRaw: string | null = null;
let cachedParsed: LocalWorkspaceState = DEFAULT_WORKSPACE_STATE;

function emitChange() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(CHANGE_EVENT));
  }
}

export function subscribeWorkspaceStore(callback: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handler = () => callback();
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener('storage', handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener('storage', handler);
  };
}

export function getWorkspaceSnapshot(): LocalWorkspaceState {
  if (typeof window === 'undefined') return DEFAULT_WORKSPACE_STATE;
  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = DEFAULT_WORKSPACE_STATE;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceState>;
    cachedParsed = {
      preferences: {
        ...DEFAULT_WORKSPACE_STATE.preferences,
        ...(parsed.preferences ?? {}),
      },
      progress: parsed.progress ?? {},
      weakQueue: Array.isArray(parsed.weakQueue) ? parsed.weakQueue : [],
      mistakes: Array.isArray(parsed.mistakes) ? parsed.mistakes : [],
      caliberAttempts: parsed.caliberAttempts ?? {},
      notes: parsed.notes ?? {},
    };
    return cachedParsed;
  } catch {
    return DEFAULT_WORKSPACE_STATE;
  }
}

function writeWorkspaceState(next: LocalWorkspaceState) {
  if (typeof window === 'undefined') return;
  try {
    const serialized = JSON.stringify(next);
    window.localStorage.setItem(LOCAL_STORAGE_KEY, serialized);
    cachedRaw = serialized;
    cachedParsed = next;
    emitChange();
  } catch {
    // Ignore storage quota errors
  }
}

export function saveLocalPreferences(partial: Partial<UserPreferences>) {
  const cur = getWorkspaceSnapshot();
  writeWorkspaceState({
    ...cur,
    preferences: { ...cur.preferences, ...partial },
  });
}

export function setLocalProgress(conceptId: string, status: MasteryStatus) {
  const cur = getWorkspaceSnapshot();
  const nextWeak =
    status === 'solid'
      ? cur.weakQueue.filter((w) => w.rootId !== conceptId)
      : cur.weakQueue;
  writeWorkspaceState({
    ...cur,
    progress: { ...cur.progress, [conceptId]: status },
    weakQueue: nextWeak,
  });
}

export function addLocalWeakPrerequisite(
  conceptId: string,
  rootId: string,
  sourceQuiz = 'Caliber Check'
) {
  const cur = getWorkspaceSnapshot();
  const exists = cur.weakQueue.some((w) => w.rootId === rootId && w.conceptId === conceptId);
  const nextWeak = exists
    ? cur.weakQueue
    : [
        ...cur.weakQueue,
        {
          conceptId,
          rootId,
          sourceQuiz,
          createdAt: new Date().toISOString(),
        },
      ];
  const nextProgress = cur.progress[rootId]
    ? cur.progress
    : { ...cur.progress, [rootId]: 'refresh' as MasteryStatus };
  writeWorkspaceState({
    ...cur,
    weakQueue: nextWeak,
    progress: nextProgress,
  });
}

export function removeLocalWeakPrerequisite(rootId: string) {
  const cur = getWorkspaceSnapshot();
  writeWorkspaceState({
    ...cur,
    weakQueue: cur.weakQueue.filter((w) => w.rootId !== rootId),
  });
}

export function addLocalMistake(mistake: Omit<MistakeRecord, 'id' | 'createdAt'>) {
  const cur = getWorkspaceSnapshot();
  const exists = cur.mistakes.some(
    (m) => m.conceptId === mistake.conceptId && m.question === mistake.question
  );
  if (exists) return;
  writeWorkspaceState({
    ...cur,
    mistakes: [
      {
        ...mistake,
        id: `${mistake.conceptId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      },
      ...cur.mistakes,
    ],
  });
}

export function resolveLocalMistake(id: string) {
  const cur = getWorkspaceSnapshot();
  writeWorkspaceState({
    ...cur,
    mistakes: cur.mistakes.filter((m) => m.id !== id),
  });
}

export function saveLocalCaliberAttempt(attempt: CaliberAttempt) {
  const cur = getWorkspaceSnapshot();
  writeWorkspaceState({
    ...cur,
    caliberAttempts: {
      ...cur.caliberAttempts,
      [attempt.conceptId]: attempt,
    },
  });
}

export function saveLocalNote(conceptId: string, body: string) {
  const cur = getWorkspaceSnapshot();
  const trimmed = body.trim();
  const nextNotes = { ...cur.notes };
  if (trimmed) {
    nextNotes[conceptId] = {
      conceptId,
      body: trimmed,
      updatedAt: new Date().toISOString(),
    };
  } else {
    delete nextNotes[conceptId];
  }
  writeWorkspaceState({
    ...cur,
    notes: nextNotes,
  });
}

export function resetLocalData() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
    cachedRaw = null;
    cachedParsed = DEFAULT_WORKSPACE_STATE;
    emitChange();
  } catch {
    // ignore
  }
}
