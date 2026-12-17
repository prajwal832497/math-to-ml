'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Moon, RefreshCw, Sun, WifiOff } from 'lucide-react';

/** Shared Cystron Motion Curves (#35, #36, #41, #42 — crisp, zero bounce) */
export const EASE_STANDARD = [0.22, 1, 0.36, 1] as const;
export const EASE_EXIT = [0.4, 0, 1, 1] as const;

export const TRANSITION_ENTER = {
  duration: 0.24,
  ease: EASE_STANDARD,
} as const;

export const TRANSITION_EXIT = {
  duration: 0.14,
  ease: EASE_EXIT,
} as const;

export const TRANSITION_PILL = {
  duration: 0.22,
  ease: EASE_STANDARD,
} as const;

/* ---------------- #11 Dark Mode Toggle + #12 Squash & Stretch + #23 Blur Icon Cross-Fade ---------------- */

export function ThemeToggle({
  resolvedTheme,
  onToggle,
  className = '',
}: {
  resolvedTheme: 'light' | 'dark';
  onToggle: () => void;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={onToggle}
      className={`relative inline-flex h-9 w-[54px] shrink-0 items-center rounded-full border border-slate-200 bg-slate-100 p-1 transition-colors hover:border-blue-300 dark:border-white/15 dark:bg-[#17233B] ${className}`}
    >
      <span className="sr-only">Toggle color theme</span>
      <motion.span
        layout
        initial={false}
        animate={
          reduced
            ? { x: isDark ? 18 : 0 }
            : {
                x: isDark ? 18 : 0,
                scaleX: [1, 1.24, 1],
                scaleY: [1, 0.84, 1],
              }
        }
        transition={{ duration: 0.24, ease: EASE_STANDARD }}
        className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-slate-800 shadow-xs dark:bg-blue-500 dark:text-white"
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={isDark ? 'moon' : 'sun'}
            initial={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(3px)', scale: 0.85 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)', scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(3px)', scale: 0.85 }}
            transition={{ duration: 0.16, ease: EASE_STANDARD }}
            className="flex items-center justify-center"
          >
            {isDark ? (
              <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
            ) : (
              <Sun className="h-3.5 w-3.5 text-amber-500" strokeWidth={1.75} />
            )}
          </motion.span>
        </AnimatePresence>
      </motion.span>
    </button>
  );
}

/* ---------------- #23 Cross-Fade Icon with Blur ---------------- */

export function BlurIconSwap({
  iconKey,
  children,
  className = '',
}: {
  iconKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={iconKey}
          initial={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(2.5px)', scale: 0.9 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)', scale: 1 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, filter: 'blur(2.5px)', scale: 0.9 }}
          transition={{ duration: 0.16, ease: EASE_STANDARD }}
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---------------- #13 Hold to Confirm for Delete (Mouse, Touch & Keyboard Space/Enter) ---------------- */

export function HoldToConfirmButton({
  onConfirm,
  label,
  holdingLabel = 'Keep holding to confirm…',
  doneLabel = 'Cleared',
  durationMs = 1100,
  icon,
  className = '',
  disabled = false,
}: {
  onConfirm: () => void;
  label: string;
  holdingLabel?: string;
  doneLabel?: string;
  durationMs?: number;
  icon?: React.ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const [completed, setCompleted] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const confirmedRef = useRef(false);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    if (!confirmedRef.current) {
      setProgress(0);
    }
  }, []);

  const startHold = useCallback(() => {
    if (disabled) return;
    confirmedRef.current = false;
    setCompleted(false);
    setHolding(true);
    startRef.current = performance.now();

    const step = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / durationMs) * 100);
      setProgress(pct);
      if (pct >= 100) {
        confirmedRef.current = true;
        rafRef.current = null;
        setHolding(false);
        setCompleted(true);
        onConfirm();
        window.setTimeout(() => {
          setCompleted(false);
          setProgress(0);
        }, 1600);
        return;
      }
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
  }, [disabled, durationMs, onConfirm]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <button
      type="button"
      disabled={disabled}
      onPointerDown={(e) => {
        if (e.button === 0 || e.pointerType !== 'mouse') startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancelHold();
        }
      }}
      aria-label={`${label} (press and hold for 1 second to confirm)`}
      className={`relative inline-flex min-h-[36px] select-none items-center justify-center gap-1.5 overflow-hidden rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:border-rose-300 hover:bg-rose-50 disabled:opacity-50 ${className}`}
    >
      <span
        aria-hidden="true"
        className="bg-oklch-danger pointer-events-none absolute inset-y-0 left-0 opacity-25 transition-[width] duration-75"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {icon}
        <span>{completed ? doneLabel : holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
}

