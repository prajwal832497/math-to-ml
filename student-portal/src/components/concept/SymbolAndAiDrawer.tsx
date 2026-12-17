'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BookMarked, Loader2, MessageSquare, Send, X } from 'lucide-react';
import { InlineRichText, MathTex, RichText } from '@/components/RichText';
import type { TranslatorRow } from '@/lib/types';
import {
  BlurIconSwap,
  ErrorStateCard,
  RubberBandScroll,
  TabPill,
  TRANSITION_ENTER,
  TRANSITION_EXIT,
} from '@/components/ui/CystronPrimitives';

export interface QaMessage {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
  retryText?: string;
}

interface Props {
  isOpen: boolean;
  displayTitle: string;
  translator: TranslatorRow[];
  qaMessages: QaMessage[];
  qaInput: string;
  loadingQa: boolean;
  isOnline: boolean;
  onToggleOpen: () => void;
  onChangeQaInput: (v: string) => void;
  onSendQa: (e: React.FormEvent) => void;
  onRetryQa: (text: string) => void;
}

export function SymbolAndAiDrawer({
  isOpen,
  displayTitle,
  translator,
  qaMessages,
  qaInput,
  loadingQa,
  isOnline,
  onToggleOpen,
  onChangeQaInput,
  onSendQa,
  onRetryQa,
}: Props) {
  const [tab, setTab] = useState<'symbols' | 'ai'>('symbols');
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onToggleOpen();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onToggleOpen]);

  return (
    <div className="print:hidden">
      <AnimatePresence>
        {/* Persistent floating quick-toggle pill morphing into expanded drawer (#22 Shared Element) */}
        {!isOpen ? (
          <motion.div
            key="drawer-pill"
            layoutId={reduced ? undefined : 'symbol-ai-drawer-shell'}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, transition: TRANSITION_EXIT }}
            transition={TRANSITION_ENTER}
            style={{ transformOrigin: 'bottom right' }}
            className="fixed bottom-5 right-5 z-30 flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => {
                setTab('symbols');
                onToggleOpen();
              }}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-slate-300 bg-white/95 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-lg backdrop-blur hover:border-blue-400 hover:bg-blue-50"
            >
              <BookMarked className="h-4 w-4 text-blue-600" strokeWidth={1.75} />
              Symbol Key ({translator.length}) &amp; Ask AI
            </button>
          </motion.div>
        ) : (
          <motion.div
            key="drawer-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Symbol Key and Ask AI Tutor"
            layoutId={reduced ? undefined : 'symbol-ai-drawer-shell'}
            style={{ transformOrigin: 'bottom right' }}
            initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 6, transition: TRANSITION_EXIT }}
            transition={TRANSITION_ENTER}
            className="fixed bottom-4 right-4 z-40 w-[calc(100vw-2rem)] max-w-md rounded-3xl border border-alpha bg-white shadow-2xl dark:bg-[#1E2C49]"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
              <div
                role="tablist"
                aria-label="Drawer mode"
                className="flex items-center gap-1 rounded-xl bg-slate-100 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'symbols'}
                  onClick={() => setTab('symbols')}
                  className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    tab === 'symbols' ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'symbols' && <TabPill layoutId="drawer-tab-pill" />}
                  <BookMarked className="relative z-10 h-3.5 w-3.5 text-blue-600" strokeWidth={1.75} />
                  <span className="relative z-10">Symbol Key</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={tab === 'ai'}
                  onClick={() => setTab('ai')}
                  className={`relative inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition-colors ${
                    tab === 'ai' ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ai' && <TabPill layoutId="drawer-tab-pill" />}
                  <MessageSquare className="relative z-10 h-3.5 w-3.5 text-indigo-600" strokeWidth={1.75} />
                  <span className="relative z-10">Ask AI Tutor</span>
                </button>
              </div>
              <button
                type="button"
                onClick={onToggleOpen}
                aria-label="Close Symbol Key and Ask AI drawer"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {tab === 'symbols' ? (
              <RubberBandScroll className="max-h-[55dvh] space-y-2.5 overflow-y-auto p-4">
                <p className="text-xs text-slate-500">
                  Symbol-to-plain-English translator for{' '}
                  <span className="font-semibold text-slate-700">{displayTitle}</span>:
                </p>
                {translator.map((row, idx) => (
                  <div key={idx} className="rounded-2xl bg-slate-50/80 p-3">
                    <div className="rounded-lg bg-white px-2.5 py-1">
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
              </RubberBandScroll>
            ) : (
              <div className="p-4">
                <RubberBandScroll className="max-h-[42dvh] space-y-2.5 overflow-y-auto pr-1">
                  {qaMessages.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                      Ask any follow-up about <strong>{displayTitle}</strong> — AI automatically knows which Quick Check items you missed.
                    </p>
                  ) : (
                    qaMessages.map((m, i) =>
                      m.isError ? (
                        <ErrorStateCard
                          key={i}
                          compact
                          title="AI tutor couldn’t reply"
                          message={m.content}
                          onRetry={m.retryText ? () => onRetryQa(m.retryText!) : undefined}
                        />
                      ) : (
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
                      )
                    )
                  )}
                </RubberBandScroll>

                <form onSubmit={onSendQa} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    aria-label="Ask AI tutor a question"
                    value={qaInput}
                    disabled={!isOnline}
                    onChange={(e) => onChangeQaInput(e.target.value)}
                    placeholder={
                      isOnline
                        ? 'Ask anything about this equation or step...'
                        : 'Offline — reconnect to chat with AI'
                    }
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 disabled:opacity-60"
                  />
                  <button
                    type="submit"
                    aria-label="Send question"
                    disabled={!isOnline || loadingQa || !qaInput.trim()}
                    className="inline-flex min-h-[38px] min-w-[40px] items-center justify-center rounded-xl bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    <BlurIconSwap iconKey={loadingQa ? 'loading' : 'send'}>
                      {loadingQa ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" strokeWidth={1.75} />
                      )}
                    </BlurIconSwap>
                  </button>
                </form>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
