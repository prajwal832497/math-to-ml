'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import type { WidgetId } from '@/lib/types';

function Slider({
  label,
  value,
  min,
  max,
  step,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (n: number) => void;
  display?: string;
}) {
  const reduced = useReducedMotion();
  const [dragging, setDragging] = useState(false);
  const [tiltDeg, setTiltDeg] = useState(0);
  const lastSampleRef = useRef<{ val: number; time: number }>({ val: value, time: 0 });
  const settleTimerRef = useRef<number | null>(null);

  const pct = max > min ? Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100)) : 0;

  useEffect(() => {
    return () => {
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
    };
  }, []);

  function handleChange(nextVal: number) {
    if (!reduced) {
      const now = performance.now();
      const prev = lastSampleRef.current;
      const dt = Math.max(12, now - prev.time);
      const normDelta = max > min ? (nextVal - prev.val) / (max - min) : 0;
      const velocity = (normDelta / dt) * 1000; // fraction per second
      const clampedTilt = Math.max(-10, Math.min(10, velocity * 3.8));
      setTiltDeg(clampedTilt);
      lastSampleRef.current = { val: nextVal, time: now };
      if (settleTimerRef.current) window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = window.setTimeout(() => setTiltDeg(0), 110);
    }
    onChange(nextVal);
  }

  return (
    <label className="block space-y-1.5 text-xs">
      <div className="flex items-center justify-between font-medium text-slate-700">
        <span>{label}</span>
        <span className="font-mono text-slate-900 tabular-nums">{display ?? value}</span>
      </div>
      <div className="relative pt-1">
        {dragging && (
          <motion.span
            aria-hidden="true"
            animate={reduced ? { opacity: 1 } : { opacity: 1, rotate: tiltDeg }}
            transition={{ duration: 0.12, ease: [0.22, 1, 0.36, 1] }}
            style={{ left: `${pct}%`, transformOrigin: 'bottom center' }}
            className="pointer-events-none absolute -top-6 -translate-x-1/2 rounded-md bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white shadow-xs tabular-nums"
          >
            {display ?? value}
          </motion.span>
        )}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onPointerDown={() => {
            lastSampleRef.current = { val: value, time: performance.now() };
            setDragging(true);
          }}
          onPointerUp={() => {
            setDragging(false);
            setTiltDeg(0);
          }}
          onPointerCancel={() => {
            setDragging(false);
            setTiltDeg(0);
          }}
          onBlur={() => {
            setDragging(false);
            setTiltDeg(0);
          }}
          onChange={(e) => handleChange(parseFloat(e.target.value))}
          className="h-2.5 w-full cursor-pointer accent-blue-600"
        />
      </div>
    </label>
  );
}

