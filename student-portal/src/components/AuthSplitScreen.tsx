'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  CONCEPTS,
  PREVIEW_NODES,
  TOTAL_EDGES,
  WORKFLOW_HIGHLIGHTS,
  YEAR_OPTIONS,
} from '@/data/concepts';
import { usePortal } from '@/components/PortalProvider';
import { createSupabaseBrowserClient } from '@/lib/supabase/client';
import {
  getPasswordStrength,
  resetPasswordSchema,
  signInSchema,
  signUpSchema,
  updatePasswordSchema,
} from '@/lib/validation';
import type { AcademicYear, ExplanationMode, LearnerPersona } from '@/lib/types';

interface AuthSplitScreenProps {
  initialMode: 'signin' | 'signup' | 'reset';
}

export function AuthSplitScreen({ initialMode }: AuthSplitScreenProps) {
  const router = useRouter();
  const { user, status, preferences, setSpecOpen, updatePreferences, showToast } = usePortal();

  const mode = initialMode;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Post-Auth Step Flow: 'password' (for OAuth first-timers) -> 'details' (Name + Year) -> 'goal' (1 Question)
  const [flowStep, setFlowStep] = useState<'auth' | 'password' | 'details' | 'goal'>(() =>
    user && !preferences.setupDone ? (user.isOAuth ? 'password' : 'details') : 'auth'
  );
  const [onbName, setOnbName] = useState(preferences.displayName || user?.displayName || '');
  const [onbYear, setOnbYear] = useState<AcademicYear>(preferences.year || 3);
  const [onbGoal, setOnbGoal] = useState<LearnerPersona>(preferences.persona || 'intuition_first');

  const [previewIdx, setPreviewIdx] = useState(0);
  const [previewPaused, setPreviewPaused] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(0);

  useEffect(() => {
    if (previewPaused) return;
    const t = setInterval(() => {
      setPreviewIdx((prev) => (prev + 1) % PREVIEW_NODES.length);
    }, 4500);
    return () => clearInterval(t);
  }, [previewPaused]);

  useEffect(() => {
    const t = setInterval(() => {
      setHighlightIdx((prev) => (prev + 1) % WORKFLOW_HIGHLIGHTS.length);
    }, 6000);
    return () => clearInterval(t);
  }, []);

  const strength = getPasswordStrength(password);
  const activePreview = PREVIEW_NODES[previewIdx] ?? PREVIEW_NODES[0];
  const activeHighlight = WORKFLOW_HIGHLIGHTS[highlightIdx] ?? WORKFLOW_HIGHLIGHTS[0];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg(
        'Supabase Auth is not configured in .env.local yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to enable real accounts.'
      );
      return;
    }

    if (mode === 'reset') {
      const parsed = resetPasswordSchema.safeParse({ email });
      if (!parsed.success) {
        setErrorMsg(parsed.error.issues[0]?.message ?? 'Enter a valid email.');
        return;
      }
      setBusy(true);
      try {
        const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        });
        if (error) setErrorMsg(error.message);
        else {
          setSuccessMsg(
            `Password reset instructions sent to ${parsed.data.email}. Check your inbox.`
          );
        }
      } catch {
        setErrorMsg('Could not reach authentication server.');
      } finally {
        setBusy(false);
      }
      return;
    }

    const schema = mode === 'signup' ? signUpSchema : signInSchema;
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Check your email and password.');
      return;
    }

    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/map`,
          },
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        if (data.session) {
          setFlowStep('details');
        } else {
          setSuccessMsg(
            `Account created for ${parsed.data.email}. Confirm your email via the link in your inbox, then sign in.`
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });
        if (error) {
          setErrorMsg(error.message);
          return;
        }
        showToast('Signed in successfully');
        router.push('/map');
      }
    } catch {
      setErrorMsg('Authentication request failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleOAuth() {
    setErrorMsg(null);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setErrorMsg('Supabase Auth is not configured in .env.local.');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/login`,
      },
    });
    if (error) setErrorMsg(error.message);
  }

  async function handleSetOAuthPassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = updatePasswordSchema.safeParse({ password, confirmPassword });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Check your password.');
      return;
    }
    const supabase = createSupabaseBrowserClient();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    setBusy(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }
    await updatePreferences({ passwordSet: true });
    setFlowStep('details');
  }

  async function handleCompleteOnboarding() {
    if (!onbName.trim()) {
      setErrorMsg('Please enter your name.');
      return;
    }
    setErrorMsg(null);
    setBusy(true);
    const yearInfo = YEAR_OPTIONS.find((y) => y.year === onbYear) ?? YEAR_OPTIONS[2];
    const modeVal: ExplanationMode =
      onbGoal === 'intuition_first'
        ? 'intuition'
        : onbGoal === 'exam_sprint'
          ? 'exam'
          : 'balanced';

    await updatePreferences({
      displayName: onbName.trim(),
      year: onbYear,
      semester: yearInfo.defaultSem,
      persona: onbGoal,
      mode: modeVal,
      setupDone: true,
    });
    setBusy(false);
    showToast(`Pathway calibrated for ${yearInfo.label}`);
    router.push('/map');
  }

  const strengthColors = ['bg-rose-500', 'bg-amber-500', 'bg-blue-500', 'bg-emerald-500'];

  return (
    <div className="min-h-screen w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* LEFT PANEL */}
      <div className="flex flex-col justify-between bg-white px-6 sm:px-10 py-8 min-h-screen">
        <div className="flex items-center justify-between max-w-[440px] w-full mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-600 text-white flex items-center justify-center shadow-sm">
              <ArrowRight className="w-4 h-4" strokeWidth={2.4} />
            </div>
            <span className="text-sm font-bold text-slate-900 tracking-tight">Math → AI</span>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-slate-100 border border-slate-200 text-[11px] font-semibold text-slate-600">
            Math-to-ML Bridge
          </span>
        </div>

        <div className="w-full max-w-[420px] mx-auto my-8 space-y-5">
          {/* OAuth Step: Set Backup Password */}
          {flowStep === 'password' && (
            <form onSubmit={handleSetOAuthPassword} className="space-y-4 view-fade" noValidate>
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Account Security
                </span>
                <h1 className="text-xl font-bold text-slate-900 mt-1">
                  Set a password for your account
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  You signed in with Google. Set a backup password so you can also sign in with
                  email anytime.
                </p>
              </div>
              <div className="space-y-3">
                <div>
                  <label htmlFor="oauth-pw" className="block text-xs font-semibold text-slate-700 mb-1">
                    Password
                  </label>
                  <input
                    id="oauth-pw"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="oauth-pw2" className="block text-xs font-semibold text-slate-700 mb-1">
                    Confirm password
                  </label>
                  <input
                    id="oauth-pw2"
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Repeat password"
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
              {errorMsg && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}
              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
              >
                {busy ? 'Saving…' : 'Save Password & Continue →'}
              </button>
            </form>
          )}

          {/* Step 2 of New Account: Personal Details (Name + Year, no USN) */}
          {flowStep === 'details' && (
            <div className="space-y-4 view-fade">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Step 1 of 2 · Personal Details
                </span>
                <h1 className="text-xl font-bold text-slate-900 mt-1">
                  Tell us who you are
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  Just your name and academic year — no roll numbers or extra clutter.
                </p>
              </div>
              <div>
                <label htmlFor="onb-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Your Name
                </label>
                <input
                  id="onb-name"
                  type="text"
                  maxLength={60}
                  value={onbName}
                  onChange={(e) => setOnbName(e.target.value)}
                  placeholder="e.g. Jairaj S"
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 text-xs focus:outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <div className="text-xs font-semibold text-slate-700 mb-2">
                  Which year are you in?
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {YEAR_OPTIONS.map((item) => (
                    <button
                      key={item.year}
                      type="button"
                      onClick={() => setOnbYear(item.year)}
                      className={`p-3 rounded-lg border text-left transition ${
                        onbYear === item.year
                          ? 'border-2 border-blue-600 bg-blue-50 text-blue-900'
                          : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="text-xs font-bold">
                        {item.label}{' '}
                        <span className="font-mono text-[10px] opacity-75">({item.sems})</span>
                      </div>
                      <div className="text-[11px] opacity-80 mt-0.5">{item.focus}</div>
                    </button>
                  ))}
                </div>
              </div>
              {errorMsg && (
                <div role="alert" className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {errorMsg}
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!onbName.trim()) {
                    setErrorMsg('Please enter your name.');
                    return;
                  }
                  setErrorMsg(null);
                  setFlowStep('goal');
                }}
                className="w-full h-11 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
              >
                Continue →
              </button>
            </div>
          )}

          {/* Step 3 of New Account: Single Onboarding Goal Question */}
          {flowStep === 'goal' && (
            <div className="space-y-4 view-fade">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Step 2 of 2 · 1 Quick Question
                </span>
                <h1 className="text-xl font-bold text-slate-900 mt-1">
                  What is your primary goal right now?
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  This curates your initial Math → ML pathway. You can change it anytime.
                </p>
              </div>
              <div className="space-y-2.5">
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
                      desc: 'Map equations directly to NumPy implementations where it matters.',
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
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setOnbGoal(g.id)}
                    className={`w-full p-3.5 rounded-lg border text-left transition ${
                      onbGoal === g.id
                        ? 'border-2 border-blue-600 bg-blue-50/70'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{g.title}</div>
                    <p className="text-[11px] text-slate-500 mt-0.5">{g.desc}</p>
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleCompleteOnboarding}
                className="w-full h-11 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition"
              >
                {busy ? 'Building your pathway…' : 'Enter Curated Dashboard →'}
              </button>
            </div>
          )}

          {/* Main Auth Screen */}
          {flowStep === 'auth' && (
            <div className="space-y-5 view-fade">
              {mode !== 'reset' ? (
                <div className="grid grid-cols-2 p-1 rounded-lg bg-slate-100 border border-slate-200 text-xs font-semibold">
                  <Link
                    href="/login"
                    className={`py-2 rounded-md text-center transition ${
                      mode === 'signin'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Sign in
                  </Link>
                  <Link
                    href="/signup"
                    className={`py-2 rounded-md text-center transition ${
                      mode === 'signup'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    Create account
                  </Link>
                </div>
              ) : (
                <Link
                  href="/login"
                  className="inline-block text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
                >
                  ← Back to sign in
                </Link>
              )}

              <div>
                <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                  {mode === 'signin'
                    ? 'Welcome back'
                    : mode === 'signup'
                      ? 'Create your Math → AI account'
                      : 'Reset your password'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed">
                  {mode === 'signin'
                    ? 'Sign in to resume your curated Math → ML pathway and mistake history.'
                    : mode === 'signup'
                      ? 'Sign up with Google or Email + Password to build your personalized learning path.'
                      : 'Enter your email address to receive a password reset link.'}
                </p>
              </div>

              {mode !== 'reset' && status.googleOAuthEnabled && (
                <>
                  <button
                    type="button"
                    onClick={handleGoogleOAuth}
                    className="w-full h-11 px-4 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 shadow-sm flex items-center justify-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-700 transition"
                  >
                    <span>Continue with Google</span>
                  </button>
                  <div className="relative flex items-center py-1">
                    <div className="flex-grow border-t border-slate-200" />
                    <span className="px-3 text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                      Or with email &amp; password
                    </span>
                    <div className="flex-grow border-t border-slate-200" />
                  </div>
                </>
              )}

              {!status.supabaseConfigured && (
                <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-2">
                  <div>
                    <strong>Developer Setup Notice:</strong> Supabase env keys are not set in{' '}
                    <code className="font-mono">.env.local</code> yet, so real cloud accounts are
                    inactive.
                  </div>
                  <button
                    type="button"
                    onClick={() => setFlowStep('details')}
                    className="inline-block font-semibold text-blue-700 hover:underline"
                  >
                    Preview Onboarding &amp; App Locally →
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                <div>
                  <label htmlFor="auth-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition"
                  />
                </div>

                {mode !== 'reset' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <label htmlFor="auth-password" className="text-xs font-semibold text-slate-700">
                        Password
                      </label>
                      {mode === 'signin' && (
                        <Link
                          href="/reset-password"
                          className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 hover:underline transition"
                        >
                          Forgot password?
                        </Link>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPw ? 'text' : 'password'}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={
                          mode === 'signup' ? 'At least 8 characters' : 'Enter your password'
                        }
                        className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-100 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPw((s) => !s)}
                        aria-label={showPw ? 'Hide password' : 'Show password'}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition"
                      >
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>

                    {mode === 'signup' && (
                      <div className="pt-1 space-y-1">
                        <div className="grid grid-cols-4 gap-1.5">
                          {[1, 2, 3, 4].map((seg) => (
                            <div
                              key={seg}
                              className={`h-1 rounded-full transition ${
                                seg <= strength.score
                                  ? strengthColors[Math.max(0, strength.score - 1)]
                                  : 'bg-slate-200'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-slate-400">Password strength</span>
                          <span className="font-semibold text-slate-600">{strength.label}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {errorMsg && (
                  <div
                    role="alert"
                    className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700"
                  >
                    {errorMsg}
                  </div>
                )}

                {successMsg && (
                  <div
                    role="status"
                    className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800"
                  >
                    {successMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full h-11 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold shadow-sm flex items-center justify-center gap-2 transition"
                >
                  {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>
                    {mode === 'reset'
                      ? 'Send reset instructions'
                      : mode === 'signup'
                        ? 'Create account & continue'
                        : 'Sign in to Math → AI'}
                  </span>
                </button>
              </form>
            </div>
          )}
        </div>

        <div className="max-w-[420px] w-full mx-auto text-[11px] text-slate-400 text-center leading-relaxed">
          Independent student project for mastering mathematics inside ML. No ads, no grades.
          <button
            type="button"
            onClick={() => setSpecOpen(true)}
            className="text-slate-600 hover:underline font-medium ml-1"
          >
            UX Spec
          </button>
          {status.contactUrl && (
            <>
              {' · '}
              <a
                href={status.contactUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-600 hover:underline font-medium"
              >
                Feedback / Issues
              </a>
            </>
          )}
        </div>
      </div>

      {/* RIGHT PANEL: Dark Architectural Showcase */}
      <div className="relative hidden lg:flex flex-col justify-between bg-[#0B1120] dot-grid-dark text-white p-10 xl:p-14 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-blue-600/20 blur-[110px]" />
        <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-emerald-600/15 blur-[110px]" />

        <div className="relative z-10 max-w-xl space-y-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono font-medium text-blue-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Math → AI · Conceptual ML Bridge
          </span>
          <h2 className="text-3xl xl:text-4xl font-bold tracking-tight leading-[1.16] text-white">
            Understand the mathematics inside ML — not just the library calls.
          </h2>
          <p className="text-sm text-slate-400 leading-relaxed max-w-lg">
            Calibrate your level with a 5-question check, see side-by-side 3D visuals &amp;
            plain-English breakdowns, and fix the exact thinking errors holding you back.
          </p>
        </div>

        <div className="relative z-10 my-8 rounded-xl border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl overflow-hidden max-w-xl w-full">
          <div className="px-4 py-2.5 bg-slate-950/60 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
            </div>
            <span className="font-mono text-[11px] text-slate-400">backprop-bridge.map</span>
            <span className="font-mono text-[10px] text-emerald-400">interactive</span>
          </div>

          <div className="p-5 space-y-4">
            <div className="grid grid-cols-4 gap-2 items-center relative">
              <svg
                className="absolute inset-0 w-full h-full pointer-events-none"
                viewBox="0 0 400 60"
                preserveAspectRatio="none"
              >
                <path d="M 85 30 L 120 30" stroke="#D97706" strokeWidth="2" className="preview-edge-animated" />
                <path d="M 188 30 L 220 30" stroke="#3B82F6" strokeWidth="2" className="preview-edge-animated" />
                <path d="M 290 30 L 320 30" stroke="#10B981" strokeWidth="2" className="preview-edge-animated" />
              </svg>
              {PREVIEW_NODES.map((n, i) => {
                const active = i === previewIdx;
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      setPreviewIdx(i);
                      setPreviewPaused(true);
                    }}
                    className={`relative z-10 p-2 rounded-lg border text-left transition ${
                      active
                        ? 'bg-blue-600/25 border-blue-400 text-white shadow-lg shadow-blue-900/40'
                        : 'bg-slate-800/80 border-white/10 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <div className="font-mono text-[9px] opacity-75">{n.sem}</div>
                    <div className="text-[10.5px] font-bold truncate">{n.label}</div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl bg-slate-950/90 border border-white/10 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded border ${activePreview.badgeCls}`}
                >
                  {activePreview.badge}
                </span>
                <span className="text-xs font-bold text-white">{activePreview.label}</span>
              </div>
              <div className="font-mono text-xs text-blue-300 bg-white/5 px-3 py-2 rounded-lg border border-white/10">
                {activePreview.eq}
              </div>
              <pre className="font-mono text-[11px] leading-relaxed text-emerald-300 overflow-x-auto">
                {activePreview.code}
              </pre>
              <p className="text-[11px] text-slate-400 leading-snug">{activePreview.cap}</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-xl space-y-5">
          <div className="rounded-xl bg-white/5 border border-white/10 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold tracking-wider text-blue-300">
                {activeHighlight.tag}
              </span>
              <div className="flex items-center gap-1.5">
                {WORKFLOW_HIGHLIGHTS.map((h, i) => (
                  <button
                    key={h.tag}
                    type="button"
                    aria-label={`Show workflow highlight ${i + 1}`}
                    onClick={() => setHighlightIdx(i)}
                    className={`h-1.5 rounded-full transition ${
                      i === highlightIdx ? 'w-5 bg-blue-400' : 'w-1.5 bg-white/25 hover:bg-white/50'
                    }`}
                  />
                ))}
              </div>
            </div>
            <div className="text-sm font-semibold text-white">{activeHighlight.title}</div>
            <p className="text-xs text-slate-300 leading-relaxed min-h-[36px]">
              {activeHighlight.detail}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono text-slate-400 border-t border-white/10 pt-4">
            <span>{CONCEPTS.length} core concepts</span>
            <span className="text-slate-600">·</span>
            <span>{TOTAL_EDGES} prerequisite edges</span>
            <span className="text-slate-600">·</span>
            <span>5 Math Pillars</span>
            <span className="text-slate-600">·</span>
            <span>2D &amp; 3D Visualizers</span>
          </div>
        </div>
      </div>
    </div>
  );
}
