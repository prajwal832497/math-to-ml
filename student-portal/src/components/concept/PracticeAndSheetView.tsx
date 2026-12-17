'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Eye,
  FileText,
  Lightbulb,
  Loader2,
  Printer,
  Send,
  Sparkles,
  Video,
} from 'lucide-react';
import { InlineRichText, MathTex, RichText } from '@/components/RichText';
import { formatBookDisplayName, getBookOnlineUrl, resolveMmlSectionsFromRef } from '@/data/mmlCatalog';
import { youtubeSearch, type CONCEPT_BY_ID } from '@/data/syllabus';
import type { BookRef, CoreConcept, Lesson } from '@/lib/types';
import {
  ErrorStateCard,
  MaskReveal,
  ProgressSubmitButton,
  PulseButton,
  SuccessNotice,
} from '@/components/ui/CystronPrimitives';

type SyllabusConcept = (typeof CONCEPT_BY_ID)[string];

interface Props {
  displayTitle: string;
  lesson: Lesson;
  coreConcepts: CoreConcept[];
  syllabusConcept?: SyllabusConcept;
  allBooks: BookRef[];
  videoQuery?: string;
  comparedAnswer: boolean;
  studentTry: string;
  showHint: boolean;
  showSteps: boolean;
  ownBreakdown: string;
  breakdownFeedback: string | null;
  loadingBreakdown: boolean;
  breakdownError: string | null;
  isOnline: boolean;
  onToggleComparedAnswer: () => void;
  onChangeStudentTry: (v: string) => void;
  onToggleHint: () => void;
  onToggleSteps: () => void;
  onChangeOwnBreakdown: (v: string) => void;
  onRequestBreakdownReview: () => void;
  onPrint: () => void;
  onPrevView: () => void;
}

