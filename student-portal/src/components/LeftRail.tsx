'use client';

import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Command,
  Compass,
  LayoutDashboard,
  LogOut,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';

export function LeftRail() {
  const {
    state,
    logout,
    selectTopic,
    setActiveStage,
    startQuiz1Timer,
    openTopicStudio,
    setCommandPaletteOpen,
    toggleSidebar,
    resetProgress,
  } = usePortal();

  const collapsed = state.sidebarCollapsed;
  const mlTargets = TOPIC_NODES.filter((n) => n.kind === 'ml-target');
  const displayName = state.session?.name ?? 'Student';
  const displayId = state.session?.studentId ?? 'Not signed in';
  const initials = displayName
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleLaunchQuiz1 = () => {
    startQuiz1Timer(state.selectedTopicId, 600);
    selectTopic(state.selectedTopicId, 'quiz1');
  };

  return (
    <aside
      className={`sticky top-0 h-screen shrink-0 bg-white border-r border-[#E2E8F0] flex flex-col justify-between transition-all duration-200 select-none print:hidden ${
        collapsed ? 'w-[68px]' : 'w-[248px]'
      }`}
    >
      {/* Top Brand & Navigation */}
      <div className="p-3 space-y-5">
        <div className="flex items-center justify-between px-1.5 pt-1">
          <button
            type="button"
            onClick={() => setActiveStage('topics')}
            className="flex items-center gap-2.5 text-left group cursor-pointer"
          >
            <div className="w-7 h-7 rounded-lg bg-[#2563EB] text-white flex items-center justify-center text-xs font-semibold shrink-0">
              M
            </div>
            {!collapsed && (
              <div className="leading-tight">
                <div className="text-[13px] font-semibold tracking-tight text-[#0F172A]">
                  MATH to ML
                </div>
                <div className="text-[11px] text-[#64748B]">Student Portal</div>
              </div>
            )}
          </button>
          <button
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Cmd+K Search Trigger */}
        <button
          type="button"
          onClick={() => setCommandPaletteOpen(true)}
          className={`w-full flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-[#F5F8FF] hover:bg-slate-100/80 text-[#64748B] transition-colors cursor-pointer ${
            collapsed ? 'px-2.5 py-2 justify-center' : 'px-2.5 py-1.5'
          }`}
          title="Search topics, math symbols, or jump (Cmd+K)"
        >
          <span className="flex items-center gap-2 text-xs">
            <Command className="w-3.5 h-3.5 text-[#64748B]" />
            {!collapsed && <span>Quick jump...</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] font-mono bg-white border border-[#E2E8F0] rounded px-1.5 py-0.5 text-[#64748B]">
              ⌘K
            </kbd>
          )}
        </button>

        {/* Core Views */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
              Learning Flow
            </div>
          )}
          <NavItem
            active={state.activeStage === 'topics'}
            collapsed={collapsed}
            icon={<LayoutDashboard className="w-4 h-4" />}
            label="Topics"
            onClick={() => setActiveStage('topics')}
          />
          <NavItem
            active={state.activeStage === 'quiz1'}
            collapsed={collapsed}
            icon={<Sparkles className="w-4 h-4" />}
            label="Quiz 1 (10m)"
            onClick={handleLaunchQuiz1}
          />
          <NavItem
            active={state.activeStage === 'studio' || state.activeStage === 'quiz2'}
            collapsed={collapsed}
            icon={<Compass className="w-4 h-4" />}
            label="Topic Studio"
            onClick={() => setActiveStage('studio')}
          />
        </div>

        {/* ML Modules */}
        <div className="space-y-1">
          {!collapsed && (
            <div className="px-2 pb-1 text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
              Core ML Modules
            </div>
          )}
          {mlTargets.map((topic) => {
            const isSelected = state.selectedTopicId === topic.id && state.activeStage !== 'topics';
            const mastered =
              state.masteryResults[topic.id]?.passed || state.nodeMastery[topic.id] === 'solid';
            const assessed = Boolean(state.capabilityProfiles[topic.id]);
            return (
              <button
                type="button"
                key={topic.id}
                onClick={() => {
                  if (assessed || mastered) {
                    openTopicStudio(topic.id);
                  } else {
                    startQuiz1Timer(topic.id, 600);
                    selectTopic(topic.id, 'quiz1');
                  }
                }}
                title={topic.title}
                className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 text-[#2563EB] font-medium'
                    : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A]'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      mastered
                        ? 'bg-emerald-500'
                        : assessed
                        ? 'bg-blue-500'
                        : 'bg-slate-300'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{topic.shortTitle}</span>}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quiz 1 Trigger */}
        {!collapsed && (
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F5F8FF] p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#0F172A]">
              <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" />
              Capability Check
            </div>
            <p className="text-[11px] text-[#64748B] leading-relaxed">
              Take the 10-minute Quiz 1 to calibrate Groq AI tutoring to your level.
            </p>
            <button
              type="button"
              onClick={handleLaunchQuiz1}
              className="w-full py-1.5 px-2.5 rounded-md bg-[#2563EB] hover:bg-blue-700 text-white text-xs font-medium transition-colors cursor-pointer"
            >
              Start Quiz 1
            </button>
          </div>
        )}
      </div>

      {/* Bottom Authenticated Student & Sign Out */}
      <div className="p-3 border-t border-[#E2E8F0] space-y-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full bg-blue-100 text-[#2563EB] flex items-center justify-center text-[11px] font-semibold shrink-0">
              {initials}
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#0F172A] truncate">{displayName}</div>
                <div className="text-[10px] font-mono text-[#64748B] truncate tabular-nums">
                  {state.session?.email ?? displayId}
                </div>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={resetProgress}
              title="Reset topic progress"
              className="p-1.5 rounded-md text-[#64748B] hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {state.session && (
          <button
            type="button"
            data-testid="logout-button"
            onClick={logout}
            title="Sign out"
            className={`w-full flex items-center gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[#334155] text-xs font-medium transition-colors cursor-pointer ${
              collapsed ? 'justify-center p-2' : 'justify-center px-3 py-1.5'
            }`}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Sign Out</span>}
          </button>
        )}
      </div>
    </aside>
  );
}

interface NavItemProps {
  active: boolean;
  collapsed: boolean;
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
}

function NavItem({ active, collapsed, icon, label, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 text-xs transition-colors cursor-pointer ${
        active
          ? 'bg-blue-50/90 text-[#2563EB] font-medium border border-blue-100'
          : 'text-[#475569] hover:bg-slate-100 hover:text-[#0F172A] border border-transparent'
      }`}
    >
      <span className="flex items-center gap-2.5 truncate">
        {icon}
        {!collapsed && <span className="truncate">{label}</span>}
      </span>
    </button>
  );
}
