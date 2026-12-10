'use client';

import React from 'react';
import { Search } from 'lucide-react';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { getTopicById } from '@/data/curriculum';
import { LeftRail } from '@/components/LeftRail';
import { CommandPalette } from '@/components/CommandPalette';
import { LoginGate } from '@/components/auth/LoginGate';
import { TopicSelectorHub } from '@/components/dashboard/TopicSelectorHub';
import { CapabilityQuiz } from '@/components/quiz/CapabilityQuiz';
import { TopicStudio } from '@/components/studio/TopicStudio';
import { MasteryQuiz } from '@/components/quiz/MasteryQuiz';

const STAGE_LABELS = {
  topics: 'Topic Selection',
  quiz1: 'Capability Assessment (Quiz 1)',
  studio: 'Interactive Learning Studio',
  quiz2: 'Mastery Verification (Quiz 2)',
} as const;

function PortalShell() {
  const { state, hydrated, setCommandPaletteOpen, setActiveStage } = usePortal();

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-[#F5F8FF] text-[#0F172A] flex items-center justify-center px-4">
        <div className="rounded-xl border border-[#E2E8F0] bg-white px-5 py-3 text-xs font-medium text-[#475569]">
          Loading MATH to ML Student Portal...
        </div>
      </div>
    );
  }

  if (!state.session) {
    return <LoginGate />;
  }

  const activeTopic = getTopicById(state.selectedTopicId);

  return (
    <div className="min-h-screen flex bg-[#F5F8FF] text-[#0F172A]">
      <LeftRail />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Crisp Minimal Top Utility Bar */}
        <header className="sticky top-0 z-20 h-12 bg-[#F5F8FF]/90 backdrop-blur-sm border-b border-[#E2E8F0] px-6 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-2 text-xs text-[#64748B] whitespace-nowrap min-w-0">
            <span className="font-medium text-[#0F172A] shrink-0">MATH to ML</span>
            <span className="shrink-0">/</span>
            <span className="truncate">{STAGE_LABELS[state.activeStage]}</span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-blue-300 text-[11px] text-[#475569] whitespace-nowrap transition-colors cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Search math or ML...</span>
              <kbd className="font-mono text-[10px] bg-[#F5F8FF] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                ⌘K
              </kbd>
            </button>
          </div>
        </header>

        {/* Active Stage Router */}
        <main className="flex-1 min-w-0">
          {state.activeStage === 'topics' && <TopicSelectorHub />}
          {state.activeStage === 'quiz1' && (
            <CapabilityQuiz key={state.selectedTopicId} />
          )}
          {state.activeStage === 'studio' && <TopicStudio />}
          {state.activeStage === 'quiz2' && (
            <div className="px-6 py-6">
              <MasteryQuiz
                key={state.selectedTopicId}
                topic={activeTopic}
                onBackToStudio={() => setActiveStage('studio')}
                onSelectAnotherTopic={() => setActiveStage('topics')}
              />
            </div>
          )}
        </main>
      </div>

      {/* Global Command Palette */}
      <CommandPalette />
    </div>
  );
}

export default function HomePage() {
  return (
    <PortalProvider>
      <PortalShell />
    </PortalProvider>
  );
}
