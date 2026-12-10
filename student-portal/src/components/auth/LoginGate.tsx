'use client';

import React, { useState } from 'react';
import { AlertCircle, ArrowRight, KeyRound, Lock, Mail, Sparkles } from 'lucide-react';
import { authenticateStudent, DEMO_STUDENT_ACCOUNT } from '@/data/auth';
import { usePortal } from '@/context/PortalContext';

export function LoginGate() {
  const { login } = usePortal();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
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

  const fillDemoCredentials = () => {
    setEmail(DEMO_STUDENT_ACCOUNT.email);
    setPassword(DEMO_STUDENT_ACCOUNT.password);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F5F8FF] text-[#0F172A] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-mono uppercase tracking-wider text-[#1D4ED8]">
            <Sparkles className="w-3.5 h-3.5" />
            MATH to ML • Student Learning Portal
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
            Sign in to start learning
          </h1>
          <p className="text-xs text-[#475569] leading-relaxed">
            Pick a mathematics or ML topic, take a 10-minute capability check, and get AI tutoring calibrated to your level.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-2xl p-6 shadow-sm space-y-5">
          {/* Documented Demo Credentials */}
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#0F172A]">
                <KeyRound className="w-3.5 h-3.5 text-[#2563EB]" />
                Demo Student Account
              </span>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="text-[11px] font-medium text-[#2563EB] hover:text-blue-700 hover:underline"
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

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-email-input" className="block text-xs font-medium text-[#0F172A]">
                Student Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-email-input"
                  data-testid="login-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder={DEMO_STUDENT_ACCOUNT.email}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-password-input" className="block text-xs font-medium text-[#0F172A]">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="login-password-input"
                  data-testid="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="Enter demo password"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-[#E2E8F0] text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>
            </div>

            {error && (
              <div
                data-testid="login-error"
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 flex items-start gap-2 text-xs text-red-700"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              data-testid="login-submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#2563EB] text-white text-sm font-medium transition-colors cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
