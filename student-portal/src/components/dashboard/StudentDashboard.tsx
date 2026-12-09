'use client';

import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Flame,
  Layers,
  PlayCircle,
  Printer,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { getTopicById, TOPIC_NODES } from '@/data/curriculum';
import { usePortal } from '@/context/PortalContext';
import { MathText } from '@/components/MathText';
import { KineticWordHero } from '@/components/KineticWordHero';
import { MathFamilyTree } from '@/components/dashboard/MathFamilyTree';
import { AudioRecapPlayer } from '@/components/dashboard/AudioRecapPlayer';
import { RealLifeHooks } from '@/components/dashboard/RealLifeHooks';

type Tier3Tab = 'hooks' | 'videos' | 'cheatsheets';

export function StudentDashboard() {
  const {
    state,
    readinessScore,
    activeGapNodes,
    recommendedTopic,
    openTopicStudio,
    openDiagnostic,
  } = usePortal();

  const [tier3Tab, setTier3Tab] = useState<Tier3Tab>('hooks');
  const [cheatTopicId, setCheatTopicId] = useState<string>('gradient-descent');
  const [expandedLadderStep, setExpandedLadderStep] = useState<number>(1);
  const [copiedFooter, setCopiedFooter] = useState(false);

  const mlTargets = useMemo(() => TOPIC_NODES.filter((n) => n.kind === 'ml-target'), []);
  const cheatTopic = useMemo(
    () => mlTargets.find((t) => t.id === cheatTopicId) ?? mlTargets[0],
    [mlTargets, cheatTopicId]
  );

  const sparkPoints = useMemo(() => {
    const pts = state.readinessHistory.length >= 2 ? state.readinessHistory : [35, readinessScore];
    return pts
      .map((val, idx) => {
        const x = (idx / (pts.length - 1)) * 92 + 4;
        const y = 28 - (Math.min(100, Math.max(0, val)) / 100) * 22;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [state.readinessHistory, readinessScore]);

  const allVideos = useMemo(
    () =>
      mlTargets.flatMap((t) =>
        t.videoCards.map((v) => ({
          ...v,
          topicTitle: t.shortTitle,
          topicId: t.id,
          prereqLabels: t.prerequisites.map((id) => getTopicById(id).shortTitle),
        }))
      ),
    [mlTargets]
  );

  const toSeconds = (mmss: string) => {
    const [m, s] = mmss.split(':').map(Number);
    return (Number.isFinite(m) ? m * 60 : 0) + (Number.isFinite(s) ? s : 0);
  };

  const ladderRows = useMemo(
    () => [
      {
        step: 1,
        accent: '#2563EB',
        tag: 'Step 1 • Simple Math Rule',
        title: cheatTopic.ladder.simpleRule.title,
        latex: cheatTopic.ladder.simpleRule.latex,
        body: cheatTopic.ladder.simpleRule.summary,
        extra: null,
      },
      {
        step: 2,
        accent: '#059669',
        tag: 'Step 2 • Small Numbers Example',
        title: cheatTopic.ladder.numericalExample.title,
        latex: cheatTopic.ladder.numericalExample.calculationLatex,
        body: cheatTopic.ladder.numericalExample.output,
        extra: cheatTopic.ladder.numericalExample.input,
      },
      {
        step: 3,
        accent: '#D97706',
        tag: 'Step 3 • Visual Intuition',
        title: cheatTopic.ladder.visualIntuition.title,
        latex: null,
        body: cheatTopic.ladder.visualIntuition.caption,
        extra: cheatTopic.ladder.visualIntuition.takeaway,
      },
      {
        step: 4,
        accent: '#DB2777',
        tag: 'Step 4 • Real AI/ML Use',
        title: cheatTopic.ladder.realWorldAI.title,
        latex: null,
        body: cheatTopic.ladder.realWorldAI.summary,
        extra: cheatTopic.ladder.realWorldAI.domain,
      },
    ],
    [cheatTopic]
  );

  return (
    <div className="max-w-[1400px] mx-auto px-6 py-6 space-y-6">
      {/* Kinetic Word-Morph Editorial Hero */}
      <KineticWordHero
        indexTag="00 / STUDIO"
        eyebrow="RVCE Dept. of CSE (AI & ML) • Interactive Portal"
        prefix="Make AI Math"
        words={['Visual.', 'Intuitive.', 'Transparent.', 'Effortless.']}
        tags={['Linear Algebra', 'Calculus', 'NumPy X-Ray', '5-Min Diagnostic']}
        marqueeItems={[
          '∇w L = (2/N) X.T @ (Xw - y)',
          'Σ v_k = λ_k v_k',
          'Z = X_centered @ V_k',
          'Softmax(z - max(z))',
          'Fix Only What You Forgot',
          'Math → Code Without Black Boxes',
        ]}
        subtitle="Slightly different math-to-AI studio — calibrating Sem 1/2 prerequisites, tracing forgotten nodes down the Family Tree, and linking every symbol to NumPy."
        actions={
          <>
            <button
              onClick={() => openDiagnostic(recommendedTopic.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#0B132B] hover:bg-[#2563EB] text-white text-xs font-medium transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              5-Min Check: {recommendedTopic.shortTitle}
            </button>
            <button
              onClick={() => openTopicStudio(recommendedTopic.id)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-blue-50 hover:bg-blue-100 border border-blue-200 text-xs font-medium text-[#1E3A8A] transition-colors"
            >
              Enter Studio <ArrowRight className="w-3.5 h-3.5 text-[#2563EB]" />
            </button>
          </>
        }
      />

      {/* =================================================================== */}
      {/* LES ANIMALS SELECTED MODULES STAGGERED SHOWCASE                     */}
      {/* =================================================================== */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.3 }}
        className="space-y-3"
      >
        <div className="flex items-center justify-between px-1">
          <div className="text-[11px] font-mono uppercase tracking-[0.14em] text-[#64748B]">
            01 — Selected Flagship Modules
          </div>
          <span className="text-[11px] text-[#64748B]">Click any module to launch Topic Studio</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {mlTargets.map((mod, idx) => (
            <button
              type="button"
              key={mod.id}
              onClick={() => openTopicStudio(mod.id)}
              className={`group text-left cursor-pointer rounded-2xl bg-white border border-blue-200/80 hover:border-[#2563EB] p-5 flex flex-col justify-between space-y-4 card-stitch ${
                idx === 1 ? 'md:translate-y-2' : ''
              }`}
            >
              <div className="space-y-3 w-full">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] text-[#1D4ED8] bg-[#EFF6FF] px-2.5 py-0.5 rounded-full font-semibold">
                    {String(idx + 1).padStart(2, '0')} / {mod.depth === 'full' ? 'FULL STUDIO' : 'PREVIEW'}
                  </span>
                  <span className="w-8 h-8 rounded-full border border-blue-200 flex items-center justify-center text-[#2563EB] group-hover:bg-[#2563EB] group-hover:text-white arrow-btn">
                    <ArrowUpRight className="w-4 h-4" />
                  </span>
                </div>
                <h3 className="text-lg font-semibold tracking-tight text-[#0B132B]">{mod.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{mod.summary}</p>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2.5 border-t border-blue-100 w-full">
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#F5F8FF] border border-[#E2E8F0] text-[#475569]">
                  UX & Math
                </span>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#F5F8FF] border border-[#E2E8F0] text-[#475569]">
                  {mod.depth === 'full' ? 'NumPy X-Ray' : '4-Step Ladder'}
                </span>
                <span className="text-[10px] font-mono px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8]">
                  {mod.depth === 'full' ? 'Live Sliders' : 'Quick Check'}
                </span>
              </div>
            </button>
          ))}
        </div>
      </motion.section>

      {/* =================================================================== */}
      {/* TIER 1: OVERSIZED EDITORIAL PULSE ROW (4 KPI CARDS)                 */}
      {/* =================================================================== */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.32 }}
        className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
      >
        {/* Card 1: Readiness Score + Sparkline */}
        <div className="bg-white border border-[#E2E8F0] hover:border-blue-300 rounded-xl p-5 flex items-center justify-between gap-3 card-stitch">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-wider text-[#64748B] flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-[#2563EB]" />
              01 / Readiness
            </div>
            <div className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B132B] tabular-nums">
              {readinessScore}%
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Across 7 Sem 1/2 prerequisites
            </div>
          </div>
          <svg viewBox="0 0 100 32" className="w-24 h-10 shrink-0">
            <polyline
              fill="none"
              stroke="#2563EB"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={sparkPoints}
            />
          </svg>
        </div>

        {/* Card 2: Active Knowledge Gaps */}
        <div className="bg-white border border-[#E2E8F0] hover:border-blue-300 rounded-xl p-5 flex flex-col justify-between card-stitch">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">02 / Gaps</span>
            {activeGapNodes.length > 0 ? (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                <AlertTriangle className="w-3 h-3" />
                Needs Refresh
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                Zero Gaps
              </span>
            )}
          </div>
          <div className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B132B] tabular-nums">
            +{activeGapNodes.length}
          </div>
          <div className="mt-1 text-[11px] text-[#475569] truncate">
            {activeGapNodes.length > 0
              ? `Next up: ${activeGapNodes[0].shortTitle}`
              : 'All assessed foundations solid'}
          </div>
        </div>

        {/* Card 3: 5-Min Quick Check Streak */}
        <div className="bg-white border border-[#E2E8F0] hover:border-blue-300 rounded-xl p-5 flex flex-col justify-between card-stitch">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">03 / Quick Check</span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] tabular-nums">
              <Flame className="w-3 h-3" />
              {state.streakDays}d streak
            </span>
          </div>
          <div className="mt-1.5 text-3xl sm:text-4xl font-semibold tracking-tight text-[#0B132B] tabular-nums">
            {state.completedDiagnostics.length}/3{' '}
            <span className="text-xs font-normal text-[#475569]">checked</span>
          </div>
          <button
            onClick={() => openDiagnostic('gradient-descent')}
            className="mt-1 text-left text-[11px] font-medium text-[#1D4ED8] hover:underline"
          >
            Run Gradient Descent Check →
          </button>
        </div>

        {/* Card 4: Recommended Next Topic */}
        <div className="bg-white border border-[#E2E8F0] hover:border-blue-300 rounded-xl p-5 flex flex-col justify-between card-stitch">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">04 / Next Topic</span>
            <span className="text-[10px] font-mono text-[#64748B]">
              {recommendedTopic.depth === 'full' ? 'Full X-Ray' : 'Preview'}
            </span>
          </div>
          <div className="mt-1.5 text-lg font-semibold tracking-tight text-[#0B132B] truncate">
            {recommendedTopic.title}
          </div>
          <button
            onClick={() => openTopicStudio(recommendedTopic.id)}
            className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-blue-800"
          >
            Open Interactive Studio <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </motion.div>

      {/* =================================================================== */}
      {/* TIER 2: ANALYTICAL & NAVIGATION CORE (8 + 4 SPLIT)                  */}
      {/* =================================================================== */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.34, delay: 0.05 }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start"
      >
        <div className="lg:col-span-8">
          <MathFamilyTree />
        </div>

        <div className="lg:col-span-4 space-y-4">
          {/* Fix Only What You Forgot Checklist */}
          <div className="bg-white border border-[#E2E8F0] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-semibold text-[#0F172A]">
                  Fix Only What You Forgot
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  Auto-populated from 5-min diagnostic misses
                </p>
              </div>
              <span className="text-[11px] font-mono tabular-nums px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                {activeGapNodes.length} open
              </span>
            </div>

            {activeGapNodes.length === 0 ? (
              <div className="rounded-lg bg-emerald-50/70 border border-emerald-200 p-3 text-xs text-emerald-800 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <div>
                  <div className="font-medium">No active math gaps queued</div>
                  <div className="text-[11px] text-emerald-700 mt-0.5">
                    Take a 5-Min Quick Check to calibrate any unseen ML prerequisites.
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 max-h-[210px] overflow-y-auto pr-0.5">
                {activeGapNodes.map((node) => (
                  <div
                    key={node.id}
                    className="rounded-lg border border-amber-200 bg-amber-50/40 p-2.5 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-[#0F172A] truncate">
                        {node.title}
                      </div>
                      <div className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                        {node.ladder.simpleRule.title}
                      </div>
                    </div>
                    <button
                      onClick={() => openTopicStudio(node.id)}
                      className="shrink-0 px-2.5 py-1 rounded-md bg-white border border-[#E2E8F0] hover:border-blue-300 text-[11px] font-medium text-[#2563EB] transition-colors"
                    >
                      2-Min Fix →
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <AudioRecapPlayer />
        </div>
      </motion.div>

      {/* =================================================================== */}
      {/* TIER 3: ACTION & REINFORCEMENT LAYER (12 COLUMNS)                   */}
      {/* =================================================================== */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 'some' }}
        transition={{ duration: 0.36, delay: 0.08 }}
        className="bg-white border border-[#E2E8F0] rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E8F0] pb-3">
          <div>
            <h2 className="text-sm font-semibold text-[#0F172A]">
              Action & Reinforcement Layer
            </h2>
            <p className="text-[11px] text-[#64748B]">
              Real-world intuition hooks, timestamped video cues, and hover-expandable 1-page visual cheat-sheets.
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#F5F8FF] border border-[#E2E8F0] rounded-lg p-1 text-xs">
            {(
              [
                { id: 'hooks', label: 'Where Is This Used?' },
                { id: 'videos', label: 'Smart Video Helper Cards' },
                { id: 'cheatsheets', label: '1-Page Visual Cheat-Sheets' },
              ] as const
            ).map((tab) => {
              const active = tier3Tab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setTier3Tab(tab.id)}
                  className={`relative px-3 py-1.5 rounded-md font-medium transition-colors ${
                    active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="tier3-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 bg-white border border-[#E2E8F0] rounded-md"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {tier3Tab === 'hooks' && <RealLifeHooks />}

        {tier3Tab === 'videos' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {allVideos.map((vid) => (
              <div
                key={vid.id}
                className="bg-[#F5F8FF] border border-[#E2E8F0] rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-[#2563EB] font-medium">
                      {vid.topicTitle}
                    </span>
                    <span className="font-mono tabular-nums text-[#64748B]">{vid.duration}</span>
                  </div>
                  <h4 className="text-xs font-semibold text-[#0F172A] leading-snug">
                    {vid.title}
                  </h4>
                  <div className="text-[11px] text-[#64748B]">{vid.creator}</div>

                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {vid.prereqLabels.slice(0, 2).map((lbl) => (
                      <span
                        key={lbl}
                        className="text-[10px] px-1.5 py-0.5 rounded bg-white border border-[#E2E8F0] text-[#64748B]"
                      >
                        Prereq: {lbl}
                      </span>
                    ))}
                  </div>

                  <div className="space-y-1 pt-1">
                    {vid.timestamps.map((ts) => (
                      <a
                        key={ts.time}
                        href={`${vid.url}&t=${toSeconds(ts.time)}s`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center gap-2 text-[11px] bg-white border border-[#E2E8F0] hover:border-blue-300 rounded-md px-2 py-1 transition-colors"
                      >
                        <span className="font-mono text-[10px] text-[#2563EB] font-semibold tabular-nums">
                          {ts.time}
                        </span>
                        <span className="text-[#475569] truncate">{ts.label}</span>
                      </a>
                    ))}
                  </div>
                </div>

                <a
                  href={vid.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center justify-between text-xs font-medium text-[#2563EB] hover:text-blue-700 pt-1"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <PlayCircle className="w-3.5 h-3.5" />
                    Watch Timestamped Guide
                  </span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            ))}
          </div>
        )}

        {tier3Tab === 'cheatsheets' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                <Layers className="w-3.5 h-3.5 text-[#2563EB]" />
                <span>4-Step Learning Ladder (Hover or click rows to expand)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {mlTargets.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setCheatTopicId(t.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      cheatTopicId === t.id
                        ? 'bg-blue-50 text-[#2563EB] border-blue-200'
                        : 'bg-[#F5F8FF] text-[#64748B] border-[#E2E8F0] hover:text-[#0F172A]'
                    }`}
                  >
                    {t.shortTitle}
                  </button>
                ))}
                <button
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium border border-[#E2E8F0] bg-white text-[#475569] hover:text-[#0F172A] print:hidden"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print 1-Page Sheet
                </button>
              </div>
            </div>

            {/* Accessible Hover/Click-Expandable Editorial Accordion Rows */}
            <div className="border border-[#E2E8F0] rounded-xl divide-y divide-[#E2E8F0] overflow-hidden">
              {ladderRows.map((row) => {
                const isOpen = expandedLadderStep === row.step;
                return (
                  <motion.div
                    layout
                    key={`${cheatTopic.id}-${row.step}`}
                    className={`group transition-colors ${
                      isOpen ? 'bg-[#F5F8FF]' : 'bg-white hover:bg-[#F5F8FF]/70'
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onMouseEnter={() => setExpandedLadderStep(row.step)}
                      onClick={() => setExpandedLadderStep(row.step)}
                      className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span
                          aria-hidden="true"
                          className="font-mono text-xs text-[#64748B] tabular-nums shrink-0"
                        >
                          {String(row.step).padStart(2, '0')}
                        </span>
                        <span
                          style={{ backgroundColor: `${row.accent}15`, color: row.accent }}
                          className="text-[10px] font-mono font-semibold px-2.5 py-0.5 rounded-full whitespace-nowrap shrink-0"
                        >
                          {row.tag.replace(/^Step \d+ • /, '')}
                        </span>
                        <span className="text-sm sm:text-base font-medium tracking-tight text-[#0B132B] truncate">
                          {row.title}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 ${
                          isOpen
                            ? 'bg-[#0B132B] border-[#0B132B] text-white rotate-180'
                            : 'bg-white border-[#E2E8F0] text-[#64748B] group-hover:border-[#0B132B] group-hover:text-[#0B132B]'
                        }`}
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          transition={{ duration: 0.2 }}
                          className="overflow-hidden px-5 pb-4"
                        >
                          <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
                            {row.latex && (
                              <div className="md:col-span-5 bg-white border border-[#E2E8F0] rounded-lg px-3 py-2 overflow-x-auto">
                                <MathText latex={row.latex} displayMode />
                              </div>
                            )}
                            <div
                              className={`${
                                row.latex ? 'md:col-span-7' : 'md:col-span-12'
                              } space-y-1.5`}
                            >
                              {row.extra && (
                                <div className="inline-block text-[10px] font-mono bg-white border border-[#E2E8F0] rounded px-2 py-0.5 text-[#475569]">
                                  {row.extra}
                                </div>
                              )}
                              <p className="text-xs text-[#0B132B] leading-relaxed">{row.body}</p>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                onClick={() => openTopicStudio(cheatTopic.id)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-blue-700"
              >
                Explore {cheatTopic.shortTitle} in Topic Studio <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </motion.div>

      {/* Editorial Studio Footer */}
      <footer className="rounded-2xl bg-[#0B132B] text-white px-6 py-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-mono uppercase tracking-[0.14em] text-blue-300">
            MATH to ML 🔺️ • Student Studio
          </div>
          <div className="text-xs text-slate-300">
            RV College of Engineering • Team: Jairaj S, Mahanth P, Prajwal, Ram Nithish D • Mentor: Dr. K. Viswavardhan Reddy
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openDiagnostic(recommendedTopic.id)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#0B132B] hover:bg-blue-50 text-xs font-medium transition-colors"
          >
            Start 5-Min Check →
          </button>
          <button
            type="button"
            onClick={() => {
              try {
                navigator.clipboard?.writeText(
                  typeof window !== 'undefined' ? window.location.href : 'http://localhost:3000'
                );
              } catch {}
              setCopiedFooter(true);
              window.setTimeout(() => setCopiedFooter(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] hover:bg-blue-500 text-white text-xs font-medium transition-colors"
          >
            {copiedFooter ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedFooter ? 'Link Copied ✓' : 'Copy Student URL'}
          </button>
        </div>
      </footer>
    </div>
  );
}
