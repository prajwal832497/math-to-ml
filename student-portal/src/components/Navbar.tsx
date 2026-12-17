'use client';

import React, { useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Clock,
  GitFork,
  KeyRound,
  LogIn,
  NotebookPen,
  Search,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { searchConcepts, suggestConceptCorrections } from '@/lib/graph';
import { slugifyTopic } from '@/lib/aiPrompt';
import {
  getProfileSnapshot,
  getSavedGroqKey,
  GUEST_PROFILE,
  setSavedGroqKey,
  subscribePortalStore,
} from '@/lib/clientStorage';
import {
  AnimatedModal,
  HoldToConfirmButton,
  OfflinePill,
  StaggerRow,
  SuccessNotice,
  TabPill,
  ThemeToggle,
} from '@/components/ui/CystronPrimitives';
import { usePortalUi } from '@/components/ui/UiProviders';

function validateGroqKeyInput(val: string): string | null {
  const clean = val.trim();
  if (!clean) return null;
  if (clean.length < 6) {
    return 'API key looks too short — paste the full key (at least 6 characters).';
  }
  if (/[^\x21-\x7E]/.test(clean)) {
    return 'API key contains spaces or non-ASCII characters — remove whitespace and try again.';
  }
  return null;
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, toggleTheme, isOnline } = usePortalUi();

  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const [hasServerKey, setHasServerKey] = useState<boolean | null>(null);
  const [hasClientKey, setHasClientKey] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');
  const [keyError, setKeyError] = useState<string | null>(null);
  const [keySavedMsg, setKeySavedMsg] = useState<string | null>(null);

  const [showSearch, setShowSearch] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    const syncClientKey = () => {
      const k = getSavedGroqKey();
      setHasClientKey(Boolean(k));
      setKeyDraft(k);
    };
    const initTimer = setTimeout(syncClientKey, 0);
    window.addEventListener('mathtoml:key-changed', syncClientKey);

    fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { hasServerKey: false }))
      .then((d: { hasServerKey?: boolean }) => {
        if (active) setHasServerKey(Boolean(d.hasServerKey));
      })
      .catch(() => {
        if (active) setHasServerKey(false);
      });

    return () => {
      active = false;
      clearTimeout(initTimer);
      window.removeEventListener('mathtoml:key-changed', syncClientKey);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowSearch((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hits = useMemo(() => searchConcepts(query, 8), [query]);
  const typoSuggestions = useMemo(
    () => (query.trim().length >= 3 && hits.length === 0 ? suggestConceptCorrections(query, 4) : []),
    [query, hits.length]
  );
  const aiReady = Boolean(hasServerKey || hasClientKey);

  const navLink = (
    href: string,
    label: string,
    Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>,
    pillId?: string
  ) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return (
      <Link
        href={href}
        aria-current={active ? 'page' : undefined}
        className={`relative inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors lg:text-[13px] ${
          active
            ? 'text-white'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        {active && pillId && (
          <TabPill layoutId={pillId} className="bg-blue-600 shadow-xs" />
        )}
        {active && !pillId && (
          <span aria-hidden="true" className="absolute inset-0 rounded-lg bg-blue-600 shadow-xs" />
        )}
        <Icon className="relative z-10 h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span className="relative z-10">{label}</span>
      </Link>
    );
  };

  function goCustomTopic() {
    const trimmed = query.trim();
    if (!trimmed) return;
    setShowSearch(false);
    setQuery('');
    const slug = slugifyTopic(trimmed);
    router.push(`/concept/${slug}/?topic=${encodeURIComponent(trimmed)}`);
  }

  function handleSaveKey() {
    const err = validateGroqKeyInput(keyDraft);
    if (err) {
      setKeyError(err);
      return;
    }
    setKeyError(null);
    setSavedGroqKey(keyDraft);
    setKeySavedMsg(
      keyDraft.trim()
        ? 'API key saved in this browser — ready for AI diagnosis & custom lessons.'
        : 'Cleared personal override.'
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-alpha bg-white/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 lg:gap-3">
            <Link
              href="/"
              className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold text-slate-900"
            >
              <span className="bg-oklch-brand flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold text-white">
                M→
              </span>
              <span className="tracking-tight">Math → AI</span>
            </Link>

            <nav className="hidden items-center gap-0.5 md:flex" aria-label="Primary navigation">
              {navLink('/', 'Ask & Start', Search, 'student-nav-pill')}
              {navLink('/map', 'Family Tree', GitFork, 'student-nav-pill')}
              {navLink('/before-class', 'Before Class', Clock, 'student-nav-pill')}
              {navLink('/my-learning', 'Notebook', NotebookPen, 'student-nav-pill')}
              {navLink('/resources', 'Resources', BookOpen, 'student-nav-pill')}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {!isOnline && <OfflinePill />}

            <button
              type="button"
              onClick={() => setShowSearch(true)}
              aria-label="Open concept search"
              className="group inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 transition-all duration-200 hover:border-blue-300 hover:bg-white hover:text-slate-900 lg:w-36 lg:hover:w-44 lg:focus-visible:w-44"
            >
              <Search className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
              <span className="hidden flex-1 text-left lg:inline">Search math…</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline">
                Ctrl K
              </kbd>
            </button>

            <ThemeToggle resolvedTheme={resolvedTheme} onToggle={toggleTheme} />

            <button
              type="button"
              onClick={() => {
                setKeyError(null);
                setKeySavedMsg(null);
                setShowKeyModal(true);
              }}
              title="Groq AI configuration"
              aria-label="Configure Groq AI key"
              className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                hasServerKey === null && !hasClientKey
                  ? 'border-slate-200 bg-slate-50 text-slate-500'
                  : aiReady
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  hasServerKey === null && !hasClientKey
                    ? 'bg-slate-400'
                    : aiReady
                      ? 'bg-emerald-500'
                      : 'bg-amber-500'
                }`}
              />
              <span className="hidden sm:inline">
                {hasServerKey === null && !hasClientKey
                  ? 'AI'
                  : aiReady
                    ? 'AI Ready'
                    : 'AI Key'}
              </span>
              <KeyRound className="h-3.5 w-3.5 sm:hidden" strokeWidth={1.75} />
            </button>

            {profile.mode === 'guest' ? (
              <Link
                href="/login"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <LogIn className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>Sign in</span>
              </Link>
            ) : (
              <Link
                href="/settings"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                title="Account & Settings"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-blue-600" strokeWidth={1.75} />
                <span className="max-w-[84px] truncate">{profile.name.split(' ')[0]}</span>
                <span className="rounded bg-blue-50 px-1 py-0.5 font-mono text-[10px] text-blue-700">
                  S{profile.semester}
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile compact nav with masked scroll edges (#48) */}
        <nav
          aria-label="Mobile navigation"
          className="mask-edges-x flex items-center justify-around gap-1 overflow-x-auto border-t border-slate-100 bg-white px-3 py-1.5 md:hidden"
        >
          {navLink('/', 'Start', Search)}
          {navLink('/map', 'Tree', GitFork)}
          {navLink('/before-class', 'Class', Clock)}
          {navLink('/my-learning', 'Notes', NotebookPen)}
          {navLink('/resources', 'Books', BookOpen)}
        </nav>
      </header>

      {/* Quick Search Palette (#18, #35, #36, #37, #6 Typo Suggestions) */}
      <AnimatedModal
        open={showSearch}
        onClose={() => setShowSearch(false)}
        ariaLabel="Quick concept search"
        alignTop
        origin="top center"
      >
        <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
          <Search className="h-4 w-4 text-slate-400" strokeWidth={1.75} />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (hits[0]) {
                  setShowSearch(false);
                  setQuery('');
                  router.push(`/concept/${hits[0].concept.id}/`);
                } else if (typoSuggestions[0]) {
                  setShowSearch(false);
                  setQuery('');
                  router.push(`/concept/${typoSuggestions[0].concept.id}/`);
                } else {
                  goCustomTopic();
                }
              }
            }}
            placeholder="Type any math topic, AI concept, or course code (e.g. MA231TE, backprop, Stokes)…"
            className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setShowSearch(false)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60dvh] overflow-y-auto p-2">
          {!query.trim() && (
            <p className="px-3 py-2 text-xs text-slate-500">
              Search all 8 semesters of RVCE AI &amp; ML, or type any pure math topic you want explained.
            </p>
          )}

          {hits.map(({ concept, reason }, idx) => (
            <StaggerRow key={concept.id} index={idx}>
              <Link
                href={`/concept/${concept.id}/`}
                onClick={() => {
                  setShowSearch(false);
                  setQuery('');
                }}
                className="flex items-start justify-between gap-3 rounded-xl px-3 py-2.5 transition hover:bg-blue-50/70"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-900">{concept.title}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        concept.kind === 'math'
                          ? 'bg-indigo-50 text-indigo-700'
                          : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {concept.kind === 'math' ? 'Math' : 'AI / ML'}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{concept.plain}</p>
                </div>
                <span className="shrink-0 text-right font-mono text-[11px] text-slate-400">
                  Sem {concept.semester} · {concept.course}
                  <span className="block font-sans text-[10px] text-blue-600">{reason}</span>
                </span>
              </Link>
            </StaggerRow>
          ))}

          {query.trim().length >= 3 && hits.length === 0 && typoSuggestions.length > 0 && (
            <div className="mx-1 mb-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
              <p className="text-xs font-semibold text-amber-950">
                No exact match for &ldquo;{query.trim()}&rdquo; — did you mean:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {typoSuggestions.map(({ concept }) => (
                  <button
                    key={concept.id}
                    type="button"
                    onClick={() => {
                      setShowSearch(false);
                      setQuery('');
                      router.push(`/concept/${concept.id}/`);
                    }}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-blue-400 hover:text-blue-700"
                  >
                    <span>{concept.title}</span>
                    <span className="font-mono text-[10px] text-slate-400">S{concept.semester}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {query.trim().length >= 2 && (
            <button
              type="button"
              disabled={!isOnline}
              onClick={goCustomTopic}
              className="mt-1 flex min-h-[42px] w-full items-center justify-between rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-3 py-2.5 text-left text-sm text-blue-800 transition hover:bg-blue-50 disabled:opacity-50"
            >
              <span className="flex items-center gap-2 font-medium">
                <Sparkles className="h-4 w-4 shrink-0 text-blue-600" strokeWidth={1.75} />
                {isOnline
                  ? `Learn “${query.trim()}” (any math concept) with AI Quick Check →`
                  : `Reconnect to generate a custom AI guide for “${query.trim()}”`}
              </span>
              <span className="text-xs text-blue-600">{isOnline ? 'Open AI mode' : 'Offline'}</span>
            </button>
          )}
        </div>
      </AnimatedModal>

      {/* Optional Groq Key Modal (#9 Validation, #10 Success, #13 Hold-to-Confirm Clear, #37 0.95 scale) */}
      <AnimatedModal
        open={showKeyModal}
        onClose={() => setShowKeyModal(false)}
        ariaLabel="AI Tutor Connection settings"
        maxWidthClass="max-w-md"
      >
        <div className="p-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900">AI Tutor Connection (Groq)</h2>
              <p className="mt-1 text-xs text-slate-500">
                {hasServerKey
                  ? 'A server Groq key is already active. You only need to paste a personal key below if you want to override it.'
                  : 'No server key detected. Paste a free Groq API key (stored only in this browser) to enable custom lessons and tailored explanations.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowKeyModal(false)}
              aria-label="Close AI key dialog"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            <div>
              <label htmlFor="navbar-groq-key" className="block text-xs font-semibold text-slate-700">
                Personal Groq API Key
              </label>
              <input
                id="navbar-groq-key"
                type="password"
                value={keyDraft}
                aria-invalid={Boolean(keyError)}
                aria-describedby={keyError ? 'navbar-groq-key-err' : undefined}
                onChange={(e) => {
                  setKeyDraft(e.target.value);
                  if (keyError) setKeyError(null);
                  if (keySavedMsg) setKeySavedMsg(null);
                }}
                onBlur={() => setKeyError(validateGroqKeyInput(keyDraft))}
                placeholder="gsk_..."
                className={`mt-1 w-full rounded-xl border px-3 py-2 font-mono text-xs text-slate-900 focus:outline-none ${
                  keyError
                    ? 'border-rose-400 bg-rose-50/40 focus:border-rose-500'
                    : 'border-slate-200 focus:border-blue-500'
                }`}
              />
              {keyError && (
                <p id="navbar-groq-key-err" role="alert" className="mt-1 text-xs font-medium text-rose-600">
                  {keyError}
                </p>
              )}
            </div>

            {keySavedMsg && (
              <SuccessNotice
                message={keySavedMsg}
                nextAction={
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="font-semibold text-emerald-800 underline"
                  >
                    Done
                  </button>
                }
              />
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <HoldToConfirmButton
                label="Hold to Clear Key"
                holdingLabel="Holding to clear…"
                doneLabel="Key cleared"
                disabled={!hasClientKey && !keyDraft}
                icon={<Trash2 className="h-3.5 w-3.5" />}
                onConfirm={() => {
                  setSavedGroqKey('');
                  setKeyDraft('');
                  setKeyError(null);
                  setKeySavedMsg('Personal browser API key cleared.');
                }}
              />
              <button
                type="button"
                onClick={handleSaveKey}
                className="min-h-[38px] rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Save Key
              </button>
            </div>
          </div>
        </div>
      </AnimatedModal>
    </>
  );
}
