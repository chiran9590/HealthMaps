import React, { useEffect, useRef, useState } from 'react';
import { Send, Sparkles, RotateCcw, Loader2 } from 'lucide-react';
import { callFunction } from '../lib/supabase';

interface Msg { role: 'user' | 'assistant'; content: string }

const SUGGESTIONS = [
  'What does red mean on the health map?',
  'What do the course layers show?',
  'How do I use the compare view?',
  'What could cause red patches on a fairway?',
];

const ChatAssistant: React.FC<{ context?: Record<string, unknown> }> = ({ context }) => {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [basic, setBasic] = useState(false); // true when the answer came from the built-in FAQ
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // scroll only the chat box, not the whole page
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  const send = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    const next: Msg[] = [...messages, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError(null);
    setBusy(true);
    try {
      const { reply, source } = await callFunction<{ reply: string; source?: string }>('ai-assistant', { messages: next, context });
      setBasic(source === 'faq');
      setMessages([...next, { role: 'assistant', content: reply }]);
    } catch (e: any) {
      setError(e.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="overflow-hidden rounded-2xl border border-mist-300 bg-white">
      <div className="contour-bg contour-bg-dark flex items-center justify-between px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-turf-600 text-white"><Sparkles className="h-5 w-5" /></div>
          <div>
            <h2 className="font-display text-lg font-bold text-white">Course assistant</h2>
            <p className="text-xs text-turf-200">Ask about the colours, layers or how to read your maps</p>
          </div>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={() => { setMessages([]); setError(null); setBasic(false); }}
                  className="flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-turf-200 hover:bg-white/10">
            <RotateCcw className="h-3.5 w-3.5" /> New chat
          </button>
        )}
      </div>

      <div ref={list} className="h-80 space-y-3 overflow-y-auto bg-mist-100 px-5 py-4">
        {messages.length === 0 && (
          <div>
            <p className="mb-3 text-sm text-ink-600">Try one of these, or type your own question:</p>
            <div className="flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)}
                        className="rounded-full border border-turf-300 bg-white px-3.5 py-1.5 text-sm text-turf-800 transition hover:bg-turf-50">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              m.role === 'user' ? 'rounded-br-md bg-turf-600 text-white' : 'rounded-bl-md border border-mist-300 bg-white text-ink'}`}>
              {m.content}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex justify-start">
            <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-mist-300 bg-white px-4 py-2.5 text-sm text-ink-600">
              <Loader2 className="h-4 w-4 animate-spin" /> Thinking…
            </div>
          </div>
        )}
        {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}
      </div>

      <div className="border-t border-mist-300 p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={input} rows={1} maxLength={1000} disabled={busy}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
            placeholder="Ask a question…  (Enter to send)"
            className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-mist-300 bg-white px-4 py-2.5 text-sm text-ink focus:border-turf-500 focus:outline-none focus:ring-2 focus:ring-turf-500/30"
          />
          <button type="button" onClick={() => send(input)} disabled={busy || !input.trim()} aria-label="Send"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-turf-600 text-white transition hover:bg-turf-700 disabled:cursor-not-allowed disabled:opacity-40">
            <Send className="h-5 w-5" />
          </button>
        </div>
        <p className="mt-2 text-[11px] text-ink-600">
          {basic ? 'Basic mode: this answer came from a built-in FAQ, so it only covers common questions. ' : ''}
          AI can make mistakes. Check important turf decisions on site or with your agronomist.
        </p>
      </div>
    </section>
  );
};

export default ChatAssistant;
