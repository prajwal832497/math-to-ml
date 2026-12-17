'use client';

import React from 'react';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Code2, Play, Sliders } from 'lucide-react';
import { CodeMatchBlock } from '@/components/CodeMatchBlock';
import { InlineRichText, RichText } from '@/components/RichText';
import { WhatIfWidget } from '@/components/WhatIfWidgets';
import type { Lesson, WidgetId } from '@/lib/types';
import { FollowThroughBadge, PulseButton, TabPill } from '@/components/ui/CystronPrimitives';

interface Props {
  lesson: Lesson;
  widgetId?: WidgetId;
  activeFocusTip?: string;
  demoIdx: number;
  onChangeDemoIdx: (idx: number) => void;
  onPrevView: () => void;
  onNextView: () => void;
}

export function VisualiseAndCodeView({
  lesson,
  widgetId,
  activeFocusTip,
  demoIdx,
  onChangeDemoIdx,
  onPrevView,
  onNextView,
}: Props) {
  const safeDemoIdx = Math.max(0, Math.min(lesson.demo.length - 1, demoIdx));
  const step = lesson.demo[safeDemoIdx];

  return (
    <div className="space-y-6">
      {activeFocusTip && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs font-medium text-amber-950">
          <span className="font-bold">Adaptive watchpoint from your Quick Check: </span>
          {activeFocusTip}
        </div>
      )}

      {/* What-If Interactive Lab */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-indigo-50 p-2.5 text-indigo-700">
            <Sliders className="h-5 w-5" strokeWidth={1.75} />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold text-slate-900">
              What If This Math Didn&apos;t Exist?
            </h2>
            <p className="mt-1 text-sm font-semibold text-indigo-950">
              <InlineRichText text={lesson.whatIf.question} />
            </p>
            <div className="mt-2 text-sm leading-relaxed text-slate-700">
              <RichText text={lesson.whatIf.failure} />
            </div>
          </div>
        </div>

        {widgetId ? (
          <div className="mt-5 rounded-2xl bg-slate-50/80 p-4">
            <WhatIfWidget id={widgetId} />
          </div>
        ) : (
          <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Real Pipeline Consequences ({lesson.useCase.title})
            </p>
            <div className="mt-1.5">
              <RichText text={lesson.useCase.story} />
            </div>
          </div>
        )}
      </section>

      {/* 3-Minute Stepped Walkthrough */}
      {lesson.demo.length > 0 && (
        <section className="rounded-3xl border border-alpha bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Play className="h-5 w-5 text-blue-600" strokeWidth={1.75} />
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  3-Minute Stepped Numerical Walkthrough
                </h2>
                <p className="text-xs text-slate-500">
                  Step through small concrete numbers one chunk at a time.
                </p>
              </div>
            </div>
            <FollowThroughBadge className="rounded-full bg-blue-50 px-3 py-1 font-mono text-xs font-semibold text-blue-800 tabular-nums">
              Step {safeDemoIdx + 1} / {lesson.demo.length} · ~{step?.seconds ?? 45}s
            </FollowThroughBadge>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {lesson.demo.map((d, idx) => (
              <button
                key={idx}
                type="button"
                aria-current={idx === safeDemoIdx ? 'step' : undefined}
                onClick={() => onChangeDemoIdx(idx)}
                className={`relative min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                  idx === safeDemoIdx
                    ? 'border-blue-600 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {idx === safeDemoIdx && (
                  <TabPill layoutId="walkthrough-step-pill" className="bg-blue-600" />
                )}
                <span className="relative z-10">
                  {idx + 1}. {d.title.slice(0, 28)}
                  {d.title.length > 28 ? '…' : ''}
                </span>
              </button>
            ))}
          </div>

          {step && (
            <div className="mt-4 rounded-2xl bg-slate-50/80 p-5">
              <h3 className="text-base font-bold text-slate-900">{step.title}</h3>
              <div className="mt-2 text-sm leading-relaxed text-slate-800">
                <RichText text={step.body} />
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3">
                <PulseButton
                  disabled={safeDemoIdx === 0}
                  onClick={() => onChangeDemoIdx(Math.max(0, safeDemoIdx - 1))}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Previous
                </PulseButton>
                <PulseButton
                  disabled={safeDemoIdx >= lesson.demo.length - 1}
                  onClick={() => onChangeDemoIdx(Math.min(lesson.demo.length - 1, safeDemoIdx + 1))}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  Next Step <ChevronRight className="h-3.5 w-3.5" />
                </PulseButton>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Code <-> Equation Transparency */}
      <section className="rounded-3xl border border-alpha bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <Code2 className="h-5 w-5 text-violet-600" strokeWidth={1.75} />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Inside Shortcut Tools: Equation ↔ Code Match ({lesson.codeMatch.library})
            </h2>
            <p className="text-xs text-slate-500">
              Click any colored math chunk below to highlight its exact lines in Python.
            </p>
          </div>
        </div>

        <CodeMatchBlock codeMatch={lesson.codeMatch} />
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onPrevView}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Core Concepts
        </button>
        <button
          type="button"
          onClick={onNextView}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          Next: Practice &amp; Cheat Sheet <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
