'use client';

import React, { useEffect, useRef } from 'react';
import katex from 'katex';

interface KaTeXFormulaProps {
  latex: string;
  displayMode?: boolean;
  className?: string;
}

export function KaTeXFormula({
  latex,
  displayMode = true,
  className = '',
}: KaTeXFormulaProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      katex.render(latex, el, {
        displayMode,
        throwOnError: false,
        strict: false,
      });
    } catch {
      el.textContent = latex;
    }
  }, [latex, displayMode]);

  return (
    <div
      ref={containerRef}
      className={`katex-wrap max-w-full overflow-x-auto ${className}`}
      aria-label={latex}
    />
  );
}
