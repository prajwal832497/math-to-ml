'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  addLocalMistake,
  addLocalWeakPrerequisite,
  DEFAULT_WORKSPACE_STATE,
  getWorkspaceSnapshot,
  removeLocalWeakPrerequisite,
  resetLocalData,
  resolveLocalMistake,
  saveLocalCaliberAttempt,
  saveLocalNote,
  saveLocalPreferences,
  setLocalProgress,
  subscribeWorkspaceStore,
} from '@/lib/guestStorage';
import type {
  AcademicYear,
  AuthSessionUser,
  CaliberAttempt,
  ConceptNote,
  MasteryStatus,
  MistakeRecord,
  PortalStatus,
  UserPreferences,
  WeakPrerequisiteItem,
} from '@/lib/types';

interface PortalContextValue {
  user: AuthSessionUser | null;
  authLoading: boolean;
  status: PortalStatus;
  preferences: UserPreferences;
  progress: Record<string, MasteryStatus>;
  weakQueue: WeakPrerequisiteItem[];
  mistakes: MistakeRecord[];
  caliberAttempts: Record<string, CaliberAttempt>;
  notes: Record<string, ConceptNote>;
  preferencesOpen: boolean;
  setPreferencesOpen: (open: boolean) => void;
  specOpen: boolean;
  setSpecOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  updatePreferences: (partial: Partial<UserPreferences>) => Promise<void>;
  setConceptStatus: (conceptId: string, mastery: MasteryStatus) => Promise<void>;
  flagWeakPrerequisite: (
    conceptId: string,
    rootId: string,
    sourceQuiz?: string
  ) => Promise<void>;
  resolveWeakPrerequisite: (rootId: string) => Promise<void>;
  recordMistake: (mistake: Omit<MistakeRecord, 'id' | 'createdAt'>) => void;
  resolveMistake: (id: string) => void;
  saveCaliberAttempt: (attempt: CaliberAttempt) => void;
  saveConceptNote: (conceptId: string, body: string) => Promise<void>;
  deleteConceptNote: (conceptId: string) => Promise<void>;
  resetLocalWorkspace: () => void;
  signOut: () => Promise<void>;
}

const DEFAULT_STATUS: PortalStatus = {
  supabaseConfigured: false,
  aiConfigured: false,
  googleOAuthEnabled: false,
  contactUrl: null,
};

const PortalContext = createContext<PortalContextValue | null>(null);

function semToYear(sem: number): AcademicYear {
  if (sem <= 2) return 1;
  if (sem <= 4) return 2;
  if (sem <= 6) return 3;
  return 4;
}

