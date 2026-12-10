'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Lock,
  Mail,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { authenticateStudent, DEMO_STUDENT_ACCOUNT } from '@/data/auth';
import { usePortal } from '@/context/PortalContext';

export function LoginGate() {
  const { login, loginSupervisedPilot } = usePortal();
  const [authTab, setAuthTab] = useState<'demo' | 'pilot'>('demo');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showResetInfo, setShowResetInfo] = useState(false);
  const [participantCode, setParticipantCode] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleDemoSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const check = authenticateStudent(email, password);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    const result = login(email, password);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
  };

  const handlePilotSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const result = loginSupervisedPilot(participantCode, displayName);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
  };

  const fillDemoCredentials = () => {
    setEmail(DEMO_STUDENT_ACCOUNT.email);
    setPassword(DEMO_STUDENT_ACCOUNT.password);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F5F8FF] text-[#0F172A] flex items-center justify-center px-4 py-10">
      <main id="main-content" className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Math-to-ML Bridge · Supervised Prototype
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Sign in to Math-to-ML Bridge
          </h1>
          <p className="text-xs text-[#475569] leading-relaxed">
            Discover which earlier math concepts power ML algorithms, repair only relevant gaps, and connect equations to code.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm space-y-5">
          {/* Mode Switcher: Demo Account vs Isolated Supervised Pilot Session */}
          <div
            role="tablist"
            aria-label="Sign-in mode"
            className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F8FAFC] border border-[#E2E8F0]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'demo'}
              onClick={() => {
                setAuthTab('demo');
                setError(null);
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                authTab === 'demo'
                  ? 'bg-white text-[#0B132B] shadow-xs border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Demo Account
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authTab === 'pilot'}
              data-testid="tab-supervised-pilot"
              onClick={() => {
                setAuthTab('pilot');
                setError(null);
              }}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                authTab === 'pilot'
                  ? 'bg-white text-[#0B132B] shadow-xs border border-[#E2E8F0]'
                  : 'text-[#475569] hover:text-[#0F172A]'
              }`}
            >
              Supervised Pilot ID
            </button>
          </div>

          {authTab === 'demo' ? (
            <>
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F172A]">
                    <KeyRound className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                    Local Demo Credentials
                  </span>
                  <button
                    type="button"
                    onClick={fillDemoCredentials}
                    className="text-[11px] font-medium text-[#1D4ED8] hover:text-blue-800 hover:underline cursor-pointer"
                  >
                    Use demo credentials
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-mono text-[#334155]">
                  <div className="bg-white border border-[#E2E8F0] rounded-md px-2.5 py-1.5 truncate">
                    <span className="text-[#64748B]">Email: </span>
                    <span>{DEMO_STUDENT_ACCOUNT.email}</span>
                  </div>
                  <div className="bg-white border border-[#E2E8F0] rounded-md px-2.5 py-1.5 truncate">
                    <span className="text-[#64748B]">Pass: </span>
                    <span>{DEMO_STUDENT_ACCOUNT.password}</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleDemoSubmit} noValidate className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="login-email-input" className="block text-xs font-medium text-[#0F172A]">
                    Student Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email-input"
                      data-testid="login-email"
                      type="email"
                      autoComplete="email"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'login-error-msg' : undefined}
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder={DEMO_STUDENT_ACCOUNT.email}
                      className="w-full min-h-[44px] pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] placeholder:text-[#64748B] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="login-password-input" className="block text-xs font-medium text-[#0F172A]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowResetInfo((prev) => !prev)}
                      className="text-[11px] font-medium text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password-input"
                      data-testid="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? 'login-error-msg' : undefined}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Enter demo password"
                      className="w-full min-h-[44px] pl-9 pr-11 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] placeholder:text-[#64748B] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-[#475569] hover:text-[#0F172A] rounded-lg cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {showResetInfo && (
                  <div className="rounded-xl bg-blue-50 border border-blue-200 p-3 text-xs text-[#1E3A8A] flex items-start gap-2">
                    <Info className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <p>
                      This build is running in local supervised prototype mode. Use the demo credentials above or switch to <strong>Supervised Pilot ID</strong> to start an isolated session.
                    </p>
                  </div>
                )}

                {error && (
                  <div
                    id="login-error-msg"
                    role="alert"
                    data-testid="login-error"
                    className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-800"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  data-testid="login-submit"
                  className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </>
          ) : (
            <form onSubmit={handlePilotSubmit} noValidate className="space-y-4">
              <div className="rounded-xl bg-blue-50/70 border border-blue-200 p-3 text-xs text-[#1E3A8A] leading-relaxed">
                Each participant code gets an isolated local browser profile. Signing out clears the active session so another learner on this device sees only their own progress.
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pilot-code-input" className="block text-xs font-medium text-[#0F172A]">
                  Participant Code (e.g., P-01)
                </label>
                <input
                  id="pilot-code-input"
                  data-testid="pilot-code-input"
                  type="text"
                  value={participantCode}
                  onChange={(e) => {
                    setParticipantCode(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="P-01"
                  aria-invalid={Boolean(error)}
                  aria-describedby={error ? 'pilot-error-msg' : undefined}
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm font-mono text-[#0F172A] placeholder:text-[#64748B] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pilot-name-input" className="block text-xs font-medium text-[#0F172A]">
                  Display Name (optional)
                </label>
                <input
                  id="pilot-name-input"
                  data-testid="pilot-name-input"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Optional nickname or initials"
                  className="w-full min-h-[44px] px-3 py-2.5 rounded-xl bg-white border border-[#CBD5E1] text-sm text-[#0F172A] placeholder:text-[#64748B] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-200"
                />
              </div>

              {error && (
                <div
                  id="pilot-error-msg"
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2.5 text-xs text-rose-800"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                data-testid="pilot-submit"
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4" aria-hidden="true" />
                <span>Start Isolated Pilot Session</span>
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-[11px] text-[#475569]">
          Local supervised prototype mode · Not a graded exam or institutional LMS.
        </p>
      </main>
    </div>
  );
}
