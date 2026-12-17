'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Eye, ExternalLink, Loader2, Sparkles, X } from 'lucide-react';
import {
  CONCEPT_MAP,
  getPracticeForConcept,
  getQuizForConcept,
  getSymbolsForConcept,
  isSafeHttpsUrl,
  POWERS_MAP,
  requiresNumPyXRay,
  supports3DVisualizer,
} from '@/data/concepts';
import { usePortal } from '@/components/PortalProvider';
import { EquationCodeXRay } from '@/components/EquationCodeXRay';
import { CanvasVisualizer } from '@/components/CanvasVisualizer';
import { ThreeMathVisualizer } from '@/components/ThreeMathVisualizer';
import { KaTeXFormula } from '@/components/KaTeXFormula';
import { noteSchema } from '@/lib/validation';
import type { Concept, ExplanationMode, MasteryStatus, SelfLevel } from '@/lib/types';

function HoldToUnderstandButton({ onConfirm }: { onConfirm: () => void }) {
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);

  function startHold() {
    setHolding(true);
    startRef.current = performance.now();
    const tick = (now: number) => {
      const pct = Math.min(100, ((now - startRef.current) / 1500) * 100);
      setProgress(pct);
      if (pct >= 100) {
        setHolding(false);
        setProgress(0);
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }

  function cancelHold() {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setHolding(false);
    setProgress(0);
  }

  return (
    <button
      type="button"
      onPointerDown={startHold}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      className="relative overflow-hidden px-3 py-1.5 rounded-md border border-emerald-300 bg-white text-[11px] font-semibold text-emerald-800 select-none"
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 bg-emerald-200/70 transition-none"
        style={{ width: `${progress}%` }}
      />
      <span className="relative z-10">
        {holding ? 'Hold 1.5s…' : 'Hold 1.5s to Mark Understood'}
      </span>
    </button>
  );
}

function getCaliberProfile(level: SelfLevel, score: number) {
  const tier = score <= 1 ? 'low' : score <= 3 ? 'mid' : 'high';
  const profiles = {
    beginner: {
      low: { label: 'Tier 1/9 · Complete Beginner', hideFormal: true, mode: 'intuition' as ExplanationMode },
      mid: { label: 'Tier 2/9 · Early Beginner', hideFormal: true, mode: 'intuition' as ExplanationMode },
      high: { label: 'Tier 3/9 · Ready Beginner', hideFormal: false, mode: 'balanced' as ExplanationMode },
    },
    intermediate: {
      low: { label: 'Tier 4/9 · Intermediate with Gaps', hideFormal: false, mode: 'balanced' as ExplanationMode },
      mid: { label: 'Tier 5/9 · Steady Intermediate', hideFormal: false, mode: 'balanced' as ExplanationMode },
      high: { label: 'Tier 6/9 · Strong Intermediate', hideFormal: false, mode: 'balanced' as ExplanationMode },
    },
    expert: {
      low: { label: 'Tier 7/9 · Rusty Expert', hideFormal: false, mode: 'exam' as ExplanationMode },
      mid: { label: 'Tier 8/9 · Sharp Expert', hideFormal: false, mode: 'exam' as ExplanationMode },
      high: { label: 'Tier 9/9 · Mastery Tier', hideFormal: false, mode: 'exam' as ExplanationMode },
    },
  } as const;
  return profiles[level][tier];
}

export function BridgeWorkspace({ concept }: { concept: Concept }) {
  const {
    status,
    preferences,
    progress,
    mistakes,
    caliberAttempts,
    notes,
    updatePreferences,
    setConceptStatus,
    flagWeakPrerequisite,
    recordMistake,
    resolveMistake,
    saveCaliberAttempt,
    saveConceptNote,
    showToast,
  } = usePortal();

  const existingCaliber = caliberAttempts[concept.id];

  // Compact non-fullscreen Caliber modal only shown ONCE if never attempted (#25, #58)
  const [showCaliberModal, setShowCaliberModal] = useState<boolean>(() => !existingCaliber);
  const [selfLevel, setSelfLevel] = useState<SelfLevel | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});

  // Freely navigable 3-tab secondary bar (#63)
  const [activeTab, setActiveTab] = useState<1 | 2 | 3>(1);
  const [vizDimension, setVizDimension] = useState<'2d' | '3d'>(() =>
    supports3DVisualizer(concept) ? '3d' : '2d'
  );
  const [showNumPyOptional, setShowNumPyOptional] = useState<boolean>(() =>
    requiresNumPyXRay(concept)
  );
  const [activeSymbolIdx, setActiveSymbolIdx] = useState<number>(0);

  // 3-Hint Progressive Eye Practice (#34, #61)
  const [practiceInput, setPracticeInput] = useState('');
  const [hintsRevealed, setHintsRevealed] = useState<number>(0);
  const [doubtQuestion, setDoubtQuestion] = useState('');
  const [doubtAnswer, setDoubtAnswer] = useState<string | null>(null);
  const [doubtError, setDoubtError] = useState<string | null>(null);
  const [doubtBusy, setDoubtBusy] = useState(false);

  const existingNote = notes[concept.id]?.body ?? '';
  const [noteDraftOverride, setNoteDraftOverride] = useState<string | null>(null);
  const noteDraft = noteDraftOverride ?? existingNote;
  const [noteError, setNoteError] = useState<string | null>(null);
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    if (preferences.lastConceptId !== concept.id) {
      void updatePreferences({ lastConceptId: concept.id });
    }
  }, [concept.id, preferences.lastConceptId, updatePreferences]);

  const quiz = useMemo(() => getQuizForConcept(concept), [concept]);
  const symbols = useMemo(() => getSymbolsForConcept(concept), [concept]);
  const practice = useMemo(() => getPracticeForConcept(concept), [concept]);

  const answeredCount = Object.keys(quizAnswers).length;
  const allAnswered = answeredCount === quiz.length;
  const score = useMemo(() => {
    let s = 0;
    quiz.forEach((q, idx) => {
      if (quizAnswers[idx] === q.ans) s++;
    });
    return s;
  }, [quiz, quizAnswers]);

  // Mistakes relevant to this concept OR its math roots (recollected inline — #41, #42)
  const relevantMistakes = useMemo(
    () =>
      mistakes.filter(
        (m) =>
          m.conceptId === concept.id ||
          m.rootId === concept.id ||
          concept.prereqs.includes(m.rootId)
      ),
    [mistakes, concept.id, concept.prereqs]
  );

  async function handleAnswer(qi: number, oi: number) {
    if (quizAnswers[qi] !== undefined) return;
    const nextAnswers = { ...quizAnswers, [qi]: oi };
    setQuizAnswers(nextAnswers);

    const q = quiz[qi];
    if (q && oi !== q.ans) {
      recordMistake({
        conceptId: concept.id,
        rootId: q.rootId || concept.id,
        question: q.q,
        chosenOption: q.opts[oi] ?? '',
        correctOption: q.opts[q.ans] ?? '',
        thinkingError: q.explain,
        probableAssumption:
          q.probableAssumption ??
          'You may have relied on surface pattern-matching instead of tracing the underlying math rule.',
      });
      if (q.rootId) {
        await flagWeakPrerequisite(concept.id, q.rootId, '5-Q Caliber Check');
      }
    }

    if (Object.keys(nextAnswers).length === quiz.length && selfLevel) {
      const finalScore = quiz.reduce(
        (acc, item, idx) => acc + (nextAnswers[idx] === item.ans ? 1 : 0),
        0
      );
      const prof = getCaliberProfile(selfLevel, finalScore);
      saveCaliberAttempt({
        conceptId: concept.id,
        selfLevel,
        score: finalScore,
        total: quiz.length,
        tierLabel: prof.label,
        completedAt: new Date().toISOString(),
      });
      await updatePreferences({ mode: prof.mode });
    }
  }

  async function handleSkipCaliber() {
    saveCaliberAttempt({
      conceptId: concept.id,
      selfLevel: 'skipped',
      score: 0,
      total: quiz.length,
      tierLabel: 'Balanced / Average Depth (Skipped Check)',
      completedAt: new Date().toISOString(),
    });
    await updatePreferences({ mode: 'balanced' });
    setShowCaliberModal(false);
    showToast('Calibrated to Balanced / Average depth');
  }

  async function handleConfidence(val: MasteryStatus) {
    await setConceptStatus(concept.id, val);
    showToast('Confidence saved');
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setNoteError(null);
    const parsed = noteSchema.safeParse({ conceptId: concept.id, body: noteDraft });
    if (!parsed.success) {
      setNoteError(parsed.error.issues[0]?.message ?? 'Invalid note.');
      return;
    }
    setSavingNote(true);
    await saveConceptNote(concept.id, parsed.data.body);
    setSavingNote(false);
    showToast(parsed.data.body.trim() ? 'Note saved' : 'Note cleared');
  }

  async function handleAskDoubt(e: React.FormEvent) {
    e.preventDefault();
    setDoubtError(null);
    setDoubtAnswer(null);
    if (doubtQuestion.trim().length < 3) {
      setDoubtError('Enter your question or approach (at least 3 characters).');
      return;
    }
    setDoubtBusy(true);
    try {
      const promptWithContext = practiceInput.trim()
        ? `Student's current attempt/approach: "${practiceInput.trim()}". Student's question: "${doubtQuestion.trim()}".`
        : doubtQuestion.trim();

      const res = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptId: concept.id,
          mode: preferences.mode,
          question: promptWithContext,
        }),
      });
      const payload = (await res.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
      };
      if (!res.ok || !payload.answer) {
        setDoubtError(payload.error ?? `AI endpoint returned HTTP ${res.status}.`);
        return;
      }
      setDoubtAnswer(payload.answer);
    } catch {
      setDoubtError('Network error while contacting AI tutor.');
    } finally {
      setDoubtBusy(false);
    }
  }

  const cf = progress[concept.id];
  const books = concept.resources.filter((r) => r.type === 'Book');
  const videos = concept.resources.filter((r) => r.type === 'Video');
  const downstreamUses = (POWERS_MAP[concept.id] ?? []).map((id) => CONCEPT_MAP[id]).filter(Boolean);
  const can3D = supports3DVisualizer(concept);
  const needsNumPy = requiresNumPyXRay(concept);

  return (
    <section className="view-fade space-y-5 pb-10">
      {/* Compact Non-Fullscreen 1-Time Caliber Check Modal (#25, #27, #58) */}
      {showCaliberModal && !existingCaliber && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Calibrate ${concept.title}`}
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl space-y-4 my-auto max-h-[88vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <span className="font-mono text-[10.5px] font-semibold text-blue-700">
                  {concept.domain} · One-Time Caliber Check
                </span>
                <h2 className="text-lg font-bold text-slate-900 mt-0.5">
                  How well do you know {concept.title}?
                </h2>
              </div>
              <button
                type="button"
                onClick={handleSkipCaliber}
                aria-label="Skip caliber check"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(
                [
                  ['beginner', 'Beginner', "I don't know it yet"],
                  ['intermediate', 'Intermediate', 'I know parts of it'],
                  ['expert', 'Expert', 'I want to refine edge cases'],
                ] as const
              ).map(([id, title, sub]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setSelfLevel(id);
                    setQuizAnswers({});
                  }}
                  className={`p-3 rounded-lg border text-left transition ${
                    selfLevel === id
                      ? 'border-2 border-blue-600 bg-blue-50/70'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-900">{title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{sub}</div>
                </button>
              ))}
            </div>

            {selfLevel && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-semibold text-blue-700">
                    5 Critical-Thinking Questions ({answeredCount}/{quiz.length})
                  </span>
                </div>
                {quiz.map((q, qi) => {
                  const chosen = quizAnswers[qi];
                  const isAnswered = chosen !== undefined;
                  const isCorrect = isAnswered && chosen === q.ans;
                  return (
                    <div key={qi} className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2">
                      <div className="text-xs font-semibold text-slate-900">
                        Q{qi + 1}. {q.q}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                        {q.opts.map((opt, oi) => {
                          let cls = 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700';
                          if (isAnswered) {
                            if (oi === q.ans) cls = 'border-emerald-500 bg-emerald-50 text-emerald-900 font-semibold';
                            else if (chosen === oi) cls = 'border-rose-400 bg-rose-50 text-rose-900';
                            else cls = 'border-slate-100 bg-white/60 text-slate-400';
                          }
                          return (
                            <button
                              key={oi}
                              type="button"
                              disabled={isAnswered}
                              onClick={() => handleAnswer(qi, oi)}
                              className={`p-2 rounded-lg border text-left text-[11px] transition ${cls}`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                      {isAnswered && (
                        <div
                          className={`p-2 rounded border text-[11px] ${
                            isCorrect
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                              : 'bg-amber-50 border-amber-200 text-amber-950'
                          }`}
                        >
                          <strong>{isCorrect ? 'Correct:' : 'Logged thinking error:'}</strong>{' '}
                          {q.explain}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleSkipCaliber}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Skip (Use Balanced Depth) →
              </button>
              {allAnswered && selfLevel && (
                <button
                  type="button"
                  onClick={() => setShowCaliberModal(false)}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
                >
                  Enter Workspace ({score}/{quiz.length}) →
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sticky Workspace Secondary Bar (No locking — #63) */}
      <div className="sticky top-16 z-30 bg-white/95 backdrop-blur border border-slate-200 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href={`/map?focus=${concept.id}`}
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition"
            >
              ← Back to Pathway
            </Link>
            <div className="text-xs sm:text-sm font-medium text-slate-500 flex items-center gap-1.5 flex-wrap">
              <span className="font-mono text-xs text-blue-700 font-semibold">
                {concept.domain}
              </span>
              <span>·</span>
              <h1 className="font-bold text-slate-900">{concept.title}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['refresh', 'Need a refresh', 'bg-amber-100 text-amber-900 border-amber-300'],
                ['getting_clear', 'Getting clear', 'bg-blue-100 text-blue-900 border-blue-300'],
                ['solid', 'Feels solid', 'bg-emerald-100 text-emerald-900 border-emerald-300'],
              ] as const
            ).map(([val, label, activeCls]) => (
              <button
                key={val}
                type="button"
                onClick={() => handleConfidence(val)}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold border transition ${
                  cf === val
                    ? activeCls
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-100">
          {(
            [
              { n: 1, title: '1. Concept + Visual', sub: 'Side-by-Side Intuition' },
              { n: 2, title: '2. Practice & NumPy', sub: '3-Hint Drill + AI Doubt' },
              { n: 3, title: '3. Next in ML & Resources', sub: 'Uses + References' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.n}
              type="button"
              onClick={() => setActiveTab(tab.n)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition text-left flex items-center justify-between ${
                activeTab === tab.n
                  ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
              }`}
            >
              <span>{tab.title}</span>
              <span className="text-[10px] font-mono opacity-80">{tab.sub}</span>
            </button>
          ))}
        </div>
      </div>

      {/* TAB 1: SIDE-BY-SIDE EXPLANATION + VISUAL + INLINE MISTAKE RECOLLECTION */}
      {activeTab === 1 && (
        <div className="space-y-5">
          {/* One-time Caliber Summary (no retake button — #58) */}
          {existingCaliber && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-800">
                Calibrated Profile: <span className="text-blue-700">{existingCaliber.tierLabel}</span>
              </span>
              <span className="font-mono text-[11px] text-slate-500">
                {existingCaliber.selfLevel === 'skipped'
                  ? 'Balanced default'
                  : `Score ${existingCaliber.score}/${existingCaliber.total}`}
              </span>
            </div>
          )}

          {/* Inline Mistake Recollection with 1.5s Hold-to-Mark-Understood (#41, #42, #57) */}
          {relevantMistakes.length > 0 && (
            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-3">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-900">
                  Recollecting Where It Went Wrong Earlier
                </span>
                <p className="text-xs text-amber-950 mt-0.5">
                  Review your earlier thinking error below while learning this concept.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {relevantMistakes.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-lg bg-white border border-amber-200 space-y-1.5">
                    <div className="text-xs font-bold text-slate-900">{m.question}</div>
                    <div className="text-[11px] text-rose-700">
                      <strong>You picked:</strong> {m.chosenOption}
                    </div>
                    <div className="text-[11px] text-slate-700">
                      <strong>Probable assumption:</strong> {m.probableAssumption}
                    </div>
                    <div className="text-[11px] text-emerald-800">
                      <strong>Why &amp; Fix:</strong> {m.thinkingError}
                    </div>
                    <div className="pt-1">
                      <HoldToUnderstandButton
                        onConfirm={() => {
                          resolveMistake(m.id);
                          showToast('Marked as understood');
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Side-by-Side: Left = What It Is + Worked Example + Symbol Glossary | Right = 2D/3D Visual (#33, #35, #40, #48) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-blue-700">
                    What It Is &amp; Why ML Needs It
                  </span>
                  <div className="inline-flex bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-[11px] font-semibold">
                    {(
                      [
                        ['intuition', 'Intuition'],
                        ['balanced', 'Balanced'],
                        ['exam', 'Derivation'],
                      ] as const
                    ).map(([m, label]) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updatePreferences({ mode: m })}
                        className={`px-2.5 py-1 rounded-md transition ${
                          preferences.mode === m ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed">
                  {concept.explanations[preferences.mode]}
                </p>

                <div className="math-display">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">
                    Core Math
                  </div>
                  <KaTeXFormula latex={concept.mathLatex} />
                </div>

                <div className="math-display border-emerald-200 bg-emerald-50/40">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                    ML Application Form
                  </div>
                  <KaTeXFormula latex={concept.mlLatex} />
                </div>
              </div>

              {/* Symbol-by-Symbol Layman Glossary (#40, #60) */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Symbol-by-Symbol Layman Glossary
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {symbols.map((sym, idx) => (
                    <button
                      key={sym.symbol}
                      type="button"
                      onClick={() => setActiveSymbolIdx(idx)}
                      className={`px-2.5 py-1 rounded-md border font-mono text-xs font-semibold transition ${
                        activeSymbolIdx === idx
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {sym.symbol}
                    </button>
                  ))}
                </div>
                {symbols[activeSymbolIdx] && (
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                    <strong className="text-slate-900">{symbols[activeSymbolIdx].name}:</strong>{' '}
                    {symbols[activeSymbolIdx].layman}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Live 2D / 3D Visual Side-by-Side (#33, #48, #59) */}
            <div className="lg:col-span-6 space-y-3">
              {can3D && (
                <div className="flex items-center justify-end gap-1.5">
                  <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setVizDimension('3d')}
                      className={`px-3 py-1 rounded-md transition ${
                        vizDimension === '3d' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      3D Interactive View
                    </button>
                    <button
                      type="button"
                      onClick={() => setVizDimension('2d')}
                      className={`px-3 py-1 rounded-md transition ${
                        vizDimension === '2d' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      2D Slice
                    </button>
                  </div>
                </div>
              )}

              {can3D && vizDimension === '3d' ? (
                <ThreeMathVisualizer vizType={concept.vizType} conceptTitle={concept.title} />
              ) : (
                <CanvasVisualizer vizType={concept.vizType} />
              )}

              {/* Worked Steps */}
              <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-2.5">
                <div className="text-xs font-bold text-slate-900">
                  Step-by-Step Breakdown
                </div>
                <div className="space-y-2">
                  {concept.coreConcepts.map((cc, i) => (
                    <div key={cc.title} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200/80 text-xs">
                      <span className="font-mono font-bold text-blue-700 mr-1.5">{i + 1}.</span>
                      <strong className="text-slate-900">{cc.title.replace(/^\d+\.\s*/, '')}:</strong>{' '}
                      <span className="text-slate-600">{cc.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 3-HINT EYE PRACTICE + AI DOUBT + OPTIONAL NUMPY X-RAY */}
      {activeTab === 2 && (
        <div className="space-y-5">
          {/* Guided Practice with 3 Progressive Eye Hints (#34, #61) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Guided Practice · 3 Progressive Hints
                </span>
                <h2 className="text-sm font-bold text-slate-900 mt-0.5">
                  Solve Before Revealing
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHintsRevealed((h) => (h < 3 ? h + 1 : 0))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 hover:bg-amber-100 text-xs font-semibold text-amber-900 transition"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>
                  {hintsRevealed === 0
                    ? 'Peek Hint 1 of 3'
                    : hintsRevealed < 3
                      ? `Reveal Hint ${hintsRevealed + 1} of 3`
                      : 'Hide Hints'}
                </span>
              </button>
            </div>

            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                <div className="p-2.5 rounded-md bg-white border border-slate-200">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">
                    Core Math Formula
                  </div>
                  <KaTeXFormula latex={concept.mathLatex} />
                </div>
                <div className="p-2.5 rounded-md bg-white border border-emerald-200">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                    ML Application Form
                  </div>
                  <KaTeXFormula latex={concept.mlLatex} />
                </div>
              </div>
              <p className="text-xs sm:text-sm text-slate-800">
                <strong>Question:</strong> Using the math formula and ML form above for{' '}
                <strong>{concept.title}</strong>, explain in your own words what changes in the
                ML output if you double the main parameter or misalign the input dimensions.
              </p>
            </div>

            {hintsRevealed > 0 && (
              <div className="space-y-2">
                {practice.hints.slice(0, hintsRevealed).map((hint, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg border text-xs leading-relaxed ${
                      idx === 2
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50/70 border-amber-200 text-amber-950'
                    }`}
                  >
                    {hint}
                  </div>
                ))}
              </div>
            )}

            <textarea
              rows={2}
              value={practiceInput}
              onChange={(e) => setPracticeInput(e.target.value)}
              placeholder="Write your reasoning or your own alternative method here..."
              className="w-full p-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />

            {/* Ask AI Doubt about this Solution (#34, #62, #49) */}
            <form onSubmit={handleAskDoubt} className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Ask AI About Your Solution or Approach</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {status.aiConfigured ? 'Server AI Ready' : 'GROQ_API_KEY missing on server'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={doubtQuestion}
                  onChange={(e) => setDoubtQuestion(e.target.value)}
                  placeholder="Ask why a step works, or test your own approach..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
                />
                <button
                  type="submit"
                  disabled={doubtBusy || !status.aiConfigured}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                >
                  {doubtBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Ask Tutor</span>
                </button>
              </div>
              {doubtError && (
                <p role="alert" className="text-xs font-medium text-rose-600">
                  {doubtError}
                </p>
              )}
              {doubtAnswer && (
                <div className="p-3.5 rounded-lg bg-blue-50/70 border border-blue-200 text-xs text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {doubtAnswer}
                </div>
              )}
            </form>
          </div>

          {/* NumPy X-Ray (shown by default only where required — #37, #63) */}
          {needsNumPy || showNumPyOptional ? (
            <EquationCodeXRay concept={concept} />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
              <div className="text-xs text-slate-600">
                This topic focuses on mathematical intuition rather than heavy NumPy syntax.
              </div>
              <button
                type="button"
                onClick={() => setShowNumPyOptional(true)}
                className="shrink-0 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700"
              >
                Show Optional NumPy Code
              </button>
            </div>
          )}

          {/* Personal Notes (#43) */}
          <form
            onSubmit={handleSaveNote}
            className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3"
          >
            <h3 className="text-sm font-bold text-slate-900">Personal Study Note</h3>
            <textarea
              rows={3}
              value={noteDraft}
              onChange={(e) => {
                setNoteDraftOverride(e.target.value);
                if (noteError) setNoteError(null);
              }}
              placeholder="Write your own summary or intuition..."
              className="w-full p-3 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
            {noteError && (
              <p role="alert" className="text-xs font-medium text-rose-600">
                {noteError}
              </p>
            )}
            <button
              type="submit"
              disabled={savingNote}
              className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
            >
              {savingNote ? 'Saving…' : 'Save Note'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 3: WHERE IT IS USED FURTHER IN ML (BRIEF PREVIEWS) + RESOURCES (#36, #64) */}
      {activeTab === 3 && (
        <div className="space-y-5">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Where {concept.title} Is Used Further in ML
            </h2>
            <p className="text-xs text-slate-500">
              Brief previews of downstream algorithms that rely on this concept directly or
              indirectly.
            </p>
            {downstreamUses.length === 0 ? (
              <p className="text-xs text-slate-600">
                Used directly in modern deep learning &amp; generative AI architectures ({concept.mlFormula}).
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {downstreamUses.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-lg bg-emerald-50/50 border border-emerald-200 space-y-1.5"
                  >
                    <div className="font-mono text-[10px] font-semibold text-emerald-800">
                      {u.domain}
                    </div>
                    <div className="text-xs font-bold text-slate-900">{u.title}</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">{u.summary}</p>
                    <div className="font-mono text-[10px] text-emerald-900 truncate">
                      {u.mlFormula}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                Textbook Chapters
              </h3>
              {books.length === 0 ? (
                <p className="text-xs text-slate-500">No specific chapter mapped.</p>
              ) : (
                books.map((b) =>
                  isSafeHttpsUrl(b.url) ? (
                    <a
                      key={b.ref}
                      href={b.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-3.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-900">{b.source}</div>
                        <ExternalLink className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      </div>
                      <div className="text-xs font-medium text-blue-700 mt-0.5">{b.ref}</div>
                      <p className="text-[11px] text-slate-600 mt-1">{b.focus}</p>
                    </a>
                  ) : null
                )
              )}
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-700">
                Targeted Video Walkthroughs
              </h3>
              {videos.length === 0 ? (
                <p className="text-xs text-slate-500">No specific video mapped.</p>
              ) : (
                videos.map((v) =>
                  isSafeHttpsUrl(v.url) ? (
                    <a
                      key={v.ref}
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-3.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-bold text-slate-900">{v.source}</div>
                        <ExternalLink className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      </div>
                      <div className="text-xs font-medium text-blue-700 mt-0.5">{v.ref}</div>
                      <p className="text-[11px] text-slate-600 mt-1">{v.focus}</p>
                    </a>
                  ) : null
                )
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
