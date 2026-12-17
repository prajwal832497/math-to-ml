'use client';

import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

const PYTHON_KEYWORDS = new Set([
  'import',
  'from',
  'as',
  'def',
  'return',
  'for',
  'in',
  'range',
  'if',
  'else',
  'elif',
  'and',
  'or',
  'not',
  'print',
  'len',
]);

function highlightLine(line: string): React.ReactNode[] {
  const commentIdx = line.indexOf('#');
  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokens = codePart.split(/(\s+|[()[\]{}.,:+\-*/=@<>]+|"[^"]*"|'[^']*')/g);
  const nodes: React.ReactNode[] = tokens.map((tok, idx) => {
    if (!tok) return null;
    if (
      (tok.startsWith('"') && tok.endsWith('"')) ||
      (tok.startsWith("'") && tok.endsWith("'"))
    ) {
      return (
        <span key={idx} className="text-amber-300">
          {tok}
        </span>
      );
    }
    if (PYTHON_KEYWORDS.has(tok)) {
      return (
        <span key={idx} className="text-sky-300 font-semibold">
          {tok}
        </span>
      );
    }
    if (/^\d+(\.\d+)?(e[+-]?\d+)?$/i.test(tok)) {
      return (
        <span key={idx} className="text-emerald-300">
          {tok}
        </span>
      );
    }
    return <span key={idx}>{tok}</span>;
  });

  if (commentPart) {
    nodes.push(
      <span key="comment" className="text-slate-400 italic">
        {commentPart}
      </span>
    );
  }
  return nodes;
}

export function PythonCodeBlock({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  }

  const lines = code.split('\n');

  return (
    <div className="relative rounded-lg bg-[#0F172A] border border-slate-800 overflow-hidden">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800 bg-slate-950/60">
        <span className="font-mono text-[11px] text-slate-400">python · numpy</span>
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
      <pre className="p-4 font-mono text-[12.5px] leading-relaxed text-slate-200 overflow-x-auto">
        <code>
          {lines.map((line, i) => (
            <div key={i} className="whitespace-pre">
              {highlightLine(line)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
