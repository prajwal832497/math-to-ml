'use client';

import React, { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  ExternalLink,
  FileText,
  GitFork,
  Layers,
  Printer,
  RefreshCw,
} from 'lucide-react';
import { CoreConceptsView } from '@/components/concept/CoreConceptsView';
import { PrintableCheatSheet } from '@/components/concept/PrintableCheatSheet';
import { PracticeAndSheetView } from '@/components/concept/PracticeAndSheetView';
import { SymbolAndAiDrawer, type QaMessage } from '@/components/concept/SymbolAndAiDrawer';
import { VisualiseAndCodeView } from '@/components/concept/VisualiseAndCodeView';
import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { CURATED_LESSONS } from '@/data/lessons';
import { CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR, youtubeSearch } from '@/data/syllabus';
import { buildOfflineSyllabusLesson } from '@/lib/lessonFallback';
import {
  EMPTY_NOTEBOOK_MAP,
  getCachedLesson,
  getNotebookSnapshot,
  getSavedGroqKey,
  getStudentProfile,
  getWorkspaceDraft,
  recordRecentTopic,
  saveCachedLesson,
  saveWorkspaceDraft,
  subscribePortalStore,
  upsertConceptNote,
  type ConfidenceTag,
} from '@/lib/clientStorage';
import { directPrereqs, directUses } from '@/lib/graph';
import type { BookRef, Lesson } from '@/lib/types';
import {
  ArcSaveIndicator,
  EASE_STANDARD,
  ErrorStateCard,
  LessonSkeleton,
  ProgressSubmitButton,
  PulseButton,
  TabPill,
} from '@/components/ui/CystronPrimitives';
import { usePortalUi } from '@/components/ui/UiProviders';

interface Props {
  conceptId: string;
  customTopic?: string;
  returnTo?: string;
}

type WorkspaceView = 1 | 2 | 3;

const LOAD_STAGES = [
  { pct: 18, label: 'Checking textbook grounding & prerequisites…' },
  { pct: 46, label: 'Breaking topic into bite-sized Core Concepts…' },
  { pct: 74, label: 'Matching equations to Python / PyTorch code…' },
  { pct: 92, label: 'Polishing practice steps & cheat sheet…' },
] as const;

