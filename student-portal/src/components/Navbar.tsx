'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  ChevronDown,
  ClipboardList,
  GitFork,
  ListChecks,
  LogIn,
  LogOut,
  Menu,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { usePortal } from '@/components/PortalProvider';

function getInitials(name: string): string {
  if (!name.trim()) return 'ML';
  return (
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'ML'
  );
}

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    status,
    preferences,
    weakQueue,
    setPreferencesOpen,
    setSpecOpen,
    signOut,
  } = usePortal();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isAuthPage =
    pathname.startsWith('/login') ||
    pathname.startsWith('/signup') ||
    pathname.startsWith('/reset-password');

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileNavOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (isAuthPage) return null;

  const isMapActive = pathname === '/' || pathname.startsWith('/map') || pathname.startsWith('/concept');
  const isSemesterActive = pathname.startsWith('/my-semester');

  const yearLabel =
    preferences.year === 1
      ? '1st Year'
      : preferences.year === 2
        ? '2nd Year'
        : preferences.year === 4
          ? '4th Year'
          : '3rd Year';

  const displayName = user?.displayName || preferences.displayName || 'ML Learner';
  const displaySub = user?.email || 'Local Dev Preview';

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 print:hidden">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-controls="mobile-nav-panel"
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition shrink-0"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link
            href="/map"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2.5 shrink-0 text-left group"
          >
            <div className="w-9 h-9 rounded-lg bg-blue-600 text-white font-mono text-xs font-bold flex items-center justify-center shadow-sm group-hover:bg-blue-700 transition">
              M→
            </div>
            <div className="leading-tight hidden sm:block">
              <div className="text-sm font-bold text-slate-900 tracking-tight">Math → AI</div>
              <div className="text-[11px] font-medium text-slate-500">
                Understand Math Inside ML
              </div>
            </div>
          </Link>
        </div>

        {/* Streamlined 2-Tab Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200"
        >
          <Link
            href="/map"
            aria-current={isMapActive ? 'page' : undefined}
            className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
              isMapActive
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            <GitFork className="w-4 h-4" />
            <span>Learning Path &amp; Map</span>
          </Link>
          <Link
            href="/my-semester"
            aria-current={isSemesterActive ? 'page' : undefined}
            className={`px-3.5 py-1.5 rounded-md text-xs sm:text-sm font-semibold transition flex items-center gap-1.5 ${
              isSemesterActive
                ? 'bg-white text-blue-700 shadow-sm border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900 border border-transparent'
            }`}
          >
            <ListChecks className="w-4 h-4" />
            <span>My Progress</span>
            {weakQueue.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                {weakQueue.length}
              </span>
            )}
          </Link>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setPreferencesOpen(true)}
            title="Change Year or Goal"
            className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-xs font-semibold text-blue-800 transition shrink-0"
          >
            <span className="w-2 h-2 rounded-full bg-blue-600" />
            <span>{yearLabel}</span>
          </button>

          <div
            className={`hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium shrink-0 ${
              status.aiConfigured
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                status.aiConfigured ? 'bg-emerald-500' : 'bg-slate-400'
              }`}
            />
            <span>{status.aiConfigured ? 'AI Tutor Active' : 'AI Key Missing'}</span>
          </div>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label="Account menu"
              className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full border border-slate-200 bg-white hover:bg-slate-50 transition"
            >
              <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center">
                {getInitials(displayName)}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="absolute right-0 mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 z-50"
              >
                <div className="px-3.5 py-2.5 border-b border-slate-100">
                  <div className="text-xs font-bold text-slate-900 truncate">{displayName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{displaySub}</div>
                </div>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setPreferencesOpen(true);
                  }}
                  className="w-full flex items-center gap-2 text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium transition"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
                  <span>Preferences ({yearLabel})</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false);
                    setSpecOpen(true);
                  }}
                  className="w-full flex items-center gap-2 text-left px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50 font-medium transition"
                >
                  <ClipboardList className="w-3.5 h-3.5 text-slate-400" />
                  <span>UX Flow Spec</span>
                </button>
                <div className="border-t border-slate-100 my-1" />
                {user ? (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={async () => {
                      setMenuOpen(false);
                      await signOut();
                      router.push('/login');
                    }}
                    className="w-full flex items-center gap-2 text-left px-3.5 py-2 text-xs text-rose-600 hover:bg-rose-50 font-semibold transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign out</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      router.push('/login');
                    }}
                    className="w-full flex items-center gap-2 text-left px-3.5 py-2 text-xs text-blue-700 hover:bg-blue-50 font-semibold transition"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign in</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileNavOpen && (
        <nav
          id="mobile-nav-panel"
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-1.5"
        >
          <Link
            href="/map"
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
              isMapActive
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <GitFork className="w-4 h-4" />
            <span>Learning Path &amp; Map</span>
          </Link>
          <Link
            href="/my-semester"
            onClick={() => setMobileNavOpen(false)}
            className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold transition ${
              isSemesterActive
                ? 'bg-blue-50 text-blue-700 border border-blue-200'
                : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            <span className="flex items-center gap-2">
              <ListChecks className="w-4 h-4" />
              <span>My Progress</span>
            </span>
            {weakQueue.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                {weakQueue.length}
              </span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              setPreferencesOpen(true);
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700"
          >
            <span>Active: {yearLabel}</span>
            <span className="text-blue-600">Edit</span>
          </button>
        </nav>
      )}
    </header>
  );
}
