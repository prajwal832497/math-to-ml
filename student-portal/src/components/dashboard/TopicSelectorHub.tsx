'use client';

import React, { useMemo } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  CircleDashed,
  Compass,
  Play,
  RotateCcw,
  Target,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathFamilyTree } from '@/components/dashboard/MathFamilyTree';
import { TopicId, TopicNode } from '@/types/portal';

function TopicStatusBadge({
  topicId,
}: {
  topicId: TopicId;
}) {
  const { state } = usePortal();
  const mastery = state.masteryResults[topicId];
  const nodeState = state.nodeMastery[topicId];
  const profile = state.capabilityProfiles[topicId];

  if (mastery?.passed || nodeState === 'solid') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="w-3 h-3" />
        Mastered
      </span>
    );
  }

  if (profile) {
    const levelClass =
      profile.level === 'Advanced'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : profile.level === 'Intermediate'
        ? 'bg-blue-50 text-[#1D4ED8] border-blue-200'
        : 'bg-amber-50 text-amber-800 border-amber-200';
    return (
      <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${levelClass}`}>
        <Target className="w-3 h-3" />
        {profile.level} ({profile.percentage}%)
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-[#64748B]">
      <CircleDashed className="w-3 h-3" />
      Unassessed
    </span>
  );
}

export function TopicSelectorHub() {
  const { state, startQuiz1Timer, selectTopic } = usePortal();

  const mlTargets = useMemo(
    () => TOPIC_NODES.filter((node) => node.kind === 'ml-target'),
    []
  );
  const mathFoundations = useMemo(
    () => TOPIC_NODES.filter((node) => node.kind === 'math-foundation'),
    []
  );

  const assessedCount = useMemo(
    () => Object.keys(state.capabilityProfiles).length,
    [state.capabilityProfiles]
  );
  const masteredCount = useMemo(
    () =>
      TOPIC_NODES.filter(
        (n) => state.masteryResults[n.id]?.passed || state.nodeMastery[n.id] === 'solid'
      ).length,
    [state.masteryResults, state.nodeMastery]
  );

  const handleStartQuiz1 = (topicId: TopicId) => {
    startQuiz1Timer(topicId, 600);
    selectTopic(topicId, 'quiz1');
  };

  const handleEnterStudio = (topicId: TopicId) => {
    selectTopic(topicId, 'studio');
  };

  const renderTopicCard = (topic: TopicNode, accentBorder: string) => {
    const profile = state.capabilityProfiles[topic.id];
    const mastery = state.masteryResults[topic.id];
    const isAssessed = Boolean(profile || mastery?.passed || state.nodeMastery[topic.id] === 'solid');

    return (
      <article
        key={topic.id}
        data-testid={`topic-card-${topic.id}`}
        onClick={() => {
          if (isAssessed) {
            handleEnterStudio(topic.id);
          } else {
            handleStartQuiz1(topic.id);
          }
        }}
        className={`group cursor-pointer rounded-2xl bg-white border ${accentBorder} hover:border-[#2563EB] p-5 flex flex-col justify-between space-y-4 transition-colors`}
      >
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full font-semibold">
              {topic.semesterTag}
            </span>
            <TopicStatusBadge topicId={topic.id} />
          </div>

          <h3 className="text-base font-semibold tracking-tight text-[#0B132B]">
            {topic.title}
          </h3>
          <p className="text-xs text-[#475569] leading-relaxed">{topic.summary}</p>
        </div>

        <div className="pt-3 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2">
          {!isAssessed ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleStartQuiz1(topic.id);
              }}
              className="w-full inline-flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#0B132B] group-hover:bg-[#2563EB] text-white text-xs font-medium transition-colors cursor-pointer"
            >
              <span className="inline-flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5" />
                Start 10-Min Quiz 1
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          ) : (
            <div className="w-full flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEnterStudio(topic.id);
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Compass className="w-3.5 h-3.5" />
                Open Studio
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStartQuiz1(topic.id);
                }}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F8FAFC] hover:bg-slate-100 border border-[#E2E8F0] text-xs font-medium text-[#334155] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Retake Quiz 1
              </button>
            </div>
          )}
        </div>
      </article>
    );
  };

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
      {/* Clean Student Learning Header */}
      <section className="rounded-2xl bg-white border border-[#E2E8F0] px-6 py-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#2563EB]">
            MATH to ML • Topic Selection
          </div>
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[#0B132B]">
            Choose a math foundation or ML algorithm to learn
          </h1>
          <p className="text-xs text-[#475569] leading-relaxed">
            Every topic begins with a 10-minute capability check (Quiz 1) that calibrates the Groq AI Tutor to your current background, followed by interactive simulators and a mastery check (Quiz 2).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 text-center">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
              Assessed
            </div>
            <div className="text-lg font-semibold text-[#0B132B] tabular-nums">
              {assessedCount}/{TOPIC_NODES.length}
            </div>
          </div>
          <div className="rounded-xl bg-[#F8FAFC] border border-[#E2E8F0] px-4 py-2.5 text-center">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#64748B]">
              Mastered
            </div>
            <div className="text-lg font-semibold text-[#0B132B] tabular-nums">
              {masteredCount}/{TOPIC_NODES.length}
            </div>
          </div>
        </div>
      </section>

      {/* Core ML Algorithms (3) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
            <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
            Core ML Algorithms (3)
          </div>
          <span className="text-[11px] text-[#64748B]">
            Click a topic to launch Quiz 1 or resume Studio
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mlTargets.map((topic) => renderTopicCard(topic, 'border-blue-200/80'))}
        </div>
      </section>

      {/* Sem 1/2 Math Foundations (7) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#64748B]">
            <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" />
            Sem 1/2 Math Foundations (7)
          </div>
          <span className="text-[11px] text-[#64748B]">
            Prerequisite building blocks behind ML algorithms
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {mathFoundations.map((topic) => renderTopicCard(topic, 'border-[#E2E8F0]'))}
        </div>
      </section>

      {/* Prerequisite Dependency Map */}
      <section>
        <MathFamilyTree />
      </section>
    </div>
  );
}
