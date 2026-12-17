'use client';

import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  HelpCircle,
  Layers,
  Lightbulb,
  Loader2,
  Sparkles,
  Wrench,
  XCircle,
} from 'lucide-react';
import { InlineRichText, MathTex, RichText } from '@/components/RichText';
import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { formatBookDisplayName, getBookOnlineUrl, resolveMmlSectionsFromRef } from '@/data/mmlCatalog';
import { CONCEPT_BY_ID } from '@/data/syllabus';
import type { BookRef, CoreConcept, DistractorDiagnosis, Lesson, QuickCheckQ } from '@/lib/types';
import {
  EmptyStateCard,
  ErrorStateCard,
  FollowThroughBadge,
  MaskReveal,
  ProgressSubmitButton,
  PulseButton,
  StaggerRow,
  SuccessNotice,
} from '@/components/ui/CystronPrimitives';

interface Props {
  conceptId: string;
  displayTitle: string;
  lesson: Lesson;
  coreConcepts: CoreConcept[];
  allBooks: BookRef[];
  expandedCoreId: string | null;
  dismissedFocusIds: string[];
  openPrereqDrawer: string | null;
  showUseCaseStory: boolean;
  qcAnswers: Record<number, number>;
  unsureQuestions: Record<number, boolean>;
  followUpAnswers: Record<number, number>;
  repairedCoreIds: string[];
  activeRepairIdx: number;
  stuckNote: string;
  tailoredText: string | null;
  loadingTailored: boolean;
  tailoredError: string | null;
  isOnline: boolean;
  onChangeExpandedCoreId: (id: string | null) => void;
  onToggleDismissFocus: (id: string) => void;
  onChangeOpenPrereqDrawer: (drawerKey: string | null) => void;
  onToggleUseCaseStory: () => void;
  onSelectAnswer: (qIdx: number, optIdx: number) => void;
  onMarkUnsure: (qIdx: number) => void;
  onAnswerFollowUp: (qIdx: number, optIdx: number, coreConceptId?: string) => void;
  onChangeRepairIdx: (nextIdx: number) => void;
  onChangeStuckNote: (val: string) => void;
  onRequestAiDiagnosis: () => void;
  onGoToNextView: () => void;
}

function buildFallbackDiagnosis(q: QuickCheckQ, pickedIdx: number | null, displayTitle: string): DistractorDiagnosis {
  if (pickedIdx !== null && q.diagnoses?.[pickedIdx]) {
    return q.diagnoses[pickedIdx];
  }
  return {
    misconceptionTag: 'check-core-idea',
    whatWentWrong:
      pickedIdx === null
        ? `No problem if this feels fuzzy right now — let’s pinpoint the missing idea inside "${displayTitle}".`
        : `You chose "${q.options[pickedIdx]}", whereas the correct intuition is "${q.options[q.answer]}".`,
    plainFix: q.why,
    bookSectionHint: undefined,
  };
}

