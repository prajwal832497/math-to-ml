'use client';

import React from 'react';
import { InlineRichText, MathTex } from '@/components/RichText';
import type { CoreConcept, Lesson } from '@/lib/types';

interface Props {
  displayTitle: string;
  courseLabel?: string;
  lesson: Lesson;
  coreConcepts: CoreConcept[];
}

/**
 * Clean print-only summary rendered in `hidden print:block` so triggering
 * "Print Cheat Sheet" from ANY of the 3 active views always outputs a crisp
 * 1–2 page reference sheet without button/tab chrome.
 */
export function PrintableCheatSheet({ displayTitle, courseLabel, lesson, coreConcepts }: Props) {
  return (
    <div className="hidden print:block space-y-5 text-black" aria-hidden="true">
      <div className="border-b border-slate-300 pb-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
          RVCE AI &amp; ML Math Portal · Visual Cheat Sheet {courseLabel ? `· ${courseLabel}` : ''}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{displayTitle}</h1>
        <p className="mt-1 text-sm text-slate-700">
          <InlineRichText text={lesson.hook} />
        </p>
      </div>

      {/* Core Concepts Compact Breakdown */}
      <div className="print-avoid-break">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
          Core Concepts ({coreConcepts.length})
        </h2>
        <div className="mt-2 grid grid-cols-1 gap-2">
          {coreConcepts.map((cc, idx) => (
            <div key={cc.id} className="rounded-lg border border-slate-300 p-2.5 text-xs">
              <p className="font-bold">
                {idx + 1}. {cc.title}
                {cc.bookRef ? ` (${cc.bookRef.book} ${cc.bookRef.ref})` : ''}
              </p>
              <p className="mt-0.5 text-slate-800">{cc.plainEnglish}</p>
              {cc.keyEquation && (
                <div className="mt-1">
                  <MathTex latex={cc.keyEquation} display />
                </div>
              )}
              <p className="mt-0.5 text-slate-700">
                <strong>Example:</strong> <InlineRichText text={cc.tinyExample} />
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Symbol Translator + Key Equations */}
      <div className="grid grid-cols-2 gap-4 print-avoid-break">
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Key Equations
          </h2>
          <div className="mt-2 space-y-2">
            {lesson.cheatSheet.formulas.map((f, i) => (
              <div key={i} className="rounded-lg border border-slate-300 p-2 text-xs">
                <p className="font-semibold text-slate-700">{f.label}</p>
                <MathTex latex={f.latex} display />
              </div>
            ))}
          </div>
        </div>
        <div>
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
            Symbol Key (Plain English)
          </h2>
          <div className="mt-2 space-y-1.5 text-xs">
            {lesson.translator.map((t, i) => (
              <div key={i} className="rounded-lg border border-slate-300 p-2">
                <MathTex latex={t.symbol} /> — <span className="font-semibold">{t.plain}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Key Ideas & Pitfalls */}
      <div className="grid grid-cols-2 gap-4 print-avoid-break text-xs">
        <div className="rounded-lg border border-slate-300 p-3">
          <p className="font-bold uppercase tracking-wide text-slate-700">Key Ideas</p>
          <ul className="mt-1.5 list-disc pl-4 space-y-1">
            {lesson.cheatSheet.keyIdeas.map((k, i) => (
              <li key={i}>
                <InlineRichText text={k} />
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-slate-300 p-3">
          <p className="font-bold uppercase tracking-wide text-slate-700">Pitfalls to Avoid</p>
          <ul className="mt-1.5 list-disc pl-4 space-y-1">
            {lesson.cheatSheet.pitfalls.map((p, i) => (
              <li key={i}>
                <InlineRichText text={p} />
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Self-Test Practice */}
      <div className="rounded-lg border border-slate-300 p-3 text-xs print-avoid-break">
        <p className="font-bold uppercase tracking-wide text-slate-700">Self-Test Problem</p>
        <p className="mt-1">
          <InlineRichText text={lesson.practice.problem} />
        </p>
        <p className="mt-1.5 text-slate-700">
          <strong>Answer:</strong> <InlineRichText text={lesson.practice.answer} />
        </p>
      </div>
    </div>
  );
}
