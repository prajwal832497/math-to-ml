'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CONCEPT_MAP, CONCEPTS, YEAR_OPTIONS } from '@/data/concepts';
import { usePortal } from '@/components/PortalProvider';
import type { MasteryStatus } from '@/lib/types';

type FilterType = 'all' | MasteryStatus | 'untagged';

export function MySemesterView() {
  const {
    user,
    preferences,
    progress,
    weakQueue,
    notes,
    setPreferencesOpen,
    setConceptStatus,
    resolveWeakPrerequisite,
    saveConceptNote,
    deleteConceptNote,
    resetLocalWorkspace,
    showToast,
  } = usePortal();

  const [showAll, setShowAll] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingBody, setEditingBody] = useState('');

  const yearObj = YEAR_OPTIONS.find((y) => y.year === preferences.year) ?? YEAR_OPTIONS[2];
  const semMin = (yearObj.year - 1) * 2 + 1;
  const semMax = yearObj.year * 2;

  const list = useMemo(
    () => CONCEPTS.filter((c) => showAll || (c.sem >= semMin && c.sem <= semMax)),
    [showAll, semMin, semMax]
  );

  const solid = list.filter((c) => progress[c.id] === 'solid').length;
  const clear = list.filter((c) => progress[c.id] === 'getting_clear').length;
  const refresh = list.filter((c) => progress[c.id] === 'refresh').length;
  const pct = list.length ? Math.round(((solid + clear) / list.length) * 100) : 0;

  const filtered = useMemo(
    () =>
      list.filter((c) => {
        const cf = progress[c.id];
        if (filter === 'all') return true;
        if (filter === 'untagged') return !cf;
        return cf === filter;
      }),
    [list, progress, filter]
  );

  const noteEntries = useMemo(() => Object.values(notes), [notes]);
  const displayName = user?.displayName || preferences.displayName || 'ML Learner';

  async function handleSaveInlineNote(conceptId: string) {
    await saveConceptNote(conceptId, editingBody);
    setEditingNoteId(null);
    showToast('Note updated');
  }

  return (
    <section className="view-fade space-y-6 pb-10">
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-mono text-[11px] font-semibold">
              {yearObj.label} ({yearObj.sems})
            </span>
            <span className="text-xs font-mono text-slate-500">
              {user ? 'Cloud Synced' : 'Local Dev Preview'}
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900">{displayName}&apos;s Progress</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Track your understanding across Math Pillars, clear flagged math roots, and revisit
            your saved notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPreferencesOpen(true)}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
          >
            Change Year / Goal
          </button>
          {!user && (
            <button
              type="button"
              onClick={resetLocalWorkspace}
              className="px-3.5 py-2 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-semibold text-rose-700 transition"
            >
              Reset Local Data
            </button>
          )}
        </div>
      </div>

      {/* Mastery Progress Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Concept Mastery Progress</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {showAll ? 'All Math & ML Pillars' : `${yearObj.label} Focus (${yearObj.focus})`}
            </p>
          </div>
          <div className="text-xs font-semibold text-slate-700">
            <span>
              {solid + clear} / {list.length} tagged Solid or Clear
            </span>
            <span className="ml-2 font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {pct}%
            </span>
          </div>
        </div>
        <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/70">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="grid grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200/70">
            <div className="text-[11px] font-semibold text-emerald-800">Feels solid</div>
            <div className="text-lg font-bold font-mono text-emerald-900 mt-0.5">{solid}</div>
          </div>
          <div className="p-3 rounded-lg bg-blue-50 border border-blue-200/70">
            <div className="text-[11px] font-semibold text-blue-800">Getting clear</div>
            <div className="text-lg font-bold font-mono text-blue-900 mt-0.5">{clear}</div>
          </div>
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200/70">
            <div className="text-[11px] font-semibold text-amber-800">Need a refresh</div>
            <div className="text-lg font-bold font-mono text-amber-900 mt-0.5">{refresh}</div>
          </div>
        </div>
      </div>

      {/* Weak Prerequisite Queue */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500" />
              Weak Math Roots Queue
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Older math foundations flagged automatically during Caliber Checks.
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-mono text-[11px] font-semibold">
            {weakQueue.length} flagged
          </span>
        </div>

        {weakQueue.length === 0 ? (
          <div className="p-4 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-500 text-center">
            No weak math roots flagged right now.
          </div>
        ) : (
          <div className="space-y-2.5">
            {weakQueue.map((item) => {
              const root = CONCEPT_MAP[item.rootId];
              const trig = CONCEPT_MAP[item.conceptId];
              if (!root) return null;
              return (
                <div
                  key={`${item.conceptId}-${item.rootId}`}
                  className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {root.title}{' '}
                      <span className="font-mono text-[10px] text-amber-800 ml-1">
                        ({root.domain})
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-900 mt-0.5">
                      Flagged from: <strong>{trig ? trig.title : item.sourceQuiz}</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Link
                      href={`/concept/${root.id}`}
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold transition"
                    >
                      Open Root →
                    </Link>
                    <button
                      type="button"
                      onClick={async () => {
                        await resolveWeakPrerequisite(root.id);
                        showToast('Marked root resolved');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition"
                    >
                      Mark Resolved
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Checklist */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Concept Checklist</h2>
            <p className="text-xs text-slate-500">
              Tag any topic honestly to track what is solid vs. what needs a refresh.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer select-none shrink-0">
            <input
              type="checkbox"
              checked={showAll}
              onChange={(e) => setShowAll(e.target.checked)}
              className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Show all concepts ({CONCEPTS.length})</span>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All'],
              ['refresh', 'Need a refresh'],
              ['getting_clear', 'Getting clear'],
              ['solid', 'Feels solid'],
              ['untagged', 'Untagged'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFilter(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                filter === val
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-xs text-slate-500">
            No concepts match the selected filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filtered.map((c) => {
              const cf = progress[c.id];
              return (
                <div
                  key={c.id}
                  className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[10px] font-semibold text-slate-500">
                        {c.domain}
                      </span>
                      <Link
                        href={`/concept/${c.id}`}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        Open →
                      </Link>
                    </div>
                    <div className="text-sm font-bold text-slate-900">{c.title}</div>
                    <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{c.summary}</p>
                  </div>
                  <div className="grid grid-cols-3 gap-1 pt-2 border-t border-slate-100">
                    {(
                      [
                        ['refresh', 'Refresh', 'bg-amber-100 text-amber-900 border-amber-300'],
                        ['getting_clear', 'Clear', 'bg-blue-100 text-blue-900 border-blue-300'],
                        ['solid', 'Solid', 'bg-emerald-100 text-emerald-900 border-emerald-300'],
                      ] as const
                    ).map(([val, label, activeCls]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setConceptStatus(c.id, val)}
                        className={`py-1 rounded text-[10px] font-semibold border transition ${
                          cf === val
                            ? activeCls
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-white'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Saved Concept Notes */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">Saved Study Notes</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Personal notes saved from inside your concept workspaces.
            </p>
          </div>
          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-mono text-[11px] font-semibold">
            {noteEntries.length} note{noteEntries.length === 1 ? '' : 's'}
          </span>
        </div>

        {noteEntries.length === 0 ? (
          <div className="p-8 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-center space-y-2.5">
            <div className="text-sm font-semibold text-slate-900">No saved notes yet.</div>
            <Link
              href="/map"
              className="inline-block px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition"
            >
              Open Pathway →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {noteEntries.map((n) => {
              const c = CONCEPT_MAP[n.conceptId];
              if (!c) return null;
              const isEditing = editingNoteId === n.conceptId;
              return (
                <div
                  key={n.conceptId}
                  className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10px] text-slate-500">{c.domain}</span>
                      <div className="text-xs font-bold text-slate-900">{c.title}</div>
                    </div>
                    <span className="text-[10px] text-slate-400 shrink-0">
                      {new Date(n.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        value={editingBody}
                        onChange={(e) => setEditingBody(e.target.value)}
                        className="w-full p-2.5 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleSaveInlineNote(n.conceptId)}
                          className="px-3 py-1 rounded bg-slate-900 text-white text-[11px] font-semibold"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingNoteId(null)}
                          className="px-3 py-1 rounded border border-slate-200 bg-white text-slate-600 text-[11px] font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {n.body}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70">
                    <Link
                      href={`/concept/${n.conceptId}`}
                      className="text-[11px] font-semibold text-blue-600 hover:underline"
                    >
                      Reopen →
                    </Link>
                    <div className="flex items-center gap-3">
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingNoteId(n.conceptId);
                            setEditingBody(n.body);
                          }}
                          className="text-[11px] font-semibold text-slate-600 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteConceptNote(n.conceptId);
                          showToast('Note deleted');
                        }}
                        className="text-[11px] font-semibold text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
