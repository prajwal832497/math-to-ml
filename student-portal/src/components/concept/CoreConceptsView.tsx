'use client';

import React, { useState } from 'react';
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

interface Props {
  conceptId: string;
  displayTitle: string;
  lesson: Lesson;
  coreConcepts: CoreConcept[];
  allBooks: BookRef[];
  qcAnswers: Record<number, number>;
  unsureQuestions: Record<number, boolean>;
  followUpAnswers: Record<number, number>;
  repairedCoreIds: string[];
  activeRepairIdx: number;
  stuckNote: string;
  tailoredText: string | null;
  loadingTailored: boolean;
  tailoredError: string | null;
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
    <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeConfig.cls}`}>
            <BookOpen className="h-3.5 w-3.5" /> {badgeConfig.label}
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
              <span key={`m-${i}`} className="rounded-md bg-white px-2 py-0.5 border border-slate-200">
                {formatBookDisplayName(b.book)} · {b.ref}
              </span>
            ))}
          {domainRefs.map((b, i) => (
            <span key={`d-${i}`} className="rounded-md bg-white px-2 py-0.5 border border-slate-200">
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
        <div className="flex items-center gap-2">
          <Wrench className="h-4 w-4 text-amber-700" />
          <span className="font-semibold text-amber-950">
            Quick Prerequisite Refresher: {prereq.title}
          </span>
          <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-amber-800 border border-amber-200">
            Sem {prereq.semester} · {prereq.course}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
        >
          Close refresher
        </button>
      </div>
      <p className="mt-2 text-slate-700">{prereq.plain}</p>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {prereqCores.map((pc) => (
          <div key={pc.id} className="rounded-xl border border-amber-200/80 bg-white p-3">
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
  qcAnswers,
  unsureQuestions,
  followUpAnswers,
  repairedCoreIds,
  activeRepairIdx,
  stuckNote,
  tailoredText,
  loadingTailored,
  tailoredError,
  onSelectAnswer,
  onMarkUnsure,
  onAnswerFollowUp,
  onChangeRepairIdx,
  onChangeStuckNote,
  onRequestAiDiagnosis,
  onGoToNextView,
}: Props) {
  const [expandedCoreId, setExpandedCoreId] = useState<string | null>(coreConcepts[0]?.id ?? null);
  const [openPrereqDrawer, setOpenPrereqDrawer] = useState<string | null>(null);
  const [showUseCaseStory, setShowUseCaseStory] = useState(false);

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

  const currentRepair = missedEntries[Math.min(activeRepairIdx, Math.max(0, missedEntries.length - 1))];
  const mathRefs = lesson.mathSubstrateRefs?.length
    ? lesson.mathSubstrateRefs
    : allBooks.filter((b) => b.book === 'MML' || b.book === 'Strang' || b.book === 'Ross');
  const domainRefs = lesson.domainSourceRefs?.length
    ? lesson.domainSourceRefs
    : allBooks.filter((b) => b.book === 'DL' || b.book === 'Other');

  return (
    <div className="space-y-6">
      {/* Calm Hook + Use Case Summary */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-blue-50 p-2.5 text-blue-700">
            <Lightbulb className="h-5 w-5" />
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
                onClick={() => setShowUseCaseStory((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                {showUseCaseStory ? 'Hide Real AI Story' : `Real AI Use Case: ${lesson.useCase.title}`}
              </button>
            </div>
            {showUseCaseStory && (
              <div className="mt-3 rounded-2xl border border-blue-100 bg-blue-50/50 p-4 text-sm text-slate-800">
                <p className="font-semibold text-blue-950">{lesson.useCase.title}</p>
                <div className="mt-1">
                  <RichText text={lesson.useCase.story} />
                </div>
              </div>
            )}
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
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-blue-600" />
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
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800 border border-emerald-200">
              <CheckCircle2 className="h-3.5 w-3.5" /> {repairedCoreIds.length} verified
            </span>
          )}
        </div>

        <div className="mt-4 space-y-3">
          {coreConcepts.map((cc, idx) => {
            const isExpanded = expandedCoreId === cc.id || focusCoreIds.has(cc.id);
            const needsFocus = focusCoreIds.has(cc.id) && !repairedCoreIds.includes(cc.id);
            const isVerified = repairedCoreIds.includes(cc.id);
            const ccPrereq = cc.prereqConceptId ? CONCEPT_BY_ID[cc.prereqConceptId] : undefined;

            return (
              <div
                key={cc.id}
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
                  onClick={() => setExpandedCoreId(isExpanded ? null : cc.id)}
                  className="flex w-full items-start justify-between gap-3 p-4 text-left"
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
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          Focus here — missed in check
                        </span>
                      )}
                      {isVerified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" /> Solid
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{cc.oneLine}</p>
                  </div>
                  <span className="shrink-0 text-xs font-semibold text-blue-700">
                    {isExpanded ? 'Hide' : 'Open'}
                  </span>
                </button>

                {isExpanded && (
                  <div className="border-t border-slate-100 px-4 pb-4 pt-3 space-y-3">
                    <div className="text-sm leading-relaxed text-slate-800">
                      <RichText text={cc.plainEnglish} />
                    </div>
                    {cc.keyEquation && (
                      <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                        <MathTex latex={cc.keyEquation} display />
                      </div>
                    )}
                    <div className="rounded-xl border border-blue-100 bg-blue-50/50 px-3.5 py-2.5 text-sm text-slate-800">
                      <span className="font-semibold text-blue-900">Tiny concrete example: </span>
                      <InlineRichText text={cc.tinyExample} />
                    </div>

                    {ccPrereq && (
                      <div>
                        <button
                          type="button"
                          onClick={() =>
                            setOpenPrereqDrawer((cur) =>
                              cur === `cc-${cc.id}` ? null : `cc-${cc.id}`
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900 hover:bg-amber-100"
                        >
                          <Wrench className="h-3.5 w-3.5" />
                          {openPrereqDrawer === `cc-${cc.id}`
                            ? `Hide refresher for ${ccPrereq.title}`
                            : `Quick refresher on prerequisite: ${ccPrereq.title}`}
                        </button>
                        {openPrereqDrawer === `cc-${cc.id}` && (
                          <PrereqInlineRefresher
                            prereqId={ccPrereq.id}
                            fromConceptId={conceptId}
                            onClose={() => setOpenPrereqDrawer(null)}
                          />
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Diagnostic Quick Check + Instant 1-at-a-time "What Is Wrong?" Adaptive Repair */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Quick Check — Diagnose Any Missing Step</h2>
            <p className="text-xs text-slate-500">
              Pick an option (or click &ldquo;Not sure&rdquo;) to pinpoint the exact misconception right away.
            </p>
          </div>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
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
              <div key={qIdx} className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4">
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
                      <button
                        key={optIdx}
                        type="button"
                        onClick={() => onSelectAnswer(qIdx, optIdx)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-sm transition ${
                          showRight
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-950 font-medium'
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
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  {!hasAnswered && !isUnsure && (
                    <button
                      type="button"
                      onClick={() => onMarkUnsure(qIdx)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    >
                      <HelpCircle className="h-3.5 w-3.5 text-amber-600" />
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
                      disabled={activeRepairIdx === 0}
                      onClick={() => onChangeRepairIdx(Math.max(0, activeRepairIdx - 1))}
                      className="rounded-lg border border-amber-300 bg-white p-1 disabled:opacity-40"
                      aria-label="Previous missed check"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <span>
                      {activeRepairIdx + 1} of {missedEntries.length} items to repair
                    </span>
                    <button
                      type="button"
                      disabled={activeRepairIdx >= missedEntries.length - 1}
                      onClick={() =>
                        onChangeRepairIdx(Math.min(missedEntries.length - 1, activeRepairIdx + 1))
                      }
                      className="rounded-lg border border-amber-300 bg-white p-1 disabled:opacity-40"
                      aria-label="Next missed check"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-3 space-y-2 text-sm text-slate-900">
                <p>
                  <span className="font-bold text-rose-800">Why that choice tripped you up: </span>
                  <InlineRichText text={diag.whatWentWrong} />
                </p>
                <p className="rounded-xl border border-amber-200 bg-white px-3.5 py-2.5 text-slate-800">
                  <span className="font-bold text-emerald-800">Plain-English Repair: </span>
                  <InlineRichText text={diag.plainFix} />
                </p>
                {linkedCore && (
                  <p className="text-xs text-slate-700">
                    Related Core Concept highlighted above:{' '}
                    <button
                      type="button"
                      onClick={() => setExpandedCoreId(linkedCore.id)}
                      className="font-semibold text-blue-700 underline"
                    >
                      #{coreConcepts.findIndex((c) => c.id === linkedCore.id) + 1} {linkedCore.title}
                    </button>
                  </p>
                )}
              </div>

              {/* Verification Follow-Up Check inside the Repair Card */}
              {followUp && (
                <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5">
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
                        <button
                          key={fIdx}
                          type="button"
                          onClick={() => onAnswerFollowUp(currentRepair.qIdx, fIdx, linkedCore?.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            correctThis
                              ? 'border-emerald-400 bg-emerald-50 text-emerald-900 font-semibold'
                              : wrongThis
                                ? 'border-rose-300 bg-rose-50 text-rose-800'
                                : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-blue-50'
                          }`}
                        >
                          <InlineRichText text={fOpt} />
                        </button>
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
                    onClick={() =>
                      setOpenPrereqDrawer((cur) =>
                        cur === `repair-${currentRepair.qIdx}` ? null : `repair-${currentRepair.qIdx}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-950 hover:bg-amber-100"
                  >
                    <Wrench className="h-3.5 w-3.5" />
                    {openPrereqDrawer === `repair-${currentRepair.qIdx}`
                      ? `Hide prerequisite refresher`
                      : `Still shaky? Open quick refresher on prerequisite: ${repairPrereq.title}`}
                  </button>
                  {openPrereqDrawer === `repair-${currentRepair.qIdx}` && (
                    <PrereqInlineRefresher
                      prereqId={repairPrereq.id}
                      fromConceptId={conceptId}
                      onClose={() => setOpenPrereqDrawer(null)}
                    />
                  )}
                </div>
              )}
            </div>
          );
        })()}

        {/* Adaptable AI Diagnosis Enhancement */}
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
              value={stuckNote}
              onChange={(e) => onChangeStuckNote(e.target.value)}
              placeholder="Optional: tell AI what specifically feels confusing (e.g. why divide by length?)"
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400"
            />
            <button
              type="button"
              disabled={loadingTailored}
              onClick={onRequestAiDiagnosis}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {loadingTailored ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              Adapt Explanation with AI
            </button>
          </div>

          {tailoredError && (
            <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {tailoredError}
            </p>
          )}

          {tailoredText && (
            <div className="mt-4 rounded-2xl border border-blue-200 bg-white p-4 text-sm text-slate-800">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-700">
                <Sparkles className="h-3.5 w-3.5" /> Personalized AI Diagnosis
              </div>
              <RichText text={tailoredText} />
            </div>
          )}
        </div>
      </section>

      {/* Calm View Switch Footer */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={onGoToNextView}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Next: Visualise &amp; Code Match <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
