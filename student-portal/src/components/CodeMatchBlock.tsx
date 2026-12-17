'use client';

import React, { useMemo, useState } from 'react';
import { Code2, Layers } from 'lucide-react';
import { MathTex } from '@/components/RichText';
import type { CodeMatch } from '@/lib/types';

const PALETTE = [
  {
    chip: 'border-blue-300 bg-blue-50 text-blue-900',
    chipActive: 'border-blue-600 bg-blue-600 text-white shadow-xs',
    code: 'bg-blue-500/25 text-blue-100 ring-1 ring-blue-400',
    dot: 'bg-blue-600',
  },
  {
    chip: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    chipActive: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
    code: 'bg-emerald-500/25 text-emerald-100 ring-1 ring-emerald-400',
    dot: 'bg-emerald-600',
  },
  {
    chip: 'border-amber-300 bg-amber-50 text-amber-900',
    chipActive: 'border-amber-600 bg-amber-600 text-white shadow-xs',
    code: 'bg-amber-500/25 text-amber-100 ring-1 ring-amber-400',
    dot: 'bg-amber-600',
  },
  {
    chip: 'border-violet-300 bg-violet-50 text-violet-900',
    chipActive: 'border-violet-600 bg-violet-600 text-white shadow-xs',
    code: 'bg-violet-500/25 text-violet-100 ring-1 ring-violet-400',
    dot: 'bg-violet-600',
  },
];

interface CodeSpan {
  text: string;
  partIndex: number | null;
}

function splitCodeByParts(code: string, parts: CodeMatch['parts']): CodeSpan[] {
  let segments: CodeSpan[] = [{ text: code, partIndex: null }];

  parts.forEach((part, idx) => {
    const token = part.code;
    if (!token) return;
    const next: CodeSpan[] = [];
    let matchedOnce = false;

    for (const seg of segments) {
      if (seg.partIndex !== null || matchedOnce) {
        next.push(seg);
        continue;
      }
      const pos = seg.text.indexOf(token);
      if (pos === -1) {
        next.push(seg);
        continue;
      }
      matchedOnce = true;
      if (pos > 0) next.push({ text: seg.text.slice(0, pos), partIndex: null });
      next.push({ text: token, partIndex: idx });
      if (pos + token.length < seg.text.length) {
        next.push({ text: seg.text.slice(pos + token.length), partIndex: null });
      }
    }
    segments = next;
  });

  return segments;
}

export function CodeMatchBlock({ codeMatch }: { codeMatch: CodeMatch }) {
  const [activeIdx, setActiveIdx] = useState<number>(0);

  const spans = useMemo(
    () => splitCodeByParts(codeMatch.code, codeMatch.parts),
    [codeMatch.code, codeMatch.parts]
  );

  const activePart = codeMatch.parts[activeIdx];

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            <Code2 className="h-4 w-4 text-violet-600" />
            Target Equation ↔ {codeMatch.library}
          </span>
          <span className="text-xs text-slate-500">Click or hover a colored part to see why it matches</span>
        </div>

        <div className="mt-2 rounded-lg bg-white px-4 py-3 text-slate-900 shadow-2xs">
          <MathTex latex={codeMatch.equation} display />
        </div>

        {/* Colored Math Pieces */}
        {codeMatch.parts.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {codeMatch.parts.map((part, i) => {
              const color = PALETTE[i % PALETTE.length];
              const isActive = activeIdx === i;
              return (
                <button
                  key={i}
                  type="button"
                  onMouseEnter={() => setActiveIdx(i)}
                  onClick={() => setActiveIdx(i)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    isActive ? color.chipActive : color.chip
                  }`}
                >
                  <MathTex latex={part.latex} />
                  <span className="font-mono text-[11px] opacity-85">→ {part.code}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Syntax-Matched Code */}
      <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-slate-100">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/70 px-4 py-2 text-xs text-slate-400">
          <span className="font-mono font-medium text-slate-300">{codeMatch.library}</span>
          <span className="text-[11px] text-slate-400">Color highlights match the math pieces above</span>
        </div>
        <pre className="mask-edges-x overflow-x-auto p-4 font-mono text-xs leading-6 sm:text-[13px]">
          <code>
            {spans.map((span, i) => {
              if (span.partIndex === null) {
                return <span key={i}>{span.text}</span>;
              }
              const color = PALETTE[span.partIndex % PALETTE.length];
              const isActive = activeIdx === span.partIndex;
              return (
                <button
                  key={i}
                  type="button"
                  onMouseEnter={() => setActiveIdx(span.partIndex!)}
                  onClick={() => setActiveIdx(span.partIndex!)}
                  className={`rounded px-1 py-0.5 font-mono transition ${color.code} ${
                    isActive ? 'ring-2 ring-white brightness-125' : 'opacity-90 hover:opacity-100'
                  }`}
                >
                  {span.text}
                </button>
              );
            })}
          </code>
        </pre>
      </div>

      {/* Why this match exists & what it is used for */}
      {activePart && (
        <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-900">
            <span className={`h-2.5 w-2.5 rounded-full ${PALETTE[activeIdx % PALETTE.length].dot}`} />
            <span>Why this match is used:</span>
            <MathTex latex={activePart.latex} />
            <span>↔</span>
            <code className="rounded bg-white px-1.5 py-0.5 font-mono text-blue-800">{activePart.code}</code>
          </div>
          <p className="mt-1.5 text-sm text-slate-800">{activePart.why}</p>
        </div>
      )}

      {/* Under the hood */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
          <Layers className="h-3.5 w-3.5 text-slate-500" />
          <span>What the shortcut tool actually does under the hood</span>
        </div>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{codeMatch.hiddenWork}</p>
      </div>
    </div>
  );
}
