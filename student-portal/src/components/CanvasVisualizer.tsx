'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { VizType } from '@/lib/types';

interface CanvasVisualizerProps {
  vizType: VizType;
}

const PCA_POINTS = Array.from({ length: 44 }, (_, i) => {
  const t = ((i - 22) / 22) * 2.4;
  const n = Math.sin(i * 9.7) * 0.42;
  const r = (32 * Math.PI) / 180;
  return {
    x: t * Math.cos(r) - n * Math.sin(r),
    y: t * Math.sin(r) + n * Math.cos(r),
  };
});

export function CanvasVisualizer({ vizType }: CanvasVisualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [lr, setLr] = useState(0.2);
  const [angle, setAngle] = useState(35);
  const [depth, setDepth] = useState(12);
  const [slope, setSlope] = useState(0.55);
  const [temp, setTemp] = useState(1.0);
  const [pcaAngle, setPcaAngle] = useState(32);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const w = rect.width;
    const h = rect.height;
    ctx.clearRect(0, 0, w, h);

    if (vizType === 'gd') {
      const cx = w / 2;
      const base = h - 28;
      const sx = w / 8;
      const sy = (h - 60) / 9;

      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = -3.2; x <= 3.2; x += 0.08) {
        const px = cx + x * sx;
        const py = base - x * x * sy;
        if (x === -3.2) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      let cw = -2.6;
      ctx.strokeStyle = lr > 1.0 ? '#DC2626' : '#2563EB';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const px = cx + cw * sx;
        const py = base - cw * cw * sy;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
        cw -= lr * 2 * cw;
        if (Math.abs(cw) > 4.2) break;
      }
      ctx.stroke();

      cw = -2.6;
      for (let i = 0; i < 12; i++) {
        const px = cx + cw * sx;
        const py = base - cw * cw * sy;
        ctx.fillStyle = i === 0 ? '#D97706' : lr > 1.0 ? '#DC2626' : '#2563EB';
        ctx.beginPath();
        ctx.arc(px, py, i === 0 ? 5 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        cw -= lr * 2 * cw;
        if (Math.abs(cw) > 4.2) break;
      }

      ctx.fillStyle = lr > 1.0 ? '#B91C1C' : '#059669';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(
        lr > 1.0 ? 'STATUS: Diverging (η > 1.0)' : 'STATUS: Converging to global min',
        16,
        20
      );
      return;
    }

    if (vizType === 'dot') {
      const rad = (angle * Math.PI) / 180;
      const ox = w * 0.42;
      const oy = h * 0.68;
      const len = Math.min(100, w * 0.25);

      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(32, oy);
      ctx.lineTo(w - 32, oy);
      ctx.stroke();

      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(ox + len, oy);
      ctx.stroke();
      ctx.fillStyle = '#B45309';
      ctx.font = '600 11px system-ui, sans-serif';
      ctx.fillText('a (unit)', ox + len + 8, oy + 4);

      const bx = ox + Math.cos(rad) * len;
      const by = oy - Math.sin(rad) * len;
      ctx.strokeStyle = '#2563EB';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(ox, oy);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = '#1D4ED8';
      ctx.fillText('b (unit)', bx + 6, by - 6);

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#059669';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx, oy);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#0F172A';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`a · b = cos(${angle}°) = ${Math.cos(rad).toFixed(3)}`, 16, 20);
      return;
    }

    if (vizType === 'activation' || vizType === 'backprop') {
      const pad = 34;
      const step = (w - pad * 2) / depth;
      const bw = Math.max(6, step - 8);
      for (let i = 0; i < depth; i++) {
        const val = Math.min(3.0, Math.pow(slope, i));
        const bh = Math.min(h - 60, (val / 1.4) * (h - 70));
        const x = pad + i * step;
        const y = h - 30 - bh;
        ctx.fillStyle = slope < 0.7 ? '#D97706' : slope > 1.05 ? '#DC2626' : '#059669';
        ctx.fillRect(x, y, bw, Math.max(3, bh));
      }
      ctx.fillStyle = '#0F172A';
      ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(
        `Layer 1 Gradient Signal = ${Math.pow(slope, depth - 1).toExponential(2)}`,
        pad,
        20
      );
      ctx.fillStyle = '#64748B';
      ctx.font = '10px system-ui, sans-serif';
      ctx.fillText('Output Layer (L)', pad, h - 10);
      ctx.fillText('Input Layer (1)', Math.max(pad + 90, w - pad - 80), h - 10);
      return;
    }

    if (vizType === 'softmax' || vizType === 'attention') {
      const labels =
        vizType === 'attention'
          ? ['animal', 'street', 'tired', 'because', 'it']
          : ['Cat', 'Dog', 'Fox', 'Wolf', 'Lynx'];
      const logits = [2.8, 1.3, 2.1, 0.7, 0.3];
      const exps = logits.map((z) => Math.exp(z / temp));
      const sum = exps.reduce((a, b) => a + b, 0);
      const pad = 28;
      const slot = (w - pad * 2) / labels.length;

      exps.forEach((e, i) => {
        const p = e / sum;
        const bh = p * (h - 76);
        const bw = Math.max(16, slot - 24);
        const x = pad + i * slot + 12;
        const y = h - 32 - bh;
        ctx.fillStyle = i === 0 ? '#2563EB' : '#059669';
        ctx.fillRect(x, y, bw, Math.max(3, bh));
        ctx.fillStyle = '#0F172A';
        ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(`${(p * 100).toFixed(1)}%`, x, y - 6);
        ctx.fillStyle = '#475569';
        ctx.font = '11px system-ui, sans-serif';
        ctx.fillText(labels[i] ?? '', x, h - 12);
      });
      return;
    }

    // PCA projection visualizer
    const rad = (pcaAngle * Math.PI) / 180;
    const ux = Math.cos(rad);
    const uy = Math.sin(rad);
    const cx = w / 2;
    const cy = h / 2;
    const sc = 42;

    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - ux * 165, cy + uy * 165);
    ctx.lineTo(cx + ux * 165, cy - uy * 165);
    ctx.stroke();

    let varSum = 0;
    for (const p of PCA_POINTS) {
      const proj = p.x * ux + p.y * uy;
      varSum += proj * proj;
      ctx.fillStyle = '#64748B';
      ctx.beginPath();
      ctx.arc(cx + p.x * sc, cy - p.y * sc, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#059669';
      ctx.beginPath();
      ctx.arc(cx + proj * ux * sc, cy - proj * uy * sc, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#0F172A';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`Projected Variance = ${(varSum / PCA_POINTS.length).toFixed(3)}`, 16, 20);
  }, [vizType, lr, angle, depth, slope, temp, pcaAngle]);

  useEffect(() => {
    draw();
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const obs = new ResizeObserver(() => draw());
    obs.observe(canvas);
    return () => obs.disconnect();
  }, [draw]);

  const caption =
    vizType === 'gd'
      ? 'Drag Learning Rate (η) to see convergence vs. oscillation on L(w) = w².'
      : vizType === 'dot'
        ? 'Rotate vector b to observe live dot product a · b, cos(θ), and projection shadow.'
        : vizType === 'activation' || vizType === 'backprop'
          ? 'Increase layer depth or lower activation slope to watch gradients vanish exponentially.'
          : vizType === 'softmax' || vizType === 'attention'
            ? 'Adjust Temperature (T) to see how Softmax sharpens or softens probabilities.'
            : 'Rotate the candidate projection line to maximize captured data variance (PCA).';

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">Live Interactive Visualizer</h3>
          <p className="text-xs text-slate-500 mt-0.5">{caption}</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs">
          {vizType === 'gd' && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              Learning rate η:{' '}
              <span className="font-mono text-blue-700">{lr.toFixed(2)}</span>
              <input
                type="range"
                min={0.05}
                max={1.08}
                step={0.03}
                value={lr}
                onChange={(e) => setLr(Number(e.target.value))}
                className="w-32 accent-blue-600"
              />
            </label>
          )}
          {vizType === 'dot' && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              Angle θ: <span className="font-mono text-blue-700">{angle}°</span>
              <input
                type="range"
                min={0}
                max={180}
                value={angle}
                onChange={(e) => setAngle(Number(e.target.value))}
                className="w-32 accent-blue-600"
              />
            </label>
          )}
          {(vizType === 'activation' || vizType === 'backprop') && (
            <>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                Depth: <span className="font-mono text-blue-700">{depth}</span>
                <input
                  type="range"
                  min={3}
                  max={24}
                  value={depth}
                  onChange={(e) => setDepth(Number(e.target.value))}
                  className="w-24 accent-blue-600"
                />
              </label>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                Slope f&apos;(z):{' '}
                <span className="font-mono text-blue-700">{slope.toFixed(2)}</span>
                <input
                  type="range"
                  min={0.2}
                  max={1.2}
                  step={0.05}
                  value={slope}
                  onChange={(e) => setSlope(Number(e.target.value))}
                  className="w-24 accent-blue-600"
                />
              </label>
            </>
          )}
          {(vizType === 'softmax' || vizType === 'attention') && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              Temp T: <span className="font-mono text-blue-700">{temp.toFixed(1)}</span>
              <input
                type="range"
                min={0.2}
                max={3.0}
                step={0.1}
                value={temp}
                onChange={(e) => setTemp(Number(e.target.value))}
                className="w-32 accent-blue-600"
              />
            </label>
          )}
          {vizType === 'pca' && (
            <label className="flex items-center gap-2 font-medium text-slate-700">
              Axis Angle: <span className="font-mono text-blue-700">{pcaAngle}°</span>
              <input
                type="range"
                min={0}
                max={180}
                value={pcaAngle}
                onChange={(e) => setPcaAngle(Number(e.target.value))}
                className="w-32 accent-blue-600"
              />
            </label>
          )}
        </div>
      </div>

      <div className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3">
        <canvas ref={canvasRef} className="w-full h-60 block" />
      </div>

      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 leading-relaxed">
        <strong className="text-slate-900">Example plotted: </strong>
        {vizType === 'gd'
          ? 'Quadratic loss curve L(w) = w² starting at w₀ = −2.6 (amber). Blue dots show downhill steps; η > 1.0 turns red and diverges.'
          : vizType === 'dot'
            ? 'Unit vectors a (amber, fixed) and b (blue, rotated by θ). Dashed green line shows the shadow projection of b onto a.'
            : vizType === 'activation' || vizType === 'backprop'
              ? 'Relative gradient magnitude from Output Layer (L) back to Input Layer (1) across depth d with activation slope f′(z).'
              : vizType === 'softmax' || vizType === 'attention'
                ? 'Softmax probability distribution over 5 logits [2.8, 1.3, 2.1, 0.7, 0.3] as temperature T scales sharpness.'
                : '44 synthetic 2D points (grey) tilted at 32° projected (green) onto the blue candidate principal axis.'}
      </div>
    </div>
  );
}
