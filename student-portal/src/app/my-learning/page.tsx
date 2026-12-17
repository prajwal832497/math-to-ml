'use client';

import React, { useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  BookOpen,
  Clock,
  NotebookPen,
  Settings,
  Sparkles,
} from 'lucide-react';
import { RichText } from '@/components/RichText';
import { CONCEPTS, CONCEPT_BY_ID, COURSES } from '@/data/syllabus';
import {
  EMPTY_NOTEBOOK_MAP,
  EMPTY_RECENT_LIST,
  getNotebookSnapshot,
  getProfileSnapshot,
  getRecentSnapshot,
  GUEST_PROFILE,
  listCachedCustomLessons,
  subscribePortalStore,
  upsertConceptNote,
  type ConceptNote,
  type ConfidenceTag,
} from '@/lib/clientStorage';
import {
  EmptyStateCard,
  MaskReveal,
  PulseButton,
  StaggerRow,
  TabPill,
} from '@/components/ui/CystronPrimitives';

const TAG_META: Record<ConfidenceTag, { label: string; badge: string }> = {
  refresh: { label: 'Need a refresh', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
  learning: { label: 'Getting clear', badge: 'bg-blue-50 text-blue-800 border-blue-200' },
  solid: { label: 'Feels solid', badge: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
};

export default function MyLearningPage() {
  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const notebook = useSyncExternalStore(subscribePortalStore, getNotebookSnapshot, () => EMPTY_NOTEBOOK_MAP);
  const recent = useSyncExternalStore(subscribePortalStore, getRecentSnapshot, () => EMPTY_RECENT_LIST);

  const [filterTag, setFilterTag] = useState<'all' | ConfidenceTag>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const customCount = useMemo(
    () => (typeof window === 'undefined' ? 0 : listCachedCustomLessons().length),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [notebook]
  );

  const currentSem = profile.semester;
  const semCourses = useMemo(
    () => COURSES.filter((c) => c.semester === currentSem),
    [currentSem]
  );
  const semConcepts = useMemo(
    () => CONCEPTS.filter((c) => c.semester === currentSem),
    [currentSem]
  );

  const semExploredCount = useMemo(
    () => semConcepts.filter((c) => Boolean(notebook[c.id])).length,
    [semConcepts, notebook]
  );
  const semProgressPct = semConcepts.length
    ? Math.round((semExploredCount / semConcepts.length) * 100)
    : 0;

  const totalNotesCount = Object.keys(notebook).length;
  const notesList = useMemo(() => {
    const all = Object.values(notebook).sort((a, b) => b.updatedAt - a.updatedAt);
    if (filterTag === 'all') return all;
    return all.filter((n) => n.confidence === filterTag);
  }, [notebook, filterTag]);

  function setTag(note: ConceptNote, tag: ConfidenceTag) {
    upsertConceptNote(note.conceptId, note.title, { confidence: tag });
  }

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-alpha bg-white p-6">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
            <NotebookPen className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Personal Study Notebook (No Grades, No Deadlines)</span>
          </div>
          <h1 className="mt-2 text-2xl font-bold text-slate-900">
            {profile.name}&apos;s Math → AI Space
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Semester {currentSem} {profile.usn ? `· ${profile.usn}` : ''} · Keep track of what needs a brush-up,
            saved AI explanations, and your own problem breakdowns.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link
            href="/daily"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-semibold text-indigo-800 hover:bg-indigo-100"
          >
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Today&apos;s 2-Min Spark</span>
          </Link>
          <Link
            href="/settings"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Settings className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Change Semester / Account</span>
          </Link>
        </div>
      </div>

      {/* Semester Focus Cards + Zeigarnik Progress Bar (#31) */}
      <section className="rounded-2xl border border-alpha bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              In Your Semester (Sem {currentSem})
            </h2>
            <p className="text-xs text-slate-500">
              {semCourses.length
                ? semCourses.map((c) => `${c.code} (${c.name.split('(')[0].trim()})`).join(' · ')
                : 'Final Year Major Project — click any topic from Sem 1–7 to review underlying math.'}
            </p>
          </div>
          <Link
            href="/before-class"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <Clock className="h-3.5 w-3.5" strokeWidth={1.75} /> Prep 5-min before class →
          </Link>
        </div>

        {semConcepts.length > 0 && (
          <>
            <div className="mt-3 rounded-xl bg-slate-50/80 p-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  Semester {currentSem} exploration progress
                </span>
                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                  {semExploredCount} / {semConcepts.length} tagged ({semProgressPct}%)
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
                <div
                  className="bg-oklch-progress h-full rounded-full transition-[width] duration-300 ease-out"
                  style={{ width: `${semProgressPct}%` }}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {semConcepts.slice(0, 9).map((c) => {
                const note = notebook[c.id];
                return (
                  <Link
                    key={c.id}
                    href={`/concept/${c.id}/`}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-slate-500">{c.course}</span>
                        {note && (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              TAG_META[note.confidence].badge
                            }`}
                          >
                            {TAG_META[note.confidence].label}
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-sm font-semibold text-slate-900">{c.title}</div>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{c.plain}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Concept Journal & Saved AI Notes (#15 Tab Pill Glide, #1 Filter-aware Empty State, #25 MaskReveal) */}
      <section className="rounded-2xl border border-alpha bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Your Explored Concepts &amp; Saved AI Breakdowns ({notesList.length})
            </h2>
            <p className="text-xs text-slate-500">
              Tag any topic honestly so you know what to revise before internals or interviews.
              {customCount > 0 ? ` · ${customCount} custom AI guide${customCount > 1 ? 's' : ''} saved.` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(['all', 'refresh', 'learning', 'solid'] as const).map((f) => {
              const active = filterTag === f;
              return (
                <button
                  key={f}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilterTag(f)}
                  className={`relative min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && <TabPill layoutId="notebook-filter-pill" className="bg-blue-600" />}
                  <span className="relative z-10">{f === 'all' ? 'All' : TAG_META[f].label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {notesList.length === 0 ? (
          <EmptyStateCard
            className="mt-5"
            icon={<BookOpen className="h-5 w-5 text-slate-400" strokeWidth={1.75} />}
            title={
              totalNotesCount > 0 && filterTag !== 'all'
                ? `No notes marked “${TAG_META[filterTag].label}” yet`
                : 'No saved concept notes in this view yet.'
            }
            description={
              totalNotesCount > 0 && filterTag !== 'all'
                ? 'Switch back to All saved notes to view your explored concepts or re-tag them.'
                : 'Open any concept, try the Context Check, or save a breakdown and it will show up here automatically.'
            }
            action={
              totalNotesCount > 0 && filterTag !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setFilterTag('all')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <span>Show All Saved Notes ({totalNotesCount})</span>
                </button>
              ) : (
                <Link
                  href="/"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <span>Search a Concept</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )
            }
          />
        ) : (
          <div className="mt-4 space-y-3">
            {notesList.map((note, idx) => {
              const syllabus = CONCEPT_BY_ID[note.conceptId];
              const isOpen = expandedId === note.conceptId;
              const href = note.isCustom
                ? `/concept/${note.conceptId}/?topic=${encodeURIComponent(note.title)}`
                : `/concept/${note.conceptId}/`;

              return (
                <StaggerRow key={note.conceptId} index={idx}>
                  <div className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <Link href={href} className="text-sm font-bold text-slate-900 hover:text-blue-700">
                            {note.title}
                          </Link>
                          {syllabus ? (
                            <span className="font-mono text-[11px] text-slate-400">
                              S{syllabus.semester} · {syllabus.course}
                            </span>
                          ) : (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-medium text-blue-700">
                              Custom Topic
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-2 text-[11px] text-slate-500">
                          {note.savedDiagnosis && <span>✓ Saved custom AI explanation</span>}
                          {note.savedBreakdown && <span>✓ Saved your breakdown review</span>}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(['refresh', 'learning', 'solid'] as ConfidenceTag[]).map((tag) => (
                          <PulseButton
                            key={tag}
                            ariaPressed={note.confidence === tag}
                            onClick={() => setTag(note, tag)}
                            className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                              note.confidence === tag
                                ? TAG_META[tag].badge
                                : 'border-slate-200 bg-white text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {TAG_META[tag].label}
                          </PulseButton>
                        ))}
                        {(note.savedDiagnosis || note.savedBreakdown) && (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={() => setExpandedId(isOpen ? null : note.conceptId)}
                            className="min-h-[34px] rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50"
                          >
                            {isOpen ? 'Hide notes' : 'Read saved AI notes'}
                          </button>
                        )}
                      </div>
                    </div>

                    <MaskReveal open={isOpen}>
                      <div className="mt-3 space-y-3 border-t border-slate-200 pt-3">
                        {note.savedDiagnosis && (
                          <div className="rounded-xl border border-blue-200 bg-white p-4 text-xs sm:text-sm">
                            <div className="mb-1 text-xs font-semibold text-blue-700">
                              Saved AI Explanation (from Quick Check)
                            </div>
                            <RichText text={note.savedDiagnosis} />
                          </div>
                        )}
                        {note.savedBreakdown && (
                          <div className="rounded-xl border border-indigo-200 bg-white p-4 text-xs sm:text-sm">
                            <div className="mb-1 text-xs font-semibold text-indigo-700">
                              Your Breakdown &amp; AI Feedback
                            </div>
                            <p className="mb-2 rounded-lg bg-slate-50 p-2 italic text-slate-600">
                              “{note.savedBreakdown.studentText}”
                            </p>
                            <RichText text={note.savedBreakdown.feedback} />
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

      {recent.length > 0 && (
        <section className="rounded-2xl border border-alpha bg-white p-5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Recently Visited
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {recent.map((r) => (
              <Link
                key={r.id}
                href={
                  r.isCustom
                    ? `/concept/${r.id}/?topic=${encodeURIComponent(r.title)}`
                    : `/concept/${r.id}/`
                }
                className="inline-flex min-h-[34px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50"
              >
                {r.title}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