function GroundingBadge({
  tier,
  mathRefs,
  domainRefs,
}: {
  tier: Lesson['groundingTier'];
  mathRefs: BookRef[];
  domainRefs: BookRef[];
}) {
  const mmlSections = mathRefs
    .filter((b) => b.book === 'MML')
    .flatMap((b) => resolveMmlSectionsFromRef(b.ref));

  const badgeConfig =
    tier === 'mml-direct'
      ? {
          cls: 'border-emerald-200 bg-emerald-50 text-emerald-900',
          label: 'MML Textbook Grounded',
        }
      : tier === 'goodfellow-fallback'
        ? {
            cls: 'border-indigo-200 bg-indigo-50 text-indigo-900',
            label: 'MML Math + Goodfellow DL',
          }
        : {
            cls: 'border-slate-200 bg-slate-100 text-slate-800',
            label: 'RVCE Syllabus & Reference Text',
          };

  return (
    <div className="rounded-2xl bg-slate-50/80 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeConfig.cls}`}>
            <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} /> {badgeConfig.label}
          </span>
          {mmlSections.slice(0, 3).map((sec) => (
            <span
              key={sec.section}
              title={sec.summary}
              className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-xs font-medium text-emerald-800"
            >
              MML §{sec.section}: {sec.title} (p.{sec.pdfPage})
            </span>
          ))}
        </div>
        {mmlSections.length > 0 && (
          <a
            href={getBookOnlineUrl('MML') ?? 'https://mml-book.github.io/'}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline"
          >
            Free MML Book PDF <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>
      {(domainRefs.length > 0 || (mmlSections.length === 0 && mathRefs.length > 0)) && (
        <div className="mt-2 flex flex-wrap gap-2 text-xs text-slate-600">
          {mathRefs
            .filter((b) => b.book !== 'MML')
            .map((b, i) => (
              <span key={`m-${i}`} className="rounded-md border border-slate-200 bg-white px-2 py-0.5">
                {formatBookDisplayName(b.book)} · {b.ref}
              </span>
            ))}
          {domainRefs.map((b, i) => (
            <span key={`d-${i}`} className="rounded-md border border-slate-200 bg-white px-2 py-0.5">
              {formatBookDisplayName(b.book)} · {b.ref}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function PrereqInlineRefresher({
  prereqId,
  fromConceptId,
  onClose,
}: {
  prereqId: string;
  fromConceptId: string;
  onClose: () => void;
}) {
  const prereq = CONCEPT_BY_ID[prereqId];
  if (!prereq) return null;
  const prereqCores = getCoreConceptsForTopic(prereq).slice(0, 2);

  return (
    <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50/70 p-4 text-sm text-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Wrench className="h-4 w-4 text-amber-700" strokeWidth={1.75} />
          <span className="font-semibold text-amber-950">
            Quick Prerequisite Refresher: {prereq.title}
          </span>
          <span className="rounded-full border border-amber-200 bg-white px-2 py-0.5 text-[11px] font-medium text-amber-800">
            Sem {prereq.semester} · {prereq.course}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[34px] rounded-lg border border-amber-200 bg-white px-3 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
        >
          Close refresher
        </button>
      </div>
      <p className="mt-2 text-slate-700">{prereq.plain}</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {prereqCores.map((pc) => (
          <div key={pc.id} className="rounded-xl bg-white p-3">
            <p className="text-xs font-bold text-slate-900">{pc.title}</p>
            <p className="mt-1 text-xs text-slate-600">{pc.plainEnglish}</p>
            {pc.keyEquation && (
              <div className="mt-1.5 rounded-lg bg-slate-50 px-2 py-1 text-xs">
                <MathTex latex={pc.keyEquation} display />
              </div>
            )}
            <p className="mt-1.5 text-xs text-slate-700">
              <span className="font-semibold">Tiny example: </span>
              <InlineRichText text={pc.tinyExample} />
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 flex justify-end">
        <Link
          href={`/concept/${prereq.id}/?returnTo=${encodeURIComponent(`/concept/${fromConceptId}/`)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 hover:underline"
        >
          Need a deeper dive? Open full {prereq.title} lesson <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}

export function CoreConceptsView({
  conceptId,
  displayTitle,
  lesson,
  coreConcepts,
  allBooks,
  expandedCoreId,
  dismissedFocusIds,
  openPrereqDrawer,
  showUseCaseStory,
  qcAnswers,
  unsureQuestions,
  followUpAnswers,
  repairedCoreIds,
  activeRepairIdx,
  stuckNote,
  tailoredText,
  loadingTailored,
  tailoredError,
  isOnline,
  onChangeExpandedCoreId,
  onToggleDismissFocus,
  onChangeOpenPrereqDrawer,
  onToggleUseCaseStory,
  onSelectAnswer,
  onMarkUnsure,
  onAnswerFollowUp,
  onChangeRepairIdx,
  onChangeStuckNote,
  onRequestAiDiagnosis,
  onGoToNextView,
}: Props) {
  const missedEntries = lesson.quickCheck.flatMap((q, idx) => {
    const picked = qcAnswers[idx];
    const isUnsure = Boolean(unsureQuestions[idx]);
    const isWrong = picked !== undefined && picked !== q.answer;
    if (!isWrong && !isUnsure) return [];
    return [{ qIdx: idx, q, picked: picked ?? null, isUnsure }];
  });

  const focusCoreIds = new Set(
    missedEntries.map((m) => m.q.coreConceptId).filter((id): id is string => Boolean(id))
  );

  // Clamp repair index safely whenever missedEntries shrinks (fixes Audit Bug #2)
  const safeRepairIdx = Math.min(activeRepairIdx, Math.max(0, missedEntries.length - 1));
  const currentRepair = missedEntries[safeRepairIdx];

  const mathRefs = lesson.mathSubstrateRefs?.length
    ? lesson.mathSubstrateRefs
    : allBooks.filter((b) => b.book === 'MML' || b.book === 'Strang' || b.book === 'Ross');
  const domainRefs = lesson.domainSourceRefs?.length
    ? lesson.domainSourceRefs
    : allBooks.filter((b) => b.book === 'DL' || b.book === 'Other');

  function focusAndScrollToCore(id: string) {
    if (dismissedFocusIds.includes(id)) {
      onToggleDismissFocus(id);
    }
    onChangeExpandedCoreId(id);
    const el = document.getElementById(`core-card-${id}`);
    if (el) {
      const prefersReduced =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      el.scrollIntoView({ behavior: prefersReduced ? 'auto' : 'smooth', block: 'center' });
    }
  }

  return (
    <div className="space-y-6">
      {/* Calm Hook + Use Case Summary */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-blue-50 p-2.5 text-blue-700">
            <Lightbulb className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-slate-900">Why this matters — in plain English first</h2>
            <div className="mt-1.5 text-sm leading-relaxed text-slate-700">
              <InlineRichText text={lesson.hook} />
            </div>
            <div className="mt-2.5 text-sm leading-relaxed text-slate-700">
              <RichText text={lesson.intuition} />
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-expanded={showUseCaseStory}
                onClick={onToggleUseCaseStory}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-600" strokeWidth={1.75} />
                {showUseCaseStory ? 'Hide Real AI Story' : `Real AI Use Case: ${lesson.useCase.title}`}
              </button>
            </div>
            <MaskReveal open={showUseCaseStory}>
              <div className="mt-3 rounded-2xl bg-blue-50/60 p-4 text-sm text-slate-800">
                <p className="font-semibold text-blue-950">{lesson.useCase.title}</p>
                <div className="mt-1">
                  <RichText text={lesson.useCase.story} />
                </div>
              </div>
            </MaskReveal>
          </div>
        </div>

        <div className="mt-5">
          <GroundingBadge
            tier={lesson.groundingTier ?? 'outside-mml-dl'}
            mathRefs={mathRefs}
            domainRefs={domainRefs}
          />
        </div>
      </section>

      {/* Core Concepts Breakdown (3–5 digestible pieces) */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" strokeWidth={1.75} />
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Core Concepts ({coreConcepts.length} bite-sized pieces)
              </h2>
              <p className="text-xs text-slate-500">
                Understand each building block in plain words + small numbers before reading formal equations.
              </p>
            </div>
          </div>
          {repairedCoreIds.length > 0 && (
            <FollowThroughBadge className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> {repairedCoreIds.length} verified
            </FollowThroughBadge>
          )}
        </div>

        {coreConcepts.length === 0 ? (
          <EmptyStateCard
            className="mt-4"
            icon={<Layers className="h-5 w-5 text-blue-600" />}
            title="No core concepts loaded yet"
            description="Jump into the visual walkthrough or ask AI to enhance this topic with structured Core Concepts."
            action={
              <button
                type="button"
                onClick={onGoToNextView}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <span>Open Visualise &amp; Code</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            }
          />
        ) : (
          <div className="mt-4 space-y-3">
            {coreConcepts.map((cc, idx) => {
              const autoFocusOpen = focusCoreIds.has(cc.id) && !dismissedFocusIds.includes(cc.id);
              const isExpanded = expandedCoreId === cc.id || autoFocusOpen;
              const needsFocus = focusCoreIds.has(cc.id) && !repairedCoreIds.includes(cc.id);
              const isVerified = repairedCoreIds.includes(cc.id);
              const ccPrereq = cc.prereqConceptId ? CONCEPT_BY_ID[cc.prereqConceptId] : undefined;

              return (
                <StaggerRow key={cc.id} index={idx}>
                  <div
                    id={`core-card-${cc.id}`}
                    className={`rounded-2xl border transition ${
                      needsFocus
                        ? 'border-amber-300 bg-amber-50/40'
                        : isVerified
                          ? 'border-emerald-200 bg-emerald-50/20'
                          : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => {
                        if (isExpanded) {
                          if (expandedCoreId === cc.id) onChangeExpandedCoreId(null);
                          if (focusCoreIds.has(cc.id) && !dismissedFocusIds.includes(cc.id)) {
                            onToggleDismissFocus(cc.id);
                          }
                        } else {
                          if (dismissedFocusIds.includes(cc.id)) {
                            onToggleDismissFocus(cc.id);
                          }
                          onChangeExpandedCoreId(cc.id);
                        }
                      }}
                      className="flex min-h-[48px] w-full items-start justify-between gap-3 p-4 text-left"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-[11px] font-bold text-white">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-bold text-slate-900">{cc.title}</span>
                          {cc.bookRef && (
                            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                              {cc.bookRef.book === 'MML' ? 'MML' : cc.bookRef.book} {cc.bookRef.ref}
                            </span>
                          )}
                          {needsFocus && (
                            <FollowThroughBadge className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                              Focus here — missed in check
                            </FollowThroughBadge>
                          )}
                          {isVerified && (
                            <FollowThroughBadge className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                              <CheckCircle2 className="h-3 w-3" /> Solid
                            </FollowThroughBadge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{cc.oneLine}</p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-blue-700">
                        {isExpanded ? 'Hide' : 'Open'}
                      </span>
                    </button>

                    <MaskReveal open={isExpanded}>
                      <div className="space-y-3 border-t border-slate-100 px-4 pb-4 pt-3">
                        <div className="text-sm leading-relaxed text-slate-800">
                          <RichText text={cc.plainEnglish} />
                        </div>
                        {cc.keyEquation && (
                          <div className="rounded-xl bg-slate-50 px-3 py-2">
                            <MathTex latex={cc.keyEquation} display />
                          </div>
                        )}
                        <div className="rounded-xl bg-blue-50/50 px-3.5 py-2.5 text-sm text-slate-800">
                          <span className="font-semibold text-blue-900">Tiny concrete example: </span>
                          <InlineRichText text={cc.tinyExample} />
                        </div>

                        {ccPrereq && (
                          <div>
                            <button
                              type="button"
                              aria-expanded={openPrereqDrawer === `cc-${cc.id}`}
                              onClick={() =>
                                onChangeOpenPrereqDrawer(
                                  openPrereqDrawer === `cc-${cc.id}` ? null : `cc-${cc.id}`
                                )
                              }
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                            >
                              <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />
                              {openPrereqDrawer === `cc-${cc.id}`
                                ? `Hide refresher for ${ccPrereq.title}`
                                : `Quick refresher on prerequisite: ${ccPrereq.title}`}
                            </button>
                            <MaskReveal open={openPrereqDrawer === `cc-${cc.id}`}>
                              <PrereqInlineRefresher
                                prereqId={ccPrereq.id}
                                fromConceptId={conceptId}
                                onClose={() => onChangeOpenPrereqDrawer(null)}
                              />
                            </MaskReveal>
                          </div>
                        )}
                      </div>
                    </MaskReveal>
                  </div>
                </StaggerRow>
              );
            })}
          </div>
        )}
      </section>

      {/* Diagnostic Quick Check + Instant 1-at-a-time "What Is Wrong?" Adaptive Repair */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Quick Check — Diagnose Any Missing Step</h2>
            <p className="text-xs text-slate-500">
              Pick an option (or click &ldquo;Not sure&rdquo;) to pinpoint the exact misconception right away.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 font-mono text-xs font-semibold text-slate-700 tabular-nums">
            {Object.keys(qcAnswers).length + Object.keys(unsureQuestions).length} / {lesson.quickCheck.length} checked
          </span>
        </div>

        <div className="mt-4 space-y-4">
          {lesson.quickCheck.map((q, qIdx) => {
            const picked = qcAnswers[qIdx];
            const isUnsure = Boolean(unsureQuestions[qIdx]);
            const hasAnswered = picked !== undefined;
            const isCorrect = hasAnswered && picked === q.answer;
            const linkedCore = q.coreConceptId
              ? coreConcepts.find((c) => c.id === q.coreConceptId)
              : undefined;

            return (
              <div key={qIdx} className="rounded-2xl bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900">
                    <span className="mr-1.5 text-slate-500">Q{qIdx + 1}.</span>
                    <InlineRichText text={q.q} />
                  </div>
                  {linkedCore && (
                    <span className="rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                      Core Concept: {linkedCore.title}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = picked === optIdx;
                    const showRight = (hasAnswered || isUnsure) && optIdx === q.answer;
                    const showWrong = isSelected && optIdx !== q.answer;

                    return (
                      <PulseButton
                        key={optIdx}
                        onClick={() => onSelectAnswer(qIdx, optIdx)}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                          showRight
                            ? 'border-emerald-400 bg-emerald-50 font-medium text-emerald-950'
                            : showWrong
                              ? 'border-rose-300 bg-rose-50 text-rose-900'
                              : isSelected
                                ? 'border-blue-500 bg-blue-50 text-blue-950'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40'
                        }`}
                      >
                        <span>
                          <InlineRichText text={opt} />
                        </span>
                        {showRight && <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />}
                        {showWrong && <XCircle className="h-4 w-4 shrink-0 text-rose-500" />}
                      </PulseButton>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  {!hasAnswered && !isUnsure && (
                    <button
                      type="button"
                      onClick={() => onMarkUnsure(qIdx)}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-amber-600" strokeWidth={1.75} />
                      I&apos;m not sure — show me what I might be missing
                    </button>
                  )}
                  {isCorrect && (
                    <p className="text-xs font-medium text-emerald-800">
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                      Spot on! <InlineRichText text={q.why} />
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Focused 1-at-a-Time Instant "What Is Wrong?" Adaptive Diagnosis Card */}
        {currentRepair && (() => {
          const diag = buildFallbackDiagnosis(currentRepair.q, currentRepair.picked, displayTitle);
          const linkedCore = currentRepair.q.coreConceptId
            ? coreConcepts.find((c) => c.id === currentRepair.q.coreConceptId)
            : coreConcepts[0];
          const followUp = currentRepair.q.followUpCheck;
          const fuPicked = followUpAnswers[currentRepair.qIdx];
          const repairPrereq = diag.prereqConceptId ? CONCEPT_BY_ID[diag.prereqConceptId] : undefined;

          return (
            <div className="mt-5 rounded-2xl border-2 border-amber-300 bg-amber-50/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-amber-900 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
                    What Is Wrong &amp; Fix (Q{currentRepair.qIdx + 1})
                  </span>
                  <span className="rounded-full border border-amber-300 bg-white px-2.5 py-0.5 text-xs font-medium text-amber-900">
                    Focus: {diag.misconceptionTag.replace(/-/g, ' ')}
                  </span>
                  {diag.bookSectionHint && (
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-900">
                      {diag.bookSectionHint}
                    </span>
                  )}
                </div>

                {missedEntries.length > 1 && (
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-950">
                    <button
                      type="button"
                      disabled={safeRepairIdx === 0}
                      onClick={() => onChangeRepairIdx(Math.max(0, safeRepairIdx - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-300 bg-white disabled:opacity-40"
                      aria-label="Previous missed check"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <span className="tabular-nums">
                      {safeRepairIdx + 1} of {missedEntries.length} items to repair
                    </span>
                    <button
                      type="button"
                      disabled={safeRepairIdx >= missedEntries.length - 1}
                      onClick={() =>
                        onChangeRepairIdx(Math.min(missedEntries.length - 1, safeRepairIdx + 1))
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-amber-300 bg-white disabled:opacity-40"
                      aria-label="Next missed check"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-2 text-sm text-slate-900">
                <p>
                  <span className="font-bold text-rose-800">Why that choice tripped you up: </span>
                  <InlineRichText text={diag.whatWentWrong} />
                </p>
                <p className="rounded-xl bg-white px-3.5 py-2.5 text-slate-800">
                  <span className="font-bold text-emerald-800">Plain-English Repair: </span>
                  <InlineRichText text={diag.plainFix} />
                </p>
                {linkedCore && (
                  <p className="text-xs text-slate-700">
                    Related Core Concept highlighted above:{' '}
                    <button
                      type="button"
                      onClick={() => focusAndScrollToCore(linkedCore.id)}
                      className="font-semibold text-blue-700 underline"
                    >
                      #{coreConcepts.findIndex((c) => c.id === linkedCore.id) + 1} {linkedCore.title}
                    </button>
                  </p>
                )}
              </div>

              {/* Verification Follow-Up Check inside the Repair Card */}
              {followUp && (
                <div className="mt-4 rounded-xl bg-white p-3.5">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Quick Check to Lock In Repair
                  </p>
                  <div className="mt-1 text-sm font-semibold text-slate-900">
                    <InlineRichText text={followUp.q} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {followUp.options.map((fOpt, fIdx) => {
                      const pickedThis = fuPicked === fIdx;
                      const correctThis = fuPicked !== undefined && fIdx === followUp.answer;
                      const wrongThis = pickedThis && fIdx !== followUp.answer;
                      return (
                        <PulseButton
                          key={fIdx}
                          onClick={() => onAnswerFollowUp(currentRepair.qIdx, fIdx, linkedCore?.id)}
                          className={`min-h-[36px] rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            correctThis
                              ? 'border-emerald-400 bg-emerald-50 font-semibold text-emerald-900'
                              : wrongThis
                                ? 'border-rose-300 bg-rose-50 text-rose-800'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-blue-50'
                          }`}
                        >
                          <InlineRichText text={fOpt} />
                        </PulseButton>
                      );
                    })}
                  </div>
                  {fuPicked !== undefined && (
                    <p
                      className={`mt-2 text-xs font-medium ${
                        fuPicked === followUp.answer ? 'text-emerald-800' : 'text-rose-700'
                      }`}
                    >
                      {fuPicked === followUp.answer ? 'Locked in! ' : 'Try another option — '}
                      <InlineRichText text={followUp.why} />
                    </p>
                  )}
                </div>
              )}

              {/* Inline Depth-1 Prerequisite Refresher Drawer */}
              {repairPrereq && (
                <div className="mt-3">
                  <button
                    type="button"
                    aria-expanded={openPrereqDrawer === `repair-${currentRepair.qIdx}`}
                    onClick={() =>
                      onChangeOpenPrereqDrawer(
                        openPrereqDrawer === `repair-${currentRepair.qIdx}`
                          ? null
                          : `repair-${currentRepair.qIdx}`
                      )
                    }
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                  >
                    <Wrench className="h-3.5 w-3.5" strokeWidth={1.75} />
                    {openPrereqDrawer === `repair-${currentRepair.qIdx}`
                      ? 'Hide prerequisite refresher'
                      : `Still shaky? Open quick refresher on prerequisite: ${repairPrereq.title}`}
                  </button>
                  <MaskReveal open={openPrereqDrawer === `repair-${currentRepair.qIdx}`}>
                    <PrereqInlineRefresher
                      prereqId={repairPrereq.id}
                      fromConceptId={conceptId}
                      onClose={() => onChangeOpenPrereqDrawer(null)}
                    />
                  </MaskReveal>
                </div>
              )}
            </div>
          );
        })()}

        {/* Adaptable AI Diagnosis Enhancement (#17 Button to Progress, #3 Error Recovery, #10 Success) */}
        <div className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Want AI to adapt even closer to where you’re stuck?
              </h3>
              <p className="text-xs text-slate-600">
                Shares your Quick Check results + optional note so AI repairs your exact missing intuition.
              </p>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              aria-label="Optional note about what feels confusing"
              value={stuckNote}
              onChange={(e) => onChangeStuckNote(e.target.value)}
              placeholder="Optional: tell AI what specifically feels confusing (e.g. why divide by length?)"
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <ProgressSubmitButton
              loading={loadingTailored}
              disabled={!isOnline}
              onClick={onRequestAiDiagnosis}
              idleLabel="Adapt Explanation with AI"
              loadingLabel="Tailoring"
              icon={<Sparkles className="h-4 w-4" strokeWidth={1.75} />}
              loadingIcon={<Loader2 className="h-4 w-4 animate-spin" />}
              className="bg-blue-700 text-sm text-white hover:bg-blue-800"
            />
          </div>

          {tailoredError && (
            <div className="mt-3">
              <ErrorStateCard
                compact
                title="Could not tailor explanation"
                message={tailoredError}
                onRetry={onRequestAiDiagnosis}
                secondaryAction={
                  <Link
                    href="/settings"
                    className="inline-flex min-h-[34px] items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    API Settings
                  </Link>
                }
              />
            </div>
          )}

          {tailoredText && (
            <div className="mt-4 space-y-2.5">
              <SuccessNotice
                message="Personalized diagnosis saved to your Notebook."
                nextAction={
                  <Link href="/my-learning" className="font-semibold text-emerald-800 underline">
                    View in Notebook →
                  </Link>
                }
              />
              <div className="rounded-2xl border border-blue-200 bg-white p-4 text-sm text-slate-800">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-700">
                  <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} /> Personalized AI Diagnosis
                </div>
                <RichText text={tailoredText} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Calm View Switch Footer */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onGoToNextView}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Next: Visualise &amp; Code Match <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