/* ---------------- 1. Cosine / Dot Product ---------------- */
function CosineWidget() {
  const [angleA, setAngleA] = useState(20);
  const [lenA, setLenA] = useState(2.2);
  const [angleB, setAngleB] = useState(48);
  const [lenB, setLenB] = useState(2.0);

  const ax = lenA * Math.cos((angleA * Math.PI) / 180);
  const ay = lenA * Math.sin((angleA * Math.PI) / 180);
  const bx = lenB * Math.cos((angleB * Math.PI) / 180);
  const by = lenB * Math.sin((angleB * Math.PI) / 180);
  const dot = ax * bx + ay * by;
  const cos = dot / (lenA * lenB);

  const toX = (x: number) => (140 + x * 36).toFixed(2);
  const toY = (y: number) => (130 - y * 36).toFixed(2);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <svg viewBox="0 0 280 260" className="w-full rounded-xl border border-slate-200 bg-white">
        <line x1="140" y1="10" x2="140" y2="250" stroke="#E2E8F0" />
        <line x1="10" y1="130" x2="270" y2="130" stroke="#E2E8F0" />
        <circle cx="140" cy="130" r="72" fill="none" stroke="#F1F5F9" strokeDasharray="4 4" />
        <line x1="140" y1="130" x2={toX(ax)} y2={toY(ay)} stroke="#2563EB" strokeWidth="3" strokeLinecap="round" />
        <circle cx={toX(ax)} cy={toY(ay)} r="5" fill="#2563EB" />
        <text x={(140 + ax * 36 + 6).toFixed(2)} y={(130 - ay * 36 - 4).toFixed(2)} fontSize="11" fill="#1E40AF" fontWeight="600">
          a
        </text>
        <line x1="140" y1="130" x2={toX(bx)} y2={toY(by)} stroke="#059669" strokeWidth="3" strokeLinecap="round" />
        <circle cx={toX(bx)} cy={toY(by)} r="5" fill="#059669" />
        <text x={(140 + bx * 36 + 6).toFixed(2)} y={(130 - by * 36 - 4).toFixed(2)} fontSize="11" fill="#065F46" fontWeight="600">
          b
        </text>
      </svg>

      <div className="space-y-3">
        <Slider label="Vector a angle" value={angleA} min={0} max={360} step={5} onChange={setAngleA} display={`${angleA}°`} />
        <Slider label="Vector a length" value={lenA} min={0.5} max={3} step={0.1} onChange={setLenA} display={lenA.toFixed(1)} />
        <Slider label="Vector b angle" value={angleB} min={0} max={360} step={5} onChange={setAngleB} display={`${angleB}°`} />
        <Slider label="Vector b length" value={lenB} min={0.5} max={3} step={0.1} onChange={setLenB} display={lenB.toFixed(1)} />
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
          <div>
            <div className="text-slate-500">Dot product</div>
            <div className="font-mono text-base font-bold text-slate-900 tabular-nums">{dot.toFixed(2)}</div>
          </div>
          <div>
            <div className="text-slate-500">Cosine similarity</div>
            <div className="font-mono text-base font-bold text-blue-700 tabular-nums">{cos.toFixed(3)}</div>
          </div>
        </div>
        <p className="text-[11px] text-slate-500">
          Notice: change length without changing angle — dot product changes, cosine stays locked!
        </p>
      </div>
    </div>
  );
}

