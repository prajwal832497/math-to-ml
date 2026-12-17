'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from 'framer-motion';
import { Command } from 'cmdk';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  Flag,
  Flame,
  GraduationCap,
  Link2,
  Moon,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  WifiOff,
  X,
} from 'lucide-react';
import { FACULTY_MAPPINGS, SEEDED_LOST_SIGNALS } from '@/data/facultyMappings';
import { getTopicById } from '@/data/curriculum';
import { MathText } from '@/components/MathText';
import { KineticWordHero } from '@/components/KineticWordHero';
import { EditorialCursor } from '@/components/EditorialCursor';
import { FacultyMappingRow, LostSignalEvent } from '@/types/portal';

const FACULTY_STORAGE_KEY = 'math_to_ml_faculty_state_v1';
const FACULTY_THEME_KEY = 'faculty:theme';
const STUDENT_PORTAL_URL = process.env.NEXT_PUBLIC_STUDENT_URL || 'http://localhost:3000';

const EASE_STANDARD = [0.22, 1, 0.36, 1] as const;
const EASE_EXIT = [0.4, 0, 1, 1] as const;

type CategoryFilter = 'All' | FacultyMappingRow['category'];

interface FacultyPersistedState {
  signals: LostSignalEvent[];
  addressedKeys: string[];
}

function subscribeOnline(cb: () => void) {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
}

function getOnlineSnapshot() {
  return typeof navigator === 'undefined' ? true : navigator.onLine;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function suggestFacultyMatches(rawQuery: string): FacultyMappingRow[] {
  const q = rawQuery.trim().toLowerCase();
  if (q.length < 3) return [];
  const qWords = q.split(/\s+/).filter((w) => w.length >= 3);
  const scored: { row: FacultyMappingRow; dist: number }[] = [];

  for (const row of FACULTY_MAPPINGS) {
    const terms = [row.sem1Term, row.mlTerm, row.category]
      .join(' ')
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length >= 3);
    let best = Infinity;
    for (const qw of qWords) {
      const limit = qw.length >= 6 ? 2 : 1;
      for (const tw of terms) {
        if (Math.abs(qw.length - tw.length) > limit) continue;
        const d = levenshtein(qw, tw);
        if (d <= limit && d < best) best = d;
      }
    }
    if (best < Infinity) scored.push({ row, dist: best });
  }
  return scored
    .sort((a, b) => a.dist - b.dist)
    .slice(0, 3)
    .map((s) => s.row);
}

/** #13 Hold-to-Confirm Reset button (Mouse, Touch & Keyboard accessible) */
function HoldToResetButton({ onConfirm }: { onConfirm: () => void }) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef(0);
  const confirmedRef = useRef(false);

  const cancel = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (!confirmedRef.current) setProgress(0);
  }, []);

  const start = useCallback(() => {
    confirmedRef.current = false;
    setDone(false);
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / 1100) * 100);
      setProgress(pct);
      if (pct >= 100) {
        confirmedRef.current = true;
        rafRef.current = null;
        setHolding(false);
        setDone(true);
        onConfirm();
        window.setTimeout(() => {
          setDone(false);
          setProgress(0);
        }, 1600);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [onConfirm]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      onPointerDown={(e) => {
        if (e.button === 0 || e.pointerType !== 'mouse') start();
      }}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          start();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancel();
        }
      }}
      aria-label="Hold to reset telemetry back to baseline"
      className="relative inline-flex min-h-[40px] select-none items-center gap-2 overflow-hidden rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-[#064E3B] transition-colors hover:bg-emerald-100"
    >
      <span
        aria-hidden="true"
        className="bg-oklch-danger pointer-events-none absolute inset-y-0 left-0 opacity-25 transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10 inline-flex items-center gap-2">
        <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
        <span>{done ? 'Telemetry Reset ✓' : holding ? 'Keep holding…' : 'Hold to Reset Telemetry'}</span>
      </span>
    </button>
  );
}

