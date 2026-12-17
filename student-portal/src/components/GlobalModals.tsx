'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { CONCEPTS, TOTAL_EDGES, YEAR_OPTIONS } from '@/data/concepts';
import { usePortal } from '@/components/PortalProvider';
import type { AcademicYear, ExplanationMode, LearnerPersona } from '@/lib/types';

function PreferencesDialog({ onClose }: { onClose: () => void }) {
  const { user, preferences, updatePreferences, showToast } = usePortal();

  const [draftYear, setDraftYear] = useState<AcademicYear>(preferences.year || 3);
  const [draftPersona, setDraftPersona] = useState<LearnerPersona>(preferences.persona);
  const [draftName, setDraftName] = useState(preferences.displayName);
  const [savingPrefs, setSavingPrefs] = useState(false);

  const personaToMode = (p: LearnerPersona): ExplanationMode =>
    p === 'intuition_first' ? 'intuition' : p === 'exam_sprint' ? 'exam' : 'balanced';

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    const yearObj = YEAR_OPTIONS.find((y) => y.year === draftYear) ?? YEAR_OPTIONS[2];
    await updatePreferences({
      year: draftYear,
      semester: yearObj.defaultSem,
      persona: draftPersona,
      mode: personaToMode(draftPersona),
      displayName: draftName.trim(),
      setupDone: true,
    });
    setSavingPrefs(false);
    onClose();
    showToast(`Pathway updated for ${yearObj.label}`);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Study space preferences"
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSavePreferences}
        className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="inline-block px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold mb-2">
              {user ? 'Synced to Your Account' : 'Local Dev Preview'}
            </span>
            <h2 className="text-xl font-bold text-slate-900">Personalise Your Pathway</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              Update your academic year or learning goal anytime to re-curate your starting path.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preferences"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Academic Year
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {YEAR_OPTIONS.map((item) => (
              <button
                key={item.year}
                type="button"
                onClick={() => setDraftYear(item.year)}
                className={`p-2.5 rounded-lg text-left border transition ${
                  draftYear === item.year
                    ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold">{item.label}</div>
                <div className="text-[10px] font-mono opacity-80">{item.sems}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
            Primary Goal
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {(
              [
                {
                  id: 'intuition_first',
                  title: 'Understanding Mathematical Logic',
                  desc: 'Unpack the black box: see why the math proves and drives ML behavior.',
                },
                {
                  id: 'builder',
                  title: 'Translating Math into ML Code',
                  desc: 'Map equations directly to NumPy implementations where needed.',
                },
                {
                  id: 'exam_sprint',
                  title: 'Passing ML & Math Exams',
                  desc: 'Step-by-step derivations, key formulas, and critical thinking traps.',
                },
                {
                  id: 'pre_class',
                  title: 'Revising Core Math Foundations',
                  desc: 'Catch up on calculus, linear algebra, and probability roots.',
                },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setDraftPersona(item.id)}
                className={`p-3 rounded-lg border text-left transition ${
                  draftPersona === item.id
                    ? 'border-2 border-blue-600 bg-blue-50/60'
                    : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold text-slate-900">{item.title}</div>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{item.desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="pref-display-name"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Display name
          </label>
          <input
            id="pref-display-name"
            type="text"
            maxLength={60}
            value={draftName}
            onChange={(e) => setDraftName(e.target.value)}
            placeholder="e.g. Jairaj S"
            className="w-full sm:max-w-xs px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <button
            type="submit"
            disabled={savingPrefs}
            className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-semibold shadow-sm transition"
          >
            {savingPrefs ? 'Saving…' : 'Save Preferences'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 transition"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}

export function GlobalModals() {
  const {
    preferencesOpen,
    setPreferencesOpen,
    specOpen,
    setSpecOpen,
    toastMessage,
  } = usePortal();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreferencesOpen(false);
        setSpecOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setPreferencesOpen, setSpecOpen]);

  return (
    <>
      {preferencesOpen && <PreferencesDialog onClose={() => setPreferencesOpen(false)} />}

      {specOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Application architecture and UX flow specification"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSpecOpen(false);
          }}
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-4xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4">
              <div>
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-semibold mb-1.5">
                  Architecture &amp; UX Spec
                </span>
                <h2 className="text-xl font-bold text-slate-900">
                  Curated Math → ML Learning Flow
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {CONCEPTS.length} ML-relevant concepts and {TOTAL_EDGES} prerequisite edges
                  grouped by universal Math Pillars.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSpecOpen(false)}
                aria-label="Close spec"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="px-4 py-2.5 font-semibold">Stage</th>
                    <th className="px-4 py-2.5 font-semibold">Route</th>
                    <th className="px-4 py-2.5 font-semibold">Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Auth &amp; Year</td>
                    <td className="px-4 py-2.5 font-mono">/login · /signup</td>
                    <td className="px-4 py-2.5">Google OAuth + Email/Password → Password Setup → Name + Year → 1 Goal</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Pathway &amp; Map</td>
                    <td className="px-4 py-2.5 font-mono">/map</td>
                    <td className="px-4 py-2.5">Curated 3–4 concept path + Resume Banner + React Flow Map</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">Bridge Workspace</td>
                    <td className="px-4 py-2.5 font-mono">/concept/[id]</td>
                    <td className="px-4 py-2.5">1-time 5-Q Caliber Check → Side-by-Side 2D/3D Visual + Explanation → 3-Hint Practice &amp; AI Doubt</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSpecOpen(false)}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
              >
                Close Spec
              </button>
            </div>
          </div>
        </div>
      )}

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-lg shadow-lg flex items-center gap-2"
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </>
  );
}