/* ---------------- 2. Gradient Descent ---------------- */
function GradientDescentWidget() {
  const [lr, setLr] = useState(0.22);
  const [w0, setW0] = useState(-1.2);
  const [steps, setSteps] = useState(8);

  // L(w) = 0.5 * (w - 3)^2 => grad = (w - 3)
  const path = useMemo(() => {
    const pts: { w: number; loss: number }[] = [];
    let w = w0;
    for (let i = 0; i <= steps; i++) {
      const clamped = Math.max(-25, Math.min(25, w));
      pts.push({ w: clamped, loss: 0.5 * (clamped - 3) ** 2 });
      w = w - lr * (w - 3);
    }
    return pts;
  }, [lr, w0, steps]);

  const toX = (w: number) => (140 + (w - 3) * 20).toFixed(2);
  const toY = (l: number) => (225 - Math.min(200, l * 10)).toFixed(2);

  const curveD = useMemo(() => {
    const segs: string[] = [];
    for (let w = -3; w <= 9; w += 0.25) {
      const l = 0.5 * (w - 3) ** 2;
      segs.push(`${w === -3 ? 'M' : 'L'} ${(140 + (w - 3) * 20).toFixed(1)} ${(225 - Math.min(200, l * 10)).toFixed(1)}`);
    }
    return segs.join(' ');
  }, []);

  const last = path[path.length - 1];
  const diverging = lr > 2.0;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <svg viewBox="0 0 280 250" className="w-full rounded-xl border border-slate-200 bg-white">
        <path d={curveD} fill="none" stroke="#CBD5E1" strokeWidth="2.5" />
        <circle cx={toX(3)} cy={toY(0)} r="4" fill="#10B981" />
        <text x={(140 - 18).toFixed(2)} y="242" fontSize="10" fill="#047857">
          min w=3
        </text>
        {path.slice(0, -1).map((p, i) => {
          const next = path[i + 1];
          return (
            <line
              key={i}
              x1={toX(p.w)}
              y1={toY(p.loss)}
              x2={toX(next.w)}
              y2={toY(next.loss)}
              stroke={diverging ? '#E11D48' : '#2563EB'}
              strokeWidth="2"
              strokeDasharray="3 2"
            />
          );
        })}
        {path.map((p, i) => (
          <circle
            key={i}
            cx={toX(p.w)}
            cy={toY(p.loss)}
            r={i === path.length - 1 ? 5 : 3}
            fill={diverging ? '#E11D48' : i === path.length - 1 ? '#1D4ED8' : '#60A5FA'}
          />
        ))}
      </svg>

      <div className="space-y-3">
        <Slider label="Learning rate (η)" value={lr} min={0.05} max={2.15} step={0.05} onChange={setLr} display={lr.toFixed(2)} />
        <Slider label="Starting weight w₀" value={w0} min={-2.5} max={8.0} step={0.2} onChange={setW0} display={w0.toFixed(1)} />
        <Slider label="Steps taken" value={steps} min={1} max={15} step={1} onChange={setSteps} />
        <div className="rounded-xl bg-slate-50 p-3 text-xs">
          <div className="flex justify-between">
            <span className="text-slate-500">Final w</span>
            <span className={`font-mono font-bold ${diverging ? 'text-rose-600' : 'text-slate-900'}`}>
              {last.w.toFixed(3)}
            </span>
          </div>
          <div className="mt-1 flex justify-between">
            <span className="text-slate-500">Status</span>
            <span className={`font-semibold ${diverging ? 'text-rose-600' : lr > 1.0 ? 'text-amber-600' : 'text-emerald-700'}`}>
              {diverging ? 'Diverging! Too big' : lr > 1.0 ? 'Overshooting back & forth' : 'Converging cleanly'}
            </span>
          </div>
        </div>
        <p className="text-[11px] text-slate-500">
          Try pushing learning rate η above 1.9 — each jump lands higher up the opposite slope!
        </p>
      </div>
    </div>
  );
}

/* ---------------- 3. Softmax & Temperature ---------------- */
function SoftmaxWidget() {
  const [z1, setZ1] = useState(2.2);
  const [z2, setZ2] = useState(1.0);
  const [z3, setZ3] = useState(0.2);
  const [temp, setTemp] = useState(1.0);

  const probs = useMemo(() => {
    const scaled = [z1 / temp, z2 / temp, z3 / temp];
    const m = Math.max(...scaled);
    const exps = scaled.map((x) => Math.exp(x - m));
    const sum = exps.reduce((a, b) => a + b, 0);
    return exps.map((e) => e / sum);
  }, [z1, z2, z3, temp]);

  const labels = ['Cat (z₁)', 'Dog (z₂)', 'Bird (z₃)'];
  const colors = ['bg-blue-600', 'bg-emerald-500', 'bg-amber-500'];

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col justify-center space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {probs.map((p, i) => (
          <div key={i} className="space-y-1">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>{labels[i]}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums">{(p * 100).toFixed(1)}%</span>
            </div>
            <div className="h-4 w-full overflow-hidden rounded-full bg-slate-100">
              <div className={`h-full transition-all ${colors[i]}`} style={{ width: `${p * 100}%` }} />
            </div>
          </div>
        ))}
        <p className="pt-1 text-[11px] text-slate-500">
          Sum = {(probs.reduce((a, b) => a + b, 0) * 100).toFixed(0)}%. Lower T sharpens; higher T flattens toward uniform.
        </p>
      </div>

      <div className="space-y-3">
        <Slider label="Temperature (T)" value={temp} min={0.15} max={5} step={0.05} onChange={setTemp} display={temp.toFixed(2)} />
        <Slider label="Logit z₁ (Cat)" value={z1} min={-3} max={5} step={0.1} onChange={setZ1} display={z1.toFixed(1)} />
        <Slider label="Logit z₂ (Dog)" value={z2} min={-3} max={5} step={0.1} onChange={setZ2} display={z2.toFixed(1)} />
        <Slider label="Logit z₃ (Bird)" value={z3} min={-3} max={5} step={0.1} onChange={setZ3} display={z3.toFixed(1)} />
      </div>
    </div>
  );
}