export function PortalProvider({ children }: { children: React.ReactNode }) {
  const local = useSyncExternalStore(
    subscribeWorkspaceStore,
    getWorkspaceSnapshot,
    () => DEFAULT_WORKSPACE_STATE
  );

  const [status, setStatus] = useState<PortalStatus>(DEFAULT_STATUS);
  const [user, setUser] = useState<AuthSessionUser | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [dbPreferences, setDbPreferences] = useState<UserPreferences>(
    DEFAULT_WORKSPACE_STATE.preferences
  );
  const [dbProgress, setDbProgress] = useState<Record<string, MasteryStatus>>({});
  const [dbWeakQueue, setDbWeakQueue] = useState<WeakPrerequisiteItem[]>([]);
  const [dbNotes, setDbNotes] = useState<Record<string, ConceptNote>>({});

  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [specOpen, setSpecOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 2600);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const loadUserWorkspace = useCallback(async (userId: string) => {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const [profRes, progRes, weakRes, noteRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('display_name, semester, explanation_mode')
        .eq('id', userId)
        .maybeSingle(),
      supabase.from('concept_progress').select('concept_id, status').eq('user_id', userId),
      supabase
        .from('weak_prerequisites')
        .select('concept_id, root_id, source_quiz, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false }),
      supabase.from('concept_notes').select('concept_id, body, updated_at').eq('user_id', userId),
    ]);

    if (profRes.data) {
      const sem = Number(profRes.data.semester) || 5;
      setDbPreferences({
        displayName: profRes.data.display_name ?? '',
        year: semToYear(sem),
        semester: sem,
        mode:
          profRes.data.explanation_mode === 'intuition' ||
          profRes.data.explanation_mode === 'exam'
            ? profRes.data.explanation_mode
            : 'balanced',
        persona:
          profRes.data.explanation_mode === 'intuition'
            ? 'intuition_first'
            : profRes.data.explanation_mode === 'exam'
              ? 'exam_sprint'
              : 'builder',
        symbolComfort: 'comfortable',
        lastConceptId: getWorkspaceSnapshot().preferences.lastConceptId ?? null,
        passwordSet: true,
        setupDone: true,
      });
    } else {
      setDbPreferences({
        ...DEFAULT_WORKSPACE_STATE.preferences,
        setupDone: false,
      });
    }

    const nextProgress: Record<string, MasteryStatus> = {};
    for (const row of progRes.data ?? []) {
      if (
        row.status === 'refresh' ||
        row.status === 'getting_clear' ||
        row.status === 'solid'
      ) {
        nextProgress[row.concept_id] = row.status;
      }
    }
    setDbProgress(nextProgress);

    setDbWeakQueue(
      (weakRes.data ?? []).map((row) => ({
        conceptId: row.concept_id,
        rootId: row.root_id,
        sourceQuiz: row.source_quiz ?? 'Caliber Check',
        createdAt: row.created_at ?? new Date().toISOString(),
      }))
    );

    const nextNotes: Record<string, ConceptNote> = {};
    for (const row of noteRes.data ?? []) {
      nextNotes[row.concept_id] = {
        conceptId: row.concept_id,
        body: row.body,
        updatedAt: row.updated_at ?? new Date().toISOString(),
      };
    }
    setDbNotes(nextNotes);
  }, []);

  useEffect(() => {
    let active = true;

    fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : DEFAULT_STATUS))
      .then((d: PortalStatus) => {
        if (active) setStatus(d);
      })
      .catch(() => {});

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      const t = setTimeout(() => {
        if (active) setAuthLoading(false);
      }, 0);
      return () => {
        active = false;
        clearTimeout(t);
      };
    }

    supabase.auth
      .getUser()
      .then(async ({ data }) => {
        if (!active) return;
        const u = data.user;
        if (u) {
          const isOAuth = u.app_metadata?.provider === 'google';
          setUser({
            id: u.id,
            email: u.email ?? '',
            displayName: (u.user_metadata?.display_name as string | undefined) ?? '',
            isOAuth,
          });
          await loadUserWorkspace(u.id);
        } else {
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const u = session?.user;
      if (u) {
        const isOAuth = u.app_metadata?.provider === 'google';
        setUser({
          id: u.id,
          email: u.email ?? '',
          displayName: (u.user_metadata?.display_name as string | undefined) ?? '',
          isOAuth,
        });
        await loadUserWorkspace(u.id);
      } else {
        setUser(null);
        setDbPreferences(DEFAULT_WORKSPACE_STATE.preferences);
        setDbProgress({});
        setDbWeakQueue([]);
        setDbNotes({});
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadUserWorkspace]);

  const preferences = user ? dbPreferences : local.preferences;
  const progress = user ? dbProgress : local.progress;
  const weakQueue = user ? dbWeakQueue : local.weakQueue;
  const mistakes = local.mistakes;
  const caliberAttempts = local.caliberAttempts;
  const notes = user ? dbNotes : local.notes;

  const updatePreferences = useCallback(
    async (partial: Partial<UserPreferences>) => {
      saveLocalPreferences(partial);
      if (!user) return;
      const next = { ...dbPreferences, ...partial };
      setDbPreferences(next);
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;
      const { error } = await supabase.from('profiles').upsert({
        id: user.id,
        display_name: next.displayName,
        semester: next.semester,
        explanation_mode: next.mode,
        updated_at: new Date().toISOString(),
      });
      if (error) {
        showToast(`Could not save preferences: ${error.message}`);
      }
    },
    [user, dbPreferences, showToast]
  );

  const setConceptStatus = useCallback(
    async (conceptId: string, mastery: MasteryStatus) => {
      if (!user) {
        setLocalProgress(conceptId, mastery);
        return;
      }
      setDbProgress((prev) => ({ ...prev, [conceptId]: mastery }));
      if (mastery === 'solid') {
        setDbWeakQueue((prev) => prev.filter((w) => w.rootId !== conceptId));
      }
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;
      const { error } = await supabase.from('concept_progress').upsert({
        user_id: user.id,
        concept_id: conceptId,
        status: mastery,
        updated_at: new Date().toISOString(),
      });
      if (mastery === 'solid') {
        await supabase
          .from('weak_prerequisites')
          .delete()
          .eq('user_id', user.id)
          .eq('root_id', conceptId);
      }
      if (error) {
        showToast(`Could not save progress: ${error.message}`);
      }
    },
    [user, showToast]
  );

  const flagWeakPrerequisite = useCallback(
    async (conceptId: string, rootId: string, sourceQuiz = 'Caliber Check') => {
      if (!user) {
        addLocalWeakPrerequisite(conceptId, rootId, sourceQuiz);
        return;
      }
      setDbWeakQueue((prev) => {
        if (prev.some((w) => w.rootId === rootId && w.conceptId === conceptId)) return prev;
        return [
          {
            conceptId,
            rootId,
            sourceQuiz,
            createdAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
      setDbProgress((prev) => (prev[rootId] ? prev : { ...prev, [rootId]: 'refresh' }));
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;
      await supabase.from('weak_prerequisites').upsert(
        {
          user_id: user.id,
          concept_id: conceptId,
          root_id: rootId,
          source_quiz: sourceQuiz,
        },
        { onConflict: 'user_id,concept_id,root_id' }
      );
      if (!dbProgress[rootId]) {
        await supabase.from('concept_progress').upsert(
          {
            user_id: user.id,
            concept_id: rootId,
            status: 'refresh',
          },
          { onConflict: 'user_id,concept_id' }
        );
      }
    },
    [user, dbProgress]
  );

  const resolveWeakPrerequisite = useCallback(
    async (rootId: string) => {
      if (!user) {
        removeLocalWeakPrerequisite(rootId);
        return;
      }
      setDbWeakQueue((prev) => prev.filter((w) => w.rootId !== rootId));
      const supabase = createSupabaseBrowserClient();
      if (!supabase) return;
      const { error } = await supabase
        .from('weak_prerequisites')
        .delete()
        .eq('user_id', user.id)
        .eq('root_id', rootId);
      if (error) {
        showToast(`Could not update queue: ${error.message}`);
      }
    },
    [user, showToast]
  );

  const recordMistake = useCallback((mistake: Omit<MistakeRecord, 'id' | 'createdAt'>) => {
    addLocalMistake(mistake);
  }, []);

  const resolveMistake = useCallback((id: string) => {
    resolveLocalMistake(id);
  }, []);

  const saveCaliberAttempt = useCallback((attempt: CaliberAttempt) => {
    saveLocalCaliberAttempt(attempt);
  }, []);

  const saveConceptNote = useCallback(
    async (conceptId: string, body: string) => {
      const trimmed = body.trim();
      if (!user) {
        saveLocalNote(conceptId, trimmed);
        return;
      }
      const supabase = createSupabaseBrowserClient();
      if (!trimmed) {
        setDbNotes((prev) => {
          const copy = { ...prev };
          delete copy[conceptId];
          return copy;
        });
        await supabase
          ?.from('concept_notes')
          .delete()
          .eq('user_id', user.id)
          .eq('concept_id', conceptId);
        return;
      }
      const now = new Date().toISOString();
      setDbNotes((prev) => ({
        ...prev,
        [conceptId]: { conceptId, body: trimmed, updatedAt: now },
      }));
      const { error } = await supabase!.from('concept_notes').upsert(
        {
          user_id: user.id,
          concept_id: conceptId,
          body: trimmed,
          updated_at: now,
        },
        { onConflict: 'user_id,concept_id' }
      );
      if (error) {
        showToast(`Could not save note: ${error.message}`);
      }
    },
    [user, showToast]
  );

  const deleteConceptNote = useCallback(
    async (conceptId: string) => {
      await saveConceptNote(conceptId, '');
    },
    [saveConceptNote]
  );

  const resetLocalWorkspace = useCallback(() => {
    resetLocalData();
    showToast('Local data reset');
  }, [showToast]);

  const signOut = useCallback(async () => {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    showToast('Signed out');
  }, [showToast]);

  const value = useMemo<PortalContextValue>(
    () => ({
      user,
      authLoading,
      status,
      preferences,
      progress,
      weakQueue,
      mistakes,
      caliberAttempts,
      notes,
      preferencesOpen,
      setPreferencesOpen,
      specOpen,
      setSpecOpen,
      toastMessage,
      showToast,
      updatePreferences,
      setConceptStatus,
      flagWeakPrerequisite,
      resolveWeakPrerequisite,
      recordMistake,
      resolveMistake,
      saveCaliberAttempt,
      saveConceptNote,
      deleteConceptNote,
      resetLocalWorkspace,
      signOut,
    }),
    [
      user,
      authLoading,
      status,
      preferences,
      progress,
      weakQueue,
      mistakes,
      caliberAttempts,
      notes,
      preferencesOpen,
      specOpen,
      toastMessage,
      showToast,
      updatePreferences,
      setConceptStatus,
      flagWeakPrerequisite,
      resolveWeakPrerequisite,
      recordMistake,
      resolveMistake,
      saveCaliberAttempt,
      saveConceptNote,
      deleteConceptNote,
      resetLocalWorkspace,
      signOut,
    ]
  );

  return <PortalContext.Provider value={value}>{children}</PortalContext.Provider>;
}

export function usePortal(): PortalContextValue {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal must be used inside PortalProvider');
  }
  return ctx;
}