export function PracticeAndSheetView({
  displayTitle,
  lesson,
  coreConcepts,
  syllabusConcept,
  allBooks,
  videoQuery,
  comparedAnswer,
  studentTry,
  showHint,
  showSteps,
  ownBreakdown,
  breakdownFeedback,
  loadingBreakdown,
  breakdownError,
  isOnline,
  onToggleComparedAnswer,
  onChangeStudentTry,
  onToggleHint,
  onToggleSteps,
  onChangeOwnBreakdown,
  onRequestBreakdownReview,
  onPrint,
  onPrevView,
}: Props) {
  const [breakdownFieldError, setBreakdownFieldError] = useState<string | null>(null);
  const videos = syllabusConcept?.videos ?? [];

  function handleSubmitBreakdown() {
    const clean = ownBreakdown.trim();
    if (clean.length < 10) {
      setBreakdownFieldError(
        'Write at least one short sentence (10+ characters) explaining your steps so AI can give meaningful coaching.'
      );
      return;
    }
    setBreakdownFieldError(null);
    onRequestBreakdownReview();
  }

  return (
    <div className="space-y-6">
      {/* Learning-by-Doing Practice Drill + Offline Self-Comparison */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-700">
            <Sparkles className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">
              Learning by Doing — Practice Check
            </h2>
            <p className="text-xs text-slate-500">
              Try solving with pen and paper first, compare with the reference answer (works offline!), or get AI coaching on your reasoning.
            </p>

            <div className="mt-4 rounded-2xl bg-slate-50/80 p-4 text-sm text-slate-900">
              <RichText text={lesson.practice.problem} />
            </div>

            <div className="mt-4 space-y-2">
              <label
                htmlFor="practice-quick-answer"
                className="block text-xs font-semibold text-slate-700"
              >
                Your Quick Answer / Sketch (works 100% offline):
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="practice-quick-answer"
                  type="text"
                  value={studentTry}
                  onChange={(e) => onChangeStudentTry(e.target.value)}
                  placeholder="Write your final number, direction, or conclusion..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                />
                <PulseButton
                  onClick={onToggleComparedAnswer}
                  className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                  {comparedAnswer ? 'Hide Reference Answer' : 'Compare With Answer'}
                </PulseButton>
              </div>
            </div>

            <MaskReveal open={comparedAnswer}>
              <div className="mt-3 grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:grid-cols-2">
                <div className="rounded-xl bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    What You Wrote
                  </p>
                  <p className="mt-1 text-sm text-slate-800">
                    {studentTry.trim() || 'Nothing typed yet — check the reference steps alongside your scratch work.'}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-200 bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                    Reference Answer
                  </p>
                  <div className="mt-1 text-sm font-medium text-emerald-950">
                    <InlineRichText text={lesson.practice.answer} />
                  </div>
                </div>
              </div>
            </MaskReveal>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                aria-expanded={showHint}
                onClick={onToggleHint}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <Lightbulb className="h-3.5 w-3.5" strokeWidth={1.75} />
                {showHint ? 'Hide Hint' : 'Show Gentle Hint'}
              </button>
              <button
                type="button"
                aria-expanded={showSteps}
                onClick={onToggleSteps}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" strokeWidth={1.75} />
                {showSteps ? 'Hide Step-by-Step Solution' : `Show ${lesson.practice.steps.length}-Step Worked Breakdown`}
              </button>
            </div>

            <MaskReveal open={showHint}>
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-amber-950">
                <span className="font-bold">Hint: </span>
                <InlineRichText text={lesson.practice.hint} />
              </div>
            </MaskReveal>

            <MaskReveal open={showSteps}>
              <div className="mt-3 space-y-2.5 rounded-2xl bg-slate-50/80 p-4">
                {lesson.practice.steps.map((st, idx) => (
                  <div key={idx} className="rounded-xl bg-white p-3">
                    <p className="text-xs font-bold text-blue-700">
                      Step {idx + 1}: {st.title}
                    </p>
                    <div className="mt-1 text-sm text-slate-800">
                      <RichText text={st.body} />
                    </div>
                  </div>
                ))}
              </div>
            </MaskReveal>
          </div>
        </div>

        {/* Share Own 4-Step Breakdown for AI Coaching (#9 Inline Validation, #17 Button Progress, #10 Success) */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <label htmlFor="practice-own-breakdown" className="block text-sm font-bold text-slate-900">
            Explain It Your Way (60-Second Breakdown / Exam Check)
          </label>
          <p className="mt-0.5 text-xs text-slate-500">
            Type your own steps or explain why it works in plain words — AI checks what you nailed and what needs tightening.
          </p>
          <textarea
            id="practice-own-breakdown"
            rows={3}
            value={ownBreakdown}
            aria-invalid={Boolean(breakdownFieldError)}
            aria-describedby={breakdownFieldError ? 'practice-breakdown-err' : undefined}
            onChange={(e) => {
              onChangeOwnBreakdown(e.target.value);
              if (breakdownFieldError) setBreakdownFieldError(null);
            }}
            placeholder="E.g. First I checked vector sizes, then took dot product so..."
            className={`mt-2.5 w-full rounded-2xl border p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none ${
              breakdownFieldError
                ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                : 'border-slate-200 bg-slate-50/50 focus:border-blue-600 focus:bg-white'
            }`}
          />
          {breakdownFieldError && (
            <p id="practice-breakdown-err" role="alert" className="mt-1.5 text-xs font-medium text-rose-600">
              {breakdownFieldError}
            </p>
          )}
          <div className="mt-2.5 flex justify-end">
            <ProgressSubmitButton
              loading={loadingBreakdown}
              disabled={!isOnline}
              onClick={handleSubmitBreakdown}
              idleLabel="Review My Breakdown with AI"
              loadingLabel="Reviewing"
              icon={<Send className="h-4 w-4" strokeWidth={1.75} />}
              loadingIcon={<Loader2 className="h-4 w-4 animate-spin" />}
              className="bg-slate-900 text-sm text-white hover:bg-slate-800"
            />
          </div>
          {breakdownError && (
            <div className="mt-3">
              <ErrorStateCard
                compact
                title="Breakdown review failed"
                message={breakdownError}
                onRetry={handleSubmitBreakdown}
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
          {breakdownFeedback && (
            <div className="mt-3 space-y-2.5">
              <SuccessNotice
                message="Breakdown feedback saved to your Notebook."
                nextAction={
                  <Link href="/my-learning" className="font-semibold text-emerald-800 underline">
                    View in Notebook →
                  </Link>
                }
              />
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-slate-800">
                <RichText text={breakdownFeedback} />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* One-Page Visual Cheat Sheet Card */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" strokeWidth={1.75} />
            <div>
              <h2 className="text-lg font-bold text-slate-900">1-Page Visual Cheat Sheet</h2>
              <p className="text-xs text-slate-500">
                Everything to glance at 5 minutes before class, labs, or internal exams.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onPrint}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Printer className="h-4 w-4" strokeWidth={1.75} /> Print / Save PDF
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-slate-50/70 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Key Equations
            </p>
            <div className="mt-2.5 space-y-2.5">
              {lesson.cheatSheet.formulas.map((f, i) => (
                <div key={i} className="rounded-xl bg-white px-3 py-2">
                  <p className="text-[11px] font-semibold text-slate-500">{f.label}</p>
                  <MathTex latex={f.latex} display />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-50/50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                Core Takeaways
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
                {(lesson.cheatSheet.keyIdeas.length
                  ? lesson.cheatSheet.keyIdeas
                  : coreConcepts.map((c) => `${c.title}: ${c.oneLine}`)
                ).map((idea, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                    <span>
                      <InlineRichText text={idea} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl bg-rose-50/50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-rose-800">
                Common Pitfalls to Avoid
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
                {lesson.cheatSheet.pitfalls.map((pit, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
                    <span>
                      <InlineRichText text={pit} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Recommended Books & Visual Videos */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">
          Recommended Textbook Sections &amp; Intuitive Videos
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} /> Textbook References
            </p>
            {allBooks.length === 0 ? (
              <p className="text-xs text-slate-500">
                Covered in standard RVCE syllabus notes and core references above.
              </p>
            ) : (
              allBooks.map((b, i) => {
                const secs = b.book === 'MML' ? resolveMmlSectionsFromRef(b.ref) : [];
                const onlineUrl = getBookOnlineUrl(b.book);
                return (
                  <div key={i} className="rounded-xl bg-slate-50/80 p-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{formatBookDisplayName(b.book)}</span>
                      {onlineUrl && (
                        <a
                          href={onlineUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                        >
                          Read Online <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    <p className="mt-1 font-medium text-slate-700">{b.ref}</p>
                    {secs.length > 0 && (
                      <p className="mt-1 text-slate-600">
                        Verified MML p.{secs[0].pdfPage}: {secs[0].summary}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>

          <div className="space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              <Video className="h-3.5 w-3.5" strokeWidth={1.75} /> Visual Intuition Videos
            </p>
            {videos.map((v, i) => (
              <a
                key={i}
                href={v.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs hover:border-blue-300 hover:bg-blue-50/40"
              >
                <div>
                  <p className="font-bold text-slate-900">{v.title}</p>
                  <p className="text-slate-600">{v.channel}</p>
                </div>
                <ExternalLink className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              </a>
            ))}
            <a
              href={youtubeSearch(videoQuery ?? `${displayTitle} intuitive visual explanation`)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/50 p-3 text-xs font-semibold text-blue-900 hover:bg-blue-100"
            >
              <span>Search YouTube: {videoQuery ?? `${displayTitle} visual intuition`}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </div>
      </section>

      <div className="flex justify-start">
        <button
          type="button"
          onClick={onPrevView}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Visualise &amp; Code
        </button>
      </div>
    </div>
  );
}
