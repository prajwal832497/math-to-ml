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
  User,
  X,
} from 'lucide-react';
import { searchConcepts } from '@/lib/graph';
import { slugifyTopic } from '@/lib/aiPrompt';
import {
  getProfileSnapshot,
  getSavedGroqKey,
  GUEST_PROFILE,
  setSavedGroqKey,
  subscribePortalStore,
} from '@/lib/clientStorage';

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const [hasServerKey, setHasServerKey] = useState<boolean | null>(null);
  const [hasClientKey, setHasClientKey] = useState(false);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [keyDraft, setKeyDraft] = useState('');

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
      } else if (e.key === 'Escape') {
        setShowSearch(false);
        setShowKeyModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hits = useMemo(() => searchConcepts(query, 8), [query]);
  const aiReady = Boolean(hasServerKey || hasClientKey);

  const navLink = (
    href: string,
    label: string,
    Icon: React.ComponentType<{ className?: string }>
  ) => {
    const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
    return (
      <Link
        href={href}
        className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors lg:text-[13px] ${
          active
            ? 'bg-blue-600 text-white shadow-xs'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
        }`}
      >
        <Icon className="h-3.5 w-3.5 shrink-0" />
        <span>{label}</span>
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

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 lg:gap-3">
            <Link href="/" className="flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold text-slate-900">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white">
                M→
              </span>
              <span className="tracking-tight">Math → AI</span>
            </Link>

            <nav className="hidden items-center gap-0.5 md:flex" aria-label="Primary navigation">
              {navLink('/', 'Ask & Start', Search)}
              {navLink('/map', 'Family Tree', GitFork)}
              {navLink('/before-class', 'Before Class', Clock)}
              {navLink('/my-learning', 'Notebook', NotebookPen)}
              {navLink('/resources', 'Resources', BookOpen)}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowSearch(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600 transition hover:border-slate-300 hover:bg-white hover:text-slate-900"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden lg:inline">Search math…</span>
              <kbd className="hidden rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400 xl:inline">
                Ctrl K
              </kbd>
            </button>

            <button
              type="button"
              onClick={() => setShowKeyModal(true)}
              title="Groq AI configuration"
              className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2 py-1.5 text-xs font-medium transition ${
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
              <KeyRound className="h-3.5 w-3.5 sm:hidden" />
            </button>

            {profile.mode === 'guest' ? (
              <Link
                href="/login"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign in</span>
              </Link>
            ) : (
              <Link
                href="/settings"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-blue-700"
                title="Account & Settings"
              >
                <User className="h-3.5 w-3.5 shrink-0 text-blue-600" />
                <span className="max-w-[84px] truncate">{profile.name.split(' ')[0]}</span>
                <span className="rounded bg-blue-50 px-1 py-0.5 font-mono text-[10px] text-blue-700">
                  S{profile.semester}
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile compact nav */}
        <div className="flex items-center justify-around overflow-x-auto border-t border-slate-100 bg-white px-1.5 py-1.5 md:hidden">
          {navLink('/', 'Start', Search)}
          {navLink('/map', 'Tree', GitFork)}
          {navLink('/before-class', 'Class', Clock)}
          {navLink('/my-learning', 'Notes', NotebookPen)}
          {navLink('/resources', 'Books', BookOpen)}
        </div>
      </header>

      {/* Quick Search Palette */}
      {showSearch && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 p-4 pt-20 backdrop-blur-xs print:hidden"
          onClick={() => setShowSearch(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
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
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                aria-label="Close search"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-2">
              {!query.trim() && (
                <p className="px-3 py-2 text-xs text-slate-500">
                  Search all 8 semesters of RVCE AI &amp; ML, or type any pure math topic you want explained.
                </p>
              )}

              {hits.map(({ concept, reason }) => (
                <Link
                  key={concept.id}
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
              ))}

              {query.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={goCustomTopic}
                  className="mt-1 flex w-full items-center justify-between rounded-xl border border-dashed border-blue-300 bg-blue-50/60 px-3 py-2.5 text-left text-sm text-blue-800 transition hover:bg-blue-50"
                >
                  <span className="flex items-center gap-2 font-medium">
                    <Sparkles className="h-4 w-4 text-blue-600" />
                    Learn “{query.trim()}” (any math concept) with AI Quick Check →
                  </span>
                  <span className="text-xs text-blue-600">Open AI mode</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Optional Groq Key Modal */}
      {showKeyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-xs print:hidden"
          onClick={() => setShowKeyModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between">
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
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <input
                type="password"
                value={keyDraft}
                onChange={(e) => setKeyDraft(e.target.value)}
                placeholder="gsk_..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
              />
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSavedGroqKey('');
                    setKeyDraft('');
                  }}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-500 hover:bg-slate-100"
                >
                  Clear Browser Key
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSavedGroqKey(keyDraft);
                    setShowKeyModal(false);
                  }}
                  className="rounded-lg bg-blue-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-blue-700"
                >
                  Save Key
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
