'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { InlineRichText, RichText } from '@/components/RichText';
import {
  EMPTY_STR_LIST,
  getDailyDoneSnapshot,
  getProfileSnapshot,
  GUEST_PROFILE,
  markDailyDone,
  subscribePortalStore,
} from '@/lib/clientStorage';
import { getDailySpark } from '@/lib/dailyBridge';
import { FollowThroughBadge, MaskReveal, PulseButton } from '@/components/ui/CystronPrimitives';

export default function DailyWarmupPage() {
  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const doneDates = useSyncExternalStore(subscribePortalStore, getDailyDoneSnapshot, () => EMPTY_STR_LIST);
  const [offset, setOffset] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);

  const spark = useMemo(() => getDailySpark(profile.semester, offset), [profile.semester, offset]);
  const doneToday = doneDates.includes(spark.dateKey);

  function pickOption(idx: number) {
    setChosen(idx);
    markDailyDone(spark.dateKey);
  }

  function nextSpark() {
    setOffset((o) => o + 1);
    setChosen(null);
  }

  const answered = chosen !== null;
  const isRight = chosen === spark.question.answer;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-14">
      <div className="rounded-3xl border border-alpha bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>2-Min Math → AI Spark (No Timer, No Streaks)</span>
          </span>
          {doneToday && (
            <FollowThroughBadge className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              Completed today
            </FollowThroughBadge>
          )}
        </div>

        <div className="mt-4">
          <div className="font-mono text-xs font-medium text-blue-600">
            Sem {spark.concept.semester} · {spark.concept.course} · {spark.concept.title}
          </div>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            One quick bridge check for your current stage
          </h1>
          <p className="mt-1 text-xs text-slate-600">{spark.bridgeLine}</p>
        </div>

        <div className="mt-5 rounded-2xl bg-slate-50/80 p-5">
          <div className="text-base font-medium text-slate-900">
            <RichText text={spark.question.q} />
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {spark.question.options.map((opt, idx) => {
              let cls = 'border-slate-200 bg-white text-slate-800 hover:border-blue-400';
              if (answered) {
                if (idx === spark.question.answer) {
                  cls = 'border-emerald-400 bg-emerald-50 text-emerald-950';
                } else if (idx === chosen) {
                  cls = 'border-rose-400 bg-rose-50 text-rose-950';
                } else {
                  cls = 'border-slate-200 bg-white/60 text-slate-400';
                }
              }
              return (
                <PulseButton
                  key={idx}
                  onClick={() => pickOption(idx)}
                  className={`min-h-[44px] rounded-xl border px-3.5 py-2.5 text-left text-sm font-medium transition ${cls}`}
                >
                  <InlineRichText text={opt} />
                </PulseButton>
              );
            })}
          </div>

          <MaskReveal open={answered}>
            <div
              className={`mt-4 flex items-start gap-2 rounded-xl p-3.5 text-sm ${
                isRight ? 'bg-emerald-50 text-emerald-950' : 'bg-amber-50 text-amber-950'
              }`}
            >
              {isRight ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              )}
              <RichText text={spark.question.why} />
            </div>
          </MaskReveal>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={nextSpark}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Try another bridge question</span>
          </button>

          <Link
            href={`/concept/${spark.concept.id}/`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <span>Explore {spark.concept.title}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
