'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, EyeOff, Layers } from 'lucide-react';
import { KaTeXFormula } from '@/components/KaTeXFormula';
import type { Concept } from '@/lib/types';

const CHIP_STYLES = [
  {
    chip: 'border-amber-300 bg-amber-50 text-amber-900',
    chipActive: 'border-amber-600 bg-amber-600 text-white shadow-xs',
    lineBg: 'bg-amber-500/20 border-l-2 border-amber-400 text-amber-100',
    dot: 'bg-amber-500',
  },
  {
    chip: 'border-blue-300 bg-blue-50 text-blue-900',
    chipActive: 'border-blue-600 bg-blue-600 text-white shadow-xs',
    lineBg: 'bg-blue-500/20 border-l-2 border-blue-400 text-blue-100',
    dot: 'bg-blue-500',
  },
  {
    chip: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    chipActive: 'border-emerald-600 bg-emerald-600 text-white shadow-xs',
    lineBg: 'bg-emerald-500/20 border-l-2 border-emerald-400 text-emerald-100',
    dot: 'bg-emerald-500',
  },
] as const;

const LIBRARY_SHORTCUTS: Record<string, { call: string; hides: string }> = {
  matrices: {
    call: 'nn.Linear(128, 64)(X)',
    hides: 'Batched matrix-matrix product X @ W + b across all 32 samples in parallel.',
  },
  'chain-rule': {
    call: 'loss.backward()',
    hides: 'Multiplying local derivatives along every computational path from loss back to weights.',
  },
  jacobians: {
    call: 'torch.autograd.functional.jacobian(f, x)',
    hides: 'Vector-Jacobian Product (J_f^T · upstream_grad) without allocating the full matrix.',
  },
  eigenvalues: {
    call: 'np.linalg.eigh(Sigma)',
    hides: 'Solving det(A - λI) = 0 to find invariant stretch directions.',
  },
  gradient: {
    call: 'optimizer.step()',
    hides: 'Computing steepest uphill ∇f and stepping opposite (-η∇f) to descend.',
  },
  lagrange: {
    call: 'scipy.optimize.minimize(..., constraints=...)',
    hides: 'Balancing objective and constraint gradients (∇f = λ∇g) at the boundary.',
  },
  'dot-product': {
    call: 'F.cosine_similarity(a, b)',
    hides: 'Measuring geometric alignment a · b / (||a|| ||b||) = cos(θ).',
  },
  bayes: {
    call: 'GaussianNB().fit(X, y)',
    hides: 'Multiplying prior P(H) × likelihood P(D|H) and normalizing by evidence P(D).',
  },
  'random-vars': {
    call: 'nn.BatchNorm1d(features)(x)',
    hides: 'Standardizing (x - E[x]) / √(Var(x) + ε) to keep activations zero-mean, unit-variance.',
  },
  'grad-descent': {
    call: 'torch.optim.SGD(params, lr=0.2).step()',
    hides: 'Iterative downhill update w_{t+1} = w_t - η ∇L(w_t) across the loss surface.',
  },
  perceptron: {
    call: 'Perceptron().fit(X, y)',
    hides: 'Nudging hyperplane weights w += η(y_true - y_pred)x after each mistake.',
  },
  backprop: {
    call: 'loss.backward()',
    hides: 'Caching forward z & a, then routing δ^[l] = ((W^[l+1])^T δ^[l+1]) ⊙ f\'(z^[l]).',
  },
  activations: {
    call: 'nn.ReLU()(z) / torch.sigmoid(z)',
    hides: 'Controlling whether local slope f\'(z) stays 1.0 or shrinks ≤ 0.25 per layer.',
  },
  softmax: {
    call: 'nn.CrossEntropyLoss()(logits, targets)',
    hides: 'Max-shifted exp(z)/Σexp(z) paired with log-loss so ∂L/∂z collapses to p - y.',
  },
  cnn: {
    call: 'nn.Conv2d(3, 16, kernel_size=3)(img)',
    hides: 'Sliding one shared 3×3 kernel across space to compute local dot products.',
  },
  rnn: {
    call: 'nn.LSTM(input_size, hidden_size)(seq)',
    hides: 'Replacing repeated W_hh multiplication with a gated additive cell-state highway.',
  },
  pca: {
    call: 'PCA(n_components=2).fit_transform(X)',
    hides: 'Mean-centering X, forming Σ = (1/n)X_c^T X_c, and projecting onto top-k eigenvectors.',
  },
  svm: {
    call: 'SVC(kernel="rbf").fit(X, y)',
    hides: 'Minimizing ½||w||² via Lagrange dual α_i where inputs only appear as K(x_i, x_j).',
  },
  'self-attention': {
    call: 'nn.MultiheadAttention(d_model, n_heads)(Q, K, V)',
    hides: 'All-to-all scaled dot products (QK^T)/√d_k normalized by Softmax to weight V.',
  },
  'vae-diffusion': {
    call: 'DDPMScheduler().step(noise_pred, t, x_t)',
    hides: 'Reparameterizing z = μ + σ ⊙ ε and predicting Gaussian noise ε added at step t.',
  },
  'matrix-calc': {
    call: 'loss.backward()  # on nn.Linear',
    hides: 'Shape-matching dW = X.T @ dZ and summing bias gradients across the batch axis.',
  },
  svd: {
    call: 'TruncatedSVD(n_components=4).fit_transform(A)',
    hides: 'Factoring A = U Σ V^T and keeping top-r singular values for optimal rank-r compression.',
  },
  hessians: {
    call: 'torch.optim.LBFGS(params)',
    hides: 'Estimating second-order curvature H^{-1} to precondition steep vs. flat directions.',
  },
  'info-theory': {
    call: 'F.kl_div(q.log(), p, reduction="sum")',
    hides: 'Measuring extra surprise Σ p(x) log(p(x)/q(x)) between target and predicted distributions.',
  },
};

