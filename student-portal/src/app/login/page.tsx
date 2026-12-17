'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Check,
  Cloud,
  GraduationCap,
  LogIn,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import {
  getProfileSnapshot,
  GUEST_PROFILE,
  saveStudentProfile,
  subscribePortalStore,
  type StudyStyle,
} from '@/lib/clientStorage';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';

const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

const STYLES: { id: StudyStyle; label: string; desc: string }[] = [
  { id: 'intuition', label: 'Plain intuition first', desc: 'Visual analogies before symbols' },
  { id: 'balanced', label: 'Balanced Math + Code', desc: 'Intuition, formulas & Python' },
  { id: 'exam', label: 'Exam derivations', desc: 'Full steps alongside AI use' },
];

export default function LoginPage() {
  const router = useRouter();
  const existing = useSyncExternalStore(subscribePortalStore, getProfileSnapshot, () => GUEST_PROFILE);
  const [supabaseEnabled, setSupabaseEnabled] = useState(false);
  const [tab, setTab] = useState<'quick' | 'account'>('quick');

  // Draft overrides stay null until edited so SSR hydration matches
  const [nameDraft, setNameDraft] = useState<string | null>(null);
  const [usnDraft, setUsnDraft] = useState<string | null>(null);
  const [semesterDraft, setSemesterDraft] = useState<number | null>(null);
  const [styleDraft, setStyleDraft] = useState<StudyStyle | null>(null);

  const name = nameDraft ?? (existing.mode !== 'guest' ? existing.name : '');
  const usn = usnDraft ?? (existing.mode !== 'guest' ? existing.usn ?? '' : '');
  const semester = semesterDraft ?? existing.semester;
  const studyStyle = styleDraft ?? existing.studyStyle;

  const setName = setNameDraft;
  const setUsn = setUsnDraft;
  const setSemester = setSemesterDraft;
  const setStudyStyle = setStyleDraft;

  // Supabase email/password fields
  const [authMode, setAuthMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/status', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : {}))
      .then((d: { supabaseConfigured?: boolean }) => {
        setSupabaseEnabled(Boolean(d.supabaseConfigured));
      })
      .catch(() => {});
  }, []);

  function finishQuickSignIn(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanName = name.trim() || 'RVCE Student';
    const cleanUsn = usn.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const id = cleanUsn ? `usn-${cleanUsn}` : `local-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;

    saveStudentProfile({
      id,
      name: cleanName,
      usn: cleanUsn || undefined,
      semester,
      studyStyle,
      mode: 'local',
    });
    router.push('/');
  }

  function useDemoStudent() {
    saveStudentProfile({
      id: 'demo-student',
      name: 'Alex Rivera',
      email: 'student@mathtoml.edu',
      usn: '1RV22AI001',
      semester,
      studyStyle,
      mode: 'demo',
    });
    router.push('/');
  }

  async function handleSupabaseAuth(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError('Supabase environment variables are not configured. Use Quick Student Sign-In instead.');
      return;
    }

    if (!email.trim() || password.length < 6) {
      setError('Enter a valid email and a password with at least 6 characters.');
      return;
    }

    setBusy(true);
    try {
      if (authMode === 'signup') {
        const cleanName = name.trim() || email.split('@')[0];
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: cleanName } },
        });
        if (signUpErr) throw signUpErr;

        if (!data.session) {
          setNotice('Account created. Check your inbox to confirm your email, then sign in.');
          setAuthMode('signin');
          return;
        }
        await syncSupabaseProfile(data.user?.id ?? 'supabase-user', cleanName, email.trim());
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInErr) throw signInErr;
        const userId = data.user?.id ?? 'supabase-user';
        const fallbackName =
          name.trim() ||
          (data.user?.user_metadata?.display_name as string | undefined) ||
          email.split('@')[0];
        await loadOrInitSupabaseProfile(userId, fallbackName, email.trim());
      }
      router.push('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function loadOrInitSupabaseProfile(userId: string, fallbackName: string, userEmail: string) {
    try {
      const res = await fetch('/api/profile', { cache: 'no-store' });
      if (res.ok) {
        const payload = (await res.json()) as {
          profile?: {
            display_name?: string;
            semester?: string;
            preferences?: { studyStyle?: StudyStyle };
            completed_onboarding?: boolean;
          } | null;
        };
        const p = payload.profile;
        if (p?.completed_onboarding) {
          const parsedSem = Number((p.semester ?? '').match(/\d+/)?.[0]);
          const restoredSem = parsedSem >= 1 && parsedSem <= 8 ? parsedSem : semester;
          const styleVal = p.preferences?.studyStyle;
          const restoredStyle: StudyStyle =
            styleVal === 'intuition' || styleVal === 'exam' || styleVal === 'balanced'
              ? styleVal
              : studyStyle;
          saveStudentProfile({
            id: userId,
            name: p.display_name || fallbackName,
            email: userEmail,
            semester: restoredSem,
            studyStyle: restoredStyle,
            mode: 'supabase',
          });
          return;
        }
      }
    } catch {
      // fall through to initializing profile
    }
    await syncSupabaseProfile(userId, fallbackName, userEmail);
  }

  async function syncSupabaseProfile(userId: string, displayName: string, userEmail: string) {
    saveStudentProfile({
      id: userId,
      name: displayName,
      email: userEmail,
      semester,
      studyStyle,
      mode: 'supabase',
    });
    await fetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName, semester, studyStyle }),
    }).catch(() => {});
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>Personalise Your Study Space</span>
        </div>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">
          Quick Setup — Sign in &amp; pick your semester
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Setting your semester lets the Family Tree, 5-Min Before Class, and your Notebook highlight what you are taking right now — without locking anything away.
        </p>

        {/* Auth Mode Switch */}
        <div className="mt-5 flex gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => {
              setTab('quick');
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === 'quick' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Quick Student Setup (Local)</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('account');
              setError(null);
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
              tab === 'account' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Cloud className="h-3.5 w-3.5" />
            <span>Email Account {supabaseEnabled ? '(Supabase Ready)' : '(Cloud Optional)'}</span>
          </button>
        </div>

        {/* Shared Semester & Study Style Picks */}
        <div className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              Which RVCE Semester are you in?
            </label>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-8">
              {SEMESTERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSemester(s)}
                  className={`rounded-xl border py-2 text-xs font-semibold transition ${
                    semester === s
                      ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50'
                  }`}
                >
                  Sem {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
              How should AI explanations feel?
            </label>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {STYLES.map((st) => {
                const active = studyStyle === st.id;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStudyStyle(st.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>{st.label}</span>
                      {active && <Check className="h-3.5 w-3.5 text-blue-600" />}
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-500">{st.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Form Body */}
        {tab === 'quick' ? (
          <form onSubmit={finishQuickSignIn} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Your name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Jairaj S"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  USN / Roll code (optional — keeps shared browsers separate)
                </label>
                <input
                  type="text"
                  value={usn}
                  onChange={(e) => setUsn(e.target.value)}
                  placeholder="e.g. 1RV23AI042"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                <LogIn className="h-4 w-4" />
                <span>Start Learning in Sem {semester}</span>
              </button>

              <button
                type="button"
                onClick={useDemoStudent}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                <span>Try 1-Click Demo Student</span>
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSupabaseAuth} className="mt-6 space-y-4 border-t border-slate-100 pt-5">
            {!supabaseEnabled && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                Cloud email sign-in activates once <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> are set in <code>.env.local</code>. You can switch to{' '}
                <button type="button" onClick={() => setTab('quick')} className="font-semibold underline">
                  Quick Student Setup
                </button>{' '}
                anytime without cloud keys.
              </div>
            )}

            <div className="flex gap-2 text-xs">
              <button
                type="button"
                onClick={() => setAuthMode('signin')}
                className={`rounded-lg px-3 py-1 font-semibold ${
                  authMode === 'signin' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('signup')}
                className={`rounded-lg px-3 py-1 font-semibold ${
                  authMode === 'signup' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                Create Account
              </button>
            </div>

            {authMode === 'signup' && (
              <div>
                <label className="block text-xs font-medium text-slate-700">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@rvce.edu.in"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
            {notice && <p className="text-xs font-medium text-emerald-700">{notice}</p>}

            <button
              type="submit"
              disabled={busy || !supabaseEnabled}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <span>{busy ? 'Please wait…' : authMode === 'signin' ? 'Sign In' : 'Create Account'}</span>
            </button>
          </form>
        )}

        <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
          <span>No mandatory quizzes or locked tabs.</span>
          <Link href="/" className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline">
            <span>Skip sign-in &amp; ask a question right now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
