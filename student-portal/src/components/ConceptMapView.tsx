'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react';
import { Search, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  CONCEPT_MAP,
  CONCEPTS,
  DOMAIN_OPTIONS,
  getRecursivePowers,
  getRecursiveRoots,
  POWERS_MAP,
  YEAR_OPTIONS,
} from '@/data/concepts';
import { usePortal } from '@/components/PortalProvider';
import type { Concept, MasteryStatus } from '@/lib/types';

const DOMAIN_ORDER = [
  'Linear Algebra',
  'Multivariable Calculus',
  'Probability & Info Theory',
  'Optimization',
  'ML & Deep Learning',
] as const;

export function ConceptMapView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const focusParam = searchParams.get('focus');

  const {
    user,
    authLoading,
    status,
    preferences,
    progress,
    weakQueue,
    setPreferencesOpen,
    setConceptStatus,
    showToast,
  } = usePortal();

  const [viewMode, setViewMode] = useState<'pathway' | 'full_map'>('pathway');
  const [domainFilter, setDomainFilter] = useState<string>('ALL');
  const [isolate, setIsolate] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(() =>
    focusParam && CONCEPT_MAP[focusParam] ? focusParam : 'backprop'
  );

  // When Supabase Auth is configured, enforce sign-in before entering app (#9)
  useEffect(() => {
    if (!authLoading && status.supabaseConfigured && !user) {
      router.replace('/login');
    }
  }, [authLoading, status.supabaseConfigured, user, router]);

  const roots = useMemo(
    () => (selectedId ? getRecursiveRoots(selectedId) : new Set<string>()),
    [selectedId]
  );
  const powers = useMemo(
    () => (selectedId ? getRecursivePowers(selectedId) : new Set<string>()),
    [selectedId]
  );

  // Inline search results (#24 — honestly report "Not present" when no match)
  const searchHits = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return CONCEPTS.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.domain.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q)
    ).slice(0, 6);
  }, [searchQuery]);

  // Curated 3-4 concept pathway tailored to Year + Goal + Weak Queue
  const recommendedPath = useMemo(() => {
    const picks: { concept: Concept; reason: string; badgeCls: string }[] = [];
    const seen = new Set<string>();

    for (const w of weakQueue) {
      const c = CONCEPT_MAP[w.rootId];
      if (c && !seen.has(c.id)) {
        seen.add(c.id);
        picks.push({
          concept: c,
          reason: `Flagged from ${CONCEPT_MAP[w.conceptId]?.title ?? 'Caliber Check'}`,
          badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
        });
      }
      if (picks.length >= 2) break;
    }

    const yearObj = YEAR_OPTIONS.find((y) => y.year === preferences.year) ?? YEAR_OPTIONS[2];
    const targetSemMin = (yearObj.year - 1) * 2 + 1;
    const targetSemMax = yearObj.year * 2;

    const yearMatches = CONCEPTS.filter(
      (c) => !seen.has(c.id) && c.sem >= targetSemMin && c.sem <= targetSemMax
    ).sort((a, b) => {
      const aRefresh = progress[a.id] === 'refresh' ? -2 : progress[a.id] ? 1 : 0;
      const bRefresh = progress[b.id] === 'refresh' ? -2 : progress[b.id] ? 1 : 0;
      return aRefresh - bRefresh;
    });

    for (const c of yearMatches) {
      if (picks.length >= 4) break;
      seen.add(c.id);
      picks.push({
        concept: c,
        reason: `${c.domain} · Tailored for ${yearObj.label}`,
        badgeCls:
          c.category === 'Core Math'
            ? 'bg-blue-50 text-blue-800 border-blue-200'
            : 'bg-emerald-50 text-emerald-800 border-emerald-200',
      });
    }

    if (picks.length < 4) {
      for (const c of CONCEPTS) {
        if (picks.length >= 4) break;
        if (!seen.has(c.id)) {
          seen.add(c.id);
          picks.push({
            concept: c,
            reason: `${c.domain} foundation`,
            badgeCls: 'bg-slate-100 text-slate-700 border-slate-200',
          });
        }
      }
    }

    return picks;
  }, [weakQueue, preferences, progress]);

  // Build React Flow nodes & edges grouped by Math Pillars (#19, #47)
  const { rfNodes, rfEdges } = useMemo(() => {
    const visible = CONCEPTS.filter(
      (c) => domainFilter === 'ALL' || c.domain === domainFilter
    );
    const visibleSet = new Set(visible.map((c) => c.id));

    // Group into columns by Math Pillar
    const colBuckets = new Map<string, Concept[]>();
    for (const d of DOMAIN_ORDER) colBuckets.set(d, []);
    for (const c of visible) {
      colBuckets.get(c.domain)?.push(c);
    }

    const activeDomains = DOMAIN_ORDER.filter((d) => (colBuckets.get(d)?.length ?? 0) > 0);
    const nodes: Node[] = [];

    activeDomains.forEach((dom, colIdx) => {
      const list = colBuckets.get(dom) ?? [];
      const x = colIdx * 270 + 30;
      list.forEach((c, rowIdx) => {
        const y = rowIdx * 105 + 30;
        const isSel = selectedId === c.id;
        const isRoot = selectedId ? roots.has(c.id) : false;
        const isPower = selectedId ? powers.has(c.id) : false;
        const dimmed = Boolean(selectedId && isolate && !isSel && !isRoot && !isPower);

        const bg = isSel
          ? '#EFF6FF'
          : isRoot
            ? '#FFFBEB'
            : isPower
              ? '#ECFDF5'
              : '#FFFFFF';
        const border = isSel
          ? '2px solid #2563EB'
          : isRoot
            ? '2px solid #D97706'
            : isPower
              ? '2px solid #059669'
              : '1px solid #CBD5E1';

        const cf = progress[c.id];
        const statusDot =
          cf === 'solid'
            ? 'bg-emerald-500'
            : cf === 'getting_clear'
              ? 'bg-blue-500'
              : cf === 'refresh'
                ? 'bg-amber-500'
                : 'bg-slate-300';

        nodes.push({
          id: c.id,
          position: { x, y },
          data: {
            label: (
              <div className="text-left">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[9.5px] font-semibold text-slate-500">
                    {c.domain}
                  </span>
                  <span className={`w-2 h-2 rounded-full ${statusDot}`} />
                </div>
                <div className="text-xs font-bold text-slate-900 leading-snug">{c.title}</div>
              </div>
            ),
          },
          style: {
            width: 225,
            borderRadius: 10,
            padding: '10px 12px',
            background: bg,
            border,
            opacity: dimmed ? 0.22 : 1,
            boxShadow: isSel ? '0 0 0 3px rgba(37, 99, 235, 0.16)' : '0 1px 3px rgba(15,23,42,0.06)',
            cursor: 'pointer',
          },
        });
      });
    });

    const edges: Edge[] = [];
    for (const target of visible) {
      for (const pid of target.prereqs) {
        if (!visibleSet.has(pid)) continue;
        const isRootEdge =
          Boolean(selectedId) &&
          (target.id === selectedId || roots.has(target.id)) &&
          roots.has(pid);
        const isPowerEdge =
          Boolean(selectedId) &&
          (pid === selectedId || powers.has(pid)) &&
          powers.has(target.id);

        const stroke = isRootEdge ? '#D97706' : isPowerEdge ? '#059669' : '#CBD5E1';
        edges.push({
          id: `${pid}->${target.id}`,
          source: pid,
          target: target.id,
          animated: isRootEdge || isPowerEdge,
          markerEnd: { type: MarkerType.ArrowClosed, color: stroke },
          style: {
            stroke,
            strokeWidth: isRootEdge || isPowerEdge ? 2.4 : 1.3,
            opacity: selectedId && !isRootEdge && !isPowerEdge ? 0.2 : 0.95,
          },
        });
      }
    }

    return { rfNodes: nodes, rfEdges: edges };
  }, [domainFilter, selectedId, roots, powers, isolate, progress]);

  async function handleTagConfidence(id: string, statusVal: MasteryStatus) {
    await setConceptStatus(id, statusVal);
    showToast(`Tagged "${CONCEPT_MAP[id]?.title ?? id}"`);
  }

  const lastConcept = preferences.lastConceptId
    ? CONCEPT_MAP[preferences.lastConceptId]
    : null;
  const selectedConcept = selectedId ? CONCEPT_MAP[selectedId] : null;
  const selectedRoots = selectedConcept
    ? selectedConcept.prereqs.map((id) => CONCEPT_MAP[id]).filter(Boolean)
    : [];
  const selectedPowers = selectedConcept
    ? (POWERS_MAP[selectedConcept.id] ?? []).map((id) => CONCEPT_MAP[id]).filter(Boolean)
    : [];

  const goalLabel =
    preferences.persona === 'builder'
      ? 'Translating Math into ML Code'
      : preferences.persona === 'exam_sprint'
        ? 'Passing ML & Math Exams'
        : preferences.persona === 'pre_class'
          ? 'Revising Core Math Foundations'
          : 'Understanding Mathematical Logic';

  const yearLabel =
    YEAR_OPTIONS.find((y) => y.year === preferences.year)?.label ?? '3rd Year';

  return (
    <section className="view-fade space-y-5">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            {viewMode === 'pathway'
              ? `Your Curated Math → ML Pathway`
              : 'Interactive Math → ML Dependency Map'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-3xl">
            {viewMode === 'pathway'
              ? `Tailored for ${yearLabel} · ${goalLabel}. Focused on understanding the math behind ML without dumping all ${CONCEPTS.length} concepts at once.`
              : 'Pan, zoom, and click any node grouped by Math Pillars to trace upstream math roots (amber) and downstream ML applications (emerald).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setViewMode('pathway')}
              className={`px-3 py-1.5 rounded-md transition ${
                viewMode === 'pathway'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              My Pathway ({recommendedPath.length})
            </button>
            <button
              type="button"
              onClick={() => setViewMode('full_map')}
              className={`px-3 py-1.5 rounded-md transition ${
                viewMode === 'full_map'
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Full Map ({CONCEPTS.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() => setPreferencesOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600" />
            <span>Tune Goal</span>
          </button>
        </div>
      </div>

      {/* Returning User Session Banner ("So and so was still being done") */}
      {lastConcept && (
        <div className="bg-slate-900 text-white rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-wider text-emerald-400">
              In Progress From Your Last Session
            </div>
            <div className="text-sm font-bold mt-0.5">
              {lastConcept.title} was still being studied{' '}
              <span className="font-mono text-xs font-normal text-slate-400">
                · {lastConcept.domain}
              </span>
            </div>
          </div>
          <Link
            href={`/concept/${lastConcept.id}`}
            className="shrink-0 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition text-center"
          >
            Continue {lastConcept.title} →
          </Link>
        </div>
      )}

      {/* Inline Search Bar (Reports "Not present" honestly — #24) */}
      <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm space-y-2">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            aria-label="Search concepts in curriculum"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search a math or ML concept (e.g. Backpropagation, SVD, Hessians, Bayes)..."
            className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-blue-600"
          />
        </div>

        {searchQuery.trim().length > 0 && (
          <div className="pt-1">
            {searchHits.length === 0 ? (
              <div className="p-3 rounded-lg bg-slate-50 border border-dashed border-slate-200 text-xs text-slate-600">
                <strong>Not present:</strong> &ldquo;{searchQuery.trim()}&rdquo; is not in this
                Math → ML curriculum map yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {searchHits.map((c) => (
                  <Link
                    key={c.id}
                    href={`/concept/${c.id}`}
                    className="p-2.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/50 transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{c.title}</div>
                      <div className="font-mono text-[10px] text-slate-500">{c.domain}</div>
                    </div>
                    <span className="text-[11px] font-semibold text-blue-600 shrink-0">Open →</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* VIEW 1: CURATED PATHWAY (DEFAULT) */}
      {viewMode === 'pathway' && (
        <div className="space-y-4">
          <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-bold text-blue-950">
                  Curated for {yearLabel} · {goalLabel}
                </div>
                <p className="text-xs text-blue-800 mt-0.5">
                  Start with these {recommendedPath.length} bridges, or switch to the Full React
                  Flow Map whenever you want a bird&apos;s-eye view.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setViewMode('full_map')}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-white border border-blue-200 hover:bg-blue-100 text-xs font-semibold text-blue-800 transition"
            >
              View Full Map →
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendedPath.map(({ concept: c, reason, badgeCls }, idx) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col justify-between gap-4 hover:border-blue-300 transition"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${badgeCls}`}
                    >
                      Step {idx + 1} · {reason}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">{c.domain}</span>
                  </div>
                  <h2 className="text-base font-bold text-slate-900">{c.title}</h2>
                  <p className="text-xs text-slate-600 leading-relaxed">{c.summary}</p>
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 font-mono text-[11px] text-slate-700 truncate">
                    ML Link: {c.mlFormula}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <span className="text-[11px] text-slate-500">
                    {c.prereqs.length > 0
                      ? `Builds on ${c.prereqs.length} math root${c.prereqs.length === 1 ? '' : 's'}`
                      : 'Foundational math root'}
                  </span>
                  <Link
                    href={`/concept/${c.id}`}
                    className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
                  >
                    Open Concept →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* VIEW 2: FULL REACT FLOW CONCEPT MAP */}
      {viewMode === 'full_map' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label="Filter by Math Pillar"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value)}
                className="text-xs font-medium bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-slate-700 focus:outline-none focus:border-blue-600"
              >
                {DOMAIN_OPTIONS.map((dom) => (
                  <option key={dom} value={dom}>
                    {dom === 'ALL' ? 'All 5 Math & ML Pillars' : dom}
                  </option>
                ))}
              </select>

              <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white cursor-pointer select-none text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isolate}
                  onChange={(e) => setIsolate(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Isolate Active Lineage</span>
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                <span>Math Roots</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                <span>Selected</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                <span>Used in ML</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 xl:col-span-9 h-[620px] bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
              <ReactFlow
                nodes={rfNodes}
                edges={rfEdges}
                onNodeClick={(_e, node) => setSelectedId(node.id)}
                fitView
                minZoom={0.4}
                maxZoom={1.6}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#E2E8F0" gap={20} />
                <Controls />
                <MiniMap
                  nodeColor={(n) =>
                    n.id === selectedId
                      ? '#2563EB'
                      : roots.has(n.id)
                        ? '#D97706'
                        : powers.has(n.id)
                          ? '#059669'
                          : '#CBD5E1'
                  }
                />
              </ReactFlow>
            </div>

            {/* Side Preview Drawer (#22) */}
            <aside
              aria-label="Selected concept preview"
              className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl shadow-sm p-5 lg:sticky lg:top-20"
            >
              {!selectedConcept ? (
                <div className="py-12 text-center space-y-2">
                  <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-400 mx-auto flex items-center justify-center font-mono text-sm">
                    ?
                  </div>
                  <div className="text-sm font-semibold text-slate-900">Select a concept node</div>
                  <p className="text-xs text-slate-500">
                    Click any node in the map to preview its math roots and downstream ML uses.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
                      {selectedConcept.domain}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedId(null)}
                      aria-label="Clear selection"
                      className="text-slate-400 hover:text-slate-700 text-xs"
                    >
                      ✕
                    </button>
                  </div>

                  <div>
                    <h2 className="text-base font-bold text-slate-900 leading-snug">
                      {selectedConcept.title}
                    </h2>
                    <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                      {selectedConcept.summary}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Link
                      href={`/concept/${selectedConcept.id}`}
                      className="block w-full text-center py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition"
                    >
                      Start Concept →
                    </Link>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          ['refresh', 'Refresh', 'bg-amber-100 text-amber-900 border-amber-300'],
                          ['getting_clear', 'Clear', 'bg-blue-100 text-blue-900 border-blue-300'],
                          ['solid', 'Solid', 'bg-emerald-100 text-emerald-900 border-emerald-300'],
                        ] as const
                      ).map(([val, label, activeCls]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => handleTagConfidence(selectedConcept.id, val)}
                          className={`py-1 rounded text-[10px] font-semibold border transition ${
                            progress[selectedConcept.id] === val
                              ? activeCls
                              : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-2">
                      Math Roots ({selectedRoots.length})
                    </div>
                    {selectedRoots.length === 0 ? (
                      <p className="text-[11px] text-slate-400">Foundational root concept.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedRoots.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => setSelectedId(r.id)}
                            className="px-2 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 text-[11px] font-medium transition"
                          >
                            {r.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-2">
                      Used Further In ML ({selectedPowers.length})
                    </div>
                    {selectedPowers.length === 0 ? (
                      <p className="text-[11px] text-slate-400">Terminal ML application node.</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {selectedPowers.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setSelectedId(p.id)}
                            className="px-2 py-1 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 text-[11px] font-medium transition"
                          >
                            {p.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </section>
  );
}