/* ---------------- 4. Normal (Gaussian) Distribution ---------------- */
function GaussianWidget() {
  const [mu, setMu] = useState(0);
  const [sigma, setSigma] = useState(1);
  const [probe, setProbe] = useState(1.2);

  const curveD = useMemo(() => {
    const segs: string[] = [];
    for (let x = -5; x <= 5; x += 0.15) {
      const val =
        Math.exp(-((x - mu) ** 2) / (2 * sigma ** 2)) / Math.sqrt(2 * Math.PI * sigma ** 2);
      const px = 140 + x * 25;
      const py = 205 - Math.min(185, val * 230);
      segs.push(`${x === -5 ? 'M' : 'L'} ${px.toFixed(1)} ${py.toFixed(1)}`);
    }
    return segs.join(' ');
  }, [mu, sigma]);

  const z = (probe - mu) / sigma;

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <svg viewBox="0 0 280 230" className="w-full rounded-xl border border-slate-200 bg-white">
        <line x1="15" y1="205" x2="265" y2="205" stroke="#CBD5E1" />
        <rect
          x={(140 + (mu - sigma) * 25).toFixed(2)}
          y="20"
          width={Math.max(2, 2 * sigma * 25).toFixed(2)}
          height="185"
          fill="#DBEAFE"
          opacity="0.6"
        />
        <path d={curveD} fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
        <line
          x1={(140 + probe * 25).toFixed(2)}
          y1="20"
          x2={(140 + probe * 25).toFixed(2)}
          y2="205"
          stroke="#059669"
          strokeWidth="2"
          strokeDasharray="4 3"
        />
        <text x={(140 + probe * 25 + 4).toFixed(2)} y="32" fontSize="10" fill="#065F46" fontWeight="600">
          z = {z.toFixed(2)}
        </text>
      </svg>

      <div className="space-y-3">
        <Slider label="Mean (μ)" value={mu} min={-2.5} max={2.5} step={0.1} onChange={setMu} display={mu.toFixed(1)} />
        <Slider label="Std dev (σ)" value={sigma} min={0.4} max={2.2} step={0.1} onChange={setSigma} display={sigma.toFixed(1)} />
        <Slider label="Sample point (x)" value={probe} min={-4} max={4} step={0.1} onChange={setProbe} display={probe.toFixed(1)} />
        <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
          Shaded band = <span className="font-semibold text-blue-700">±1σ (68% of data)</span>: [{(mu - sigma).toFixed(1)}, {(mu + sigma).toFixed(1)}].
        </div>
      </div>
    </div>
  );
}

/* ---------------- 5. Bayes Base-Rate Simulator ---------------- */
function BayesWidget() {
  const [prior, setPrior] = useState(0.05);
  const [sens, setSens] = useState(0.95);
  const [falsePos, setFalsePos] = useState(0.08);

  const truePos = prior * sens;
  const falseAlarm = (1 - prior) * falsePos;
  const posterior = truePos / Math.max(1e-9, truePos + falseAlarm);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
        <div>
          <div className="text-xs font-medium text-slate-500">Updated belief P(Cause | Evidence)</div>
          <div className="mt-1 font-mono text-3xl font-bold text-blue-700 tabular-nums">
            {(posterior * 100).toFixed(1)}%
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Out of 1,000 cases: <strong className="text-emerald-700">{(truePos * 1000).toFixed(0)}</strong> true hits vs{' '}
            <strong className="text-rose-600">{(falseAlarm * 1000).toFixed(0)}</strong> false alarms.
          </p>
        </div>

        <div className="mt-4 space-y-2">
          <div className="h-5 w-full overflow-hidden rounded-full bg-slate-100 flex">
            <div className="h-full bg-emerald-500 transition-all" style={{ width: `${posterior * 100}%` }} />
            <div className="h-full bg-rose-400 transition-all" style={{ width: `${(1 - posterior) * 100}%` }} />
          </div>
          <div className="flex justify-between text-[11px] text-slate-500">
            <span>Green: real hits</span>
            <span>Red: false positives</span>
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <Slider label="Prior P(Cause)" value={prior} min={0.01} max={0.6} step={0.01} onChange={setPrior} display={`${(prior * 100).toFixed(0)}%`} />
        <Slider label="Hit rate P(Evidence | Cause)" value={sens} min={0.5} max={0.99} step={0.01} onChange={setSens} display={`${(sens * 100).toFixed(0)}%`} />
        <Slider label="False alarm P(Evidence | Not)" value={falsePos} min={0.01} max={0.4} step={0.01} onChange={setFalsePos} display={`${(falsePos * 100).toFixed(0)}%`} />
      </div>
    </div>
  );
}

