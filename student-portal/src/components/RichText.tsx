'use client';

import React, { useMemo } from 'react';
import katex from 'katex';

export function MathTex({
  latex,
  display = false,
  className = '',
}: {
  latex: string;
  display?: boolean;
  className?: string;
}) {
  const html = useMemo(() => {
    try {
      return katex.renderToString(latex, {
        displayMode: display,
        output: 'html',
        throwOnError: false,
        strict: false,
      });
    } catch {
      return latex;
    }
  }, [latex, display]);

  if (display) {
    return (
      <div
        className={`my-2 overflow-x-auto py-1 text-center ${className}`}
        dangerouslySetInnerHTML={{ __html: html }}
      />
    );
  }

  return (
    <span
      className={`inline-block align-baseline ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

/**
 * Normalises \[ ... \] and \( ... \) into $$ ... $$ / $ ... $ when unambiguous,
 * and cleans stray literal <br> tags emitted inside markdown tables.
 */
function preprocessMathDelimiters(input: string): string {
  return input.replace(/<br\s*\/?>/gi, ' ');
}

function renderInlineSegments(text: string, keyPrefix: string): React.ReactNode[] {
  const tokens: React.ReactNode[] = [];
  const regex =
    /(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([\s\S]+?\\\)|\$[^$\n]+?\$|\*\*[^*\n]+?\*\*|\*(?!\s)[^*\n]+?(?<!\s)\*|`[^`\n]+?`)/g;
  let lastIndex = 0;
  let idx = 0;

  for (const match of text.matchAll(regex)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      tokens.push(text.slice(lastIndex, start));
    }
    const raw = match[0];
    if (raw.startsWith('$$') && raw.endsWith('$$')) {
      tokens.push(
        <MathTex key={`${keyPrefix}-dm-${idx++}`} latex={raw.slice(2, -2).trim()} display />
      );
    } else if (raw.startsWith('\\[') && raw.endsWith('\\]')) {
      tokens.push(
        <MathTex key={`${keyPrefix}-bm-${idx++}`} latex={raw.slice(2, -2).trim()} display />
      );
    } else if (raw.startsWith('\\(') && raw.endsWith('\\)')) {
      tokens.push(
        <MathTex key={`${keyPrefix}-pm-${idx++}`} latex={raw.slice(2, -2).trim()} />
      );
    } else if (raw.startsWith('$') && raw.endsWith('$')) {
      tokens.push(<MathTex key={`${keyPrefix}-im-${idx++}`} latex={raw.slice(1, -1)} />);
    } else if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={`${keyPrefix}-b-${idx++}`} className="font-semibold text-slate-900">
          {renderInlineSegments(raw.slice(2, -2), `${keyPrefix}-bi-${idx}`)}
        </strong>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*') && raw.length > 2) {
      tokens.push(
        <em key={`${keyPrefix}-em-${idx++}`} className="italic">
          {renderInlineSegments(raw.slice(1, -1), `${keyPrefix}-ei-${idx}`)}
        </em>
      );
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={`${keyPrefix}-c-${idx++}`}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.86em] text-indigo-700"
        >
          {raw.slice(1, -1)}
        </code>
      );
    }
    lastIndex = start + raw.length;
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex));
  }
  return tokens;
}

type Block =
  | { type: 'heading'; text: string }
  | { type: 'hr' }
  | { type: 'display'; latex: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; start: number; items: string[] }
  | { type: 'quote'; lines: string[] }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | { type: 'details'; summary: string; body: string }
  | { type: 'para'; text: string };

function isTableSeparator(line: string): boolean {
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(line.trim());
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  const cells: string[] = [];
  let cur = '';
  let inDollar = false;
  let inBacktick = false;
  let inParenMath = false;

  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i];
    const next = trimmed[i + 1];

    if (ch === '\\' && next === '|') {
      cur += '\\|';
      i++;
      continue;
    }
    if (ch === '\\' && next === '(') {
      inParenMath = true;
      cur += '\\(';
      i++;
      continue;
    }
    if (ch === '\\' && next === ')' && inParenMath) {
      inParenMath = false;
      cur += '\\)';
      i++;
      continue;
    }
    if (ch === '`' && !inDollar && !inParenMath) {
      inBacktick = !inBacktick;
    } else if (ch === '$' && trimmed[i - 1] !== '\\' && !inBacktick) {
      inDollar = !inDollar;
    } else if (ch === '|' && !inDollar && !inBacktick && !inParenMath) {
      cells.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  cells.push(cur.trim());
  return cells;
}

