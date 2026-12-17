'use client';

import React, { useState } from 'react';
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

type SyllabusConcept = (typeof CONCEPT_BY_ID)[string];

interface Props {
  displayTitle: string;
  lesson: Lesson;
  coreConcepts: CoreConcept[];
  syllabusConcept?: SyllabusConcept;
  allBooks: BookRef[];
  videoQuery?: string;
  studentTry: string;
  showHint: boolean;
  showSteps: boolean;
  ownBreakdown: string;
  breakdownFeedback: string | null;
  loadingBreakdown: boolean;
  breakdownError: string | null;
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
  studentTry,
  showHint,
  showSteps,
  ownBreakdown,
  breakdownFeedback,
  loadingBreakdown,
  breakdownError,
  onChangeStudentTry,
  onToggleHint,
  onToggleSteps,
  onChangeOwnBreakdown,
  onRequestBreakdownReview,
  onPrint,
  onPrevView,
}: Props) {
  const [comparedAnswer, setComparedAnswer] = useState(false);
  const videos = syllabusConcept?.videos ?? [];

  return (
    <div className="space-y-6">
      {/* Learning-by-Doing Practice Drill + Offline Self-Comparison */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-700">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">
              Learning by Doing — Practice Check
            </h2>
            <p className="text-xs text-slate-500">
              Try solving with pen and paper first, compare with the reference answer (works offline!), or get AI coaching on your reasoning.
            </p>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-900">
              <RichText text={lesson.practice.problem} />
            </div>

            <div className="mt-4 space-y-2">
              <label className="block text-xs font-semibold text-slate-700">
                Your Quick Answer / Sketch (works 100% offline):
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={studentTry}
                  onChange={(e) => onChangeStudentTry(e.target.value)}
                  placeholder="Write your final number, direction, or conclusion..."
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setComparedAnswer((v) => !v)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {comparedAnswer ? 'Hide Reference Answer' : 'Compare With Answer'}
                </button>
              </div>
            </div>

            {comparedAnswer && (
              <div className="mt-3 grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                    What You Wrote
                  </p>
                  <p className="mt-1 text-sm text-slate-800">
                    {studentTry.trim() || 'Nothing typed yet — check the reference steps alongside your scratch work.'}
                  </p>
                </div>
                <div className="rounded-xl border border-emerald-300 bg-white p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                    Reference Answer
                  </p>
                  <div className="mt-1 text-sm font-medium text-emerald-950">
                    <InlineRichText text={lesson.practice.answer} />
                  </div>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onToggleHint}
                className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                <Lightbulb className="h-3.5 w-3.5" />
                {showHint ? 'Hide Hint' : 'Show Gentle Hint'}
              </button>
              <button
                type="button"
                onClick={onToggleSteps}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Eye className="h-3.5 w-3.5" />
                {showSteps ? 'Hide Step-by-Step Solution' : `Show ${lesson.practice.steps.length}-Step Worked Breakdown`}
              </button>
            </div>

            {showHint && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-sm text-amber-950">
                <span className="font-bold">Hint: </span>
                <InlineRichText text={lesson.practice.hint} />
              </div>
            )}

            {showSteps && (
              <div className="mt-3 space-y-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                {lesson.practice.steps.map((st, idx) => (
                  <div key={idx} className="rounded-xl border border-slate-200 bg-white p-3">
                    <p className="text-xs font-bold text-blue-700">
                      Step {idx + 1}: {st.title}
                    </p>
                    <div className="mt-1 text-sm text-slate-800">
                      <RichText text={st.body} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Share Own 4-Step Breakdown for AI Coaching */}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <h3 className="text-sm font-bold text-slate-900">
            Explain It Your Way (60-Second Breakdown / Exam Check)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Type your own steps or explain why it works in plain words — AI checks what you nailed and what needs tightening.
          </p>
          <textarea
            rows={3}
            value={ownBreakdown}
            onChange={(e) => onChangeOwnBreakdown(e.target.value)}
            placeholder="E.g. First I checked vector sizes, then took dot product so..."
            className="mt-2.5 w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-3 text-sm text-slate-900 placeholder:text-slate-400"
          />
          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              disabled={loadingBreakdown || !ownBreakdown.trim()}
              onClick={onRequestBreakdownReview}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {loadingBreakdown ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              Review My Breakdown with AI
            </button>
          </div>
          {breakdownError && (
            <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {breakdownError}
            </p>
          )}
          {breakdownFeedback && (
            <div className="mt-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm text-slate-800">
              <RichText text={breakdownFeedback} />
            </div>
          )}
        </div>
      </section>

      {/* One-Page Visual Cheat Sheet Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-blue-600" />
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Printer className="h-4 w-4" /> Print / Save PDF
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Key Equations
            </p>
            <div className="mt-2.5 space-y-2.5">
              {lesson.cheatSheet.formulas.map((f, i) => (
                <div key={i} className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                  <p className="text-[11px] font-semibold text-slate-500">{f.label}</p>
                  <MathTex latex={f.latex} display />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                Core Takeaways
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
                {(lesson.cheatSheet.keyIdeas.length
                  ? lesson.cheatSheet.keyIdeas
                  : coreConcepts.map((c) => `${c.title}: ${c.oneLine}`)
                ).map((idea, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-600" />
                    <span>
                      <InlineRichText text={idea} />
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-rose-800">
                Common Pitfalls to Avoid
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
                {lesson.cheatSheet.pitfalls.map((pit, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-500" />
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
      <section className="rounded-3xl border border-slate-200 bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">
          Recommended Textbook Sections &amp; Intuitive Videos
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-2.5">
            <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
              <BookOpen className="h-3.5 w-3.5" /> Textbook References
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
                  <div key={i} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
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
              <Video className="h-3.5 w-3.5" /> Visual Intuition Videos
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
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Visualise &amp; Code
        </button>
      </div>
    </div>
  );
}