/* ---------------- 6. Vanishing Gradient (Chain Rule) ---------------- */
function VanishingGradientWidget() {
  const [layers, setLayers] = useState(10);
  const [activation, setActivation] = useState<'sigmoid' | 'tanh' | 'relu'>('sigmoid');
  const [wScale, setWScale] = useState(1.0);

  const localSlope = activation === 'sigmoid' ? 0.25 : activation === 'tanh' ? 0.65 : 1.0;
  const factor = localSlope * wScale;

  const bars = useMemo(
    () => Array.from({ length: layers }, (_, i) => Math.min(2.5, Math.pow(factor, i + 1))),
    [layers, factor]
  );

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex h-36 items-end gap-1.5 border-b border-slate-200 pb-2">
          {bars.map((val, idx) => (
            <div key={idx} className="flex flex-1 flex-col items-center justify-end h-full">
              <div
                className={`w-full rounded-t transition-all ${
                  val < 0.05 ? 'bg-rose-400' : val > 1.8 ? 'bg-amber-500' : 'bg-blue-600'
                }`}
                style={{ height: `${Math.max(4, Math.min(100, (val / 1.5) * 100))}%` }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
          <span>Layer {layers} (back)</span>
          <span className="font-mono font-semibold">
            Layer 1 strength: {bars[bars.length - 1].toExponential(1)}
          </span>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex gap-1.5">
          {(['sigmoid', 'tanh', 'relu'] as const).map((act) => (
            <button
              key={act}
              type="button"
              onClick={() => setActivation(act)}
              className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold uppercase transition ${
                activation === act
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {act}
            </button>
          ))}
        </div>
        <Slider label="Network depth (layers)" value={layers} min={2} max={16} step={1} onChange={setLayers} />
        <Slider label="Average weight scale" value={wScale} min={0.5} max={1.6} step={0.05} onChange={setWScale} display={wScale.toFixed(2)} />
        <p className="text-[11px] text-slate-500">
          Chain rule multiplies slopes layer after layer: sigmoid’s max slope 0.25 shrinks gradients near zero by layer 8.
        </p>
      </div>
    </div>
  );
}

/* ---------------- 7. PCA / Projection Direction ---------------- */
const PCA_RAW_PTS = [
  [-2.1, -1.3],
  [-1.4, -0.7],
  [-0.9, -0.9],
  [-0.3, -0.1],
  [0.4, 0.3],
  [1.0, 0.8],
  [1.6, 1.0],
  [2.0, 1.3],
] as const;

function PcaWidget() {
  const [angleDeg, setAngleDeg] = useState(32);

  const rad = (angleDeg * Math.PI) / 180;
  const ux = Math.cos(rad);
  const uy = Math.sin(rad);

  const stats = useMemo(() => {
    let totalVar = 0;
    let projVar = 0;
    const projections: { x: number; y: number; px: number; py: number }[] = [];
    for (const [x, y] of PCA_RAW_PTS) {
      totalVar += x * x + y * y;
      const t = x * ux + y * uy;
      projVar += t * t;
      projections.push({ x, y, px: t * ux, py: t * uy });
    }
    return { projections, kept: (projVar / totalVar) * 100 };
  }, [ux, uy]);

  const toX = (x: number) => (140 + x * 44).toFixed(2);
  const toY = (y: number) => (125 - y * 44).toFixed(2);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <svg viewBox="0 0 280 250" className="w-full rounded-xl border border-slate-200 bg-white">
        <line x1={toX(-ux * 3)} y1={toY(-uy * 3)} x2={toX(ux * 3)} y2={toY(uy * 3)} stroke="#2563EB" strokeWidth="2.5" />
        {stats.projections.map((p, i) => (
          <g key={i}>
            <line x1={toX(p.x)} y1={toY(p.y)} x2={toX(p.px)} y2={toY(p.py)} stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3 2" />
            <circle cx={toX(p.x)} cy={toY(p.y)} r="4" fill="#0F172A" />
            <circle cx={toX(p.px)} cy={toY(p.py)} r="3.5" fill="#2563EB" />
          </g>
        ))}
      </svg>

      <div className="space-y-3">
        <Slider label="Axis angle (rotate PC1)" value={angleDeg} min={0} max={180} step={2} onChange={setAngleDeg} display={`${angleDeg}°`} />
        <div className="rounded-xl bg-slate-50 p-3 text-xs">
          <div className="text-slate-500">Variance captured along this line</div>
          <div className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {stats.kept.toFixed(1)}%
          </div>
          <p className="mt-1 text-[11px] text-slate-600">
            Amber dashed lines = squared errors being lost. Rotate toward ~33° to maximise variance kept (PC1)!
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 8. Least Squares Fit ---------------- */
function LeastSquaresWidget() {
  const [outlierY, setOutlierY] = useState(4.1);
  const pts = useMemo(
    () => [
      [1, 1.2],
      [2, 2.0],
      [3, 2.9],
      [4, outlierY],
    ],
    [outlierY]
  );

  const fit = useMemo(() => {
    const n = pts.length;
    const sx = pts.reduce((a, p) => a + p[0], 0);
    const sy = pts.reduce((a, p) => a + p[1], 0);
    const sxx = pts.reduce((a, p) => a + p[0] * p[0], 0);
    const sxy = pts.reduce((a, p) => a + p[0] * p[1], 0);
    const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    const intercept = (sy - slope * sx) / n;
    const sse = pts.reduce((acc, [x, y]) => acc + (y - (intercept + slope * x)) ** 2, 0);
    return { slope, intercept, sse };
  }, [pts]);

  const toX = (x: number) => (30 + x * 50).toFixed(2);
  const toY = (y: number) => (210 - y * 28).toFixed(2);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <svg viewBox="0 0 280 240" className="w-full rounded-xl border border-slate-200 bg-white">
        <line x1="25" y1="210" x2="260" y2="210" stroke="#E2E8F0" />
        <line x1="30" y1="15" x2="30" y2="220" stroke="#E2E8F0" />
        <line
          x1={toX(0.5)}
          y1={toY(fit.intercept + fit.slope * 0.5)}
          x2={toX(4.5)}
          y2={toY(fit.intercept + fit.slope * 4.5)}
          stroke="#2563EB"
          strokeWidth="2.5"
        />
        {pts.map(([x, y], i) => {
          const yhat = fit.intercept + fit.slope * x;
          return (
            <g key={i}>
              <line x1={toX(x)} y1={toY(y)} x2={toX(x)} y2={toY(yhat)} stroke="#F59E0B" strokeWidth="2.5" />
              <circle cx={toX(x)} cy={toY(y)} r="5" fill={i === 3 ? '#E11D48' : '#0F172A'} />
            </g>
          );
        })}
      </svg>

      <div className="space-y-3">
        <Slider label="Drag 4th point (outlier) height" value={outlierY} min={0.5} max={6.8} step={0.1} onChange={setOutlierY} display={outlierY.toFixed(1)} />
        <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
          <div className="font-mono font-semibold text-slate-900">
            ŷ = {fit.intercept.toFixed(2)} + {fit.slope.toFixed(2)}x
          </div>
          <div className="text-slate-600">
            Total squared error: <strong className="font-mono">{fit.sse.toFixed(2)}</strong>
          </div>
        </div>
        <p className="text-[11px] text-slate-500">
          Drag the red outlier high: because least squares squares vertical misses, one outlier pulls the whole slope upward.
        </p>
      </div>
    </div>
  );
}

/* ---------------- 9. 2D Matrix Transform ---------------- */
function MatrixTransformWidget() {
  const [a, setA] = useState(1.4);
  const [b, setB] = useState(0.5);
  const [c, setC] = useState(0.0);
  const [d, setD] = useState(1.1);

  const det = a * d - b * c;
  const toX = (x: number) => (140 + x * 42).toFixed(2);
  const toY = (y: number) => (125 - y * 42).toFixed(2);

  const corners = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([x, y]) => [a * x + b * y, c * x + d * y]);

  const poly = corners.map(([x, y]) => `${toX(x)},${toY(y)}`).join(' ');

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <svg viewBox="0 0 280 250" className="w-full rounded-xl border border-slate-200 bg-white">
        <line x1="140" y1="10" x2="140" y2="240" stroke="#E2E8F0" />
        <line x1="10" y1="125" x2="270" y2="125" stroke="#E2E8F0" />
        <polygon points={poly} fill="#3B82F6" fillOpacity="0.18" stroke="#2563EB" strokeWidth="2" />
        <line x1="140" y1="125" x2={toX(a)} y2={toY(c)} stroke="#059669" strokeWidth="3" />
        <line x1="140" y1="125" x2={toX(b)} y2={toY(d)} stroke="#D97706" strokeWidth="3" />
      </svg>

      <div className="space-y-2.5">
        <div className="grid grid-cols-2 gap-2">
          <Slider label="a (row1 col1)" value={a} min={-2} max={2} step={0.1} onChange={setA} display={a.toFixed(1)} />
          <Slider label="b (row1 col2)" value={b} min={-2} max={2} step={0.1} onChange={setB} display={b.toFixed(1)} />
          <Slider label="c (row2 col1)" value={c} min={-2} max={2} step={0.1} onChange={setC} display={c.toFixed(1)} />
          <Slider label="d (row2 col2)" value={d} min={-2} max={2} step={0.1} onChange={setD} display={d.toFixed(1)} />
        </div>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => { setA(0.7); setB(-0.7); setC(0.7); setD(0.7); }}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium hover:bg-slate-50"
          >
            Rotate 45°
          </button>
          <button
            type="button"
            onClick={() => { setA(1); setB(1); setC(0.5); setD(0.5); }}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium hover:bg-slate-50"
          >
            Collapse (Rank 1)
          </button>
        </div>
        <div className="rounded-xl bg-slate-50 p-2.5 text-xs text-slate-700">
          Determinant (area scale): <strong className="font-mono">{det.toFixed(2)}</strong>{' '}
          {Math.abs(det) < 0.05 && <span className="font-semibold text-rose-600">— space collapsed (not invertible)!</span>}
        </div>
      </div>
    </div>
  );
}

export function WhatIfWidget({ id }: { id: WidgetId }) {
  switch (id) {
    case 'cosine':
      return <CosineWidget />;
    case 'gradient-descent':
      return <GradientDescentWidget />;
    case 'softmax':
      return <SoftmaxWidget />;
    case 'gaussian':
      return <GaussianWidget />;
    case 'bayes':
      return <BayesWidget />;
    case 'vanishing-gradient':
      return <VanishingGradientWidget />;
    case 'pca':
      return <PcaWidget />;
    case 'least-squares':
      return <LeastSquaresWidget />;
    case 'matrix-transform':
      return <MatrixTransformWidget />;
  }
}