function parseBlocks(rawInput: string): Block[] {
  const text = preprocessMathDelimiters(rawInput);
  const lines = text.split(/\r?\n/);
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i++;
      continue;
    }

    // Collapsible <details> block (commonly emitted for Hints)
    if (/^<details(?:\s+[^>]*)?>/i.test(line)) {
      const inner: string[] = [];
      let summary = 'Show hint / details';
      const firstLineRest = line.replace(/^<details(?:\s+[^>]*)?>/i, '').trim();
      if (firstLineRest) {
        const inlineSum = firstLineRest.match(/^<summary>([\s\S]*?)<\/summary>([\s\S]*)$/i);
        if (inlineSum) {
          summary = inlineSum[1].trim() || summary;
          if (inlineSum[2].trim()) inner.push(inlineSum[2].trim());
        } else {
          inner.push(firstLineRest);
        }
      }
      i++;
      while (i < lines.length && !/<\/details>/i.test(lines[i])) {
        const cur = lines[i].trim();
        const sumMatch = cur.match(/^<summary>([\s\S]*?)<\/summary>([\s\S]*)$/i);
        if (sumMatch) {
          summary = sumMatch[1].trim() || summary;
          if (sumMatch[2].trim()) inner.push(sumMatch[2].trim());
        } else if (!/^<\/?summary>/i.test(cur)) {
          inner.push(lines[i]);
        }
        i++;
      }
      if (i < lines.length && /<\/details>/i.test(lines[i])) i++;
      blocks.push({ type: 'details', summary, body: inner.join('\n').trim() });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line)) {
      blocks.push({ type: 'hr' });
      i++;
      continue;
    }

    // Multi-line or single-line display math: \[ ... \] or $$ ... $$
    if (line.startsWith('\\[') || line.startsWith('$$')) {
      const open = line.startsWith('\\[') ? '\\[' : '$$';
      const close = open === '\\[' ? '\\]' : '$$';
      const restOfFirst = line.slice(open.length);

      if (restOfFirst.includes(close)) {
        const endIdx = restOfFirst.indexOf(close);
        const latex = restOfFirst.slice(0, endIdx).trim();
        if (latex) blocks.push({ type: 'display', latex });
        i++;
        continue;
      }

      const mathLines = [restOfFirst];
      i++;
      while (i < lines.length) {
        const cur = lines[i];
        if (cur.includes(close)) {
          mathLines.push(cur.slice(0, cur.indexOf(close)));
          i++;
          break;
        }
        mathLines.push(cur);
        i++;
      }
      const latex = mathLines.join('\n').trim();
      if (latex) blocks.push({ type: 'display', latex });
      continue;
    }

    // Markdown table
    if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        if (!cur || !cur.includes('|') || isTableSeparator(cur)) break;
        rows.push(splitTableRow(cur));
        i++;
      }
      blocks.push({ type: 'table', headers, rows });
      continue;
    }

    // Headings (#, ##, ###)
    if (/^#{1,4}\s+/.test(line)) {
      blocks.push({ type: 'heading', text: line.replace(/^#{1,4}\s+/, '') });
      i++;
      continue;
    }

    // Blockquotes (> ...)
    if (line.startsWith('>')) {
      const qLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        qLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'quote', lines: qLines });
      continue;
    }

    // Unordered list (- , * , • )
    if (/^[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list (1. , 2. )
    const olMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (olMatch) {
      const startNum = parseInt(olMatch[1], 10) || 1;
      const items: string[] = [];
      while (i < lines.length) {
        const m = lines[i].trim().match(/^\d+\.\s+(.*)$/);
        if (!m) break;
        items.push(m[1]);
        i++;
      }
      blocks.push({ type: 'ol', start: startNum, items });
      continue;
    }

    // Regular paragraph
    blocks.push({ type: 'para', text: line });
    i++;
  }

  return blocks;
}

export function InlineRichText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const nodes = useMemo(() => renderInlineSegments(text, 'inline'), [text]);
  return <span className={className}>{nodes}</span>;
}

export function RichText({
  text,
  className = '',
}: {
  text: string;
  className?: string;
}) {
  const blocks = useMemo(() => parseBlocks(text), [text]);

  return (
    <div className={`space-y-2.5 leading-relaxed ${className}`}>
      {blocks.map((block, bIdx) => {
        switch (block.type) {
          case 'hr':
            return <hr key={bIdx} className="my-3 border-slate-200" />;
          case 'heading':
            return (
              <h4 key={bIdx} className="pt-2 text-base font-bold tracking-tight text-slate-900">
                {renderInlineSegments(block.text, `h-${bIdx}`)}
              </h4>
            );
          case 'display':
            return <MathTex key={bIdx} latex={block.latex} display />;
          case 'ul':
            return (
              <ul key={bIdx} className="list-disc space-y-1.5 pl-5 text-slate-700">
                {block.items.map((li, lIdx) => (
                  <li key={lIdx}>{renderInlineSegments(li, `ul-${bIdx}-${lIdx}`)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol
                key={bIdx}
                start={block.start}
                className="list-decimal space-y-1.5 pl-5 text-slate-700"
              >
                {block.items.map((li, lIdx) => (
                  <li key={lIdx}>{renderInlineSegments(li, `ol-${bIdx}-${lIdx}`)}</li>
                ))}
              </ol>
            );
          case 'quote':
            return (
              <blockquote
                key={bIdx}
                className="space-y-1 rounded-r-xl border-l-4 border-blue-400 bg-blue-50/60 px-4 py-2.5 text-slate-800"
              >
                {block.lines.map((ql, qIdx) => (
                  <div key={qIdx}>{renderInlineSegments(ql, `qt-${bIdx}-${qIdx}`)}</div>
                ))}
              </blockquote>
            );
          case 'table':
            return (
              <div key={bIdx} className="mask-edges-x overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold text-slate-700">
                    <tr>
                      {block.headers.map((h, hIdx) => (
                        <th key={hIdx} className="border-b border-slate-200 px-3 py-2">
                          {renderInlineSegments(h, `th-${bIdx}-${hIdx}`)}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {block.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {block.headers.map((_, cIdx) => (
                          <td key={cIdx} className="px-3 py-2 align-top text-slate-700">
                            {renderInlineSegments(row[cIdx] ?? '', `td-${bIdx}-${rIdx}-${cIdx}`)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'details':
            return (
              <details
                key={bIdx}
                className="group rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-2.5 text-xs sm:text-sm"
              >
                <summary className="cursor-pointer font-semibold text-amber-950 select-none">
                  {renderInlineSegments(block.summary, `sum-${bIdx}`)}
                </summary>
                <div className="mt-2 border-t border-amber-200/70 pt-2 text-amber-950">
                  <RichText text={block.body} />
                </div>
              </details>
            );
          case 'para':
            return <p key={bIdx}>{renderInlineSegments(block.text, `p-${bIdx}`)}</p>;
        }
      })}
    </div>
  );
}
