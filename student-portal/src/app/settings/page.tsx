'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import {
  Check,
  KeyRound,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Settings as SettingsIcon,
  Sun,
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
  type ThemePreference,
} from '@/lib/clientStorage';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  ErrorStateCard,
  HoldToConfirmButton,
  ProgressSubmitButton,
  SuccessNotice,
  TabPill,
} from '@/components/ui/CystronPrimitives';
import { usePortalUi } from '@/components/ui/UiProviders';

function validateGroqKey(val: string): string | null {
  const clean = val.trim();
  if (!clean) return null;
  if (clean.length < 6) {
    return 'API key must be at least 6 characters (leave blank to use the server key).';
  }
  if (/[^\x21-\x7E]/.test(clean)) {
    return 'API key cannot contain spaces or special whitespace characters.';
  }
  return null;
}

export default function SettingsPage() {
  const { theme, setTheme, isOnline, notifySessionExpired } = usePortalUi();
  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const storedKey = useSyncExternalStore(subscribePortalStore, getGroqKeySnapshot, () => '');
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [semesterDraft, setSemesterDraft] = useState<number | null>(null);
  const [styleDraft, setStyleDraft] = useState<StudyStyle | null>(null);
  const [apiKeyDraft, setApiKeyDraft] = useState<string | null>(null);
  const [hasServerKey, setHasServerKey] = useState(false);
  const [supabaseConfigured, setSupabaseConfigured] = useState(false);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const [keyError, setKeyError] = useState<string | null>(null);

  const name = nameDraft ?? profile.name;
  const semester = semesterDraft ?? profile.semester;
  const studyStyle = styleDraft ?? profile.studyStyle;
  const apiKey = apiKeyDraft ?? storedKey;

  useEffect(() => {
    fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: { hasServerKey?: boolean; supabaseConfigured?: boolean }) => {
        setHasServerKey(Boolean(d.hasServerKey));
        setSupabaseConfigured(Boolean(d.supabaseConfigured));
      })
      .catch(() => {});
  }, []);

  async function saveChanges(e?: React.FormEvent) {
    e?.preventDefault();
    setSaveError(null);
    setSavedMsg(null);

    const trimmedName = name.trim();
    const kErr = validateGroqKey(apiKey);
    const nErr = !trimmedName ? 'Enter a display name (e.g. your first name or USN).' : null;
    setNameError(nErr);
    setKeyError(kErr);
    if (nErr || kErr) return;

    setSaving(true);
    try {
      const updated = saveStudentProfile({
        name: trimmedName,
        semester,
        studyStyle,
        mode: profile.mode === 'guest' ? 'local' : profile.mode,
      });
      setSavedGroqKey(apiKey);

      if (updated.mode === 'supabase') {
        if (!isOnline) {
          setSaveError(
            'Saved locally in this browser, but cloud sync requires an internet connection.'
          );
          return;
        }
        const res = await fetch('/api/profile', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            displayName: updated.name,
            semester: updated.semester,
            studyStyle: updated.studyStyle,
          }),
        });
        if (res.status === 401) {
          notifySessionExpired(
            'Your cloud session expired while saving settings. Your changes were saved locally—sign back in to sync them.'
          );
          setSaveError('Session expired (401). Changes are safely saved locally in this browser.');
          return;
        }
        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
          throw new Error(
            errPayload?.error?.message ?? `Cloud profile sync returned HTTP ${res.status}.`
          );
        }
      }

      setSavedMsg(
        updated.mode === 'supabase'
          ? 'Preferences saved and synced to your cloud profile.'
          : 'Preferences saved locally in this browser.'
      );
    } catch (err) {
      setSaveError(
        err instanceof Error
          ? `Saved locally, but cloud sync failed: ${err.message}`
          : 'Saved locally, but cloud sync could not complete.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    if (profile.mode === 'supabase') {
      const sb = createSupabaseBrowserClient();
      await sb?.auth.signOut().catch(() => {});
    }
    signOutStudent();
    setNameDraft(null);
    setSemesterDraft(null);
    setStyleDraft(null);
    setSaveError(null);
    setSavedMsg('Signed out to Guest mode. Local drafts remain safe on this device.');
  }

  const themeOptions: { id: ThemePreference; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'light', label: 'Light', Icon: Sun },
    { id: 'dark', label: 'Dark', Icon: Moon },
    { id: 'system', label: 'System', Icon: Monitor },
  ];

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-14">
      <div className="rounded-3xl border border-alpha bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <SettingsIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Preferences &amp; Account</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Your Portal Settings</h1>
          </div>

          {profile && profile.mode !== 'guest' ? (
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} /> Sign Out
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[38px] items-center rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Sign In
            </Link>
          )}
        </div>

        <form onSubmit={saveChanges} noValidate className="mt-6 space-y-5">
          <div>
            <label htmlFor="settings-display-name" className="block text-xs font-semibold text-slate-700">
              Display Name
            </label>
            <input
              id="settings-display-name"
              type="text"
              value={name}
              aria-invalid={Boolean(nameError)}
              aria-describedby={nameError ? 'settings-name-err' : undefined}
              onChange={(e) => {
                setNameDraft(e.target.value);
                if (nameError) setNameError(null);
              }}
              onBlur={() => {
                if (!name.trim()) setNameError('Enter a display name (e.g. your first name or USN).');
              }}
              className={`mt-1 w-full rounded-xl border px-3 py-2 text-sm text-slate-900 focus:outline-none ${
                nameError
                  ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                  : 'border-slate-200 focus:border-blue-600'
              }`}
            />
            {nameError && (
              <p id="settings-name-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {nameError}
              </p>
            )}
          </div>

          {/* Appearance Theme (#11 Dark Mode Toggle) */}
          <div>
            <span className="block text-xs font-semibold text-slate-700">Appearance Theme</span>
            <div className="mt-2 inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
              {themeOptions.map(({ id, label, Icon }) => {
                const active = theme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTheme(id)}
                    className={`relative inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active ? 'text-slate-950' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && <TabPill layoutId="settings-theme-pill" />}
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">
              Current RVCE Semester
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                <button
                  key={s}
                  type="button"
                  aria-pressed={semester === s}
                  onClick={() => setSemesterDraft(s)}
                  className={`min-h-[38px] rounded-xl border py-2 text-xs font-semibold transition ${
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
            <span className="block text-xs font-semibold text-slate-700">
              AI Explanation Style
            </span>
            <div className="mt-2 grid gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-1.5 sm:grid-cols-3">
              {[
                ['intuition', 'Intuition first'],
                ['balanced', 'Balanced Math + Code'],
                ['exam', 'Exam derivations'],
              ].map(([id, label]) => {
                const active = studyStyle === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setStyleDraft(id as StudyStyle)}
                    className={`relative min-h-[40px] rounded-xl px-3 py-2 text-xs font-semibold transition-colors ${
                      active ? 'text-blue-800' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {active && <TabPill layoutId="settings-style-pill" />}
                    <span className="relative z-10">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50/80 p-4">
            <label
              htmlFor="settings-groq-key"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-800"
            >
              <KeyRound className="h-3.5 w-3.5 text-blue-600" strokeWidth={1.75} />
              <span>Groq AI API Key</span>
            </label>
            <p className="mt-1 text-xs text-slate-500">
              {hasServerKey
                ? 'A server key is active in .env.local. Leave blank unless you want to override it in this browser.'
                : 'No server key configured. Paste a personal Groq key here.'}
            </p>
            <input
              id="settings-groq-key"
              type="password"
              value={apiKey}
              aria-invalid={Boolean(keyError)}
              aria-describedby={keyError ? 'settings-key-err' : undefined}
              onChange={(e) => {
                setApiKeyDraft(e.target.value);
                if (keyError) setKeyError(null);
              }}
              onBlur={() => setKeyError(validateGroqKey(apiKey))}
              placeholder="gsk_... (optional override)"
              className={`mt-2 w-full rounded-xl border bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:outline-none ${
                keyError
                  ? 'border-rose-400 focus:border-rose-500'
                  : 'border-slate-200 focus:border-blue-600'
              }`}
            />
            {keyError && (
              <p id="settings-key-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                {keyError}
              </p>
            )}
          </div>

          {saveError && (
            <ErrorStateCard
              compact
              title="Could not sync settings to cloud"
              message={saveError}
              onRetry={() => void saveChanges()}
            />
          )}

          {savedMsg && (
            <SuccessNotice
              message={savedMsg}
              nextAction={
                <div className="flex items-center gap-3">
                  <Link href="/my-learning" className="font-semibold text-emerald-800 underline">
                    Open Notebook →
                  </Link>
                  <Link href="/" className="font-semibold text-blue-700 underline">
                    Back to Home
                  </Link>
                </div>
              }
            />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <ProgressSubmitButton
              type="submit"
              loading={saving}
              idleLabel="Save Settings"
              loadingLabel="Saving"
              icon={<Check className="h-3.5 w-3.5" />}
              loadingIcon={<Loader2 className="h-3.5 w-3.5 animate-spin" />}
              className="bg-blue-600 px-5 py-2.5 text-white hover:bg-blue-700"
            />
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>
            Storage: {profile?.mode === 'supabase' ? 'Supabase synced + local cache' : 'Browser local profile'} ·{' '}
            {!isOnline
              ? 'Currently offline (local cache active)'
              : supabaseConfigured
                ? 'Supabase env detected'
                : 'Local mode ready'}
          </span>
          <HoldToConfirmButton
            label="Hold to Clear Notebook History"
            holdingLabel="Keep holding to clear…"
            doneLabel="History cleared"
            icon={<Trash2 className="h-3.5 w-3.5" />}
            onConfirm={() => {
              clearNotebookData();
              setSaveError(null);
              setSavedMsg('Cleared saved notebook history.');
            }}
          />
        </div>
      </div>
    </div>
  );
}
