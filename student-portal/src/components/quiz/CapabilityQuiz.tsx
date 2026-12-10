'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  RotateCcw,
  Sparkles,
  Target,
} from 'lucide-react';
import { getTopicById } from '@/data/curriculum';
import { getQuiz1Questions } from '@/data/quiz1Bank';
import { evaluateQuiz1, formatCountdown } from '@/lib/quizScoring';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { CapabilityProfile } from '@/types/portal';

const QUIZ_DURATION_SECONDS = 600;

export function CapabilityQuiz() {
  const { state } = usePortal();
  return <CapabilityQuizInner key={state.selectedTopicId} />;
}

function CapabilityQuizInner() {
  const {
    state,
    startQuiz1Timer,
    clearQuiz1Timer,
    setCapabilityProfile,
    setActiveStage,
  } = usePortal();

  const topic = useMemo(() => getTopicById(state.selectedTopicId), [state.selectedTopicId]);
  const questions = useMemo(() => getQuiz1Questions(topic.id), [topic.id]);

  const [answers, setAnswers] = useState<Array<number | null>>(() =>
    Array.from({ length: questions.length }, () => null)
  );
  const [submittedProfile, setSubmittedProfile] = useState<CapabilityProfile | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const submittedRef = useRef(false);
  const answersRef = useRef(answers);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const activeDeadline = state.quiz1Deadlines[topic.id];

  // Ensure a wall-clock deadline exists whenever Quiz 1 is active and unsubmitted
  useEffect(() => {
    if (submittedProfile || submittedRef.current) return;
    if (typeof activeDeadline !== 'number') {
      startQuiz1Timer(topic.id, QUIZ_DURATION_SECONDS);
    }
  }, [activeDeadline, startQuiz1Timer, submittedProfile, topic.id]);

  const remainingSeconds = useMemo(() => {
    if (typeof activeDeadline !== 'number') return QUIZ_DURATION_SECONDS;
    return Math.max(0, Math.ceil((activeDeadline - nowMs) / 1000));
  }, [activeDeadline, nowMs]);

  const submitQuiz = useCallback(
    (via: 'manual' | 'timeout') => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const currentDeadline = state.quiz1Deadlines[topic.id];
      const currentNow = Date.now();
      const secsLeft =
        typeof currentDeadline === 'number'
          ? Math.max(0, Math.ceil((currentDeadline - currentNow) / 1000))
          : remainingSeconds;
      const timeSpent =
        via === 'timeout'
          ? QUIZ_DURATION_SECONDS
          : Math.max(0, Math.min(QUIZ_DURATION_SECONDS, QUIZ_DURATION_SECONDS - secsLeft));

      const profile = evaluateQuiz1({
        topicId: topic.id,
        questions,
        answers: answersRef.current,
        timeSpentSeconds: timeSpent,
        submittedVia: via,
      });

      setCapabilityProfile(profile);
      setSubmittedProfile(profile);
    },
    [questions, remainingSeconds, setCapabilityProfile, state.quiz1Deadlines, topic.id]
  );

  // Tick wall-clock timer every 250ms while active
  useEffect(() => {
    if (submittedProfile || submittedRef.current) return;
    const interval = window.setInterval(() => {
      const currentNow = Date.now();
      setNowMs(currentNow);
      if (typeof activeDeadline === 'number' && currentNow >= activeDeadline) {
        submitQuiz('timeout');
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [activeDeadline, submitQuiz, submittedProfile]);

  // Immediate check in case deadline already expired on mount or timer jump
  useEffect(() => {
    if (submittedProfile || submittedRef.current) return;
    if (typeof activeDeadline === 'number' && nowMs >= activeDeadline) {
      submitQuiz('timeout');
    }
  }, [activeDeadline, nowMs, submitQuiz, submittedProfile]);

  const handleSelectOption = (qIdx: number, optIdx: number) => {
    if (submittedRef.current) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[qIdx] = optIdx;
      answersRef.current = next;
      return next;
    });
  };

  const handleRetake = () => {
    submittedRef.current = false;
    setSubmittedProfile(null);
    const empty = Array.from({ length: questions.length }, () => null);
    answersRef.current = empty;
    setAnswers(empty);
    clearQuiz1Timer(topic.id);
    startQuiz1Timer(topic.id, QUIZ_DURATION_SECONDS);
    setNowMs(Date.now());
  };

  const answeredCount = answers.filter((a) => a !== null).length;
  const isWarning = remainingSeconds < 60;

  if (submittedProfile) {
    const levelStyles =
      submittedProfile.level === 'Advanced'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : submittedProfile.level === 'Intermediate'
        ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';

    return (
      <div data-testid="quiz1-container" className="max-w-3xl mx-auto px-6 py-8 space-y-6">
        <div
          data-testid="quiz1-result"
          className="bg-white border border-[#E2E8F0] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-5">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
                <Target className="w-3.5 h-3.5" />
                Quiz 1 • Capability Assessment Complete
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-[#0B132B]">
                {topic.title}
              </h1>
              <p className="text-xs text-[#475569]">
                Your Groq AI Tutor is now calibrated to this capability profile.
              </p>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold ${levelStyles}`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {submittedProfile.level}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Score
              </div>
              <div className="mt-1 text-2xl font-semibold text-[#0B132B] tabular-nums">
                {submittedProfile.score}/{submittedProfile.total}{' '}
                <span className="text-sm font-normal text-[#475569]">
                  ({submittedProfile.percentage}%)
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Capability Level
              </div>
              <div className="mt-1 text-2xl font-semibold text-[#0B132B]">
                {submittedProfile.level}
              </div>
            </div>

            <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] p-4">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Submission
              </div>
              <div className="mt-1 text-sm font-medium text-[#0B132B]">
                {submittedProfile.submittedVia === 'timeout'
                  ? 'Auto-submitted at 00:00'
                  : `Submitted manually (${formatCountdown(submittedProfile.timeSpentSeconds)})`}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Focus Concepts for Studio ({submittedProfile.weakConcepts.length})
              </div>
              {submittedProfile.weakConcepts.length === 0 ? (
                <p className="text-xs text-amber-800">
                  No concept gaps detected in this assessment.
                </p>
              ) : (
                <ul className="space-y-1">
                  {submittedProfile.weakConcepts.map((concept) => (
                    <li
                      key={concept}
                      className="text-xs text-[#0F172A] bg-white border border-amber-200/80 rounded-lg px-2.5 py-1.5"
                    >
                      {concept}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-900">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Strong Concepts ({submittedProfile.strongConcepts.length})
              </div>
              {submittedProfile.strongConcepts.length === 0 ? (
                <p className="text-xs text-emerald-800">
                  We will build fundamentals step by step in the Learning Studio.
                </p>
              ) : (
                <ul className="space-y-1">
                  {submittedProfile.strongConcepts.map((concept) => (
                    <li
                      key={concept}
                      className="text-xs text-[#0F172A] bg-white border border-emerald-200/80 rounded-lg px-2.5 py-1.5"
                    >
                      {concept}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveStage('topics')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                All Topics
              </button>
              <button
                type="button"
                onClick={handleRetake}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retake Quiz 1
              </button>
            </div>

            <button
              type="button"
              data-testid="enter-studio-btn"
              onClick={() => setActiveStage('studio')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Enter Learning Studio</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="quiz1-container" className="max-w-3xl mx-auto px-6 py-6 space-y-5">
      {/* Header + 10-Minute Wall-Clock Countdown */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => setActiveStage('topics')}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] mb-1 cursor-pointer"
          >
            <ArrowLeft className="w-3 h-3" />
            Back to Topics
          </button>
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
            Quiz 1 • 10-Minute Capability Assessment
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-[#0B132B]">{topic.title}</h1>
          <p className="text-xs text-[#475569]">
            Answer {questions.length} diagnostic questions to calibrate your AI tutor. Early submission is enabled anytime.
          </p>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <div
            data-testid="quiz1-timer"
            aria-live="polite"
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border font-mono text-base font-semibold tabular-nums transition-colors ${
              isWarning
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#0B132B]'
            }`}
          >
            <Clock className={`w-4 h-4 ${isWarning ? 'text-amber-600' : 'text-[#2563EB]'}`} />
            <span>{formatCountdown(remainingSeconds)}</span>
          </div>
          <span className="text-[11px] text-[#64748B] tabular-nums">
            {answeredCount}/{questions.length} answered
          </span>
        </div>
      </div>

      {/* Diagnostic Questions */}
      <div className="space-y-4">
        {questions.map((question, qIdx) => (
          <section
            key={question.id}
            className="bg-white border border-[#E2E8F0] rounded-2xl p-5 space-y-3.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
                Question {qIdx + 1} of {questions.length}
              </span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#F5F8FF] border border-[#E2E8F0] text-[#475569]">
                {question.conceptTag}
              </span>
            </div>

            <p className="text-sm font-medium text-[#0B132B] leading-relaxed">
              {question.prompt}
            </p>

            {question.latexPrompt && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 overflow-x-auto">
                <MathText latex={question.latexPrompt} displayMode />
              </div>
            )}

            <div className="space-y-2 pt-1">
              {question.options.map((option, optIdx) => {
                const isSelected = answers[qIdx] === optIdx;
                return (
                  <button
                    key={`${question.id}-opt-${optIdx}`}
                    type="button"
                    data-testid={`quiz1-option-${qIdx}-${optIdx}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectOption(qIdx, optIdx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-xs sm:text-sm transition-colors flex items-center gap-3 cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50 border-[#2563EB] text-[#0B132B] font-medium'
                        : 'bg-white border-[#E2E8F0] hover:border-blue-300 text-[#334155]'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full border text-[11px] font-mono flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'bg-[#2563EB] border-[#2563EB] text-white'
                          : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#64748B]'
                      }`}
                    >
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="leading-snug">{option}</span>
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      {/* Submit Bar */}
      <div className="bg-white border border-[#E2E8F0] rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#475569]">
          Auto-submits automatically when the 10:00 timer reaches 00:00.
        </div>
        <button
          type="button"
          data-testid="quiz1-submit"
          onClick={() => submitQuiz('manual')}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
        >
          <span>Submit Quiz 1 ({answeredCount}/{questions.length})</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
