'use client';

import React, { useState } from 'react';
import { BookMarked, Loader2, MessageSquare, Send, X } from 'lucide-react';
import { InlineRichText, MathTex, RichText } from '@/components/RichText';
import type { TranslatorRow } from '@/lib/types';

interface Props {
  isOpen: boolean;
  displayTitle: string;
  translator: TranslatorRow[];
  qaMessages: { role: 'user' | 'assistant'; content: string }[];
  qaInput: string;
  loadingQa: boolean;
  onToggleOpen: () => void;
  onChangeQaInput: (v: string) => void;
  onSendQa: (e: React.FormEvent) => void;
}

export function SymbolAndAiDrawer({
  isOpen,
  displayTitle,
  translator,
  qaMessages,
  qaInput,
  loadingQa,
  onToggleOpen,
  onChangeQaInput,
  onSendQa,
}: Props) {
  const [tab, setTab] = useState<'symbols' | 'ai'>('symbols');

  return (
    <div className="print:hidden">
      {/* Persistent floating quick-toggle pill when closed */}
      {!isOpen && (
        <div className="fixed bottom-5 right-5 z-30 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('symbols');
              onToggleOpen();
            }}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur hover:border-blue-400 hover:bg-blue-50"
          >
            <BookMarked className="h-4 w-4 text-blue-600" />
            Symbol Key ({translator.length}) &amp; Ask AI
          </button>
        </div>
      )}

      {/* Expandable quick-peek drawer accessible from any of the 3 views */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-slate-200 bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setTab('symbols')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  tab === 'symbols'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <BookMarked className="h-3.5 w-3.5 text-blue-600" /> Symbol Key
              </button>
              <button
                type="button"
                onClick={() => setTab('ai')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  tab === 'ai'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5 text-indigo-600" /> Ask AI Tutor
              </button>
            </div>
            <button
              type="button"
              onClick={onToggleOpen}
              aria-label="Close Symbol Key and Ask AI drawer"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {tab === 'symbols' ? (
            <div className="max-h-96 overflow-y-auto p-4 space-y-2.5">
              <p className="text-xs text-slate-500">
                Symbol-to-plain-English translator for <span className="font-semibold text-slate-700">{displayTitle}</span>:
              </p>
              {translator.map((row, idx) => (
                <div key={idx} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3">
                  <div className="rounded-lg bg-white px-2.5 py-1 border border-slate-100">
                    <MathTex latex={row.symbol} display />
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-900">
                    Read aloud: <InlineRichText text={row.plain} />
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Why AI uses it: <InlineRichText text={row.why} />
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-4">
              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {qaMessages.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                    Ask any follow-up about <strong>{displayTitle}</strong> — AI automatically knows which Quick Check items you missed.
                  </p>
                ) : (
                  qaMessages.map((m, i) => (
                    <div
                      key={i}
                      className={`rounded-2xl px-3.5 py-2.5 text-xs ${
                        m.role === 'user'
                          ? 'ml-6 bg-blue-600 text-white'
                          : 'mr-6 border border-slate-200 bg-slate-50 text-slate-800'
                      }`}
                    >
                      {m.role === 'user' ? m.content : <RichText text={m.content} />}
                    </div>
                  ))
                )}
              </div>

              <form onSubmit={onSendQa} className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={qaInput}
                  onChange={(e) => onChangeQaInput(e.target.value)}
                  placeholder="Ask anything about this equation or step..."
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                />
                <button
                  type="submit"
                  disabled={loadingQa || !qaInput.trim()}
                  className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {loadingQa ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
