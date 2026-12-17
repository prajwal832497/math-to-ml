'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  GitFork,
  HelpCircle,
  Loader2,
  MessageSquare,
  Printer,
  RefreshCw,
  Send,
  Sliders,
  Sparkles,
  Video,
  XCircle,
} from 'lucide-react';
import { CodeMatchBlock } from '@/components/CodeMatchBlock';
import { MathTex, RichText } from '@/components/RichText';
import { WhatIfWidget } from '@/components/WhatIfWidgets';
import { CURATED_LESSONS } from '@/data/lessons';
import { CONCEPT_BY_ID, COURSE_BY_CODE, WIDGET_FOR, youtubeSearch } from '@/data/syllabus';
import {
  getCachedLesson,
  getNotebook,
  getSavedGroqKey,
  getStudentProfile,
  recordRecentTopic,
  saveCachedLesson,
  upsertConceptNote,
  type ConfidenceTag,
} from '@/lib/clientStorage';
import { directPrereqs, directUses } from '@/lib/graph';
import type { BookRef, Lesson } from '@/lib/types';

interface Props {
  conceptId: string;
  customTopic?: string;
}

export function ConceptWorkspace({ conceptId, customTopic }: Props) {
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

  const displayTitle = syllabusConcept?.title ?? customTopic ?? conceptId.replace(/^custom-/, '').replace(/-/g, ' ');

  const [lesson, setLesson] = useState<Lesson | null>(CURATED_LESSONS[conceptId] ?? null);
  const [extraBooks, setExtraBooks] = useState<BookRef[]>([]);
  const [videoQuery, setVideoQuery] = useState<string | undefined>(undefined);
  const [loadingLesson, setLoadingLesson] = useState<boolean>(!CURATED_LESSONS[conceptId]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<ConfidenceTag>('learning');

  // Block A: Context Quick Check
  const [qcAnswers, setQcAnswers] = useState<Record<number, number>>({});
  const [stuckNote, setStuckNote] = useState('');
  const [tailoredText, setTailoredText] = useState<string | null>(null);
  const [loadingTailored, setLoadingTailored] = useState(false);
  const [tailoredError, setTailoredError] = useState<string | null>(null);

  // Block B: 3-minute walkthrough step
  const [demoIdx, setDemoIdx] = useState(0);

  // Block D: Practice + Own breakdown
  const [studentTry, setStudentTry] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSteps, setShowSteps] = useState(false);
  const [ownBreakdown, setOwnBreakdown] = useState('');
  const [breakdownFeedback, setBreakdownFeedback] = useState<string | null>(null);
  const [loadingBreakdown, setLoadingBreakdown] = useState(false);
  const [breakdownError, setBreakdownError] = useState<string | null>(null);

  // Contextual Follow-up Q&A
  const [qaInput, setQaInput] = useState('');
  const [qaMessages, setQaMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [loadingQa, setLoadingQa] = useState(false);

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
      setLoadError(err instanceof Error ? err.message : 'Unable to reach AI lesson service.');
    } finally {
      setLoadingLesson(false);
    }
  }

  useEffect(() => {
    setQcAnswers({});
    setTailoredText(null);
    setTailoredError(null);
    setDemoIdx(0);
    setShowHint(false);
    setShowSteps(false);
    setStudentTry('');
    setOwnBreakdown('');
    setBreakdownFeedback(null);
    setQaMessages([]);
    recordRecentTopic(conceptId, displayTitle, !syllabusConcept);
    const existingNote = getNotebook()[conceptId];
    if (existingNote) {
      setConfidence(existingNote.confidence);
      if (existingNote.savedDiagnosis) setTailoredText(existingNote.savedDiagnosis);
      if (existingNote.savedBreakdown) setBreakdownFeedback(existingNote.savedBreakdown.feedback);
    } else {
      upsertConceptNote(conceptId, displayTitle, { isCustom: !syllabusConcept });
    }
    loadOrGenerateLesson(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conceptId, customTopic]);

  function buildQuickCheckSummary() {
    if (!lesson) return [];
    return lesson.quickCheck.map((q, idx) => {
      const chosen = qcAnswers[idx];
      return {
        question: q.q,
        chosenOption: chosen !== undefined ? q.options[chosen] : 'Not answered yet',
        correctOption: q.options[q.answer],
        isCorrect: chosen === q.answer,
      };
    });
  }

  async function requestTailoredExplanation() {
    if (!lesson) return;
    setLoadingTailored(true);
    setTailoredError(null);
    const key = getSavedGroqKey();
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
    if (!lesson || !ownBreakdown.trim()) return;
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
          studentBreakdown: ownBreakdown,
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
          studentText: ownBreakdown,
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
          conceptId: syllabusConcept ? syllabusConcept.id : undefined,
          conceptTitle: displayTitle,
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
  const answeredCount = Object.keys(qcAnswers).length;

  return (
    <div className="space-y-6 pb-16">
      {/* Header + Lineage */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 print:border-0 print:p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Link href="/" className="inline-flex items-center gap-1 hover:text-slate-900">
              <ArrowLeft className="h-3.5 w-3.5" /> Start
            </Link>
            <span>/</span>
            {syllabusConcept ? (
              <>
                <Link href={`/map?focus=${syllabusConcept.id}`} className="inline-flex items-center gap-1 hover:text-blue-600">
                  <GitFork className="h-3.5 w-3.5" /> Family Tree
                </Link>
                <span>/</span>
                <span className="font-mono font-medium text-slate-700">
                  Sem {syllabusConcept.semester} · {syllabusConcept.course}
                </span>
              </>
            ) : (
              <span className="rounded-full bg-blue-50 px-2 py-0.5 font-medium text-blue-700">
                Open Math Explorer
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {lesson?.source === 'ai' && (
              <button
                type="button"
                onClick={() => loadOrGenerateLesson(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <RefreshCw className="h-3 w-3" /> Regenerate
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
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{displayTitle}</h1>
            {course && <p className="mt-0.5 text-xs font-medium text-slate-500">{course.name}</p>}
          </div>
          <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 print:hidden">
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
                  setConfidence(tag);
                  upsertConceptNote(conceptId, displayTitle, {
                    isCustom: !syllabusConcept,
                    confidence: tag,
                  });
                }}
                className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
                  confidence === tag
                    ? activeCls
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        {syllabusConcept && (
          <p className="mt-2 text-base text-slate-700">{syllabusConcept.plain}</p>
        )}

        {/* Upstream & Downstream quick navigation */}
        {(prereqs.length > 0 || uses.length > 0) && (
          <div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs print:hidden">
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
      </div>

      {/* Section Jump Bar */}
      {lesson && (
        <nav className="sticky top-14 z-20 flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white/95 px-3 py-2 backdrop-blur-md print:hidden">
          {[
            ['#block-a', 'A. Context Check'],
            ['#block-b', 'B. Translator & Sim'],
            ['#block-c', 'C. Equation ↔ Code'],
            ['#block-d', 'D. Practice & Breakdown'],
            ['#cheat-sheet', '1-Page Cheat Sheet'],
            ['#books-videos', 'Books & Videos'],
          ].map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-lg px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
            >
              {label}
            </a>
          ))}
        </nav>
      )}

      {/* Loading or Error */}
      {loadingLesson && (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-blue-600" />
          <p className="mt-3 text-base font-semibold text-slate-900">
            Building tailored 4-block study guide for {displayTitle}…
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Putting together your context check, plain-English translator, Python match, and step-by-step practice.
          </p>
        </div>
      )}

      {!loadingLesson && loadError && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6">
          <h2 className="text-base font-semibold text-rose-900">Could not build AI lesson</h2>
          <p className="mt-1 text-sm text-rose-800">{loadError}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => loadOrGenerateLesson(true)}
              className="rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
            >
              Retry
            </button>
            <a
              href={youtubeSearch(`${displayTitle} 3blue1brown OR statquest`)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-800 hover:bg-rose-100"
            >
              Watch Video Guides <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      )}

      {/* Full 4-Block Lesson */}
      {lesson && (
        <>
          {/* ===================== BLOCK A: CONTEXT CHECK + TAILORED EXPLANATION ===================== */}
          <section id="block-a" className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700">
                  <HelpCircle className="h-4 w-4" />
                  Block A · Context Quick Check (Not Graded)
                </span>
                <h2 className="mt-1 text-lg font-bold text-slate-900">
                  Let the AI see where you stand first
                </h2>
                <p className="text-xs text-slate-500">
                  Answer these quick checks — your answers give the AI context to build a custom explanation and proper practice around what actually slipped.
                </p>
              </div>
              {answeredCount > 0 && (
                <button
                  type="button"
                  onClick={() => setQcAnswers({})}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900"
                >
                  Clear answers
                </button>
              )}
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-3">
              {lesson.quickCheck.map((item, qIdx) => {
                const chosen = qcAnswers[qIdx];
                const answered = chosen !== undefined;
                const correct = chosen === item.answer;

                return (
                  <div
                    key={qIdx}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div>
                      <div className="text-[11px] font-semibold text-slate-400">Check {qIdx + 1}</div>
                      <div className="mt-1 text-sm font-medium text-slate-900">
                        <RichText text={item.q} />
                      </div>
                      <div className="mt-3 space-y-1.5">
                        {item.options.map((opt, oIdx) => {
                          const isSel = chosen === oIdx;
                          const isAns = oIdx === item.answer;
                          let cls =
                            'border-slate-200 bg-white text-slate-700 hover:border-blue-300';
                          if (answered) {
                            if (isAns) cls = 'border-emerald-400 bg-emerald-50 text-emerald-900';
                            else if (isSel) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                            else cls = 'border-slate-200 bg-white/60 text-slate-400';
                          }
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => setQcAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`w-full rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition ${cls}`}
                            >
                              <RichText text={opt} />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {answered && (
                      <div
                        className={`mt-3 flex items-start gap-1.5 rounded-lg p-2.5 text-xs ${
                          correct ? 'bg-emerald-50 text-emerald-900' : 'bg-amber-50 text-amber-950'
                        }`}
                      >
                        {correct ? (
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        ) : (
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        )}
                        <RichText text={item.why} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Personalise via AI */}
            <div className="mt-5 rounded-xl border border-blue-200 bg-blue-50/50 p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label className="block text-xs font-semibold text-blue-950">
                    Anything specific tripping you up? (Optional — e.g. “why do we transpose?” or “exam derivation”)
                  </label>
                  <input
                    type="text"
                    value={stuckNote}
                    onChange={(e) => setStuckNote(e.target.value)}
                    placeholder="Type what feels confusing right now, or leave blank…"
                    className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={requestTailoredExplanation}
                  disabled={loadingTailored}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {loadingTailored ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>
                    {answeredCount > 0
                      ? 'Personalise Explanation from My Check'
                      : 'Get Customised Explanation & Practice'}
                  </span>
                </button>
              </div>

              {tailoredError && (
                <p className="mt-2 text-xs font-medium text-rose-700">{tailoredError}</p>
              )}

              {tailoredText && (
                <div className="mt-4 rounded-xl border border-blue-200 bg-white p-5 text-sm text-slate-800">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Tailored to your Quick Check context</span>
                  </div>
                  <RichText text={tailoredText} />
                </div>
              )}
            </div>
          </section>

          {/* ===================== CORE INTUITION + BLOCK B: TRANSLATOR, USE CASE, WHAT-IF, DEMO ===================== */}
          <section id="block-b" className="space-y-6">
            {/* Core Intuition */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Core Understanding (Plain English First)
              </span>
              <p className="mt-1 text-sm font-medium text-slate-900">{lesson.hook}</p>
              <div className="mt-3 rounded-xl bg-slate-50/80 p-4 text-sm text-slate-800">
                <RichText text={lesson.intuition} />
              </div>

              {/* #6 Symbol to Plain English Translator */}
              <div className="mt-6">
                <h3 className="text-base font-bold text-slate-900">
                  Symbol → Plain-English &amp; Why AI Needs It
                </h3>
                <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Symbol</th>
                        <th className="px-4 py-3">Read it in Plain English</th>
                        <th className="px-4 py-3">Why AI / ML uses it</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                      {lesson.translator.map((row, idx) => (
                        <tr key={idx} className="align-top">
                          <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                            <MathTex latex={row.symbol} />
                          </td>
                          <td className="px-4 py-3 text-slate-700">{row.plain}</td>
                          <td className="px-4 py-3 text-slate-600">{row.why}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Real AI Use Case */}
              <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <div className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Real Use Case · {lesson.useCase.title}
                </div>
                <div className="mt-1.5 text-sm text-slate-800">
                  <RichText text={lesson.useCase.story} />
                </div>
              </div>
            </div>

            {/* #7 Interactive What-If & Failure Analysis */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-amber-700">
                <Sliders className="h-4 w-4" />
                <span>Block B · What Breaks Without This + Interactive Slider</span>
              </div>
              <h3 className="mt-1 text-lg font-bold text-slate-900">{lesson.whatIf.question}</h3>
              <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50/60 p-4 text-sm leading-relaxed text-amber-950">
                {lesson.whatIf.failure}
              </p>

              {widgetId ? (
                <div className="mt-4">
                  <WhatIfWidget id={widgetId} />
                </div>
              ) : (
                <p className="mt-3 text-xs text-slate-500">
                  No full simulation needed for this concept — see the 3-minute stepped demo below and the Books &amp; Video helper cards at the bottom for deep visual walkthroughs.
                </p>
              )}
            </div>

            {/* #9 3-Minute "Where is this used?" Demo */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Block B · 3-Minute “Where Is This Used?” Walkthrough
                  </span>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    Concrete numbers from start to payoff
                  </h3>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs text-slate-600">
                  Step {demoIdx + 1} of {lesson.demo.length} · ~
                  {Math.round(lesson.demo.reduce((a, d) => a + d.seconds, 0) / 60)} min total
                </span>
              </div>

              <div className="mt-4 flex gap-1.5">
                {lesson.demo.map((step, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setDemoIdx(i)}
                    className={`h-2 flex-1 rounded-full transition ${
                      i === demoIdx ? 'bg-blue-600' : i < demoIdx ? 'bg-blue-200' : 'bg-slate-200'
                    }`}
                    aria-label={`Jump to demo step ${i + 1}: ${step.title}`}
                  />
                ))}
              </div>

              {lesson.demo[demoIdx] && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-blue-700">
                    <span>
                      {demoIdx + 1}. {lesson.demo[demoIdx].title}
                    </span>
                    <span className="font-mono text-slate-400">~{lesson.demo[demoIdx].seconds}s</span>
                  </div>
                  <div className="mt-2 text-sm text-slate-800">
                    <RichText text={lesson.demo[demoIdx].body} />
                  </div>
                </div>
              )}

              <div className="mt-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setDemoIdx((i) => Math.max(0, i - 1))}
                  disabled={demoIdx === 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </button>
                <button
                  type="button"
                  onClick={() => setDemoIdx((i) => Math.min(lesson.demo.length - 1, i + 1))}
                  disabled={demoIdx === lesson.demo.length - 1}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  Next step <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* #8 One-Page Visual Cheat Sheet */}
            <div
              id="cheat-sheet"
              className="rounded-2xl border-2 border-slate-200 bg-white p-6 print:border print:border-slate-400"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Block B · 1-Page Visual Cheat Sheet
                  </span>
                  <h3 className="mt-0.5 text-lg font-bold text-slate-900">
                    {displayTitle} — At a Glance
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 print:hidden"
                >
                  <Printer className="h-3.5 w-3.5" /> Print Sheet
                </button>
              </div>

              <div className="mt-4 grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                    Core Formulas
                  </div>
                  <div className="mt-2 space-y-3">
                    {lesson.cheatSheet.formulas.map((f, i) => (
                      <div key={i} className="rounded-lg bg-white p-2.5 shadow-2xs">
                        <div className="text-[11px] font-medium text-slate-500">{f.label}</div>
                        <MathTex latex={f.latex} display />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-emerald-50/40 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Key Ideas to Remember
                  </div>
                  <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-700">
                    {lesson.cheatSheet.keyIdeas.map((idea, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-bold text-emerald-600">•</span>
                        <span>{idea}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 bg-rose-50/40 p-4">
                  <div className="text-xs font-semibold uppercase tracking-wider text-rose-700">
                    Common Pitfalls
                  </div>
                  <ul className="mt-2 space-y-2 text-xs leading-relaxed text-slate-700">
                    {lesson.cheatSheet.pitfalls.map((pit, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-bold text-rose-600">!</span>
                        <span>{pit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </section>

          {/* ===================== BLOCK C: SEEING INSIDE SHORTCUT TOOLS ===================== */}
          <section id="block-c" className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
            <div className="mb-4">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-700">
                <Code2 className="h-4 w-4" />
                Block C · Seeing Inside Shortcut Tools
              </span>
              <h2 className="mt-1 text-lg font-bold text-slate-900">
                Color-Matched Equation ↔ Python Code
              </h2>
            </div>

            <CodeMatchBlock codeMatch={lesson.codeMatch} />
          </section>

          {/* ===================== BLOCK D: LEARNING BY DOING + OWN BREAKDOWN ===================== */}
          <section id="block-d" className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
              Block D · Learning by Doing (Math + AI/ML Calibre Check)
            </span>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              Try solving one problem first, then check the 4–5 step breakdown
            </h2>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <div className="text-sm font-medium text-slate-900">
                <RichText text={lesson.practice.problem} />
              </div>

              <div className="mt-4 space-y-3">
                <input
                  type="text"
                  value={studentTry}
                  onChange={(e) => setStudentTry(e.target.value)}
                  placeholder="Jot down your answer or key number before checking…"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setShowHint((h) => !h)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {showHint ? 'Hide Hint' : 'Need a Hint?'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowSteps((s) => !s)}
                    className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {showSteps
                      ? 'Hide Breakdown'
                      : `Show ${lesson.practice.steps.length}-Step Breakdown & Answer`}
                  </button>
                </div>

                {showHint && (
                  <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
                    <strong>Hint:</strong> <RichText text={lesson.practice.hint} />
                  </div>
                )}

                {showSteps && (
                  <div className="space-y-3 rounded-xl border border-emerald-200 bg-white p-4">
                    <div className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-900">
                      Answer: <RichText text={lesson.practice.answer} />
                    </div>
                    <ol className="space-y-2.5">
                      {lesson.practice.steps.map((st, idx) => (
                        <li key={idx} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 text-xs">
                          <div className="font-semibold text-slate-900">
                            Step {idx + 1}: {st.title}
                          </div>
                          <div className="mt-1 text-slate-700">
                            <RichText text={st.body} />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                )}
              </div>
            </div>

            {/* Student's Own Breakdown (#21) */}
            <div className="mt-5 rounded-xl border border-indigo-200 bg-indigo-50/40 p-5">
              <h3 className="text-sm font-bold text-slate-900">
                Steps look hectic? Write your own breakdown or explain it in 60 seconds
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Type how *you* solved the problem or what you think the formula is doing in plain English. The AI will check your reasoning instead of forcing one rigid method.
              </p>

              <textarea
                rows={3}
                value={ownBreakdown}
                onChange={(e) => setOwnBreakdown(e.target.value)}
                placeholder="Example: First I worked out the slopes separately, then multiplied them…"
                className="mt-3 w-full rounded-xl border border-indigo-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
              />

              <div className="mt-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={requestBreakdownReview}
                  disabled={loadingBreakdown || !ownBreakdown.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {loadingBreakdown ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>Check My Breakdown with AI</span>
                </button>
              </div>

              {breakdownError && (
                <p className="mt-2 text-xs font-medium text-rose-700">{breakdownError}</p>
              )}

              {breakdownFeedback && (
                <div className="mt-4 rounded-xl border border-indigo-200 bg-white p-4 text-sm text-slate-800">
                  <RichText text={breakdownFeedback} />
                </div>
              )}
            </div>
          </section>

          {/* ===================== ASK AI FOLLOW-UP ===================== */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <MessageSquare className="h-4 w-4 text-blue-600" />
              <span>Ask any follow-up question on {displayTitle}</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              The tutor already knows your Quick Check answers above — ask about any step, exam variant, or code bug.
            </p>

            {qaMessages.length > 0 && (
              <div className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-4">
                {qaMessages.map((m, i) => (
                  <div
                    key={i}
                    className={`rounded-xl p-3 text-sm ${
                      m.role === 'user'
                        ? 'ml-8 bg-blue-600 text-white'
                        : 'mr-4 border border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {m.role === 'user' ? m.content : <RichText text={m.content} />}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={sendQaMessage} className="mt-3 flex gap-2">
              <input
                type="text"
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder={`Ask anything about ${displayTitle}…`}
                className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loadingQa || !qaInput.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {loadingQa ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>Ask</span>
              </button>
            </form>
          </section>

          {/* ===================== #27 SMART BOOK & VIDEO HELPER CARDS ===================== */}
          <section id="books-videos" className="rounded-2xl border border-slate-200 bg-white p-6 print:hidden">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <BookOpen className="h-4 w-4 text-blue-600" />
              <span>Block E Helper · Books &amp; Video Recommendations</span>
            </div>
            <p className="mt-1 text-sm text-slate-600">
              When you want a full derivation or animated lecture beyond this interactive page, start directly here:
            </p>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <BookOpen className="h-4 w-4 text-indigo-600" />
                  <span>Textbooks (MML &amp; Goodfellow)</span>
                </div>
                {allBooks.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-600">
                    Check <strong>Mathematics for Machine Learning</strong> (Deisenroth, Faisal, Ong) or{' '}
                    <strong>Deep Learning</strong> (Goodfellow et al.) index for {displayTitle}.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                    {allBooks.map((b, i) => (
                      <li key={i} className="rounded-lg bg-white px-3 py-2 shadow-2xs">
                        <span className="font-semibold text-slate-900">
                          {b.book === 'MML'
                            ? 'Mathematics for Machine Learning'
                            : b.book === 'DL'
                            ? 'Deep Learning (Goodfellow)'
                            : b.book}
                        </span>{' '}
                        — {b.ref}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <Video className="h-4 w-4 text-rose-600" />
                  <span>Curated Video Explanations</span>
                </div>
                <div className="mt-2 space-y-2">
                  {(syllabusConcept?.videos ?? []).map((v, i) => (
                    <a
                      key={i}
                      href={v.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs text-slate-800 shadow-2xs transition hover:bg-blue-50"
                    >
                      <div>
                        <div className="font-semibold">{v.title}</div>
                        <div className="text-[11px] text-slate-500">{v.channel}</div>
                      </div>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                    </a>
                  ))}
                  <a
                    href={youtubeSearch(videoQuery ?? `${displayTitle} 3blue1brown OR statquest OR intuition`)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between rounded-lg border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-50"
                  >
                    <span>Search YouTube: “{videoQuery ?? `${displayTitle} intuition`}”</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
