'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RotateCcw,
  Target,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathCodeXRay } from '@/components/studio/MathCodeXRay';
import { InteractiveSimulator } from '@/components/studio/InteractiveSimulator';
import { GroqTutorPanel } from '@/components/tutor/GroqTutorPanel';
import { TopicId } from '@/types/portal';

export function TopicStudio() {
  const {
    state,
    openTopicStudio,
    selectTopic,
    setActiveStage,
    startQuiz1Timer,
  } = usePortal();

  const [activeTokenId, setActiveTokenId] = useState<string | null>(null);
  const [tutorPrompt, setTutorPrompt] = useState<string | null>(null);
  const tutorSectionRef = useRef<HTMLDivElement | null>(null);

  const topic = useMemo(
    () => getTopicById(state.selectedTopicId),
    [state.selectedTopicId]
  );

  const mlTargets = useMemo(
    () => TOPIC_NODES.filter((n) => n.kind === 'ml-target'),
    []
  );

  const capabilityProfile = state.capabilityProfiles[topic.id];
  const masteryResult = state.masteryResults[topic.id];
  const isMastered =
    masteryResult?.passed === true || state.nodeMastery[topic.id] === 'solid';

  const activePair = useMemo(
    () =>
      topic.mathCodePairs.find((p) => p.tokenId === activeTokenId) ??
      topic.mathCodePairs[0],
    [topic.mathCodePairs, activeTokenId]
  );

  const handleSwitchTopic = useCallback(
    (targetId: TopicId) => {
      setTutorPrompt(null);
      if (state.capabilityProfiles[targetId]) {
        openTopicStudio(targetId);
      } else {
        startQuiz1Timer(targetId, 600);
        selectTopic(targetId, 'quiz1');
      }
    },
    [openTopicStudio, selectTopic, startQuiz1Timer, state.capabilityProfiles]
  );

  const handleRetakeQuiz1 = useCallback(() => {
    startQuiz1Timer(topic.id, 600);
    setActiveStage('quiz1');
  }, [setActiveStage, startQuiz1Timer, topic.id]);

  const handleAskTutor = useCallback((prompt: string) => {
    setTutorPrompt(prompt);
    tutorSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const handleTutorPromptConsumed = useCallback(() => {
    setTutorPrompt(null);
  }, []);

  // Guard: require Quiz 1 capabilityProfile before rendering GroqTutorPanel
  if (!capabilityProfile) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 shadow-sm space-y-5">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
              <Clock className="w-3.5 h-3.5" />
              Quiz 1 Calibration Required
            </div>
            <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B132B]">
              Complete Quiz 1 before entering {topic.title}
            </h1>
            <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
              The 10-minute capability check records your current level and concept gaps so the Groq AI Tutor tailors every explanation, formula walkthrough, and Q&amp;A response to your background.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0]">
            <button
              type="button"
              onClick={() => setActiveStage('topics')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-xs font-medium text-[#334155] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Topics
            </button>

            <button
              type="button"
              onClick={handleRetakeQuiz1}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              <span>Start 10-Min Quiz 1</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 pb-16 space-y-5">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 bg-white border border-[#E2E8F0] rounded-2xl p-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveStage('topics')}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#0F172A] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Topics
            </button>
            <span className="text-slate-300">/</span>
            <span className="text-xs font-mono text-[#64748B]">{topic.semesterTag}</span>

            <span
              className={`inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                capabilityProfile.level === 'Advanced'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : capabilityProfile.level === 'Intermediate'
                  ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <Target className="w-3 h-3" />
              Quiz 1: {capabilityProfile.level} ({capabilityProfile.percentage}%)
            </span>

            {isMastered && (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                Mastered
              </span>
            )}
          </div>

          <h1 className="text-xl font-semibold tracking-tight text-[#0F172A]">
            {topic.title}
          </h1>
          <p className="text-xs text-[#64748B] max-w-2xl">{topic.summary}</p>
        </div>

        {/* Module Switcher + Quiz Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-1 text-xs">
            {mlTargets.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => handleSwitchTopic(m.id)}
                className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                  topic.id === m.id
                    ? 'bg-white text-[#2563EB] border border-[#E2E8F0]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                }`}
              >
                {m.shortTitle}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleRetakeQuiz1}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#334155] text-xs font-medium transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Retake Quiz 1
          </button>

          <button
            type="button"
            data-testid="open-quiz2-btn"
            onClick={() => setActiveStage('quiz2')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-semibold transition-colors cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Verify Mastery (Quiz 2)
          </button>
        </div>
      </div>

      {/* Prerequisite Strip (Clickable Breadcrumbs for ML Targets) */}
      {topic.prerequisites.length > 0 && (
        <div className="bg-white border border-[#E2E8F0] rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-medium text-[#64748B]">
              Built on Sem 1/2 Foundations:
            </span>
            {topic.prerequisites.map((preId) => {
              const pre = getTopicById(preId);
              const preProfile = state.capabilityProfiles[preId];
              const preSolid =
                state.masteryResults[preId]?.passed ||
                state.nodeMastery[preId] === 'solid';
              return (
                <button
                  key={preId}
                  type="button"
                  onClick={() => handleSwitchTopic(preId)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium transition-colors cursor-pointer ${
                    preSolid
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                      : preProfile
                      ? 'bg-blue-50 border-blue-200 text-[#1D4ED8] hover:bg-blue-100'
                      : 'bg-[#F8FAFC] border-[#E2E8F0] text-[#475569] hover:border-blue-300'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      preSolid
                        ? 'bg-emerald-500'
                        : preProfile
                        ? 'bg-blue-500'
                        : 'bg-slate-400'
                    }`}
                  />
                  {pre.shortTitle}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#64748B]">
            Click any foundation pill to assess or review it
          </span>
        </div>
      )}

      {/* Color-Matched Math-to-Code X-Ray */}
      <MathCodeXRay
        topic={topic}
        activeTokenId={activePair?.tokenId ?? null}
        onSelectTokenId={(id) => setActiveTokenId(id)}
        onAskTutor={handleAskTutor}
      />

      {/* Interactive Simulator & Shape Lab */}
      <InteractiveSimulator topic={topic} />

      {/* Calibrated Groq AI Tutor */}
      <div ref={tutorSectionRef}>
        <GroqTutorPanel
          topic={topic}
          capabilityProfile={capabilityProfile}
          externalPrompt={tutorPrompt}
          onExternalPromptConsumed={handleTutorPromptConsumed}
        />
      </div>
    </div>
  );
}
