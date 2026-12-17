'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Eye,
  Focus,
  Layers,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { getCoreConceptsForTopic } from '@/data/coreConcepts';
import { formatBookDisplayName } from '@/data/mmlCatalog';
import { hasCuratedLesson } from '@/data/lessons';
import { CONCEPTS, CONCEPT_BY_ID, COURSES, COURSE_BY_CODE, WIDGET_FOR } from '@/data/syllabus';
import {
  ancestors,
  descendants,
  directPrereqs,
  directUses,
  searchConcepts,
  suggestConceptCorrections,
} from '@/lib/graph';
import type { Concept } from '@/lib/types';
import { EmptyStateCard, OriginPopover, TabPill } from '@/components/ui/CystronPrimitives';

type ViewMode = 'year' | 'semester';
type RoleInTrace = 'selected' | 'root' | 'use' | 'dim' | 'normal';

interface ConceptNodeData extends Record<string, unknown> {
  concept: Concept;
  role: RoleInTrace;
  hasInteractive: boolean;
  distance?: number;
}

const NODE_W = 205;
const NODE_H = 74;

function ConceptNode({ data }: NodeProps<Node<ConceptNodeData>>) {
  const { concept, role, hasInteractive, distance } = data;
  const isMath = concept.kind === 'math';

  let ring = 'border-slate-200 bg-white text-slate-900 hover:border-blue-400';
  let opacity = 'opacity-100';
  let badge: string | null = null;
  let badgeCls = '';

  if (role === 'selected') {
    ring = 'border-blue-600 bg-blue-50/90 text-slate-900 ring-4 ring-blue-200 shadow-md';
    badge = 'Selected';
    badgeCls = 'bg-blue-600 text-white';
  } else if (role === 'root') {
    ring = 'border-amber-500 bg-amber-50/90 text-slate-900 shadow-sm';
    badge = distance === 1 ? 'Needs first' : `Root (${distance} back)`;
    badgeCls = 'bg-amber-600 text-white';
  } else if (role === 'use') {
    ring = 'border-emerald-500 bg-emerald-50/90 text-slate-900 shadow-sm';
    badge = distance === 1 ? 'Direct use' : `Downstream (+${distance})`;
    badgeCls = 'bg-emerald-600 text-white';
  } else if (role === 'dim') {
    ring = 'border-slate-200 bg-white text-slate-500';
    opacity = 'opacity-25 hover:opacity-75';
  }

  return (
    <div
      className={`relative w-[205px] rounded-xl border-2 px-3 py-2 transition-all ${ring} ${opacity}`}
    >
      <Handle type="target" position={Position.Left} className="!h-2 !w-2 !border-0 !bg-slate-400" />
      <div className="flex items-center justify-between gap-1 text-[10px]">
        <span className="font-mono font-semibold text-slate-500">
          S{concept.semester} · {concept.course}
        </span>
        <span
          className={`rounded-full px-1.5 py-0.5 font-semibold ${
            isMath ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'
          }`}
        >
          {isMath ? 'Math' : 'AI'}
        </span>
      </div>
      <div className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-slate-900">
        {concept.title}
      </div>

      <div className="mt-1 flex items-center justify-between gap-1">
        {badge ? (
          <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${badgeCls}`}>{badge}</span>
        ) : hasInteractive ? (
          <span className="inline-flex items-center gap-0.5 text-[9px] font-medium text-blue-600">
            <Sparkles className="h-2.5 w-2.5" /> Interactive
          </span>
        ) : (
          <span className="text-[9px] text-slate-400">Click to trace</span>
        )}
      </div>
      <Handle type="source" position={Position.Right} className="!h-2 !w-2 !border-0 !bg-slate-400" />
    </div>
  );
}

interface HeaderNodeData extends Record<string, unknown> {
  label: string;
  sublabel: string;
}

function ColumnHeaderNode({ data }: NodeProps<Node<HeaderNodeData>>) {
  return (
    <div className="pointer-events-none w-[205px] rounded-lg border border-slate-200 bg-slate-100/90 px-3 py-1.5 text-center">
      <div className="text-xs font-bold uppercase tracking-wider text-slate-700">{data.label}</div>
      <div className="text-[10px] text-slate-500">{data.sublabel}</div>
    </div>
  );
}

const NODE_TYPES = {
  concept: ConceptNode,
  header: ColumnHeaderNode,
};

function yearOf(sem: number): number {
  return Math.ceil(sem / 2);
}

const YEAR_SUBLABELS: Record<number, string> = {
  1: 'Sem 1–2 · Foundations',
  2: 'Sem 3–4 · Math + Intro AI',
  3: 'Sem 5–6 · Deep Learning, NLP, GenAI',
  4: 'Sem 7–8 · XAI, Ethics, Agents',
};

function TreeFlowInner({ initialFocusId }: { initialFocusId?: string }) {
  const { fitView } = useReactFlow();
  const nodesInitialized = useNodesInitialized();

  const initialId =
    initialFocusId && CONCEPT_BY_ID[initialFocusId] ? initialFocusId : 'backprop';

  const [viewMode, setViewMode] = useState<ViewMode>('year');
  const [selectedId, setSelectedId] = useState<string | null>(initialId);
  const [isolateSubtree, setIsolateSubtree] = useState(false);
  const [courseFilter, setCourseFilter] = useState<string>('ALL');
  const [search, setSearch] = useState('');

  const ancMap = useMemo(
    () => (selectedId ? ancestors(selectedId) : new Map<string, number>()),
    [selectedId]
  );
  const descMap = useMemo(
    () => (selectedId ? descendants(selectedId) : new Map<string, number>()),
    [selectedId]
  );

  const visibleConcepts = useMemo(() => {
    let list = CONCEPTS;
    if (isolateSubtree && selectedId && CONCEPT_BY_ID[selectedId]) {
      const keep = new Set([selectedId, ...ancMap.keys(), ...descMap.keys()]);
      list = list.filter((c) => keep.has(c.id));
    } else if (courseFilter !== 'ALL') {
      const base = list.filter((c) => c.course === courseFilter);
      const keep = new Set(base.map((c) => c.id));
      for (const c of base) {
        for (const p of c.prereqs) keep.add(p);
      }
      list = list.filter((c) => keep.has(c.id));
    }
    return list;
  }, [isolateSubtree, selectedId, ancMap, descMap, courseFilter]);

  const { nodes, edges } = useMemo(() => {
    const visibleIds = new Set(visibleConcepts.map((c) => c.id));
    const builtNodes: Node[] = [];

    if (isolateSubtree && selectedId && CONCEPT_BY_ID[selectedId]) {
      // Arrange cleanly by signed distance from selected node
      const colBuckets = new Map<number, Concept[]>();
      for (const c of visibleConcepts) {
        let col = 0;
        if (c.id === selectedId) col = 0;
        else if (ancMap.has(c.id)) col = -(ancMap.get(c.id) ?? 1);
        else if (descMap.has(c.id)) col = descMap.get(c.id) ?? 1;
        const arr = colBuckets.get(col) ?? [];
        arr.push(c);
        colBuckets.set(col, arr);
      }
      const cols = [...colBuckets.keys()].sort((a, b) => a - b);
      cols.forEach((col, cIdx) => {
        const items = (colBuckets.get(col) ?? []).sort((a, b) => a.semester - b.semester);
        const x = cIdx * 280;
        const label =
          col === 0 ? 'Selected Topic' : col < 0 ? `${Math.abs(col)} Step${Math.abs(col) > 1 ? 's' : ''} Back (Root)` : `${col} Step${col > 1 ? 's' : ''} Forward (AI Use)`;
        builtNodes.push({
          id: `hdr-iso-${col}`,
          type: 'header',
          position: { x, y: -72 },
          data: { label, sublabel: `${items.length} concept${items.length > 1 ? 's' : ''}` },
          draggable: false,
          selectable: false,
        });
        items.forEach((concept, rIdx) => {
          const role: RoleInTrace =
            concept.id === selectedId ? 'selected' : ancMap.has(concept.id) ? 'root' : 'use';
          builtNodes.push({
            id: concept.id,
            type: 'concept',
            position: { x, y: rIdx * 105 },
            data: {
              concept,
              role,
              hasInteractive: Boolean(WIDGET_FOR[concept.id]) || hasCuratedLesson(concept.id),
              distance: ancMap.get(concept.id) ?? descMap.get(concept.id),
            },
          });
        });
      });
    } else {
      // Full bird's-eye layout grouped by Year (1..4) or Semester (1..7)
      const buckets = new Map<number, Concept[]>();
      for (const c of visibleConcepts) {
        const key = viewMode === 'year' ? yearOf(c.semester) : c.semester;
        const arr = buckets.get(key) ?? [];
        arr.push(c);
        buckets.set(key, arr);
      }
      const keys = [...buckets.keys()].sort((a, b) => a - b);
      let cursorX = 0;

      for (const key of keys) {
        const items = (buckets.get(key) ?? []).sort((a, b) => {
          if (a.semester !== b.semester) return a.semester - b.semester;
          if (a.kind !== b.kind) return a.kind === 'math' ? -1 : 1;
          return a.course.localeCompare(b.course);
        });

        const maxRowsPerSubCol = viewMode === 'year' ? 15 : 10;
        const subCols = Math.max(1, Math.ceil(items.length / maxRowsPerSubCol));

        const headerLabel = viewMode === 'year' ? `Year ${key}` : `Semester ${key}`;
        const headerSub =
          viewMode === 'year'
            ? YEAR_SUBLABELS[key] ?? ''
            : `${items.filter((x) => x.kind === 'math').length} Math · ${items.filter((x) => x.kind === 'ai').length} AI`;

        const spanCenter = cursorX + ((subCols - 1) * (NODE_W + 32)) / 2;
        builtNodes.push({
          id: `hdr-${viewMode}-${key}`,
          type: 'header',
          position: { x: spanCenter, y: -74 },
          data: { label: headerLabel, sublabel: headerSub },
          draggable: false,
          selectable: false,
        });

        items.forEach((concept, idx) => {
          const sc = Math.floor(idx / maxRowsPerSubCol);
          const sr = idx % maxRowsPerSubCol;
          const x = cursorX + sc * (NODE_W + 32);
          const y = sr * (NODE_H + 18);

          let role: RoleInTrace = 'normal';
          let distance: number | undefined;
          if (selectedId) {
            if (concept.id === selectedId) role = 'selected';
            else if (ancMap.has(concept.id)) {
              role = 'root';
              distance = ancMap.get(concept.id);
            } else if (descMap.has(concept.id)) {
              role = 'use';
              distance = descMap.get(concept.id);
            } else {
              role = 'dim';
            }
          }

          builtNodes.push({
            id: concept.id,
            type: 'concept',
            position: { x, y },
            data: {
              concept,
              role,
              hasInteractive: Boolean(WIDGET_FOR[concept.id]) || hasCuratedLesson(concept.id),
              distance,
            },
          });
        });

        cursorX += subCols * (NODE_W + 32) + 75;
      }
    }

    const builtEdges: Edge[] = [];
    for (const target of visibleConcepts) {
      for (const sourceId of target.prereqs) {
        if (!visibleIds.has(sourceId)) continue;
        const isRootChain =
          Boolean(selectedId) &&
          (target.id === selectedId || ancMap.has(target.id)) &&
          ancMap.has(sourceId);
        const isUseChain =
          Boolean(selectedId) &&
          (sourceId === selectedId || descMap.has(sourceId)) &&
          descMap.has(target.id);

        const active = isRootChain || isUseChain;
        const stroke = isRootChain ? '#D97706' : isUseChain ? '#059669' : '#94A3B8';

        builtEdges.push({
          id: `${sourceId}->${target.id}`,
          source: sourceId,
          target: target.id,
          animated: active,
          style: {
            stroke,
            strokeWidth: active ? 2.5 : 1.2,
            strokeOpacity: selectedId ? (active ? 0.95 : 0.12) : 0.4,
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: stroke,
            width: active ? 18 : 14,
            height: active ? 18 : 14,
          },
        });
      }
    }

    return { nodes: builtNodes, edges: builtEdges };
  }, [visibleConcepts, viewMode, isolateSubtree, selectedId, ancMap, descMap]);

  useEffect(() => {
    if (!nodesInitialized) return;
    const t = setTimeout(() => {
      fitView({ padding: 0.08, duration: 250 });
    }, 30);
    return () => clearTimeout(t);
  }, [nodesInitialized, viewMode, isolateSubtree, courseFilter, fitView]);

  const searchHits = useMemo(() => (search.trim() ? searchConcepts(search, 6) : []), [search]);
  const typoSuggestions = useMemo(
    () => (search.trim().length >= 3 && searchHits.length === 0 ? suggestConceptCorrections(search, 4) : []),
    [search, searchHits.length]
  );
  const selectedConcept = selectedId ? CONCEPT_BY_ID[selectedId] : undefined;
  const selectedCourse = selectedConcept ? COURSE_BY_CODE[selectedConcept.course] : undefined;
  const prereqs = useMemo(
    () => (selectedConcept ? directPrereqs(selectedConcept.id) : []),
    [selectedConcept]
  );
  const uses = useMemo(
    () => (selectedConcept ? directUses(selectedConcept.id) : []),
    [selectedConcept]
  );

  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    if (node.type === 'concept') {
      setSelectedId(node.id);
    }
  }, []);

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Year vs Semester vs Isolate toggles (#15 Tab Pill Glide) */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              aria-pressed={!isolateSubtree && viewMode === 'year'}
              onClick={() => {
                setIsolateSubtree(false);
                setViewMode('year');
              }}
              className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                !isolateSubtree && viewMode === 'year'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {!isolateSubtree && viewMode === 'year' && (
                <TabPill layoutId="tree-view-pill" className="bg-blue-600 shadow-xs" />
              )}
              <Layers className="relative z-10 h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="relative z-10">Year View (Bird&apos;s Eye)</span>
            </button>
            <button
              type="button"
              aria-pressed={!isolateSubtree && viewMode === 'semester'}
              onClick={() => {
                setIsolateSubtree(false);
                setViewMode('semester');
              }}
              className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                !isolateSubtree && viewMode === 'semester'
                  ? 'text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {!isolateSubtree && viewMode === 'semester' && (
                <TabPill layoutId="tree-view-pill" className="bg-blue-600 shadow-xs" />
              )}
              <span className="relative z-10">Semester View (S1–S7)</span>
            </button>
          </div>

          {selectedConcept && (
            <button
              type="button"
              onClick={() => setIsolateSubtree((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                isolateSubtree
                  ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Focus className="h-3.5 w-3.5" />
              {isolateSubtree ? 'Show Full Syllabus' : `Isolate ${selectedConcept.title} Tree`}
            </button>
          )}

          {/* Course Filter */}
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value);
              setIsolateSubtree(false);
            }}
            aria-label="Filter by course"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="ALL">All RVCE Courses ({CONCEPTS.length})</option>
            {COURSES.map((c) => (
              <option key={c.code} value={c.code}>
                Sem {c.semester} · {c.code} — {c.name.split('(')[0].trim()}
              </option>
            ))}
          </select>
        </div>

        {/* Search inside tree (#19 Search Expand, #18 Origin-Aware Popover, #6 Typo Suggestions) */}
        <div className="relative w-full transition-[width] duration-200 ease-out sm:w-52 sm:focus-within:w-72">
          <div className="flex min-h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 focus-within:border-blue-500 focus-within:bg-white">
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" strokeWidth={1.75} />
            <input
              type="text"
              aria-label="Jump to node in Family Tree"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Jump to node in tree…"
              className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <OriginPopover
            open={search.trim().length > 0 && (searchHits.length > 0 || typoSuggestions.length > 0 || search.trim().length >= 3)}
            origin="top right"
            className="absolute right-0 top-11 z-30 w-full rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl"
          >
            {searchHits.length > 0 ? (
              searchHits.map(({ concept }) => (
                <button
                  key={concept.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(concept.id);
                    setSearch('');
                  }}
                  className="flex min-h-[36px] w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs hover:bg-blue-50"
                >
                  <span className="font-medium text-slate-900">{concept.title}</span>
                  <span className="font-mono text-[10px] text-slate-400">S{concept.semester}</span>
                </button>
              ))
            ) : typoSuggestions.length > 0 ? (
              <div className="p-2">
                <p className="text-[11px] font-semibold text-amber-900">Did you mean:</p>
                <div className="mt-1.5 space-y-1">
                  {typoSuggestions.map(({ concept }) => (
                    <button
                      key={concept.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(concept.id);
                        setSearch('');
                      }}
                      className="flex min-h-[34px] w-full items-center justify-between rounded-lg bg-amber-50/60 px-2.5 py-1.5 text-left text-xs font-medium text-slate-900 hover:bg-blue-50"
                    >
                      <span>{concept.title}</span>
                      <span className="font-mono text-[10px] text-slate-500">S{concept.semester}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <p className="px-2.5 py-2 text-xs text-slate-500">
                No matching syllabus node for &ldquo;{search.trim()}&rdquo;.
              </p>
            )}
          </OriginPopover>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-600">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
            <strong>Roots:</strong> Old math you need first ({ancMap.size})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-blue-600" />
            <strong>Selected</strong>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
            <strong>Forward uses:</strong> Where AI/math relies on it ({descMap.size})
          </span>
        </div>
        {selectedId && (
          <button
            type="button"
            onClick={() => {
              setSelectedId(null);
              setIsolateSubtree(false);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
          >
            <Eye className="h-3.5 w-3.5" /> Clear highlight
          </button>
        )}
      </div>

      {/* Graph + Inspector Split */}
      <div className="grid gap-4 lg:grid-cols-12">
        <div className="h-[600px] overflow-hidden rounded-2xl border border-slate-200 bg-white lg:col-span-8">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            onNodeClick={onNodeClick}
            fitView
            minZoom={0.2}
            maxZoom={1.6}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#E2E8F0" gap={20} />
            <Controls />
            <MiniMap
              className="!hidden sm:!block"
              pannable
              zoomable
              nodeColor={(n) => {
                const role = (n.data as ConceptNodeData | undefined)?.role;
                if (role === 'selected') return '#2563EB';
                if (role === 'root') return '#D97706';
                if (role === 'use') return '#059669';
                return '#CBD5E1';
              }}
            />
          </ReactFlow>
        </div>

        {/* Right Side Causal Inspector */}
        <aside className="rounded-2xl border border-alpha bg-white p-5 lg:col-span-4">
          {!selectedConcept ? (
            <div className="flex h-full items-center justify-center">
              <EmptyStateCard
                icon={<Layers className="h-5 w-5 text-blue-600" strokeWidth={1.75} />}
                title="Click any node in the Family Tree"
                description="See both directions immediately: what earlier math feeds into it, and which later AI/ML courses use it."
                action={
                  <button
                    type="button"
                    onClick={() => setSelectedId('backprop')}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    <span>Focus Backpropagation</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                }
              />
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-blue-600">
                    Year {yearOf(selectedConcept.semester)} · Sem {selectedConcept.semester} · {selectedConcept.course}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      selectedConcept.kind === 'math'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-emerald-50 text-emerald-700'
                    }`}
                  >
                    {selectedConcept.kind === 'math' ? 'Core Math' : 'AI / ML'}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-bold text-slate-900">{selectedConcept.title}</h2>
                {selectedCourse && <p className="text-xs text-slate-500">{selectedCourse.name}</p>}
                <p className="mt-2.5 text-sm leading-relaxed text-slate-700">{selectedConcept.plain}</p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/concept/${selectedConcept.id}/`}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <span>Open Full Lesson</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/before-class"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Clock className="h-3.5 w-3.5" /> Check
                </Link>
              </div>

              {/* Core Concepts Breakdown Preview */}
              {(() => {
                const cores = getCoreConceptsForTopic(selectedConcept);
                if (!cores.length) return null;
                return (
                  <div className="border-t border-slate-100 pt-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-blue-700">
                      <Layers className="h-3.5 w-3.5" />
                      Core Concepts Inside ({cores.length})
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {cores.map((cc, idx) => (
                        <li
                          key={cc.id}
                          className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-2 text-xs"
                        >
                          <p className="font-semibold text-slate-900">
                            {idx + 1}. {cc.title}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-600">{cc.oneLine}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}

              {/* Direct Roots */}
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                  Built directly on ({prereqs.length})
                </p>
                {prereqs.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">Root foundation — no earlier prerequisites.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {prereqs.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedId(p.id)}
                        className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-900 hover:bg-amber-100"
                      >
                        {p.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Direct Uses */}
              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                  Powers directly ({uses.length})
                </p>
                {uses.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">Capstone / elective application node.</p>
                ) : (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {uses.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => setSelectedId(u.id)}
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900 hover:bg-emerald-100"
                      >
                        {u.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Textbook Anchors */}
              {selectedConcept.books && selectedConcept.books.length > 0 && (
                <div className="border-t border-slate-100 pt-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                    Textbook Chapters
                  </p>
                  <ul className="mt-1.5 space-y-1 text-xs text-slate-600">
                    {selectedConcept.books.map((b, i) => (
                      <li key={i}>
                        <span className="font-semibold text-slate-800">
                          {formatBookDisplayName(b.book)}
                        </span>
                        : {b.ref}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export function FamilyTreeCanvas({ initialFocusId }: { initialFocusId?: string }) {
  return (
    <ReactFlowProvider>
      <TreeFlowInner initialFocusId={initialFocusId} />
    </ReactFlowProvider>
  );
}