/* ---------------- #17 Button to Progress + #38 Anticipation ---------------- */

export function ProgressSubmitButton({
  loading,
  progressPct,
  idleLabel,
  loadingLabel,
  icon,
  loadingIcon,
  type = 'button',
  onClick,
  disabled = false,
  className = '',
}: {
  loading: boolean;
  progressPct?: number;
  idleLabel: string;
  loadingLabel: string;
  icon?: React.ReactNode;
  loadingIcon?: React.ReactNode;
  type?: 'button' | 'submit';
  onClick?: () => void;
  disabled?: boolean;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const [elapsedPct, setElapsedPct] = useState(14);

  useEffect(() => {
    if (!loading || progressPct !== undefined) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const sec = (now - start) / 1000;
      const eased = Math.min(92, 14 + (1 - Math.exp(-sec / 4.5)) * 78);
      setElapsedPct(Math.round(eased));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [loading, progressPct]);

  const pct = progressPct ?? (loading ? elapsedPct : 0);

  return (
    <motion.button
      type={type}
      disabled={disabled || loading}
      onClick={onClick}
      whileTap={reduced || disabled || loading ? undefined : { scale: 0.98 }}
      transition={{ duration: 0.12, ease: EASE_STANDARD }}
      aria-busy={loading}
      className={`relative inline-flex min-h-[38px] items-center justify-center gap-1.5 overflow-hidden rounded-xl px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 ${className}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 bg-white/20 transition-[width] duration-200 ease-out"
          style={{ width: `${pct}%` }}
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        <BlurIconSwap iconKey={loading ? 'loading' : 'idle'}>
          {loading ? loadingIcon : icon}
        </BlurIconSwap>
        <span>{loading ? `${loadingLabel}${pct > 0 ? ` (${pct}%)` : ''}` : idleLabel}</span>
      </span>
    </motion.button>
  );
}

/* ---------------- #15 Tab Pill Glide (Critically damped, zero bounce) ---------------- */

export function TabPill({
  layoutId,
  className = 'bg-white shadow-xs ring-1 ring-slate-200/80 dark:bg-[#1E2C49] dark:ring-white/10',
}: {
  layoutId: string;
  className?: string;
}) {
  return (
    <motion.span
      layoutId={layoutId}
      transition={TRANSITION_PILL}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 rounded-[inherit] ${className}`}
    />
  );
}

/* ---------------- #21 Pulse to Confirm ---------------- */

export function PulseButton({
  children,
  onClick,
  className = '',
  type = 'button',
  disabled,
  ariaLabel,
  ariaPressed,
  ariaExpanded,
  ariaCurrent,
  title,
}: {
  children: React.ReactNode;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  className?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  ariaLabel?: string;
  ariaPressed?: boolean;
  ariaExpanded?: boolean;
  ariaCurrent?: 'step' | 'page' | undefined;
  title?: string;
}) {
  const reduced = useReducedMotion();
  const [pulseCount, setPulseCount] = useState(0);

  return (
    <motion.button
      type={type}
      disabled={disabled}
      title={title}
      aria-label={ariaLabel}
      aria-pressed={ariaPressed}
      aria-expanded={ariaExpanded}
      aria-current={ariaCurrent}
      onClick={(e) => {
        if (!reduced) setPulseCount((c) => c + 1);
        onClick?.(e);
      }}
      animate={
        !reduced && pulseCount > 0
          ? { scale: [1, 1.045, 1] }
          : { scale: 1 }
      }
      transition={{ duration: 0.18, ease: EASE_STANDARD }}
      className={className}
    >
      {children}
    </motion.button>
  );
}

/* ---------------- #14 Magnetic Button (Web fine pointer ONLY, hero CTA only) ---------------- */

export function MagneticCta({
  children,
  className = '',
  strength = 4,
}: {
  children: React.ReactNode;
  className?: string;
  strength?: number;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({
      x: Math.max(-strength, Math.min(strength, relX * strength * 2)),
      y: Math.max(-strength, Math.min(strength, relY * strength * 2)),
    });
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      animate={reduced ? undefined : { x: offset.x, y: offset.y }}
      transition={{ duration: 0.18, ease: EASE_STANDARD }}
      className={`inline-block ${className}`}
    >
      {children}
    </motion.div>
  );
}

/* ---------------- #18 Origin-Aware Popover + #35 250ms + #36 Shorter Exit + #37 Scale 0.95 ---------------- */

export function OriginPopover({
  open,
  origin = 'top center',
  children,
  className = '',
}: {
  open: boolean;
  origin?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          style={{ transformOrigin: origin }}
          initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: -4 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: -2, transition: TRANSITION_EXIT }}
          transition={TRANSITION_ENTER}
          className={className}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- #37 Scale 0.95 Modal + #36 Shorter Exit + WCAG Dialog ---------------- */

export function AnimatedModal({
  open,
  onClose,
  ariaLabel,
  alignTop = false,
  origin = 'center center',
  maxWidthClass = 'max-w-xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  alignTop?: boolean;
  origin?: string;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={ariaLabel}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: TRANSITION_EXIT }}
          transition={{ duration: 0.2, ease: EASE_STANDARD }}
          onClick={onClose}
          className={`fixed inset-0 z-50 flex min-h-dvh justify-center bg-slate-900/45 p-4 backdrop-blur-xs print:hidden ${
            alignTop ? 'items-start pt-[12dvh]' : 'items-center'
          }`}
        >
          <motion.div
            style={{ transformOrigin: origin }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: alignTop ? -6 : 6 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: TRANSITION_EXIT }}
            transition={TRANSITION_ENTER}
            onClick={(e) => e.stopPropagation()}
            className={`w-full ${maxWidthClass} max-h-[84dvh] overflow-hidden rounded-2xl border border-alpha bg-white shadow-2xl dark:bg-[#1E2C49]`}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- #25 Reveal with Masks + #36 Shorter Exits ---------------- */

export function MaskReveal({
  open,
  children,
  className = '',
}: {
  open: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();

  return (
    <AnimatePresence initial={false}>
      {open && (
        <motion.div
          initial={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, height: 0, clipPath: 'inset(0% 0% 100% 0%)' }
          }
          animate={
            reduced
              ? { opacity: 1 }
              : { opacity: 1, height: 'auto', clipPath: 'inset(0% 0% 0% 0%)' }
          }
          exit={
            reduced
              ? { opacity: 0 }
              : { opacity: 0, height: 0, clipPath: 'inset(0% 0% 100% 0%)', transition: TRANSITION_EXIT }
          }
          transition={TRANSITION_ENTER}
          className={`overflow-hidden ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- #26 Stage the Focus + #34 Stagger List Rows + #39 Follow-Through ---------------- */

export function StageFocus({
  delay = 0,
  children,
  className = '',
}: {
  delay?: number;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: reduced ? 0 : delay, ease: EASE_STANDARD }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerRow({
  index,
  children,
  className = '',
}: {
  index: number;
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const cappedDelay = Math.min(index * 0.028, 0.22);
  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, delay: reduced ? 0 : cappedDelay, ease: EASE_STANDARD }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function FollowThroughBadge({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      initial={reduced ? false : { opacity: 0, y: 4, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, delay: reduced ? 0 : 0.05, ease: EASE_STANDARD }}
      className={className}
    >
      {children}
    </motion.span>
  );
}

/* ---------------- #24 Rubber Band Past the Edge (Drawers & Lists only, never canvases) ---------------- */

export function RubberBandScroll({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const reduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement>(null);
  const [pullY, setPullY] = useState(0);
  const resetTimer = useRef<number | null>(null);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (reduced || !containerRef.current) return;
    const el = containerRef.current;
    const atTop = el.scrollTop <= 0 && e.deltaY < 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0;
    if (!atTop && !atBottom) return;

    const delta = Math.max(-12, Math.min(12, -e.deltaY * 0.12));
    setPullY(delta);
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setPullY(0), 140);
  };

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      className={`overscroll-contain ${className}`}
    >
      <motion.div
        animate={reduced ? undefined : { y: pullY }}
        transition={{ duration: 0.22, ease: EASE_STANDARD }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ---------------- #2 Loading State (Skeletons) + #5 Slow Network Fallback + #16 Handoff ---------------- */

export function LessonSkeleton({
  title,
  stageLabel,
  progressPct,
  slowFallback,
}: {
  title: string;
  stageLabel: string;
  progressPct: number;
  slowFallback?: React.ReactNode;
}) {
  return (
    <motion.div
      key="lesson-skeleton"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: TRANSITION_EXIT }}
      transition={{ duration: 0.2 }}
      className="space-y-6"
      role="status"
      aria-live="polite"
    >
      <div className="rounded-3xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold text-slate-900">
            Preparing &ldquo;{title}&rdquo; — {stageLabel}
          </p>
          <span className="font-mono text-xs font-semibold text-blue-600 tabular-nums">
            {progressPct}%
          </span>
        </div>
        <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="bg-oklch-progress h-full rounded-full transition-[width] duration-300 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        {slowFallback && <div className="mt-4">{slowFallback}</div>}
      </div>

      {/* Layout-mirrored hook + grounding card skeleton */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="cystron-skeleton h-10 w-10 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-2.5">
            <div className="cystron-skeleton h-4 w-56 rounded-lg" />
            <div className="cystron-skeleton h-3.5 w-full rounded-lg" />
            <div className="cystron-skeleton h-3.5 w-5/6 rounded-lg" />
          </div>
        </div>
        <div className="cystron-skeleton h-14 w-full rounded-2xl" />
      </div>

      {/* Layout-mirrored Core Concepts skeleton */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3">
        <div className="cystron-skeleton h-5 w-64 rounded-lg" />
        <div className="cystron-skeleton h-20 w-full rounded-2xl" />
        <div className="cystron-skeleton h-16 w-full rounded-2xl" />
        <div className="cystron-skeleton h-16 w-full rounded-2xl" />
      </div>
    </motion.div>
  );
}

/* ---------------- #1 Empty State Card (Single Primary CTA) ---------------- */

export function EmptyStateCard({
  icon,
  title,
  description,
  action,
  className = '',
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center ${className}`}
    >
      <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 border border-slate-200">
        {icon}
      </div>
      <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">{description}</p>
      <div className="mt-4 flex justify-center">{action}</div>
    </div>
  );
}

/* ---------------- #3 Error State Card (Cause + User vs System + Direct Recovery) ---------------- */

export function classifyErrorKind(message: string): 'user' | 'system' {
  const lower = message.toLowerCase();
  if (
    lower.includes('api key') ||
    lower.includes('no_api_key') ||
    lower.includes('unauthorized') ||
    lower.includes('401') ||
    lower.includes('invalid') ||
    lower.includes('offline') ||
    lower.includes('character') ||
    lower.includes('email') ||
    lower.includes('password') ||
    lower.includes('permission')
  ) {
    return 'user';
  }
  return 'system';
}

export function ErrorStateCard({
  title,
  message,
  kind,
  onRetry,
  retryLabel = 'Try Again',
  secondaryAction,
  compact = false,
}: {
  title: string;
  message: string;
  kind?: 'user' | 'system';
  onRetry?: () => void;
  retryLabel?: string;
  secondaryAction?: React.ReactNode;
  compact?: boolean;
}) {
  const resolvedKind = kind ?? classifyErrorKind(message);
  return (
    <div
      role="alert"
      className={`rounded-2xl border border-rose-200 bg-rose-50/70 ${compact ? 'p-3.5' : 'p-5'}`}
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" strokeWidth={1.75} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-bold text-slate-900">{title}</p>
            <span className="rounded-full border border-rose-200 bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-rose-700">
              {resolvedKind === 'user' ? 'Action needed' : 'System / Network issue'}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-rose-900">{message}</p>
          {(onRetry || secondaryAction) && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>{retryLabel}</span>
                </button>
              )}
              {secondaryAction}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------- #10 Success State Notice (Reassure + Next Step) ---------------- */

export function SuccessNotice({
  message,
  nextAction,
  className = '',
}: {
  message: string;
  nextAction?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-950 ${className}`}
    >
      <span className="inline-flex items-center gap-1.5 font-semibold">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" strokeWidth={1.75} />
        <span>{message}</span>
      </span>
      {nextAction}
    </div>
  );
}

/* ---------------- #40 Arc Save Indicator (Subtle curved flight on notebook save) ---------------- */

export function ArcSaveIndicator({
  triggerKey,
  label = 'Saved to Notebook',
}: {
  triggerKey: number;
  label?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <AnimatePresence>
      {triggerKey > 0 && (
        <motion.span
          key={triggerKey}
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: -22, y: 10, scale: 0.9 }}
          animate={
            reduced
              ? { opacity: [0, 1, 1, 0] }
              : {
                  opacity: [0, 1, 1, 0],
                  x: [-22, -6, 0, 6],
                  y: [10, -8, 0, -4],
                  scale: [0.9, 1, 1, 0.96],
                }
          }
          transition={{ duration: 1.4, times: [0, 0.2, 0.78, 1], ease: EASE_STANDARD }}
          className="pointer-events-none inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800"
        >
          <CheckCircle2 className="h-3 w-3 text-emerald-600" />
          <span>{label}</span>
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/* ---------------- #4 Subtle Offline Indicator Badge ---------------- */

export function OfflinePill() {
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900"
      title="Offline mode — cached lessons, syllabus guides, and simulators remain interactive"
    >
      <WifiOff className="h-3 w-3 shrink-0 text-amber-600" strokeWidth={1.75} />
      <span>Offline · Cached mode</span>
    </span>
  );
}
