'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ExternalLink, Search, Video } from 'lucide-react';
import { formatBookDisplayName, resolveMmlSectionsFromRef } from '@/data/mmlCatalog';
import { CONCEPTS, COURSES } from '@/data/syllabus';
import { suggestConceptCorrections } from '@/lib/graph';
import type { BookRef, Concept, VideoRef } from '@/lib/types';
import { EmptyStateCard, TabPill } from '@/components/ui/CystronPrimitives';

export default function ResourcesPage() {
  const [query, setQuery] = useState('');
  const [bookFilter, setBookFilter] = useState<'ALL' | 'MML' | 'DL' | 'Strang' | 'Ross'>('ALL');

  const bookRows = useMemo(() => {
    const out: { concept: Concept; book: BookRef['book']; refText: string; pdfPage?: number }[] = [];
    for (const c of CONCEPTS) {
      for (const b of c.books ?? []) {
        if (bookFilter !== 'ALL' && b.book !== bookFilter) continue;
        const bookLabel = formatBookDisplayName(b.book);
        const text = `${c.title} ${c.course} ${b.ref} ${b.book} ${bookLabel}`.toLowerCase();
        if (query.trim() && !text.includes(query.trim().toLowerCase())) continue;
        const secs = b.book === 'MML' ? resolveMmlSectionsFromRef(b.ref) : [];
        out.push({ concept: c, book: b.book, refText: b.ref, pdfPage: secs[0]?.pdfPage });
      }
    }
    return out;
  }, [query, bookFilter]);

  const videoChannels = useMemo(() => {
    const map = new Map<string, { video: VideoRef; concepts: Concept[] }>();
    for (const c of CONCEPTS) {
      for (const v of c.videos ?? []) {
        const text = `${v.title} ${v.channel} ${c.title}`.toLowerCase();
        if (query.trim() && !text.includes(query.trim().toLowerCase())) continue;
        const cur = map.get(v.url) ?? { video: v, concepts: [] };
        cur.concepts.push(c);
        map.set(v.url, cur);
      }
    }
    return [...map.values()];
  }, [query]);

  const typoSuggestions = useMemo(
    () =>
      query.trim().length >= 3 && bookRows.length === 0 && videoChannels.length === 0
        ? suggestConceptCorrections(query, 4)
        : [],
    [query, bookRows.length, videoChannels.length]
  );

  function resetFilters() {
    setQuery('');
    setBookFilter('ALL');
  }

  return (
    <div className="space-y-6 pb-14">
      <div className="rounded-3xl border border-alpha bg-white p-6">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <BookOpen className="h-3.5 w-3.5" strokeWidth={1.75} />
          <span>Textbook &amp; Video Library</span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Books, Chapters &amp; Video Walkthroughs
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Every core concept mapped back to <strong>Mathematics for Machine Learning</strong> (Deisenroth, Faisal &amp; Ong),{' '}
          <strong>Deep Learning</strong> (Goodfellow, Bengio &amp; Courville), and visual playlists — click any chapter to jump straight into its interactive page.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 focus-within:border-blue-600 focus-within:bg-white">
            <Search className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
            <input
              type="text"
              aria-label="Filter chapter, topic, or course"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter chapter, topic, or course…"
              className="w-full bg-transparent text-sm text-slate-900 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(['ALL', 'MML', 'DL', 'Strang', 'Ross'] as const).map((b) => {
              const active = bookFilter === b;
              return (
                <button
                  key={b}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setBookFilter(b)}
                  className={`relative min-h-[34px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {active && <TabPill layoutId="resources-book-pill" className="bg-blue-600" />}
                  <span className="relative z-10">
                    {b === 'ALL'
                      ? 'All Books'
                      : b === 'MML'
                        ? 'MML Book'
                        : b === 'DL'
                          ? 'Goodfellow DL'
                          : b}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {typoSuggestions.length > 0 && (
          <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
            <p className="text-xs font-semibold text-amber-950">
              No resources matched &ldquo;{query.trim()}&rdquo; — did you mean:
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {typoSuggestions.map(({ concept }) => (
                <button
                  key={concept.id}
                  type="button"
                  onClick={() => setQuery(concept.title)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700"
                >
                  <span>{concept.title}</span>
                  <span className="font-mono text-[10px] text-slate-400">{concept.course}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Curated Video Series */}
      <section className="rounded-2xl border border-alpha bg-white p-6">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <Video className="h-4 w-4 text-rose-600" strokeWidth={1.75} />
          <span>Trusted Video Playlists &amp; Open Courses ({videoChannels.length})</span>
        </div>

        {videoChannels.length === 0 ? (
          <EmptyStateCard
            className="mt-4"
            icon={<Video className="h-5 w-5 text-slate-400" />}
            title={`No video playlists match “${query.trim()}”`}
            description="Clear your search filter to browse all curated 3Blue1Brown, StatQuest, and MIT OCW visual guides."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {videoChannels.map(({ video, concepts }) => (
              <div
                key={video.url}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div>
                  <a
                    href={video.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-start justify-between gap-2 text-sm font-semibold text-slate-900 hover:text-blue-700"
                  >
                    <span>{video.title}</span>
                    <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>
                  <p className="mt-0.5 text-xs text-slate-500">{video.channel}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {concepts.slice(0, 4).map((c) => (
                    <Link
                      key={c.id}
                      href={`/concept/${c.id}/`}
                      className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:text-blue-700"
                    >
                      {c.title}
                    </Link>
                  ))}
                  {concepts.length > 4 && (
                    <span className="text-[11px] text-slate-400">+{concepts.length - 4} more</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Textbook Chapter Index */}
      <section className="rounded-2xl border border-alpha bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">
          Chapter-to-Concept Bridge ({bookRows.length} syllabus links)
        </h2>

        {bookRows.length === 0 ? (
          <EmptyStateCard
            className="mt-4"
            icon={<BookOpen className="h-5 w-5 text-slate-400" />}
            title="No textbook sections match the current filter"
            description="Reset the book filter or search query to browse all MML, Goodfellow DL, Strang, and Ross syllabus mappings."
            action={
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex min-h-[38px] items-center rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Show All Textbook Links
              </button>
            }
          />
        ) : (
          <>
            {/* Mobile card list (zero horizontal clipping) */}
            <div className="mt-4 space-y-2.5 md:hidden">
              {bookRows.map((row, idx) => (
                <Link
                  key={`m-${row.concept.id}-${idx}`}
                  href={`/concept/${row.concept.id}/`}
                  className="block rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 transition hover:border-blue-300"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-mono font-semibold text-indigo-700">
                      {formatBookDisplayName(row.book)}
                    </span>
                    <span className="font-mono text-slate-500">
                      Sem {row.concept.semester} · {row.concept.course}
                    </span>
                  </div>
                  <div className="mt-1 text-sm font-semibold text-blue-700">{row.concept.title} →</div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {row.refText}
                    {row.pdfPage ? ` (PDF p.${row.pdfPage})` : ''}
                  </div>
                </Link>
              ))}
            </div>

            {/* Desktop table */}
            <div className="mask-edges-x mt-4 hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-4 py-3">Book</th>
                    <th className="px-4 py-3">Section / Chapter</th>
                    <th className="px-4 py-3">Interactive Concept</th>
                    <th className="px-4 py-3">RVCE Sem / Course</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {bookRows.map((row, idx) => (
                    <tr key={`${row.concept.id}-${idx}`} className="hover:bg-blue-50/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                        {formatBookDisplayName(row.book)}
                      </td>
                      <td className="px-4 py-3 text-slate-800">
                        {row.refText}
                        {row.pdfPage ? (
                          <span className="ml-1.5 rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-[11px] text-emerald-800">
                            p.{row.pdfPage}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/concept/${row.concept.id}/`}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          {row.concept.title} →
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500">
                        Sem {row.concept.semester} · {row.concept.course}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* RVCE 8-Semester Course Directory */}
      <section className="rounded-2xl border border-alpha bg-white p-6">
        <h2 className="text-base font-bold text-slate-900">
          RVCE 2022 Scheme Course Directory ({COURSES.length} courses indexed)
        </h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {COURSES.map((course) => (
            <Link
              key={course.code}
              href="/map"
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs transition hover:border-blue-300"
            >
              <div className="flex items-center justify-between font-mono text-[11px] text-slate-500">
                <span>Sem {course.semester} · {course.code}</span>
                <span className={course.kind === 'math' ? 'text-indigo-700' : 'text-emerald-700'}>
                  {course.kind === 'math' ? 'Math' : 'AI / ML'}
                </span>
              </div>
              <div className="mt-1 font-semibold text-slate-900">{course.name}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
