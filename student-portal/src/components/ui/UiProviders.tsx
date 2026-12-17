'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { MotionConfig } from 'framer-motion';
import { AlertCircle, ArrowRight, X } from 'lucide-react';
import {
  getProfileSnapshot,
  getSessionExpiredNotice,
  getThemePreference,
  GUEST_PROFILE,
  setSessionExpiredNotice,
  setThemePreference,
  signOutStudent,
  subscribePortalStore,
  type ThemePreference,
} from '@/lib/clientStorage';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

interface PortalUiContextValue {
  theme: ThemePreference;
  resolvedTheme: 'light' | 'dark';
  setTheme: (pref: ThemePreference) => void;
  toggleTheme: () => void;
  isOnline: boolean;
  sessionExpiredMessage: string | null;
  notifySessionExpired: (reason?: string) => void;
  dismissSessionExpired: () => void;
}

const PortalUiContext = createContext<PortalUiContextValue>({
  theme: 'light',
  resolvedTheme: 'light',
  setTheme: () => {},
  toggleTheme: () => {},
  isOnline: true,
  sessionExpiredMessage: null,
  notifySessionExpired: () => {},
  dismissSessionExpired: () => {},
});

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

function getOnlineSnapshot() {
  if (typeof navigator === 'undefined') return true;
  return navigator.onLine;
}

function subscribeSystemDark(cb: () => void) {
  const mql = window.matchMedia('(prefers-color-scheme: dark)');
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

function getSystemDarkSnapshot() {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function UiProviders({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribePortalStore, getThemePreference, () => 'light' as ThemePreference);
  const systemDark = useSyncExternalStore(subscribeSystemDark, getSystemDarkSnapshot, () => false);
  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true);
  const profile = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const sessionExpiredMessage = useSyncExternalStore(
    subscribePortalStore,
    getSessionExpiredNotice,
    () => null
  );

  const resolvedTheme: 'light' | 'dark' =
    theme === 'system' ? (systemDark ? 'dark' : 'light') : theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  const notifySessionExpired = useCallback((reason?: string) => {
    signOutStudent();
    setSessionExpiredNotice(
      reason ??
        'Your cloud session expired. All unsaved concept notes and active drafts were preserved locally—sign back in anytime to resume.'
    );
  }, []);

  const dismissSessionExpired = useCallback(() => {
    setSessionExpiredNotice(null);
  }, []);

  // Monitor Supabase auth expiry (#8 Session Expired)
  useEffect(() => {
    if (profile.mode !== 'supabase') return;
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;

    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
        notifySessionExpired();
      }
    });
    return () => {
      data.subscription.unsubscribe();
    };
  }, [profile.mode, notifySessionExpired]);

  const setTheme = useCallback((pref: ThemePreference) => {
    setThemePreference(pref);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePreference(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme]);

  const value = useMemo<PortalUiContextValue>(
    () => ({
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      isOnline,
      sessionExpiredMessage,
      notifySessionExpired,
      dismissSessionExpired,
    }),
    [
      theme,
      resolvedTheme,
      setTheme,
      toggleTheme,
      isOnline,
      sessionExpiredMessage,
      notifySessionExpired,
      dismissSessionExpired,
    ]
  );

  return (
    <PortalUiContext.Provider value={value}>
      <MotionConfig reducedMotion="user">
        {children}
        {sessionExpiredMessage && (
          <div
            role="alert"
            className="fixed bottom-4 left-4 z-50 max-w-md rounded-2xl border border-amber-300 bg-white p-4 shadow-xl dark:bg-[#1E2C49] print:hidden"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" strokeWidth={1.75} />
              <div className="min-w-0 flex-1 text-xs">
                <p className="font-bold text-slate-900">Session expired — work saved locally</p>
                <p className="mt-1 leading-relaxed text-slate-600">{sessionExpiredMessage}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <Link
                    href="/login"
                    onClick={dismissSessionExpired}
                    className="inline-flex min-h-[34px] items-center gap-1 rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <span>Sign back in</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <button
                    type="button"
                    onClick={dismissSessionExpired}
                    className="inline-flex min-h-[34px] items-center rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Continue locally
                  </button>
                </div>
              </div>
              <button
                type="button"
                onClick={dismissSessionExpired}
                aria-label="Dismiss session notice"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </MotionConfig>
    </PortalUiContext.Provider>
  );
}

export function usePortalUi() {
  return useContext(PortalUiContext);
}