function ConceptWorkspaceBody({ conceptId, customTopic, returnTo }: Props) {
  const { isOnline } = usePortalUi();
  const reduced = useReducedMotion();
  const syllabusConcept = CONCEPT_BY_ID[conceptId];
  const course = syllabusConcept ? COURSE_BY_CODE[syllabusConcept.course] : undefined;
  const prereqs = useMemo(
    () => (syllabusConcept ? directPrereqs(syllabusConcept.id) : []),
    [syllabusConcept]
  );
  const uses = useMemo(
    () => (syllabusConcept ? directUses(syllabusConcept.id) : []),
    [syllabusConcept]
  );

  const displayTitle =
    syllabusConcept?.title ?? customTopic ?? conceptId.replace(/^custom-/, '').replace(/-/g, ' ');

  const notebookMap = useSyncExternalStore(
    subscribePortalStore,
    getNotebookSnapshot,
    () => EMPTY_NOTEBOOK_MAP
  );
  const savedNote = notebookMap[conceptId];

  // Deterministic initial lesson (matches identically on SSR + client to prevent hydration mismatch)
  const initialLesson = useMemo<Lesson | null>(() => {
    if (CURATED_LESSONS[conceptId]) return CURATED_LESSONS[conceptId];
    if (syllabusConcept) return buildOfflineSyllabusLesson(conceptId);
    return null;
  }, [conceptId, syllabusConcept]);

  const [lesson, setLesson] = useState<Lesson | null>(initialLesson);
  const [extraBooks, setExtraBooks] = useState<BookRef[]>([]);
  const [videoQuery, setVideoQuery] = useState<string | undefined>(undefined);
  const [loadingLesson, setLoadingLesson] = useState<boolean>(!initialLesson);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadStageIdx, setLoadStageIdx] = useState(0);
  const [isSlowLoad, setIsSlowLoad] = useState(false);

  // Lifted View state (persists seamlessly across tab switches)
  const [activeView, setActiveView] = useState<WorkspaceView>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [saveArcTick, setSaveArcTick] = useState(0);

  // View 1 lifted state (Core Concepts + Quick Check + Adaptive Diagnosis)
  const [expandedCoreId, setExpandedCoreId] = useState<string | null>(
    () => initialLesson?.coreConcepts?.[0]?.id ?? null
  );
  const [dismissedFocusIds, setDismissedFocusIds] = useState<string[]>([]);
  const [openPrereqDrawer, setOpenPrereqDrawer] = useState<string | null>(null);
  const [showUseCaseStory, setShowUseCaseStory] = useState(false);

  const [qcAnswers, setQcAnswers] = useState<Record<number, number>>({});
  const [unsureQuestions, setUnsureQuestions] = useState<Record<number, boolean>>({});
  const [followUpAnswers, setFollowUpAnswers] = useState<Record<number, number>>({});
  const [localRepairedIds, setLocalRepairedIds] = useState<string[]>([]);
  const [activeRepairIdx, setActiveRepairIdx] = useState(0);
  const [stuckNote, setStuckNote] = useState('');
  const [tailoredText, setTailoredText] = useState<string | null>(null);
  const [loadingTailored, setLoadingTailored] = useState(false);
  const [tailoredError, setTailoredError] = useState<string | null>(null);

  // View 2 state (3-Min Walkthrough step)
  const [demoIdx, setDemoIdx] = useState(0);

  // View 3 state (Practice + Own Breakdown)
  const [comparedAnswer, setComparedAnswer] = useState(false);
  const [studentTry, setStudentTry] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [ownBreakdown, setOwnBreakdown] = useState<string | null>(null);
  const [breakdownFeedback, setBreakdownFeedback] = useState<string | null>(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [breakdownError, setBreakdownError] = useState<string | null>(null);

  // Floating Q&A state
  const [qaInput, setQaInput] = useState('');
  const [qaMessages, setQaMessages] = useState<QaMessage[]>([]);
  const [loadingQa, setLoadingQa] = useState(false);
  const draftHydratedRef = useRef(false);

  const effectiveConfidence: ConfidenceTag = savedNote?.confidence ?? 'learning';
  const effectiveTailoredText = tailoredText ?? savedNote?.savedDiagnosis ?? null;
  const effectiveBreakdownFeedback = breakdownFeedback ?? savedNote?.savedBreakdown?.feedback ?? null;
  const effectiveOwnBreakdown = ownBreakdown ?? savedNote?.savedBreakdown?.studentText ?? '';
  const effectiveRepairedIds = useMemo(
    () => Array.from(new Set([...(savedNote?.repairedCoreIds ?? []), ...localRepairedIds])),
    [savedNote?.repairedCoreIds, localRepairedIds]
  );

  // Track slow network progress stages during uncached lesson generation (#5 Slow Network)
  useEffect(() => {
    if (!loadingLesson) return;
    const t1 = window.setTimeout(() => setLoadStageIdx(1), 1200);
    const t2 = window.setTimeout(() => setLoadStageIdx(2), 3000);
    const t3 = window.setTimeout(() => {
      setLoadStageIdx(3);
      setIsSlowLoad(true);
    }, 4500);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [loadingLesson]);

  async function loadOrGenerateLesson(forceRegenerate = false) {
    if (!forceRegenerate && CURATED_LESSONS[conceptId]) {
      setLesson(CURATED_LESSONS[conceptId]);
      setLoadingLesson(false);
      setLoadError(null);
      return;
    }

    if (!forceRegenerate) {
      const cached = getCachedLesson(conceptId);
      if (cached?.lesson) {
        setLesson(cached.lesson);
        setExtraBooks(cached.extraBooks ?? []);
        setVideoQuery(cached.videoQuery);
        setLoadingLesson(false);
        setLoadError(null);
        return;
      }
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setLoadingLesson(false);
      setLoadError('You appear to be offline. Reconnect to generate or enhance this lesson with AI.');
      return;
    }

    setLoadStageIdx(0);
    setIsSlowLoad(false);
    setLoadingLesson(true);
    setLoadError(null);

    const key = getSavedGroqKey();
    try {
      const res = await fetch('/api/lesson', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(key ? { 'x-groq-api-key': key } : {}),
        },
        body: JSON.stringify({
          conceptId: syllabusConcept ? syllabusConcept.id : undefined,
          customTopic: syllabusConcept ? undefined : displayTitle,
          forceRegenerate,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.lesson) {
        throw new Error(data?.error?.message ?? 'Failed to build lesson.');
      }
      setLesson(data.lesson as Lesson);
      setExtraBooks((data.extraBooks as BookRef[]) ?? []);
      setVideoQuery(data.videoQuery as string | undefined);
      saveCachedLesson(conceptId, {
        topicTitle: displayTitle,
        lesson: data.lesson,
        extraBooks: data.extraBooks ?? [],
        videoQuery: data.videoQuery,
        savedAt: Date.now(),
      });
    } catch (err) {
      if (syllabusConcept && !forceRegenerate) {
        setLesson(buildOfflineSyllabusLesson(conceptId));
        setLoadError(null);
      } else {
        setLoadError(err instanceof Error ? err.message : 'Unable to reach AI lesson service.');
      }
    } finally {
      setLoadingLesson(false);
    }
  }

  useEffect(() => {
    recordRecentTopic(conceptId, displayTitle, !syllabusConcept);
    let cancelled = false;

    async function hydrateAsync() {
      await Promise.resolve();
      if (cancelled) return;

      // Restore unsaved workspace draft locally (#8 Session Expired draft protection)
      const draft = getWorkspaceDraft(conceptId);
      if (draft) {
        if (Object.keys(draft.qcAnswers).length > 0) setQcAnswers(draft.qcAnswers);
        if (Object.keys(draft.unsureQuestions).length > 0) setUnsureQuestions(draft.unsureQuestions);
        if (Object.keys(draft.followUpAnswers).length > 0) setFollowUpAnswers(draft.followUpAnswers);
        if (draft.stuckNote) setStuckNote(draft.stuckNote);
        if (draft.studentTry) setStudentTry(draft.studentTry);
        if (draft.ownBreakdown) setOwnBreakdown(draft.ownBreakdown);
        if (draft.qaMessages.length > 0) setQaMessages(draft.qaMessages);
      }
      draftHydratedRef.current = true;

      if (CURATED_LESSONS[conceptId]) return;

      const cached = getCachedLesson(conceptId);
      if (cached?.lesson) {
        setLesson(cached.lesson);
        setExtraBooks(cached.extraBooks ?? []);
        setVideoQuery(cached.videoQuery);
        setLoadingLesson(false);
        setLoadError(null);
        return;
      }

      if (!syllabusConcept) {
        await loadOrGenerateLesson(false);
      }
    }

    hydrateAsync();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conceptId]);

  // Auto-save active drafts locally whenever user types or answers (#8 Session Expired)
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    const hasWork =
      Object.keys(qcAnswers).length > 0 ||
      Object.keys(unsureQuestions).length > 0 ||
      Boolean(stuckNote.trim()) ||
      Boolean(studentTry.trim()) ||
      Boolean(ownBreakdown?.trim()) ||
      qaMessages.length > 0;
    if (!hasWork) return;

    saveWorkspaceDraft({
      conceptId,
      qcAnswers,
      unsureQuestions,
      followUpAnswers,
      stuckNote,
      studentTry,
      ownBreakdown: ownBreakdown ?? '',
      qaMessages,
      savedAt: Date.now(),
    });
  }, [
    conceptId,
    qcAnswers,
    unsureQuestions,
    followUpAnswers,
    stuckNote,
    studentTry,
    ownBreakdown,
    qaMessages,
  ]);

  const coreConcepts = useMemo(() => {
    if (lesson?.coreConcepts && lesson.coreConcepts.length > 0) {
      return lesson.coreConcepts;
    }
    if (syllabusConcept) {
      return getCoreConceptsForTopic(syllabusConcept);
    }
    return [];
  }, [lesson?.coreConcepts, syllabusConcept]);

  function buildQuickCheckSummary() {
    if (!lesson) return [];
    return lesson.quickCheck
      .filter((_, idx) => qcAnswers[idx] !== undefined || unsureQuestions[idx])
      .map((q, idx) => {
        const picked = qcAnswers[idx];
        const linkedCore = coreConcepts.find((c) => c.id === q.coreConceptId);
        const diag = picked !== undefined && picked !== q.answer ? q.diagnoses?.[picked] : undefined;
        return {
          question: q.q,
          chosenOption:
            picked !== undefined ? q.options[picked] : "Clicked 'I'm not sure — show me'",
          correctOption: q.options[q.answer],
          isCorrect: picked !== undefined && picked === q.answer,
          coreConceptTitle: linkedCore?.title,
          misconceptionTag: diag?.misconceptionTag,
        };
      });
  }

  function handleSelectAnswer(qIdx: number, optIdx: number) {
    setQcAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
    setUnsureQuestions((prev) => {
      if (!prev[qIdx]) return prev;
      const copy = { ...prev };
      delete copy[qIdx];
      return copy;
    });

    if (!lesson) return;
    const q = lesson.quickCheck[qIdx];
    if (!q) return;

    if (optIdx === q.answer) {
      if (q.coreConceptId && !effectiveRepairedIds.includes(q.coreConceptId)) {
        const nextRepaired = [...effectiveRepairedIds, q.coreConceptId];
        setLocalRepairedIds(nextRepaired);
        upsertConceptNote(conceptId, displayTitle, {
          isCustom: !syllabusConcept,
          repairedCoreIds: nextRepaired,
        });
      }
    } else {
      if (q.coreConceptId) {
        setDismissedFocusIds((prev) => prev.filter((id) => id !== q.coreConceptId));
      }
      const diag = q.diagnoses?.[optIdx];
      if (diag?.misconceptionTag) {
        const nextTags = Array.from(
          new Set([...(savedNote?.missedTags ?? []), diag.misconceptionTag])
        );
        upsertConceptNote(conceptId, displayTitle, {
          isCustom: !syllabusConcept,
          missedTags: nextTags,
        });
      }
    }
  }

  function handleMarkUnsure(qIdx: number) {
    setUnsureQuestions((prev) => ({ ...prev, [qIdx]: true }));
    const q = lesson?.quickCheck[qIdx];
    if (q?.coreConceptId) {
      setDismissedFocusIds((prev) => prev.filter((id) => id !== q.coreConceptId));
    }
  }

  function handleAnswerFollowUp(qIdx: number, optIdx: number, coreConceptId?: string) {
    setFollowUpAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
    const q = lesson?.quickCheck[qIdx];
    if (q?.followUpCheck && optIdx === q.followUpCheck.answer && coreConceptId) {
      const nextRepaired = Array.from(new Set([...effectiveRepairedIds, coreConceptId]));
      setLocalRepairedIds(nextRepaired);
      upsertConceptNote(conceptId, displayTitle, {
        isCustom: !syllabusConcept,
        repairedCoreIds: nextRepaired,
      });
    }
  }

  async function requestTailoredExplanation() {
    if (!lesson) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setTailoredError('You are currently offline. Reconnect to request a tailored AI explanation.');
      return;
    }
    setLoadingTailored(true);
    setTailoredError(null);
    const key = getSavedGroqKey();

    const firstMissed = lesson.quickCheck
      .map((q, idx) => ({ q, idx, picked: qcAnswers[idx], unsure: Boolean(unsureQuestions[idx]) }))
      .find((item) => item.unsure || (item.picked !== undefined && item.picked !== item.q.answer));
    const missedCore = firstMissed?.q.coreConceptId
      ? coreConcepts.find((c) => c.id === firstMissed.q.coreConceptId)
      : undefined;
    const missedDiag =
      firstMissed && firstMissed.picked !== undefined
        ? firstMissed.q.diagnoses?.[firstMissed.picked]
        : undefined;

    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(key ? { 'x-groq-api-key': key } : {}),
        },
        body: JSON.stringify({
          mode: 'diagnose',
          studyStyle: getStudentProfile().studyStyle,
          conceptId: syllabusConcept ? syllabusConcept.id : undefined,
          conceptTitle: displayTitle,
          coreConcepts: coreConcepts.map((c) => ({ title: c.title, oneLine: c.oneLine })),
          missedCoreConceptTitle: missedCore?.title,
          misconceptionTag: missedDiag?.misconceptionTag,
          quickCheckResults: buildQuickCheckSummary(),
          stuckNote,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.content) {
        throw new Error(data?.error?.message ?? 'Could not generate tailored explanation.');
      }
      setTailoredText(data.content);
      setSaveArcTick((t) => t + 1);
      upsertConceptNote(conceptId, displayTitle, {
        isCustom: !syllabusConcept,
        savedDiagnosis: data.content,
      });
    } catch (err) {
      setTailoredError(err instanceof Error ? err.message : 'Tutor request failed.');
    } finally {
      setLoadingTailored(false);
    }
  }

  async function requestBreakdownReview() {
    if (!lesson || !effectiveOwnBreakdown.trim()) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setBreakdownError('You are currently offline. Your breakdown is saved locally—reconnect to review it with AI.');
      return;
    }
    setLoadingBreakdown(true);
    setBreakdownError(null);
    const key = getSavedGroqKey();
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(key ? { 'x-groq-api-key': key } : {}),
        },
        body: JSON.stringify({
          mode: 'review-breakdown',
          studyStyle: getStudentProfile().studyStyle,
          conceptId: syllabusConcept ? syllabusConcept.id : undefined,
          conceptTitle: displayTitle,
          quickCheckResults: buildQuickCheckSummary(),
          problem: lesson.practice.problem,
          expectedAnswer: lesson.practice.answer,
          studentBreakdown: effectiveOwnBreakdown,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.content) {
        throw new Error(data?.error?.message ?? 'Unable to review breakdown.');
      }
      setBreakdownFeedback(data.content);
      setSaveArcTick((t) => t + 1);
      upsertConceptNote(conceptId, displayTitle, {
        isCustom: !syllabusConcept,
        savedBreakdown: {
          studentText: effectiveOwnBreakdown,
          feedback: data.content,
          savedAt: Date.now(),
        },
      });
    } catch (err) {
      setBreakdownError(err instanceof Error ? err.message : 'Review failed.');
    } finally {
      setLoadingBreakdown(false);
    }
  }

  async function submitQaQuestion(clean: string, isRetry = false) {
    if (!clean || loadingQa) return;
    const baseMsgs = isRetry
      ? qaMessages.filter((m) => !m.isError)
      : [...qaMessages, { role: 'user' as const, content: clean }];
    setQaMessages(baseMsgs);
    if (!isRetry) setQaInput('');
    setLoadingQa(true);

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setQaMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'You are currently offline. Reconnect to send questions to the AI tutor.',
          isError: true,
          retryText: clean,
        },
      ]);
      setLoadingQa(false);
      return;
    }

    const key = getSavedGroqKey();
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(key ? { 'x-groq-api-key': key } : {}),
        },
        body: JSON.stringify({
          mode: 'qa',
          studyStyle: getStudentProfile().studyStyle,
          conceptId: syllabusConcept ? syllabusConcept.id : undefined,
          conceptTitle: displayTitle,
          coreConcepts: coreConcepts.map((c) => ({ title: c.title, oneLine: c.oneLine })),
          quickCheckResults: buildQuickCheckSummary(),
          messages: baseMsgs.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.content) {
        throw new Error(data?.error?.message ?? 'Tutor request failed.');
      }
      setQaMessages((prev) => [...prev, { role: 'assistant', content: data.content }]);
    } catch (err) {
      setQaMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Could not reach AI tutor service.',
          isError: true,
          retryText: clean,
        },
      ]);
    } finally {
      setLoadingQa(false);
    }
  }

  function sendQaMessage(e: React.FormEvent) {
    e.preventDefault();
    void submitQaQuestion(qaInput.trim(), false);
  }

  const allBooks = [...(syllabusConcept?.books ?? []), ...extraBooks];
  const widgetId = lesson?.whatIf.widget ?? WIDGET_FOR[conceptId];

  const firstMissedCoreTip = useMemo(() => {
    if (!lesson) return undefined;
    const missedQ = lesson.quickCheck.find(
      (q, i) => unsureQuestions[i] || (qcAnswers[i] !== undefined && qcAnswers[i] !== q.answer)
    );
    if (!missedQ) return undefined;
    const cc = coreConcepts.find((c) => c.id === missedQ.coreConceptId);
    return cc ? `Watch closely how "${cc.title}" shows up interactively and inside Python code below.` : undefined;
  }, [lesson, qcAnswers, unsureQuestions, coreConcepts]);

  const checkedCount = Object.keys(qcAnswers).length + Object.keys(unsureQuestions).length;
  const view3Completed = comparedAnswer || Boolean(effectiveBreakdownFeedback);
  const courseLabel = syllabusConcept
    ? `Sem ${syllabusConcept.semester} · ${syllabusConcept.course}`
    : undefined;
  const currentStage = LOAD_STAGES[loadStageIdx] ?? LOAD_STAGES[0];

  return (
    <>
      {/* Main Interactive Workspace (pb-28 avoids floating drawer occlusion on mobile/desktop) */}
      <div className="space-y-6 pb-28 print:hidden">
        {returnTo && returnTo.startsWith('/') && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs">
            <span className="font-medium text-amber-950">
              Reviewing foundational prerequisite before returning to your active lesson.
            </span>
            <Link
              href={returnTo}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold text-amber-900 hover:bg-amber-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to previous topic
            </Link>
          </div>
        )}

        {/* Calm Workspace Header */}
        <header className="rounded-3xl border border-alpha bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <Link href="/" className="inline-flex items-center gap-1 hover:text-slate-900">
                <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} /> Start
              </Link>
              <span>/</span>
              {syllabusConcept ? (
                <>
                  <Link
                    href={`/map?focus=${syllabusConcept.id}`}
                    className="inline-flex items-center gap-1 hover:text-blue-600"
                  >
                    <GitFork className="h-3.5 w-3.5" strokeWidth={1.75} /> Family Tree
                  </Link>
                  <span>/</span>
                  <span className="font-mono font-medium text-slate-700">{courseLabel}</span>
                </>
              ) : (
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 font-medium text-blue-700">
                  Open Math Explorer
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <ArcSaveIndicator triggerKey={saveArcTick} />
              {lesson && lesson.source !== 'curated' && (
                <ProgressSubmitButton
                  loading={loadingLesson}
                  disabled={!isOnline}
                  onClick={() => loadOrGenerateLesson(true)}
                  idleLabel={lesson.source === 'offline-guide' ? 'Enhance with AI' : 'Regenerate'}
                  loadingLabel="Enhancing"
                  icon={<RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  loadingIcon={<RefreshCw className="h-3.5 w-3.5 animate-spin" />}
                  className="border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                />
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" strokeWidth={1.75} /> Print Cheat Sheet
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{displayTitle}</h1>
                {lesson?.source === 'offline-guide' && (
                  <span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    Structured Syllabus Guide
                  </span>
                )}
              </div>
              {course && <p className="mt-0.5 text-xs font-medium text-slate-500">{course.name}</p>}
            </div>

            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(
                [
                  ['refresh', 'Need refresh', 'bg-amber-100 text-amber-900 border-amber-300'],
                  ['learning', 'Getting clear', 'bg-blue-100 text-blue-900 border-blue-300'],
                  ['solid', 'Feels solid', 'bg-emerald-100 text-emerald-900 border-emerald-300'],
                ] as const
              ).map(([tag, label, activeCls]) => (
                <PulseButton
                  key={tag}
                  ariaPressed={effectiveConfidence === tag}
                  onClick={() => {
                    upsertConceptNote(conceptId, displayTitle, {
                      isCustom: !syllabusConcept,
                      confidence: tag,
                    });
                    setSaveArcTick((t) => t + 1);
                  }}
                  className={`relative min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    effectiveConfidence === tag
                      ? activeCls
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </PulseButton>
              ))}
            </div>
          </div>

          {syllabusConcept && <p className="mt-2 text-base text-slate-700">{syllabusConcept.plain}</p>}

          {(prereqs.length > 0 || uses.length > 0) && (
            <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs">
              {prereqs.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-amber-700">Built on:</span>
                  {prereqs.map((p) => (
                    <Link
                      key={p.id}
                      href={`/concept/${p.id}/`}
                      className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 font-medium text-amber-900 hover:bg-amber-100"
                    >
                      {p.title}
                    </Link>
                  ))}
                </div>
              )}
              {uses.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-semibold text-emerald-700">Powers:</span>
                  {uses.map((u) => (
                    <Link
                      key={u.id}
                      href={`/concept/${u.id}/`}
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-900 hover:bg-emerald-100"
                    >
                      {u.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Clean 3-View Navigation Segmented Bar (#15 Tab Pill Glide, preserves button role + aria-current) */}
          {lesson && (
            <nav
              aria-label="Concept learning stages"
              className="mt-5 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 sm:grid-cols-3"
            >
              <button
                type="button"
                aria-current={activeView === 1 ? 'step' : undefined}
                onClick={() => setActiveView(1)}
                className={`relative flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  activeView === 1 ? 'text-slate-950' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {activeView === 1 && <TabPill layoutId="workspace-stage-pill" />}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Layers className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
                  1. Understand &amp; Check
                </span>
                <span className="relative z-10 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] text-slate-700 tabular-nums">
                  {checkedCount}/{lesson.quickCheck.length}
                </span>
              </button>

              <button
                type="button"
                aria-current={activeView === 2 ? 'step' : undefined}
                onClick={() => setActiveView(2)}
                className={`relative flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  activeView === 2 ? 'text-slate-950' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {activeView === 2 && <TabPill layoutId="workspace-stage-pill" />}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-indigo-600" strokeWidth={1.75} />
                  2. Visualise &amp; Code
                </span>
                <span className="relative z-10 rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-medium text-slate-700 tabular-nums">
                  {demoIdx > 0 && lesson.demo.length > 0
                    ? `Step ${demoIdx + 1}/${lesson.demo.length}`
                    : widgetId
                      ? 'Interactive Lab'
                      : '3-Min Walk'}
                </span>
              </button>

              <button
                type="button"
                aria-current={activeView === 3 ? 'step' : undefined}
                onClick={() => setActiveView(3)}
                className={`relative flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors ${
                  activeView === 3 ? 'text-slate-950' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {activeView === 3 && <TabPill layoutId="workspace-stage-pill" />}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-600" strokeWidth={1.75} />
                  3. Practice &amp; Cheat Sheet
                </span>
                {view3Completed && (
                  <CheckCircle2 className="relative z-10 h-4 w-4 text-emerald-600" />
                )}
              </button>
            </nav>
          )}
        </header>

        {/* Visible Error State even when lesson exists (fixes Audit Bug #1 on Enhance/Regenerate!) */}
        {loadError && (
          <ErrorStateCard
            title={
              lesson
                ? `Could not refresh “${displayTitle}” with AI`
                : `Unable to load interactive lesson for “${displayTitle}”`
            }
            message={
              lesson
                ? `${loadError} Your existing syllabus guide below remains fully usable.`
                : loadError
            }
            onRetry={() => loadOrGenerateLesson(true)}
            secondaryAction={
              <Link
                href="/settings"
                className="inline-flex min-h-[34px] items-center rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Check API Key Settings
              </Link>
            }
          />
        )}

        {/* Skeleton Handoff (#2 Skeletons + #5 Slow Network Fallback + #16 Cross-Fade) */}
        {loadingLesson && !lesson ? (
          <LessonSkeleton
            key="skeleton"
            title={displayTitle}
            stageLabel={currentStage.label}
            progressPct={currentStage.pct}
            slowFallback={
              isSlowLoad ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950">
                  <span>Taking longer than usual on this connection — explore a lighter fallback while waiting:</span>
                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={youtubeSearch(`${displayTitle} intuitive visual math explanation`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 font-semibold text-blue-700 hover:bg-blue-50"
                    >
                      Visual Video Guide <ExternalLink className="h-3 w-3" />
                    </a>
                    <Link
                      href="/map"
                      className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      Browse Offline Family Tree
                    </Link>
                  </div>
                </div>
              ) : undefined
            }
          />
        ) : lesson ? (
          <motion.div
            key={`lesson-view-${activeView}`}
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: EASE_STANDARD }}
          >
              {activeView === 1 && (
                <CoreConceptsView
                  conceptId={conceptId}
                  displayTitle={displayTitle}
                  lesson={lesson}
                  coreConcepts={coreConcepts}
                  allBooks={allBooks}
                  expandedCoreId={expandedCoreId}
                  dismissedFocusIds={dismissedFocusIds}
                  openPrereqDrawer={openPrereqDrawer}
                  showUseCaseStory={showUseCaseStory}
                  qcAnswers={qcAnswers}
                  unsureQuestions={unsureQuestions}
                  followUpAnswers={followUpAnswers}
                  repairedCoreIds={effectiveRepairedIds}
                  activeRepairIdx={activeRepairIdx}
                  stuckNote={stuckNote}
                  tailoredText={effectiveTailoredText}
                  loadingTailored={loadingTailored}
                  tailoredError={tailoredError}
                  isOnline={isOnline}
                  onChangeExpandedCoreId={setExpandedCoreId}
                  onToggleDismissFocus={(id) =>
                    setDismissedFocusIds((prev) =>
                      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                    )
                  }
                  onChangeOpenPrereqDrawer={setOpenPrereqDrawer}
                  onToggleUseCaseStory={() => setShowUseCaseStory((v) => !v)}
                  onSelectAnswer={handleSelectAnswer}
                  onMarkUnsure={handleMarkUnsure}
                  onAnswerFollowUp={handleAnswerFollowUp}
                  onChangeRepairIdx={setActiveRepairIdx}
                  onChangeStuckNote={setStuckNote}
                  onRequestAiDiagnosis={requestTailoredExplanation}
                  onGoToNextView={() => setActiveView(2)}
                />
              )}

              {activeView === 2 && (
                <VisualiseAndCodeView
                  lesson={lesson}
                  widgetId={widgetId}
                  activeFocusTip={firstMissedCoreTip}
                  demoIdx={demoIdx}
                  onChangeDemoIdx={setDemoIdx}
                  onPrevView={() => setActiveView(1)}
                  onNextView={() => setActiveView(3)}
                />
              )}

              {activeView === 3 && (
                <PracticeAndSheetView
                  displayTitle={displayTitle}
                  lesson={lesson}
                  coreConcepts={coreConcepts}
                  syllabusConcept={syllabusConcept}
                  allBooks={allBooks}
                  videoQuery={videoQuery}
                  comparedAnswer={comparedAnswer}
                  studentTry={studentTry}
                  showHint={showHint}
                  showSteps={showSteps}
                  ownBreakdown={effectiveOwnBreakdown}
                  breakdownFeedback={effectiveBreakdownFeedback}
                  loadingBreakdown={loadingBreakdown}
                  breakdownError={breakdownError}
                  isOnline={isOnline}
                  onToggleComparedAnswer={() => setComparedAnswer((v) => !v)}
                  onChangeStudentTry={setStudentTry}
                  onToggleHint={() => setShowHint((v) => !v)}
                  onToggleSteps={() => setShowSteps((v) => !v)}
                  onChangeOwnBreakdown={setOwnBreakdown}
                  onRequestBreakdownReview={requestBreakdownReview}
                  onPrint={() => window.print()}
                  onPrevView={() => setActiveView(2)}
                />
              )}
          </motion.div>
        ) : null}
      </div>

      {/* Persistent Symbol Key + Contextual Ask AI Drawer across all 3 views */}
      {lesson && (
        <SymbolAndAiDrawer
          isOpen={drawerOpen}
          displayTitle={displayTitle}
          translator={lesson.translator}
          qaMessages={qaMessages}
          qaInput={qaInput}
          loadingQa={loadingQa}
          isOnline={isOnline}
          onToggleOpen={() => setDrawerOpen((v) => !v)}
          onChangeQaInput={setQaInput}
          onSendQa={sendQaMessage}
          onRetryQa={(text) => void submitQaQuestion(text, true)}
        />
      )}

      {/* Clean Printable 1-Page Sheet mounted in hidden print:block regardless of active tab */}
      {lesson && (
        <PrintableCheatSheet
          displayTitle={displayTitle}
          courseLabel={courseLabel}
          lesson={lesson}
          coreConcepts={coreConcepts}
        />
      )}
    </>
  );
}

export function ConceptWorkspace(props: Props) {
  return <ConceptWorkspaceBody key={props.conceptId} {...props} />;
}
