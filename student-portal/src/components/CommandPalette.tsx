'use client';

import React, { useState } from 'react';
import { Command } from 'cmdk';
import {
  Compass,
  GitBranch,
  LayoutDashboard,
  Search,
  Sparkles,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { TopicId } from '@/types/portal';

export function CommandPalette() {
  const {
    commandPaletteOpen,
    setCommandPaletteOpen,
    setActiveStage,
    openTopicStudio,
    startQuiz1Timer,
    selectTopic,
    state,
  } = usePortal();
  const [search, setSearch] = useState('');

  if (!commandPaletteOpen) return null;

  const mlNodes = TOPIC_NODES.filter((n) => n.kind === 'ml-target');
  const mathNodes = TOPIC_NODES.filter((n) => n.kind === 'math-foundation');

  const closePalette = () => {
    setSearch('');
    setCommandPaletteOpen(false);
  };

  const closeAnd = (fn: () => void) => {
    closePalette();
    fn();
  };

  const startQuiz1 = (topicId: TopicId) => {
    startQuiz1Timer(topicId, 600);
    selectTopic(topicId, 'quiz1');
  };

  const getStatusLabel = (topicId: TopicId) => {
    if (state.masteryResults[topicId]?.passed || state.nodeMastery[topicId] === 'solid') {
      return 'Mastered';
    }
    const profile = state.capabilityProfiles[topicId];
    if (profile) {
      return profile.level;
    }
    return 'Unassessed';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4 bg-slate-900/25 backdrop-blur-[2px]"
      onClick={closePalette}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white border border-[#E2E8F0] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Command Palette" className="w-full">
          <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[#E2E8F0]">
            <Search className="w-4 h-4 text-[#64748B] shrink-0" />
            <Command.Input
              autoFocus
              value={search}
              onValueChange={setSearch}
              placeholder="Jump to ML module, math foundation, or Quiz 1..."
              className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8] outline-none"
            />
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F8FAFC] border border-[#E2E8F0] text-[#64748B]">
              ESC
            </kbd>
          </div>

          <Command.List className="max-h-[360px] overflow-y-auto p-2 space-y-2">
            <Command.Empty className="py-8 text-center text-xs text-[#64748B]">
              No matching topics or math prerequisites found.
            </Command.Empty>

            <Command.Group
              heading="Navigation & Quick Actions"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              <Command.Item
                onSelect={() => closeAnd(() => setActiveStage('topics'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-blue-50 aria-selected:text-[#2563EB]"
              >
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  Topic Selection Hub
                </span>
                <span className="text-[11px] text-[#64748B]">Topics</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => setActiveStage('studio'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-blue-50 aria-selected:text-[#2563EB]"
              >
                <span className="flex items-center gap-2.5">
                  <Compass className="w-3.5 h-3.5" />
                  Interactive Topic Studio
                </span>
                <span className="text-[11px] text-[#64748B]">Studio</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => startQuiz1('gradient-descent'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-blue-50 aria-selected:text-[#2563EB]"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                  Start Quiz 1: Gradient Descent
                </span>
                <span className="text-[11px] text-[#2563EB] font-medium">Quiz 1</span>
              </Command.Item>
              <Command.Item
                onSelect={() => closeAnd(() => startQuiz1('eigenvalues-pca'))}
                className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-blue-50 aria-selected:text-[#2563EB]"
              >
                <span className="flex items-center gap-2.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
                  Start Quiz 1: Eigenvalues & PCA
                </span>
                <span className="text-[11px] text-[#2563EB] font-medium">Quiz 1</span>
              </Command.Item>
            </Command.Group>

            <Command.Group
              heading="Core ML Algorithms"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              {mlNodes.map((node) => (
                <Command.Item
                  key={node.id}
                  value={`${node.title} ${node.semesterTag} ${node.summary}`}
                  onSelect={() => closeAnd(() => openTopicStudio(node.id))}
                  className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-blue-50 aria-selected:text-[#2563EB]"
                >
                  <span className="flex items-center gap-2.5">
                    <Compass className="w-3.5 h-3.5 text-[#2563EB]" />
                    <span>{node.title}</span>
                  </span>
                  <span className="text-[10px] text-[#64748B]">{getStatusLabel(node.id)}</span>
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group
              heading="Sem 1/2 Math Foundations"
              className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1 [&_[cmdk-group-heading]]:text-[10px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-[#64748B]"
            >
              {mathNodes.map((node) => {
                const label = getStatusLabel(node.id);
                return (
                  <Command.Item
                    key={node.id}
                    value={`${node.title} ${node.semesterTag} ${node.summary}`}
                    onSelect={() => closeAnd(() => openTopicStudio(node.id))}
                    className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-blue-50 aria-selected:text-[#2563EB]"
                  >
                    <span className="flex items-center gap-2.5">
                      <GitBranch className="w-3.5 h-3.5 text-[#64748B]" />
                      <span>{node.title}</span>
                    </span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                        label === 'Mastered'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : label === 'Unassessed'
                          ? 'bg-slate-100 text-[#64748B]'
                          : 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                      }`}
                    >
                      {label}
                    </span>
                  </Command.Item>
                );
              })}
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
}