export function EquationCodeXRay({
  concept,
  hideFormalMathDefault = false,
}: {
  concept: Concept;
  hideFormalMathDefault?: boolean;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [showFormal, setShowFormal] = useState(!hideFormalMathDefault);
  const [copied, setCopied] = useState(false);

  const codeLines = useMemo(() => concept.code.split('\n'), [concept.code]);

  // Map each of the 3 core concepts to relevant non-empty code lines
  const highlightedLines = useMemo(() => {
    const nonEmpty = codeLines
      .map((line, i) => ({ line: line.trim(), i }))
      .filter((item) => item.line.length > 0 && !item.line.startsWith('import '));

    const total = nonEmpty.length;
    const count = Math.max(1, concept.coreConcepts.length);
    const start = Math.floor((activeIdx * total) / count);
    const end = Math.max(start + 1, Math.floor(((activeIdx + 1) * total) / count));
    return new Set(nonEmpty.slice(start, end).map((x) => x.i));
  }, [codeLines, activeIdx, concept.coreConcepts.length]);

  const activeConcept = concept.coreConcepts[activeIdx] ?? concept.coreConcepts[0];
  const activeStyle = CHIP_STYLES[activeIdx % CHIP_STYLES.length] ?? CHIP_STYLES[0];
  const shortcut = LIBRARY_SHORTCUTS[concept.id];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(concept.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-blue-600" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Math ↔ ML Application X-Ray
            </h3>
            <p className="text-xs text-slate-500">
              Click a mathematical building block to see which NumPy lines execute it in ML.
            </p>
          </div>
        </div>

        {hideFormalMathDefault && (
          <button
            type="button"
            onClick={() => setShowFormal((s) => !s)}
            className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 transition"
          >
            {showFormal ? 'Hide formal math' : 'Show formal derivation'}
          </button>
        )}
      </div>

      {/* What the Library Hides (Black-Box Unpacker) */}
      {shortcut && (
        <div className="p-3.5 rounded-lg bg-amber-50/70 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-start gap-2">
            <EyeOff className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900">
                What the Library Shortcut Hides
              </div>
              <p className="text-xs text-amber-950 mt-0.5">{shortcut.hides}</p>
            </div>
          </div>
          <code className="shrink-0 px-2.5 py-1.5 rounded-md bg-white border border-amber-300 font-mono text-[11px] font-semibold text-slate-900">
            {shortcut.call}
          </code>
        </div>
      )}

      {/* Interactive Math-to-ML Building Block Chips */}
      <div className="flex flex-wrap gap-2">
        {concept.coreConcepts.map((cc, idx) => {
          const style = CHIP_STYLES[idx % CHIP_STYLES.length] ?? CHIP_STYLES[0];
          const active = idx === activeIdx;
          return (
            <button
              key={cc.title}
              type="button"
              onClick={() => setActiveIdx(idx)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition ${
                active ? style.chipActive : style.chip
              }`}
            >
              <span
                className={`w-2 h-2 rounded-full ${active ? 'bg-white' : style.dot}`}
              />
              <span>{cc.title.replace(/^\d+\.\s*/, '')}</span>
            </button>
          );
        })}
      </div>

      {activeConcept && (
        <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 leading-relaxed">
          <span className="font-bold text-slate-900">
            {activeConcept.title.replace(/^\d+\.\s*/, '')}:{' '}
          </span>
          {activeConcept.desc}
        </div>
      )}

      <div className={`grid grid-cols-1 ${showFormal ? 'lg:grid-cols-2' : ''} gap-4`}>
        {showFormal && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Core Math Equation
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
                Math Root
              </span>
            </div>
            <div className="math-display">
              <KaTeXFormula latex={concept.mathLatex} />
            </div>

            <div className="pt-1 flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                ML / Deep Learning Form
              </span>
              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                AI Usage
              </span>
            </div>
            <div className="math-display border-emerald-200 bg-emerald-50/40">
              <KaTeXFormula latex={concept.mlLatex} />
            </div>
          </div>
        )}

        {/* Highlighted NumPy Code */}
        <div className="space-y-2">
          <div className="rounded-lg bg-[#0F172A] border border-slate-800 overflow-hidden">
            <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-slate-950/60">
              <span className="font-mono text-[11px] text-slate-400">
                python · numpy (highlighted for active block)
              </span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Copy Python code"
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                    <span className="text-emerald-300">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="py-3 font-mono text-[12px] leading-relaxed text-slate-300 overflow-x-auto">
              <code>
                {codeLines.map((line, i) => {
                  const isHi = highlightedLines.has(i);
                  return (
                    <div
                      key={i}
                      className={`px-4 py-0.5 whitespace-pre transition-colors ${
                        isHi ? activeStyle.lineBg : 'opacity-65'
                      }`}
                    >
                      {line || ' '}
                    </div>
                  );
                })}
              </code>
            </pre>
          </div>
          <p className="text-[11px] text-slate-500">
            <strong>ML Application Note:</strong> {concept.codeNotes}
          </p>
        </div>
      </div>
    </div>
  );
}
