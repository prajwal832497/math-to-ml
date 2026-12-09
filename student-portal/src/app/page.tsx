'use client';

import React, { useMemo } from 'react';
import { PortalProvider, usePortal } from '@/context/PortalContext';
import { LeftRail } from '@/components/LeftRail';
import { CommandPalette } from '@/components/CommandPalette';
import { StudentDashboard } from '@/components/dashboard/StudentDashboard';
import { TopicStudio } from '@/components/studio/TopicStudio';
import { DiagnosticModal } from '@/components/studio/DiagnosticModal';
import { ExternalLink, Search } from 'lucide-react';
import { SEEDED_LOST_SIGNALS } from '@/data/facultyMappings';
import { EditorialCursor } from '@/components/EditorialCursor';

const FACULTY_BASE_URL = process.env.NEXT_PUBLIC_FACULTY_URL || 'http://localhost:3001';

function PortalShell() {
  const { state, setCommandPaletteOpen } = usePortal();

  const facultyHref = useMemo(() => {
    const customSignals = state.lostSignals.slice(SEEDED_LOST_SIGNALS.length);
    if (customSignals.length === 0) return FACULTY_BASE_URL;
    try {
      const payload = encodeURIComponent(JSON.stringify(customSignals.slice(-15)));
      const separator = FACULTY_BASE_URL.includes('?') ? '&' : '?';
      return `${FACULTY_BASE_URL}${separator}sync=${payload}`;
    } catch {
      return FACULTY_BASE_URL;
    }
  }, [state.lostSignals]);

  return (
    <div className="min-h-screen flex bg-[#F5F8FF] text-[#0F172A]">
      <LeftRail facultyHref={facultyHref} />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Crisp Minimal Top Utility Bar */}
        <header className="sticky top-0 z-20 h-12 bg-[#F5F8FF]/90 backdrop-blur-sm border-b border-[#E2E8F0] px-6 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-2 text-xs text-[#64748B] whitespace-nowrap min-w-0">
            <span className="font-medium text-[#0F172A] shrink-0">MATH to ML 🔺️</span>
            <span className="shrink-0">/</span>
            <span className="truncate">
              {state.activeView === 'studio' ? 'Interactive Topic Studio' : 'Student Portal'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={() => setCommandPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-blue-300 text-[11px] text-[#475569] whitespace-nowrap transition-colors"
            >
              <Search className="w-3.5 h-3.5 text-[#64748B]" />
              <span>Search math or ML...</span>
              <kbd className="font-mono text-[10px] bg-[#F5F8FF] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
                ⌘K
              </kbd>
            </button>

            <a
              href={facultyHref}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EFF6FF] border border-blue-200 hover:bg-[#2563EB] hover:text-white text-[11px] font-medium text-[#1D4ED8] whitespace-nowrap transition-colors"
            >
              <span>Faculty Portal</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </header>

        {/* Active View Content */}
        <main className="flex-1 min-w-0">
          {state.activeView === 'studio' ? <TopicStudio /> : <StudentDashboard />}
        </main>
      </div>

      {/* Global Overlays */}
      <EditorialCursor accentColor="#2563EB" />
      <CommandPalette facultyHref={facultyHref} />
      <DiagnosticModal />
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
