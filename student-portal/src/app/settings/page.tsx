'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Check,
  KeyRound,
  LogOut,
  Settings as SettingsIcon,
  Trash2,
} from 'lucide-react';
import {
  clearNotebookData,
  getGroqKeySnapshot,
  getProfileSnapshot,
  GUEST_PROFILE,
  saveStudentProfile,
  setSavedGroqKey,
  signOutStudent,
  subscribePortalStore,
  type StudyStyle,
} from '@/lib/clientStorage';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

export default function SettingsPage() {
  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const storedKey = useSyncExternalStore(subscribePortalStore, getGroqKeySnapshot, () => '');
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [semesterDraft, setSemesterDraft] = useState<number | null>(null);
  const [styleDraft, setStyleDraft] = useState<StudyStyle | null>(null);
  const [apiKeyDraft, setApiKeyDraft] = useState<string | null>(null);
  const [hasServerKey, setHasServerKey] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const name = nameDraft ?? profile.name;
  const semester = semesterDraft ?? profile.semester;
  const studyStyle = styleDraft ?? profile.studyStyle;
  const apiKey = apiKeyDraft ?? storedKey;

  const setName = setNameDraft;
  const setSemester = setSemesterDraft;
  const setStudyStyle = setStyleDraft;
  const setApiKey = setApiKeyDraft;

  useEffect(() => {
    fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: { hasServerKey?: boolean; supabaseConfigured?: boolean }) => {
        setHasServerKey(Boolean(d.hasServerKey));
        setSupabaseConfigured(Boolean(d.supabaseConfigured));
      })
      .catch(() => {});
  }, []);

  async function saveChanges(e: React.FormEvent) {
    e.preventDefault();
    const updated = saveStudentProfile({
      name: name.trim() || 'Student',
      semester,
      studyStyle,
      mode: profile.mode === 'guest' ? 'local' : profile.mode,
    });
    setSavedGroqKey(apiKey);

    if (updated.mode === 'supabase') {
      await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: updated.name,
          semester: updated.semester,
          studyStyle: updated.studyStyle,
        }),
      }).catch(() => {});
    }

    setSavedMsg('Saved preferences.');
    setTimeout(() => setSavedMsg(null), 2500);
  }

  async function handleSignOut() {
    if (profile.mode === 'supabase') {
      const sb = createSupabaseBrowserClient();
      await sb?.auth.signOut().catch(() => {});
    }
    const guest = signOutStudent();
    setName(null);
    setSemester(null);
    setStudyStyle(null);
    void guest;
    setSavedMsg('Signed out to Guest mode.');
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <SettingsIcon className="h-3.5 w-3.5" />
              <span>Preferences &amp; Account</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Your Portal Settings</h1>
          </div>

          {profile && profile.mode !== 'guest' ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign Out
            </button>
          ) : (
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Sign In
            </Link>
          )}
        </div>

        <form onSubmit={saveChanges} className="mt-6 space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Display Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Current RVCE Semester
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSemester(s)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    semester === s
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Sem {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              AI Explanation Style
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {[
                ['intuition', 'Intuition first'],
                ['balanced', 'Balanced Math + Code'],
                ['exam', 'Exam derivations'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setStudyStyle(id as StudyStyle)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    studyStyle === id
                      ? 'border-blue-600 bg-blue-50 text-blue-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <KeyRound className="h-3.5 w-3.5 text-blue-600" />
              <span>Groq AI API Key</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {hasServerKey
                ? 'A server key is active in .env.local. Leave blank unless you want to override it in this browser.'
                : 'No server key configured. Paste a personal Groq key here.'}
            </p>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="gsk_... (optional override)"
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Save Settings</span>
            </button>
            {savedMsg && <span className="text-xs font-semibold text-emerald-700">{savedMsg}</span>}
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>
            Storage: {profile?.mode === 'supabase' ? 'Supabase synced + local cache' : 'Browser local profile'} ·{' '}
            {supabaseConfigured ? 'Supabase env detected' : 'Offline-ready (no Supabase keys needed)'}
          </span>
          <button
            type="button"
            onClick={() => {
              clearNotebookData();
              setSavedMsg('Cleared saved notebook history.');
            }}
            className="inline-flex items-center gap-1 text-rose-600 hover:underline"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Notebook History
          </button>
        </div>
      </div>
    </div>
  );
}
