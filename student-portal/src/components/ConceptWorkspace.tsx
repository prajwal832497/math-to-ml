'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  FileText,
  GitFork,
  Layers,
  Loader2,
  Printer,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { CoreConceptsView } from '@/components/concept/CoreConceptsView';
import { PrintableCheatSheet } from '@/components/concept/PrintableCheatSheet';
import { PracticeAndSheetView } from '@/components/concept/PracticeAndSheetView';
import { SymbolAndAiDrawer } from '@/components/concept/SymbolAndAiDrawer';
import { VisualiseAndCodeView } from '@/components/concept/VisualiseAndCodeView';
import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { CURATED_LESSONS } from '@/data/lessons';
import { CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR } from '@/data/syllabus';
import { buildOfflineSyllabusLesson } from '@/lib/lessonFallback';
import {
  EMPTY_NOTEBOOK_MAP,
  getCachedLesson,
  getNotebookSnapshot,
  getSavedGroqKey,
  getStudentProfile,
  recordRecentTopic,
  saveCachedLesson,
  subscribePortalStore,
  upsertConceptNote,
  type ConfidenceTag,
} from '@/lib/clientStorage';
import { directPrereqs, directUses } from '@/lib/graph';
import type { BookRef, Lesson } from '@/lib/types';

interface Props {
  conceptId: string;
  customTopic?: string;
  returnTo?: string;
}

type WorkspaceView = 1 | 2 | 3;