/** #14 Magnetic CTA for primary desktop hero link only */
function MagneticHeroAction({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  return (
    <motion.div
      ref={ref}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const rx = (e.clientX - rect.left) / rect.width - 0.5;
        const ry = (e.clientY - rect.top) / rect.height - 0.5;
        setOffset({
          x: Math.max(-4, Math.min(4, rx * 8)),
          y: Math.max(-4, Math.min(4, ry * 8)),
        });
      }}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      animate={reduced ? undefined : { x: offset.x, y: offset.y }}
      transition={{ duration: 0.18, ease: EASE_STANDARD }}
      className="inline-block"
    >
      {children}
    </motion.div>
  );
}

function FacultyPortalContent() {
  const reduced = useReducedMotion();
  const isOnline = useSyncExternalStore(subscribeOnline, getOnlineSnapshot, () => true);

  const [isDark, setIsDark] = useState(false);
  const [signals, setSignals] = useState<LostSignalEvent[]>(SEEDED_LOST_SIGNALS);
  const [addressedKeys, setAddressedKeys] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(FACULTY_MAPPINGS[0].id);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [clipboardError, setClipboardError] = useState<{
    permissionDenied: boolean;
    message: string;
    fallbackText: string;
  } | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');

  // Defer localStorage + ?sync= URL + theme hydration to useEffect for zero SSR mismatch
  useEffect(() => {
    let loadedSignals = SEEDED_LOST_SIGNALS;
    let loadedAddressed: string[] = [];

    try {
      const savedTheme = window.localStorage.getItem(FACULTY_THEME_KEY);
      const darkPref =
        savedTheme === 'dark' ||
        (savedTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', darkPref);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsDark(darkPref);

      const raw = window.localStorage.getItem(FACULTY_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<FacultyPersistedState>;
        if (Array.isArray(parsed.signals) && parsed.signals.length > 0) {
          loadedSignals = parsed.signals;
        }
        if (Array.isArray(parsed.addressedKeys)) {
          loadedAddressed = parsed.addressedKeys;
        }
      }

      // Merge incoming ?sync= signals sent from Student Portal (:3000)
      const params = new URLSearchParams(window.location.search);
      const syncRaw = params.get('sync');
      if (syncRaw) {
        const incoming = JSON.parse(decodeURIComponent(syncRaw)) as LostSignalEvent[];
        if (Array.isArray(incoming) && incoming.length > 0) {
          const existingIds = new Set(loadedSignals.map((s) => s.id));
          loadedSignals = [
            ...loadedSignals,
            ...incoming.filter((s) => s && s.id && !existingIds.has(s.id)),
          ];
        }
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // Fall back to baseline seed
    }

    setSignals(loadedSignals);
    setAddressedKeys(loadedAddressed);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: FacultyPersistedState = { signals, addressedKeys };
      window.localStorage.setItem(FACULTY_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [signals, addressedKeys, hydrated]);

  // Cmd/Ctrl+K toggle + Escape close (fixes Audit Bug #7)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (e.key === 'Escape' && paletteOpen) {
        e.preventDefault();
        setPaletteOpen(false);
        setPaletteQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
    try {
      window.localStorage.setItem(FACULTY_THEME_KEY, next ? 'dark' : 'light');
    } catch {
      // ignore
    }
  };

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FACULTY_MAPPINGS.filter((row) => {
      if (category !== 'All' && row.category !== category) return false;
      if (!q) return true;
      return (
        row.sem1Term.toLowerCase().includes(q) ||
        row.mlTerm.toLowerCase().includes(q) ||
        row.plainBridge.toLowerCase().includes(q) ||
        row.classroomExample.toLowerCase().includes(q)
      );
    });
  }, [query, category]);

  const typoSuggestions = useMemo(
    () => (filteredRows.length === 0 && query.trim().length >= 3 ? suggestFacultyMatches(query) : []),
    [filteredRows.length, query]
  );

  const confusionClusters = useMemo(() => {
    const map = new Map<
      string,
      { key: string; topicId: string; stepId: string; symbol: string; count: number }
    >();
    signals.forEach((sig) => {
      const key = `${sig.topicId}::${sig.stepId}`;
      const prev = map.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        map.set(key, {
          key,
          topicId: sig.topicId,
          stepId: sig.stepId,
          symbol: sig.symbol,
          count: 1,
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [signals]);

  const maxSignals = confusionClusters[0]?.count ?? 1;

  // Properly await clipboard write & handle NotAllowedError (#3 Error, #7 Permission Denied, fixes Audit Bug #6)
  const handleCopy = async (id: string, text: string) => {
    setClipboardError(null);
    if (!navigator.clipboard?.writeText) {
      setClipboardError({
        permissionDenied: false,
        message: 'Automatic clipboard copy is unavailable in this browser context. Copy the text manually below.',
        fallbackText: text,
      });
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1800);
    } catch (err) {
      const isPermDenied =
        err instanceof DOMException &&
        (err.name === 'NotAllowedError' || err.name === 'SecurityError');
      setClipboardError({
        permissionDenied: isPermDenied,
        message: isPermDenied
          ? 'Clipboard write permission was blocked by the browser. To enable 1-click board copy, open the address bar lock icon → Site settings → Clipboard → Allow.'
          : 'Could not write to clipboard. Copy the classroom example manually below.',
        fallbackText: text,
      });
    }
  };

  const toggleAddressed = (key: string) => {
    setAddressedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleReset = useCallback(() => {
    setSignals(SEEDED_LOST_SIGNALS);
    setAddressedKeys([]);
    setStatusNotice('Telemetry restored to the baseline classroom snapshot.');
    window.setTimeout(() => setStatusNotice(null), 4000);
  }, []);

  return (
    <div className="min-h-dvh bg-[#F4FAF7] text-[#06281E] flex flex-col">
      <EditorialCursor accentColor="#059669" />

      {/* Crisp Minimal Top Header (#11 Dark Mode Toggle, #4 Offline Pill, Mobile Cmd+K Access) */}
      <header className="sticky top-0 z-20 h-14 bg-[#F4FAF7]/90 backdrop-blur-md border-b border-[#E2E8F0] px-4 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 text-xs whitespace-nowrap min-w-0">
          <div className="bg-oklch-emerald w-7 h-7 rounded-lg text-white flex items-center justify-center text-[11px] font-mono font-semibold shrink-0">
            M²
          </div>
          <span className="font-semibold text-[#06281E] shrink-0">MATH to ML 🔺️</span>
          <span className="hidden sm:inline text-[#94A3B8]">/</span>
          <span className="hidden sm:inline font-mono text-[11px] text-[#047857] bg-[#ECFDF5] border border-emerald-200 px-2.5 py-0.5 rounded-full truncate">
            Faculty Portal (:3001)
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isOnline && (
            <span
              role="status"
              aria-live="polite"
              className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
            >
              <WifiOff className="h-3 w-3 text-amber-600" />
              <span className="hidden md:inline">Offline · Cached</span>
            </span>
          )}

          {/* Visible on BOTH mobile and desktop (fixes Audit Bug #8) */}
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Open Faculty Command Palette"
            className="inline-flex min-h-[36px] items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#E2E8F0] hover:border-emerald-300 text-[11px] text-[#475569] whitespace-nowrap transition-colors"
          >
            <Search className="w-3.5 h-3.5 text-[#64748B]" strokeWidth={1.75} />
            <span className="hidden sm:inline">Search bridges &amp; hotspots</span>
            <kbd className="hidden md:inline font-mono text-[10px] bg-[#F4FAF7] border border-[#E2E8F0] px-1.5 py-0.5 rounded">
              ⌘K
            </kbd>
          </button>

          {/* #11 Dark Mode Toggle + #12 Squash & Stretch + #23 Blur Icon Swap */}
          <button
            type="button"
            role="switch"
            aria-checked={isDark}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={toggleTheme}
            className="relative inline-flex h-9 w-[52px] shrink-0 items-center rounded-full border border-[#E2E8F0] bg-white p-1 transition-colors hover:border-emerald-300 dark:bg-[#132B23]"
          >
            <motion.span
              layout
              initial={false}
              animate={
                reduced
                  ? { x: isDark ? 16 : 0 }
                  : { x: isDark ? 16 : 0, scaleX: [1, 1.22, 1], scaleY: [1, 0.85, 1] }
              }
              transition={{ duration: 0.24, ease: EASE_STANDARD }}
              className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECFDF5] text-[#047857] dark:bg-emerald-500 dark:text-[#06281E]"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={isDark ? 'moon' : 'sun'}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(3px)', scale: 0.85 }}
                  animate={{ opacity: 1, filter: 'blur(0px)', scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(3px)', scale: 0.85 }}
                  transition={{ duration: 0.16, ease: EASE_STANDARD }}
                >
                  {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          </button>

          <a
            href={STUDENT_PORTAL_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-[36px] items-center gap-1.5 px-3 sm:px-3.5 py-1.5 rounded-full bg-[#ECFDF5] border border-emerald-200 hover:bg-[#059669] hover:text-white text-[11px] font-medium text-[#047857] whitespace-nowrap transition-colors"
          >
            <span className="hidden xs:inline sm:inline">Student Portal</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </header>

      <main className="max-w-[1360px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* Status / Permission-Denied Alerts (#7, #10) */}
        <AnimatePresence>
          {statusNotice && (
            <motion.div
              role="status"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4, transition: { duration: 0.14, ease: EASE_EXIT } }}
              transition={{ duration: 0.2, ease: EASE_STANDARD }}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-[#064E3B]"
            >
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-[#059669]" />
                {statusNotice}
              </span>
              <a
                href={STUDENT_PORTAL_URL}
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-[#047857] underline"
              >
                Open Student Portal to test live signals →
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        {clipboardError && (
          <div
            role="alert"
            className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold">
                    {clipboardError.permissionDenied
                      ? 'Clipboard permission needed'
                      : 'Could not copy automatically'}
                  </p>
                  <p className="mt-0.5 leading-relaxed">{clipboardError.message}</p>
                  <pre className="mt-2 select-all overflow-x-auto rounded-lg border border-amber-200 bg-white px-3 py-2 font-mono text-[11px] text-slate-800">
                    {clipboardError.fallbackText}
                  </pre>
                </div>
              </div>
              <button
                type="button"
                aria-label="Dismiss clipboard alert"
                onClick={() => setClipboardError(null)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-amber-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Kinetic Word-Morph Editorial Hero (#14 Magnetic Hero CTA, #13 Hold to Reset) */}
        <KineticWordHero
          indexTag="00 / FACULTY"
          eyebrow="RVCE Cross-Subject Alignment • Lecture Telemetry"
          prefix="Align Math & AI"
          words={['Terminology.', 'Intuition.', 'Lectures.', 'Outcomes.']}
          tags={['Notation Bridges', 'Classroom Examples', 'Confusion Heatmap']}
          marqueeItems={[
            'df/dx → ∇w L(w)',
            'df/du · du/dx → Backpropagation',
            'A^T B → X.T @ err',
            'Av = λv → PCA Covariance Σv = λv',
            'proj_u(x) → Embedding Z = X_c @ V_k',
            'Live Student Doubt Telemetry',
          ]}
          subtitle="Slightly different faculty alignment studio — bridging Sem 1/2 engineering math with Sem 3+ AI/ML notation and tracking live lecture doubt hotspots."
          actions={
            <>
              <MagneticHeroAction>
                <a
                  href={STUDENT_PORTAL_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[40px] items-center gap-2 px-4 py-2.5 rounded-full bg-[#06281E] hover:bg-[#059669] text-white text-xs font-medium transition-colors"
                >
                  Open Student Portal <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </MagneticHeroAction>
              <HoldToResetButton onConfirm={handleReset} />
            </>
          }
        />

        {/* Oversized Editorial Metric Blocks (Stitch 01..04 Format) */}
        <motion.div
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.28, ease: EASE_STANDARD }}
          className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
        >
          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">01 / Bridges</span>
              <Link2 className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#06281E] tabular-nums">
              +{FACULTY_MAPPINGS.length}
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Aligned Math ↔ ML Bridges
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">02 / Live Pulses</span>
              <Activity className="w-4 h-4 text-amber-600" strokeWidth={1.75} />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#06281E] tabular-nums">
              {signals.length}
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Synced from &ldquo;I&apos;m Lost Here&rdquo; clicks
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">03 / Lecture</span>
              <CheckCircle2 className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#06281E] tabular-nums">
              {addressedKeys.length} / {confusionClusters.length}
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Addressed in Lecture
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] hover:border-emerald-300 rounded-xl p-5 card-stitch">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#64748B]">04 / Research</span>
              <BarChart3 className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
            </div>
            <div className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#047857] tabular-nums">
              81.5%
            </div>
            <div className="mt-1 text-[11px] text-[#475569]">
              Masking Score Gap research stat
            </div>
          </div>
        </motion.div>

        {/* Live Class Confusion Heatmap (#34 Stagger Cards, #21 Pulse, #27 Fitts's Law) */}
        <motion.section
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.3, delay: reduced ? 0 : 0.04, ease: EASE_STANDARD }}
          className="space-y-4"
        >
          <div className="flex flex-wrap items-end justify-between gap-2 px-1">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#047857] font-semibold">
                <Flame className="w-3.5 h-3.5 text-amber-600" strokeWidth={1.75} />
                Real-Time Telemetry
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-[#06281E] mt-0.5">
                Live Class Confusion Heatmap
              </h2>
            </div>
            <span className="text-xs text-[#475569] tabular-nums">
              Synced from Student &ldquo;I&apos;m Lost Here&rdquo; clicks • {confusionClusters.length} active clusters
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {confusionClusters.map((cluster, idx) => {
              const topic = getTopicById(cluster.topicId);
              const pct = Math.round((cluster.count / maxSignals) * 100);
              const isAddressed = addressedKeys.includes(cluster.key);

              return (
                <motion.article
                  key={cluster.key}
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.22,
                    delay: reduced ? 0 : Math.min(idx * 0.03, 0.18),
                    ease: EASE_STANDARD,
                  }}
                  className={`rounded-xl border p-5 flex flex-col justify-between space-y-4 card-stitch ${
                    isAddressed
                      ? 'border-emerald-300 bg-emerald-50/40'
                      : 'border-[#E2E8F0] bg-white hover:border-emerald-300'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] block">
                          RANK #{String(idx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="text-base font-semibold text-[#06281E] truncate mt-0.5">
                          {topic.shortTitle}
                        </h3>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#784b00] bg-[#ffddb8] px-2.5 py-0.5 rounded-full tabular-nums whitespace-nowrap shrink-0">
                        <Flag className="w-3 h-3" />
                        {cluster.count} {cluster.count === 1 ? 'flag' : 'flags'}
                      </span>
                    </div>

                    <div className="bg-[#F4FAF7] border border-[#E2E8F0] rounded-lg px-3 py-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#64748B] block mb-0.5">
                        Flagged Step
                      </span>
                      <code className="text-xs font-mono font-medium text-[#06281E] block truncate">
                        {cluster.symbol}
                      </code>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[11px] text-[#475569]">
                        <span>Confusion Density</span>
                        <span className="font-mono font-semibold tabular-nums">{pct}%</span>
                      </div>
                      <div className="h-2 w-full bg-[#F4FAF7] border border-[#E2E8F0] rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isAddressed ? 'bg-[#059669]' : 'bg-amber-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2E8F0]">
                    <motion.button
                      type="button"
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      aria-pressed={isAddressed}
                      onClick={() => toggleAddressed(cluster.key)}
                      className={`inline-flex min-h-[34px] items-center gap-1.5 px-3 py-1.5 rounded-full border text-[11px] font-medium transition-colors ${
                        isAddressed
                          ? 'bg-[#059669] border-[#059669] text-white'
                          : 'bg-[#ECFDF5] border-emerald-200 text-[#047857] hover:bg-emerald-100'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                      {isAddressed ? 'Addressed ✓' : 'Mark Addressed'}
                    </motion.button>

                    <a
                      href={STUDENT_PORTAL_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[34px] items-center gap-1 px-2 text-[11px] font-medium text-[#06281E] hover:text-[#059669]"
                    >
                      Studio <ArrowRight className="w-3 h-3" />
                    </a>
                  </div>
                </motion.article>
              );
            })}
          </div>
        </motion.section>

        {/* Click-to-Expand Faculty Cross-Subject Starter Kit Accordion (fixes Audit Bugs #8, #9) */}
        <motion.section
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.3, delay: reduced ? 0 : 0.06, ease: EASE_STANDARD }}
          className="bg-white border border-[#E2E8F0] rounded-xl overflow-hidden"
        >
          <div className="p-4 border-b border-[#E2E8F0] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-[#059669]" strokeWidth={1.75} />
              <div>
                <h2 className="text-sm font-semibold text-[#0F172A]">
                  Teacher Cross-Subject Starter Kit (Click to Expand)
                </h2>
                <p className="text-[11px] text-[#64748B]">
                  Shared terminology dictionary linking 1st-year engineering math symbols to 3rd-year AI/ML examples.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* #19 Search Expand on focus */}
              <div className="relative w-full transition-[width] duration-200 ease-out sm:w-[190px] sm:focus-within:w-[260px]">
                <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" strokeWidth={1.75} />
                <input
                  type="text"
                  aria-label="Search notation or term"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search notation or term..."
                  className="w-full min-h-[36px] pl-8 pr-3 py-1.5 text-xs bg-[#F4FAF7] border border-[#E2E8F0] rounded-lg text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#059669]"
                />
              </div>

              {/* #15 Critically-damped Tab Pill Glide + flex-wrap mobile reflow */}
              <div className="flex flex-wrap items-center gap-1 bg-[#F4FAF7] border border-[#E2E8F0] rounded-lg p-0.5 text-[11px]">
                {(['All', 'Calculus', 'Linear Algebra', 'Probability'] as const).map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setCategory(cat)}
                      className={`relative min-h-[32px] px-2.5 py-1 rounded-md font-medium transition-colors ${
                        active ? 'text-[#0F172A]' : 'text-[#64748B] hover:text-[#0F172A]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="faculty-cat-pill"
                          transition={{ duration: 0.22, ease: EASE_STANDARD }}
                          className="absolute inset-0 bg-white border border-[#E2E8F0] rounded-md"
                        />
                      )}
                      <span className="relative z-10">{cat}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Accessible Click-to-Toggle Editorial Accordion Rows */}
          <div className="divide-y divide-[#E2E8F0]">
            {filteredRows.map((row, rowIdx) => {
              const isOpen = expandedRowId === row.id;
              const topic = getTopicById(row.topicId);

              return (
                <motion.div
                  layout
                  key={row.id}
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.2,
                    delay: reduced ? 0 : Math.min(rowIdx * 0.028, 0.18),
                    ease: EASE_STANDARD,
                  }}
                  className={`group transition-colors ${
                    isOpen ? 'bg-[#F4FAF7]' : 'bg-white hover:bg-[#F4FAF7]/70'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setExpandedRowId((curr) => (curr === row.id ? null : row.id))}
                    className="w-full px-5 py-4 flex flex-wrap items-center justify-between gap-4 text-left"
                  >
                    <div className="flex items-start gap-4 flex-1 min-w-0">
                      <span
                        aria-hidden="true"
                        className="font-mono text-xs text-[#64748B] tabular-nums pt-0.5 shrink-0"
                      >
                        {String(rowIdx + 1).padStart(2, '0')}
                      </span>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 flex-1 min-w-0 items-center">
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-[#475569]">
                              {row.category}
                            </span>
                            <span className="text-xs sm:text-sm font-medium text-[#06281E] truncate">
                              1st-Year: {row.sem1Term}
                            </span>
                          </div>
                          <div className="text-xs text-[#475569] overflow-x-auto py-0.5">
                            <MathText latex={row.sem1Latex} />
                          </div>
                        </div>

                        <div className="min-w-0 space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-[#047857]">→ AI/ML</span>
                            <span className="text-xs sm:text-sm font-semibold text-[#047857] truncate">
                              3rd-Year ML: {row.mlTerm}
                            </span>
                          </div>
                          <div className="text-xs text-[#06281E] overflow-x-auto py-0.5">
                            <MathText latex={row.mlLatex} />
                          </div>
                        </div>
                      </div>
                    </div>

                    <span
                      aria-hidden="true"
                      className={`w-8 h-8 rounded-full border flex items-center justify-center shrink-0 transition-all duration-200 ${
                        isOpen
                          ? 'bg-[#06281E] border-[#06281E] text-white rotate-180'
                          : 'bg-white border-[#E2E8F0] text-[#64748B] group-hover:border-[#06281E] group-hover:text-[#06281E]'
                      }`}
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={reduced ? { opacity: 0 } : { opacity: 0, height: 0, clipPath: 'inset(0% 0% 100% 0%)' }}
                        animate={reduced ? { opacity: 1 } : { opacity: 1, height: 'auto', clipPath: 'inset(0% 0% 0% 0%)' }}
                        exit={
                          reduced
                            ? { opacity: 0 }
                            : {
                                opacity: 0,
                                height: 0,
                                clipPath: 'inset(0% 0% 100% 0%)',
                                transition: { duration: 0.14, ease: EASE_EXIT },
                              }
                        }
                        transition={{ duration: 0.22, ease: EASE_STANDARD }}
                        className="overflow-hidden px-5 pb-4"
                      >
                        <div className="pt-3 border-t border-[#E2E8F0] grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                          <div className="lg:col-span-6 space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-[#475569]">
                              <BookOpen className="w-3 h-3 text-[#059669]" strokeWidth={1.75} />
                              Plain-English Bridge
                            </div>
                            <p className="text-xs text-[#06281E] leading-relaxed">
                              {row.plainBridge}
                            </p>
                          </div>

                          <div className="lg:col-span-6 space-y-2 bg-white border border-[#E2E8F0] rounded-xl p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#047857]">
                                <Sparkles className="w-3 h-3" strokeWidth={1.75} />
                                Classroom Board Example • {topic.shortTitle}
                              </span>
                              <motion.button
                                type="button"
                                whileTap={reduced ? undefined : { scale: 0.96 }}
                                onClick={() =>
                                  void handleCopy(
                                    row.id,
                                    `${row.sem1Term} -> ${row.mlTerm}\nExample: ${row.classroomExample}`
                                  )
                                }
                                className="inline-flex min-h-[34px] items-center gap-1.5 px-3 py-1 rounded-full border border-[#E2E8F0] bg-[#F4FAF7] hover:border-emerald-300 text-[11px] font-medium text-[#06281E]"
                              >
                                <AnimatePresence mode="wait" initial={false}>
                                  <motion.span
                                    key={copiedId === row.id ? 'copied' : 'copy'}
                                    initial={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(2px)' }}
                                    animate={{ opacity: 1, filter: 'blur(0px)' }}
                                    exit={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(2px)' }}
                                    transition={{ duration: 0.14 }}
                                    className="inline-flex items-center gap-1"
                                  >
                                    {copiedId === row.id ? (
                                      <>
                                        <Check className="w-3 h-3 text-[#047857]" />
                                        <span className="text-[#047857]">Copied ✓</span>
                                      </>
                                    ) : (
                                      <>
                                        <Copy className="w-3 h-3 text-[#64748B]" />
                                        <span>Copy Example</span>
                                      </>
                                    )}
                                  </motion.span>
                                </AnimatePresence>
                              </motion.button>
                            </div>
                            <p className="text-xs text-[#475569] leading-relaxed">
                              {row.classroomExample}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              );
            })}

            {/* #1 Empty State + #6 Typo Suggestions */}
            {filteredRows.length === 0 && (
              <div className="p-8 text-center space-y-3">
                <p className="text-sm font-semibold text-[#06281E]">
                  No matching terminology bridges found for &ldquo;{query.trim()}&rdquo;
                </p>
                {typoSuggestions.length > 0 && (
                  <div className="flex flex-wrap items-center justify-center gap-1.5">
                    <span className="text-xs text-[#64748B]">Did you mean:</span>
                    {typoSuggestions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setCategory('All');
                          setQuery(s.mlTerm);
                          setExpandedRowId(s.id);
                        }}
                        className="inline-flex min-h-[34px] items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-[#047857] hover:bg-emerald-100"
                      >
                        {s.sem1Term} → {s.mlTerm}
                      </button>
                    ))}
                  </div>
                )}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setCategory('All');
                    }}
                    className="inline-flex min-h-[38px] items-center rounded-full bg-[#06281E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#059669]"
                  >
                    Reset Search &amp; Filters
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.section>

        {/* Editorial Green Studio Footer */}
        <footer className="rounded-2xl bg-[#06281E] text-white px-6 py-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-mono uppercase tracking-[0.14em] text-emerald-300">
              MATH to ML 🔺️ • Faculty Alignment Studio
            </div>
            <div className="text-xs text-emerald-100/80">
              RV College of Engineering • Dept. of CSE (AI &amp; ML) • Dr. K. Viswavardhan Reddy &amp; Team
            </div>
          </div>
          <motion.button
            type="button"
            whileTap={reduced ? undefined : { scale: 0.97 }}
            onClick={() =>
              void handleCopy(
                'footer-url',
                typeof window !== 'undefined' ? window.location.href : 'http://localhost:3001'
              )
            }
            className="inline-flex min-h-[38px] items-center gap-1.5 px-4 py-2 rounded-full bg-[#059669] hover:bg-emerald-500 text-white text-xs font-medium transition-colors"
          >
            {copiedId === 'footer-url' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedId === 'footer-url' ? 'Link Copied ✓' : 'Copy Faculty URL'}
          </motion.button>
        </footer>
      </main>

      {/* Cmd+K Palette (#35 250ms, #36 Shorter Exit, #37 Scale 0.95, WCAG Dialog) */}
      <AnimatePresence>
        {paletteOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Faculty Command Palette"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.14, ease: EASE_EXIT } }}
            transition={{ duration: 0.2, ease: EASE_STANDARD }}
            className="fixed inset-0 z-50 flex min-h-dvh items-start justify-center pt-[12dvh] px-4 bg-slate-900/35 backdrop-blur-xs"
            onClick={() => {
              setPaletteOpen(false);
              setPaletteQuery('');
            }}
          >
            <motion.div
              style={{ transformOrigin: 'top center' }}
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={
                reduced
                  ? { opacity: 0 }
                  : { opacity: 0, scale: 0.96, transition: { duration: 0.14, ease: EASE_EXIT } }
              }
              transition={{ duration: 0.22, ease: EASE_STANDARD }}
              className="w-full max-w-xl rounded-xl bg-white border border-[#E2E8F0] overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <Command label="Faculty Command Palette" className="w-full">
                <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[#E2E8F0]">
                  <Search className="w-4 h-4 text-[#64748B] shrink-0" strokeWidth={1.75} />
                  <Command.Input
                    autoFocus
                    value={paletteQuery}
                    onValueChange={setPaletteQuery}
                    placeholder="Jump to Sem 1 -> ML terminology bridge or open Student Portal..."
                    className="w-full bg-transparent text-sm text-[#0F172A] placeholder:text-[#94A3B8]"
                  />
                  <button
                    type="button"
                    aria-label="Close Command Palette"
                    onClick={() => {
                      setPaletteOpen(false);
                      setPaletteQuery('');
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <Command.List className="max-h-[55dvh] overflow-y-auto p-2 space-y-1">
                  <Command.Empty className="py-6 text-center text-xs text-[#64748B] space-y-2">
                    <p>No matches found for &ldquo;{paletteQuery}&rdquo;.</p>
                    {suggestFacultyMatches(paletteQuery).length > 0 && (
                      <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                        {suggestFacultyMatches(paletteQuery).map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              setExpandedRowId(s.id);
                              setPaletteOpen(false);
                              setPaletteQuery('');
                            }}
                            className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-[#047857]"
                          >
                            Did you mean: {s.mlTerm}?
                          </button>
                        ))}
                      </div>
                    )}
                  </Command.Empty>
                  <Command.Item
                    onSelect={() => {
                      setPaletteOpen(false);
                      window.open(STUDENT_PORTAL_URL, '_blank', 'noopener,noreferrer');
                    }}
                    className="flex min-h-[38px] items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                  >
                    <span>Open Student Learning Portal (:3000) ↗</span>
                    <span className="text-[10px] text-[#64748B]">External</span>
                  </Command.Item>
                  {FACULTY_MAPPINGS.map((row) => (
                    <Command.Item
                      key={row.id}
                      value={`${row.sem1Term} ${row.mlTerm} ${row.category}`}
                      onSelect={() => {
                        setExpandedRowId(row.id);
                        setPaletteOpen(false);
                        setPaletteQuery('');
                      }}
                      className="flex min-h-[38px] items-center justify-between px-2.5 py-2 rounded-lg text-xs text-[#0F172A] cursor-pointer aria-selected:bg-emerald-50 aria-selected:text-[#059669]"
                    >
                      <span className="truncate">
                        {row.sem1Term} → <strong>{row.mlTerm}</strong>
                      </span>
                      <span className="text-[10px] text-[#64748B] ml-2">{row.category}</span>
                    </Command.Item>
                  ))}
                </Command.List>
              </Command>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function FacultyPortalApp() {
  return (
    <MotionConfig reducedMotion="user">
      <FacultyPortalContent />
    </MotionConfig>
  );
}
