'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Code2,
  GitFork,
  GraduationCap,
  HelpCircle,
  Search,
  Sliders,
  Sparkles,
  X,
} from 'lucide-react';
import { CONCEPTS } from '@/data/syllabus';
import { hasCuratedLesson } from '@/data/lessons';
import { slugifyTopic } from '@/lib/aiPrompt';
import {
  dismissWelcomeBanner,
  EMPTY_RECENT_LIST,
  getProfileSnapshot,
  getRecentSnapshot,
  GUEST_PROFILE,
  isWelcomeDismissed,
  subscribePortalStore,
} from '@/lib/clientStorage';
import { getDailySpark } from '@/lib/dailyBridge';
import { searchConcepts } from '@/lib/graph';

const STARTER_IDS = [
  'dot-product',
  'matrices-basics',
  'eigenvalues',
  'gradient',
  'chain-rule',
  'bayes-theorem',
  'gradient-descent',
  'backprop',
  'pca',
  'softmax-cross-entropy',
  'normal-distribution',
  'attention',
];

export default function HomePage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);

  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const recent = useSyncExternalStore(subscribePortalStore, getRecentSnapshot, () => EMPTY_RECENT_LIST);
  const welcomeDismissed = useSyncExternalStore(
    subscribePortalStore,
    () => isWelcomeDismissed(),
    () => true
  );

  const hits = useMemo(() => searchConcepts(query, 9), [query]);
  const starters = useMemo(
    () =>
      STARTER_IDS.map((id) => CONCEPTS.find((c) => c.id === id)).filter(
        (c): c is NonNullable<typeof c> => Boolean(c)
      ),
    []
  );

  const semesterPicks = useMemo(
    () => CONCEPTS.filter((c) => c.semester === profile.semester).slice(0, 4),
    [profile.semester]
  );

  const dailySpark = useMemo(() => getDailySpark(profile.semester), [profile.semester]);

  function openCustomTopic() {
    const clean = query.trim();
    if (!clean) return;
    router.push(`/concept/${slugifyTopic(clean)}/?topic=${encodeURIComponent(clean)}`);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (hits[0]) {
      router.push(`/concept/${hits[0].concept.id}/`);
    } else if (query.trim()) {
      openCustomTopic();
    }
  }

  return (
    <div className="space-y-6 pb-12">
      {/* Gentle Welcome / Semester Sign-In Strip (Zero LMS Block) */}
      {profile.mode === 'guest' && !welcomeDismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-white px-4 py-3 shadow-2xs">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700">
            <GraduationCap className="h-4 w-4 shrink-0 text-blue-600" />
            <span>
              Want suggestions matched to your RVCE semester and a place to save your AI breakdowns?
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Sign in / Pick Semester
            </Link>
            <button
              type="button"
              onClick={() => dismissWelcomeBanner()}
              aria-label="Dismiss welcome prompt"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Immediate Problem First Hero */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs sm:p-10">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <span>
              {profile.mode !== 'guest'
                ? `${profile.name} · Semester ${profile.semester} · Core Math ↔ AI Bridge`
                : 'RVCE AI & ML 8-Semester Bridge · Core Math + How AI Uses It'}
            </span>
          </div>

          <h1 className="mt-4 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            What math or AI concept are you stuck on right now?
          </h1>
          <p className="mt-3 text-base text-slate-600">
            Jump straight into any concept — whether inside your AI/ML pipeline or pure semester math.
            Take a quick context check so explanations, code matches, and practice adapt to what actually tripped you up.
          </p>

          {/* Search & Ask Bar */}
          <form onSubmit={handleSubmit} className="relative mt-6 text-left">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-slate-200 bg-slate-50/70 px-4 py-3 transition focus-within:border-blue-600 focus-within:bg-white">
              <Search className="h-5 w-5 shrink-0 text-slate-400" />
              <input
                type="text"
                value={query}
                onFocus={() => setFocused(true)}
                onBlur={() => setTimeout(() => setFocused(false), 180)}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any topic or course (e.g. Backpropagation, Eigenvalues, Stokes, MA231TE, Fourier Transform)…"
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none sm:text-base"
              />
              {query.trim() && (
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 sm:text-sm"
                >
                  <span>Explore</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>

            {focused && query.trim().length > 0 && (
              <div className="absolute left-0 right-0 z-30 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                {hits.map(({ concept, reason }) => (
                  <Link
                    key={concept.id}
                    href={`/concept/${concept.id}/`}
                    className="flex items-start justify-between gap-3 rounded-xl px-3.5 py-2.5 transition hover:bg-blue-50"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium text-slate-900">{concept.title}</span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            concept.kind === 'math'
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {concept.kind === 'math' ? 'Core Math' : 'AI / ML'}
                        </span>
                        {hasCuratedLesson(concept.id) && (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            Interactive Sim
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">{concept.plain}</p>
                    </div>
                    <span className="shrink-0 text-right font-mono text-[11px] text-slate-400">
                      Sem {concept.semester} · {concept.course}
                      <span className="block font-sans text-[10px] text-blue-600">{reason}</span>
                    </span>
                  </Link>
                ))}

                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    openCustomTopic();
                  }}
                  className="mt-1 flex w-full items-center justify-between rounded-xl border border-dashed border-blue-300 bg-blue-50/70 px-3.5 py-3 text-left text-sm text-blue-900 transition hover:bg-blue-100/70"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    Ask AI to build a Context Check + Custom Guide for “{query.trim()}”
                  </span>
                  <ArrowRight className="h-4 w-4 text-blue-600" />
                </button>
              </div>
            )}
          </form>

          {/* Starter Bottleneck Chips */}
          <div className="mt-6">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              High-impact bottlenecks &amp; interactive visualizers
            </p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-2">
              {starters.map((c) => (
                <Link
                  key={c.id}
                  href={`/concept/${c.id}/`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      c.kind === 'math' ? 'bg-indigo-500' : 'bg-emerald-500'
                    }`}
                  />
                  <span>{c.title}</span>
                  <span className="font-mono text-[10px] text-slate-400">S{c.semester}</span>
                </Link>
              ))}
            </div>
          </div>

          {/* Recently Visited */}
          {recent.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-xs font-medium text-slate-400">Continue where you left off</p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                {recent.slice(0, 5).map((r) => (
                  <Link
                    key={r.id}
                    href={
                      r.isCustom
                        ? `/concept/${r.id}/?topic=${encodeURIComponent(r.title)}`
                        : `/concept/${r.id}/`
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
                  >
                    {r.title}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Semester Context + Gentle Daily 2-Min Spark */}
      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
              In Semester {profile.semester} right now
            </span>
            <Link href="/settings" className="text-xs font-medium text-slate-500 hover:text-blue-600">
              Switch Sem →
            </Link>
          </div>
          {semesterPicks.length === 0 ? (
            <p className="mt-2 text-sm text-slate-600">
              Explore any topic across Sem 1–7 from the Family Tree or search bar above.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2">
              {semesterPicks.map((c) => (
                <Link
                  key={c.id}
                  href={`/concept/${c.id}/`}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2 text-xs transition hover:border-blue-300 hover:bg-blue-50/50"
                >
                  <div className="font-mono text-[10px] text-slate-400">{c.course}</div>
                  <div className="mt-0.5 line-clamp-1 font-semibold text-slate-900">{c.title}</div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <Link
          href="/daily"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-700">
                <Sparkles className="h-3.5 w-3.5" />
                Today&apos;s 2-Min Math → AI Spark
              </span>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                Untimed
              </span>
            </div>
            <h2 className="mt-2 text-base font-bold text-slate-900 group-hover:text-indigo-700">
              {dailySpark.concept.title}
            </h2>
            <p className="mt-1 text-xs text-slate-600">{dailySpark.bridgeLine}</p>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-indigo-700">
            Try today&apos;s 1-question warm-up <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </section>

      {/* Core Navigation Doors */}
      <section className="grid gap-4 md:grid-cols-2">
        <Link
          href="/map"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-blue-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <GitFork className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-600">
                {CONCEPTS.length} concepts · Sem 1–7
              </span>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-blue-700">
              Year-View Bird&apos;s-Eye Family Tree
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Can&apos;t see how Sem 1–3 math connects to Sem 5–7 AI? Click any node to trace backward to its roots
              (what to revise) and forward to every AI algorithm that depends on it.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600">
            Open Interactive Map <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>

        <Link
          href="/before-class"
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 transition hover:border-emerald-300 hover:shadow-md"
        >
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Clock className="h-5 w-5" />
              </span>
              <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                ~5 min warm-up
              </span>
            </div>
            <h2 className="mt-4 text-lg font-semibold text-slate-900 group-hover:text-emerald-700">
              5-Minute Check Before Class
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Heading into an AI or Maths lecture? Search today&apos;s topic or course code to see the exact old math
              you need refreshed and test yourself with a quick 3-question check.
            </p>
          </div>
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700">
            Prepare Before Class <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </section>

      {/* Four Design-Thinking Blocks */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
          Inside Every Topic — Four Practical Blocks
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <HelpCircle className="h-4 w-4 text-blue-600" />
              <span>A. Remember &amp; Check</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              3-question untimed Context Check so the AI spots what you missed and builds your explanation around it.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Sliders className="h-4 w-4 text-indigo-600" />
              <span>B. Connect Math → AI</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Symbol-to-Plain-English table, real AI use case, What-If sliders (&amp; what breaks without it), 3-min demo &amp; printable cheat sheet.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Code2 className="h-4 w-4 text-violet-600" />
              <span>C. Inside Shortcut Tools</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Color-matched equation ↔ Python/PyTorch code showing why every piece maps and what libraries hide under the hood.
            </p>
          </div>

          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <BookOpen className="h-4 w-4 text-emerald-600" />
              <span>D. Learn by Doing + Refs</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              One calibre-check question, guided 4–5 steps, or write your own breakdown for AI feedback — plus MML, Goodfellow &amp; video cards.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