function ConceptWorkspaceBody({ conceptId, customTopic, returnTo }: Props) {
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

  // Lifted View state (1. Understand & Check | 2. Visualise & Code | 3. Practice & Cheat Sheet)
  const [activeView, setActiveView] = useState<WorkspaceView>(1);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // View 1 state (Quick Check + Adaptive Diagnosis)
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
  const [studentTry, setStudentTry] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [ownBreakdown, setOwnBreakdown] = useState<string | null>(null);
  const [breakdownFeedback, setBreakdownFeedback] = useState<string | null>(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [breakdownError, setBreakdownError] = useState<string | null>(null);

  // Floating Q&A state
  const [qaInput, setQaInput] = useState('');
  const [qaMessages, setQaMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [loadingQa, setLoadingQa] = useState(false);

  const effectiveConfidence: ConfidenceTag = savedNote?.confidence ?? 'learning';
  const effectiveTailoredText = tailoredText ?? savedNote?.savedDiagnosis ?? null;
  const effectiveBreakdownFeedback = breakdownFeedback ?? savedNote?.savedBreakdown?.feedback ?? null;
  const effectiveOwnBreakdown = ownBreakdown ?? savedNote?.savedBreakdown?.studentText ?? '';
  const effectiveRepairedIds = useMemo(
    () => Array.from(new Set([...(savedNote?.repairedCoreIds ?? []), ...localRepairedIds])),
    [savedNote?.repairedCoreIds, localRepairedIds]
  );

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
      // Yield a microtask so React strict hooks never see synchronous setState in effect
      await Promise.resolve();
      if (cancelled) return;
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
    setLoadingTailored(true);
    setTailoredError(null);
    const key = getSavedGroqKey();

    // Pick first missed question for precision adaptation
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

  async function sendQaMessage(e: React.FormEvent) {
    e.preventDefault();
    const clean = qaInput.trim();
    if (!clean || loadingQa) return;

    const nextMsgs = [...qaMessages, { role: 'user' as const, content: clean }];
    setQaMessages(nextMsgs);
    setQaInput('');
    setLoadingQa(true);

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
          messages: nextMsgs,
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
          content: `Could not reach AI tutor: ${err instanceof Error ? err.message : 'error'}.`,
        },
      ]);
    } finally {
      setLoadingQa(false);
    }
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
  const courseLabel = syllabusConcept
    ? `Sem ${syllabusConcept.semester} · ${syllabusConcept.course}`
    : undefined;

  return (
    <>
      {/* Main Interactive Workspace (hidden when printing so PrintableCheatSheet takes over cleanly) */}
      <div className="space-y-6 pb-20 print:hidden">
        {returnTo && returnTo.startsWith('/') && (
          <div className="flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs">
            <span className="font-medium text-amber-950">
              Reviewing foundational prerequisite before returning to your active lesson.
            </span>
            <Link
              href={returnTo}
              className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1 font-semibold text-amber-900 border border-amber-300 hover:bg-amber-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Return to previous topic
            </Link>
          </div>
        )}

        {/* Calm Workspace Header */}
        <header className="rounded-3xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Link href="/" className="inline-flex items-center gap-1 hover:text-slate-900">
                <ArrowLeft className="h-3.5 w-3.5" /> Start
              </Link>
              <span>/</span>
              {syllabusConcept ? (
                <>
                  <Link
                    href={`/map?focus=${syllabusConcept.id}`}
                    className="inline-flex items-center gap-1 hover:text-blue-600"
                  >
                    <GitFork className="h-3.5 w-3.5" /> Family Tree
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
              {lesson && lesson.source !== 'curated' && (
                <button
                  type="button"
                  onClick={() => loadOrGenerateLesson(true)}
                  disabled={loadingLesson}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${loadingLesson ? 'animate-spin' : ''}`} />
                  {lesson.source === 'offline-guide' ? 'Enhance with AI' : 'Regenerate'}
                </button>
              )}
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Printer className="h-3.5 w-3.5" /> Print Cheat Sheet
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

            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
              {(
                [
                  ['refresh', 'Need refresh', 'bg-amber-100 text-amber-900 border-amber-300'],
                  ['learning', 'Getting clear', 'bg-blue-100 text-blue-900 border-blue-300'],
                  ['solid', 'Feels solid', 'bg-emerald-100 text-emerald-900 border-emerald-300'],
                ] as const
              ).map(([tag, label, activeCls]) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => {
                    upsertConceptNote(conceptId, displayTitle, {
                      isCustom: !syllabusConcept,
                      confidence: tag,
                    });
                  }}
                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                    effectiveConfidence === tag
                      ? activeCls
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {label}
                </button>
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
                      className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 font-medium text-amber-900 hover:bg-amber-100"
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
                      className="rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1 font-medium text-emerald-900 hover:bg-emerald-100"
                    >
                      {u.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Clean 3-View Navigation Segmented Bar */}
          {lesson && (
            <nav
              aria-label="Concept learning stages"
              className="mt-5 grid grid-cols-1 gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 sm:grid-cols-3"
            >
              <button
                type="button"
                onClick={() => setActiveView(1)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  activeView === 1
                    ? 'bg-white text-slate-950 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Layers className="h-4 w-4 text-blue-600" />
                  1. Understand &amp; Check
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-mono text-slate-700">
                  {checkedCount}/{lesson.quickCheck.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView(2)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  activeView === 2
                    ? 'bg-white text-slate-950 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Code2 className="h-4 w-4 text-indigo-600" />
                  2. Visualise &amp; Code
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700">
                  {widgetId ? 'Interactive Lab' : '3-Min Walk'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveView(3)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                  activeView === 3
                    ? 'bg-white text-slate-950 shadow-xs ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-600" />
                  3. Practice &amp; Cheat Sheet
                </span>
                {effectiveRepairedIds.length > 0 && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
              </button>
            </nav>
          )}
        </header>

        {/* Loading or Error States for Uncached Custom Topics */}
        {loadingLesson && !lesson && (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Breaking &ldquo;{displayTitle}&rdquo; into understandable Core Concepts…
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Checking textbook intuition, examples, and equation-to-code mapping.
            </p>
          </div>
        )}

        {loadError && !lesson && (
          <div className="rounded-3xl border border-rose-200 bg-white p-6">
            <div className="flex items-start gap-3">
              <Sparkles className="mt-0.5 h-5 w-5 text-rose-600" />
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Unable to load interactive lesson for &ldquo;{displayTitle}&rdquo;
                </h2>
                <p className="mt-1 text-sm text-rose-800">{loadError}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => loadOrGenerateLesson(true)}
                    className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Try Again
                  </button>
                  <Link
                    href="/settings"
                    className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Check API Key Settings
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active View Content */}
        {lesson && activeView === 1 && (
          <CoreConceptsView
            conceptId={conceptId}
            displayTitle={displayTitle}
            lesson={lesson}
            coreConcepts={coreConcepts}
            allBooks={allBooks}
            qcAnswers={qcAnswers}
            unsureQuestions={unsureQuestions}
            followUpAnswers={followUpAnswers}
            repairedCoreIds={effectiveRepairedIds}
            activeRepairIdx={activeRepairIdx}
            stuckNote={stuckNote}
            tailoredText={effectiveTailoredText}
            loadingTailored={loadingTailored}
            tailoredError={tailoredError}
            onSelectAnswer={handleSelectAnswer}
            onMarkUnsure={handleMarkUnsure}
            onAnswerFollowUp={handleAnswerFollowUp}
            onChangeRepairIdx={setActiveRepairIdx}
            onChangeStuckNote={setStuckNote}
            onRequestAiDiagnosis={requestTailoredExplanation}
            onGoToNextView={() => setActiveView(2)}
          />
        )}

        {lesson && activeView === 2 && (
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

        {lesson && activeView === 3 && (
          <PracticeAndSheetView
            displayTitle={displayTitle}
            lesson={lesson}
            coreConcepts={coreConcepts}
            syllabusConcept={syllabusConcept}
            allBooks={allBooks}
            videoQuery={videoQuery}
            studentTry={studentTry}
            showHint={showHint}
            showSteps={showSteps}
            ownBreakdown={effectiveOwnBreakdown}
            breakdownFeedback={effectiveBreakdownFeedback}
            loadingBreakdown={loadingBreakdown}
            breakdownError={breakdownError}
            onChangeStudentTry={setStudentTry}
            onToggleHint={() => setShowHint((v) => !v)}
            onToggleSteps={() => setShowSteps((v) => !v)}
            onChangeOwnBreakdown={setOwnBreakdown}
            onRequestBreakdownReview={requestBreakdownReview}
            onPrint={() => window.print()}
            onPrevView={() => setActiveView(2)}
          />
        )}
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
          onToggleOpen={() => setDrawerOpen((v) => !v)}
          onChangeQaInput={setQaInput}
          onSendQa={sendQaMessage}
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

export function ConceptWorkspace({ conceptId, customTopic, returnTo }: Props) {
  return (
    <ConceptWorkspaceBody
      key={conceptId}
      conceptId={conceptId}
      customTopic={customTopic}
      returnTo={returnTo}
    />
  );
}
