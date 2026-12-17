'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  GitFork,
  Search,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { CURATED_LESSONS } from '@/data/lessons';
import { CONCEPTS, CONCEPT_BY_ID, COURSE_BY_CODE } from '@/data/syllabus';
import { InlineRichText, RichText } from '@/components/RichText';
import { revisionList, searchConcepts, suggestConceptCorrections } from '@/lib/graph';
import { buildOfflineSyllabusLesson } from '@/lib/lessonFallback';
import type { QuickCheckQ } from '@/lib/types';
import { EmptyStateCard, MaskReveal, PulseButton } from '@/components/ui/CystronPrimitives';

const POPULAR_CLASSES = [
  'backprop',
  'attention',
  'pca',
  'gradient-descent',
  'svm',
  'vae',
  'diffusion',
  'bayes-theorem',
  'softmax-cross-entropy',
];

export default function BeforeClassPage() {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>('backprop');
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const hits = useMemo(() => {
    if (!query.trim()) {
      return POPULAR_CLASSES.map((id) => ({
        concept: CONCEPT_BY_ID[id],
        reason: 'Common lecture',
      })).filter((h) => Boolean(h.concept));
    }
    return searchConcepts(query, 10);
  }, [query]);

  const typoSuggestions = useMemo(
    () => (query.trim().length >= 3 && hits.length === 0 ? suggestConceptCorrections(query, 4) : []),
    [query, hits.length]
  );

  const target = CONCEPT_BY_ID[selectedId] ?? CONCEPTS[0];
  const course = COURSE_BY_CODE[target.course];
  const prereqs = useMemo(() => revisionList(target.id, 6), [target.id]);

  const warmupQuestions = useMemo(() => {
    const curatedSelf = CURATED_LESSONS[target.id]?.quickCheck;
    if (curatedSelf?.length) {
      return curatedSelf.slice(0, 3).map((q) => ({ ...q, sourceConcept: target }));
    }
    const collected: (QuickCheckQ & { sourceConcept: typeof target })[] = [];
    for (const p of prereqs) {
      const lesson = CURATED_LESSONS[p.id];
      if (lesson?.quickCheck[0]) {
        collected.push({ ...lesson.quickCheck[0], sourceConcept: p });
      }
      if (collected.length >= 3) break;
    }
    if (collected.length < 3) {
      const offline = buildOfflineSyllabusLesson(target.id);
      if (offline?.quickCheck.length) {
        for (const q of offline.quickCheck) {
          if (collected.length >= 3) break;
          collected.push({ ...q, sourceConcept: target });
        }
      }
    }
    return collected;
  }, [target, prereqs]);

  const answeredCount = Object.keys(answers).length;
  const progressPct = warmupQuestions.length
    ? Math.round((answeredCount / warmupQuestions.length) * 100)
    : 0;

  function selectClass(id: string) {
    setSelectedId(id);
    setAnswers({});
  }

  return (
    <div className="space-y-6 pb-12">
      <div className="rounded-2xl border border-alpha bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Clock className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>5-Minute Pre-Class Warm-Up</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">
              What class are you walking into next?
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Search a lecture topic or RVCE course code (
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">AI253IA</code>,{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">AI363IA</code>,{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">MA231TE</code>,{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-800">Diffusion</code>
              ). See the exact older math you need fresh in mind, and run a 3-question check before class starts.
            </p>
          </div>
        </div>

        {/* Search input */}
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-blue-600 focus-within:bg-white">
          <Search className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
          <input
            type="text"
            aria-label="Filter classes by topic or course code"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter classes by topic or course code…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        {/* Topic pills or Typo suggestions / Empty state (#1, #6) */}
        {hits.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {hits.map(({ concept }) => {
              const active = concept.id === target.id;
              return (
                <button
                  key={concept.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => selectClass(concept.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  <span>{concept.title}</span>
                  <span className={`font-mono text-[10px] ${active ? 'text-blue-100' : 'text-slate-400'}`}>
                    {concept.course}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {typoSuggestions.length > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                <p className="text-xs font-semibold text-amber-950">
                  No lecture matched &ldquo;{query.trim()}&rdquo; — did you mean:
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {typoSuggestions.map(({ concept }) => (
                    <button
                      key={concept.id}
                      type="button"
                      onClick={() => {
                        selectClass(concept.id);
                        setQuery('');
                      }}
                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700"
                    >
                      <span>{concept.title}</span>
                      <span className="font-mono text-[10px] text-slate-400">{concept.course}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <EmptyStateCard
              icon={<Search className="h-5 w-5 text-slate-400" />}
              title={`No classes found for “${query.trim()}”`}
              description="Try a syllabus concept name (like Backpropagation, PCA, or Bayes) or reset your search to view common lectures."
              action={
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="inline-flex min-h-[38px] items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Show Common Lectures
                </button>
              }
            />
          </div>
        )}
      </div>

      {/* Selected Lecture Brief */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Prerequisites to Revise (5 columns) */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-alpha bg-white p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="font-mono text-xs font-medium text-blue-600">
                  Sem {target.semester} · {target.course}
                </span>
                <h2 className="mt-0.5 text-xl font-bold text-slate-900">{target.title}</h2>
                {course && <p className="text-xs text-slate-500">{course.name}</p>}
              </div>
              <Link
                href={`/map?focus=${target.id}`}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <GitFork className="h-3.5 w-3.5" strokeWidth={1.75} /> Tree
              </Link>
            </div>
            <p className="mt-3 text-sm text-slate-700">{target.plain}</p>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/concept/${target.id}/`}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <span>Open Full {target.title} Lesson</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-alpha bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Revise these before lecture ({prereqs.length})
            </h3>
            {prereqs.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">
                This is a root Sem {target.semester} foundation — no earlier prerequisites required. Jump straight in!
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {prereqs.map((p, idx) => (
                  <li key={p.id}>
                    <Link
                      href={`/concept/${p.id}/`}
                      className="block rounded-xl border border-slate-100 bg-slate-50/70 p-3 transition hover:border-blue-300 hover:bg-blue-50/50"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {idx + 1}. {p.title}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          Sem {p.semester} · {p.course}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{p.plain}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: 5-Minute 3-Question Warm-up Check + Zeigarnik Progress Bar (#31) */}
        <div className="lg:col-span-7">
          <div className="rounded-2xl border border-alpha bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  3-Question Pre-Class Readiness Check
                </h3>
                <p className="text-xs text-slate-500">
                  No timer, no grades. Spot what slipped before the professor starts writing equations.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {warmupQuestions.length > 0 && (
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {answeredCount} / {warmupQuestions.length} answered
                  </span>
                )}
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAnswers({})}
                    className="min-h-[32px] rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    Reset check
                  </button>
                )}
              </div>
            </div>

            {warmupQuestions.length > 0 && (
              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="bg-oklch-progress h-full rounded-full transition-[width] duration-300 ease-out"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}

            {warmupQuestions.length === 0 ? (
              <EmptyStateCard
                className="mt-5"
                icon={<Sparkles className="h-5 w-5 text-blue-600" />}
                title="No pre-loaded prerequisite questions cached for this branch yet."
                description={`Open the full concept page to run an AI-tailored Context Check directly on ${target.title}.`}
                action={
                  <Link
                    href={`/concept/${target.id}/`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Generate Context Check <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                }
              />
            ) : (
              <div className="mt-5 space-y-5">
                {warmupQuestions.map((item, qIdx) => {
                  const chosen = answers[qIdx];
                  const answered = chosen !== undefined;
                  const isRight = chosen === item.answer;

                  return (
                    <div
                      key={`${target.id}-${qIdx}`}
                      className="rounded-xl bg-slate-50/70 p-4"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                        <span className="font-semibold uppercase tracking-wide text-blue-700">
                          Question {qIdx + 1} · {item.sourceConcept.title}
                        </span>
                        <Link
                          href={`/concept/${item.sourceConcept.id}/`}
                          className="underline decoration-slate-300 hover:text-blue-600"
                        >
                          Revise topic →
                        </Link>
                      </div>

                      <div className="mt-2 text-sm font-medium text-slate-900">
                        <RichText text={item.q} />
                      </div>

                      <div className="mt-3 grid gap-2 sm:grid-cols-2">
                        {item.options.map((opt, oIdx) => {
                          const selected = chosen === oIdx;
                          const correct = oIdx === item.answer;
                          let cls =
                            'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/50';
                          if (answered) {
                            if (correct) {
                              cls = 'border-emerald-400 bg-emerald-50 text-emerald-900';
                            } else if (selected) {
                              cls = 'border-rose-400 bg-rose-50 text-rose-900';
                            } else {
                              cls = 'border-slate-200 bg-white/60 text-slate-400';
                            }
                          }
                          return (
                            <PulseButton
                              key={oIdx}
                              onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                              className={`min-h-[40px] rounded-lg border px-3 py-2 text-left text-xs font-medium transition ${cls}`}
                            >
                              <InlineRichText text={opt} />
                            </PulseButton>
                          );
                        })}
                      </div>

                      <MaskReveal open={answered}>
                        <div
                          className={`mt-3 flex items-start gap-2 rounded-lg p-2.5 text-xs ${
                            isRight
                              ? 'bg-emerald-50 text-emerald-900'
                              : 'bg-amber-50 text-amber-950'
                          }`}
                        >
                          {isRight ? (
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          ) : (
                            <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                          )}
                          <div className="flex-1">
                            <RichText text={item.why} />
                            {!isRight && (
                              <Link
                                href={`/concept/${item.sourceConcept.id}/`}
                                className="mt-1 inline-block font-semibold text-blue-700 underline"
                              >
                                Refresh {item.sourceConcept.title} now →
                              </Link>
                            )}
                          </div>
                        </div>
                      </MaskReveal>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
