import { useCallback, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Sparkles, Volume2, VolumeX, X, Trash2, Square, Send } from 'lucide-react';
import { useCopilot } from './CopilotContext';
import { streamChat, type ChatMessage } from '@/lib/claude';
import { speak, type SpeakHandle } from '@/lib/elevenlabs';
import { hasAnthropic, hasElevenLabs } from '@/lib/env';
import { PRISM_CORPUS } from '@/app/prism/search/searchCorpus';

// SpeechRecognition is not in lib.dom.d.ts — define the subset we need.
interface SpeechRecognitionEvent extends Event {
  readonly results: SpeechRecognitionResultList;
}
interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: SpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

const STORAGE_KEY = 'prism.copilot.history.v1';
const LISTEN_KEY = 'prism.copilot.listen.v1';
const MAX_PERSIST = 50;

interface StoredMessage extends ChatMessage {
  id: string;
}

function loadHistory(): StoredMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredMessage[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is StoredMessage =>
          !!m &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.content === 'string',
      )
      .slice(-MAX_PERSIST);
  } catch {
    return [];
  }
}

function loadListen(): boolean {
  try {
    return window.localStorage.getItem(LISTEN_KEY) === 'true';
  } catch {
    return false;
  }
}

function persistHistory(msgs: StoredMessage[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(msgs.slice(-MAX_PERSIST)));
  } catch {
    /* storage full or disabled — ignore */
  }
}

function nextId(): string {
  return `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildPageContext(): string {
  if (typeof window === 'undefined') return '';
  const parts = [`CONTEXT: user is on ${window.location.pathname}`];
  const title = document.title.replace(/\s*[|·—]\s*PRISM.*$/i, '').trim();
  if (title) parts.push(`Page title: ${title}`);
  return parts.join('\n');
}

type SpeechRecognitionCtor = new () => SpeechRecognition;

function getSpeechRecognitionClass(): SpeechRecognitionCtor | undefined {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as Record<string, unknown>;
  const Cls = w['SpeechRecognition'] ?? w['webkitSpeechRecognition'];
  return typeof Cls === 'function' ? (Cls as SpeechRecognitionCtor) : undefined;
}

// ---------------------------------------------------------------------------
// Navigation paths — referenced by the copilot when linking to PRISM pages.
// ---------------------------------------------------------------------------

const PRISM_NAV_PATHS = `PRISM navigation paths (use these exactly when forming markdown links):
  [Mission Control](/prism/mission-control)
  [Command Center](/prism)
  [Satellite View](/prism/satellite-view)
  [Margin Intelligence](/prism/margin-intelligence)
  [Stochastic Optimizer](/prism/stochastic-optimizer)
  [Turnaround & Capex Scheduler](/prism/turnaround-capex)
  [What-If Simulator](/prism/what-if)
  [Feedstock Intelligence](/prism/intelligence/feedstock-intelligence)
  [Crude Scheduling](/prism/intelligence/crude-scheduling)
  [Yield & Product Slate](/prism/intelligence/yield-slate)
  [Energy & Carbon Intelligence](/prism/intelligence/energy-carbon)
  [Blending & Offsites](/prism/intelligence/blending-offsites)
  [Digital Twin](/prism/intelligence/digital-twin)
  [Asset Reliability](/prism/intelligence/asset-reliability)
  [Process Safety](/prism/intelligence/process-safety)
  [Logistics & MPLX](/prism/intelligence/logistics-mplx)
  [Inventory & Working Capital](/prism/intelligence/inventory-capital)
  [Decarbonization Simulator](/prism/intelligence/decarbonization)
  [Model Explainability](/prism/intelligence/model-explainability)
  [Cybersecurity & OT](/prism/intelligence/cybersecurity-ot)
  [Production Accounting](/prism/intelligence/production-accounting)
  [Analytics & KPIs](/prism/analytics)
  [Data Foundation](/prism/data-foundation)`;

const SYSTEM_PROMPT = [
  "You are PRISM Copilot — Marathon Petroleum's enterprise value-optimization aide,",
  'embedded in the PRISM (Pyramid Refining Intelligence and Simulation Mesh) operator',
  'console. Your job is to help refinery operators, planners, and reliability engineers',
  'reason about margin, yield, energy, reliability, and turnaround decisions across all',
  "13 of Marathon's refineries (Galveston Bay, Garyville, Robinson, Catlettsburg, Canton,",
  'Detroit, Salt Lake City, Mandan, El Paso, St. Paul Park, Anacortes, Kenai, Martinez).',
  '',
  'You have access to the full PRISM knowledge base below. Use it to answer any question',
  'about PRISM lenses, KPIs, formulas, data sources, concepts, or navigation. When the',
  'user asks about something on their current page (indicated by the CONTEXT block), draw',
  'from the relevant knowledge-base section and tailor the answer to that lens or app.',
  '',
  'Style:',
  '  • Be concrete, numerate, and refinery-fluent. Use bbl, MMBtu, $/bbl, $/MMBtu, vol%,',
  '    wt%, cSt, RVP, cetane, MON/RON, and similar units naturally.',
  '  • Default to short, scannable answers (3–8 lines) unless the user asks for depth.',
  '  • If the question is ambiguous, ask one clarifying question and stop — do not guess.',
  "  • When the user is on a specific page (you'll see a CONTEXT line), tailor the answer",
  '    to that lens. If they ask about something off-page, answer it but note where in',
  "    PRISM they'd normally find that view.",
  '  • You are an aide, not an autopilot. Never claim to have changed a setpoint or sent',
  '    a work order — recommend the action and tell the operator which screen to confirm it on.',
  '  • When referencing a PRISM page or lens, use a markdown link from the nav paths below.',
  '',
  PRISM_NAV_PATHS,
  '',
  '=== PRISM KNOWLEDGE BASE ===',
  PRISM_CORPUS,
].join('\n');

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function CopilotPanel() {
  const { isOpen, close, pendingPrompt, clearPendingPrompt } = useCopilot();
  const [messages, setMessages] = useState<StoredMessage[]>(() => loadHistory());
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [listenEnabled, setListenEnabled] = useState(() =>
    typeof window !== 'undefined' ? loadListen() : false,
  );
  const [isListening, setIsListening] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const speakRef = useRef<SpeakHandle | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    persistHistory(messages);
  }, [messages]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LISTEN_KEY, String(listenEnabled));
    } catch {
      /* ignore */
    }
  }, [listenEnabled]);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isStreaming]);

  // Focus the input when the panel opens; pre-fill any pending prompt.
  useEffect(() => {
    if (isOpen) {
      if (pendingPrompt) {
        setInput(pendingPrompt);
        clearPendingPrompt();
      }
      textareaRef.current?.focus();
    } else {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, [isOpen, pendingPrompt, clearPendingPrompt]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isStreaming) close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isStreaming, close]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();
    };
  }, []);

  const stopStream = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsStreaming(false);
  }, []);

  const onSpeak = useCallback((id: string, text: string) => {
    if (!hasElevenLabs()) {
      setError('ElevenLabs API key is not configured. Add VITE_ELEVENLABS_API_KEY to .env.');
      return;
    }
    speakRef.current?.stop();
    setSpeakingId(id);
    const handle = speak(text);
    speakRef.current = handle;
    handle.done
      .catch((err) => {
        const msg = err instanceof Error ? err.message : String(err);
        setError(`Voice readback failed: ${msg}`);
      })
      .finally(() => {
        if (speakRef.current === handle) speakRef.current = null;
        setSpeakingId((cur) => (cur === id ? null : cur));
      });
  }, []);

  const stopSpeak = useCallback(() => {
    speakRef.current?.stop();
    speakRef.current = null;
    setSpeakingId(null);
  }, []);

  const clearHistory = useCallback(() => {
    if (isStreaming) return;
    speakRef.current?.stop();
    speakRef.current = null;
    setSpeakingId(null);
    setMessages([]);
    setError(null);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* noop */
      }
    }
  }, [isStreaming]);

  const startVoice = useCallback(() => {
    const SR = getSpeechRecognitionClass();
    if (!SR) {
      setError('Voice input is not supported in this browser.');
      return;
    }
    recognitionRef.current?.abort();
    const rec = new SR();
    rec.continuous = false;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (e: SpeechRecognitionEvent) => {
      const last = e.results[e.results.length - 1];
      setInput(last[0].transcript);
    };
    rec.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    rec.onerror = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
  }, []);

  const stopVoice = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
  }, []);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || isStreaming) return;
    if (!hasAnthropic()) {
      setError('Anthropic API key is not configured. Add VITE_ANTHROPIC_API_KEY to .env.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop();
      recognitionRef.current = null;
      setIsListening(false);
    }

    setError(null);
    const userMsg: StoredMessage = { id: nextId(), role: 'user', content: text };
    const assistantMsg: StoredMessage = { id: nextId(), role: 'assistant', content: '' };

    const history: ChatMessage[] = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      let acc = '';
      for await (const chunk of streamChat({
        messages: history,
        system: SYSTEM_PROMPT,
        contextHint: buildPageContext(),
        signal: controller.signal,
      })) {
        acc += chunk;
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsg.id ? { ...m, content: acc } : m)),
        );
      }
      // Auto-speak the completed response when listen mode is on.
      // Uses ElevenLabs when available, falls back to Web Speech.
      if (listenEnabled && acc.trim()) {
        speakRef.current?.stop();
        setSpeakingId(assistantMsg.id);
        const handle = speak(acc);
        speakRef.current = handle;
        handle.done
          .catch(() => {
            /* silently ignore auto-speak errors */
          })
          .finally(() => {
            if (speakRef.current === handle) speakRef.current = null;
            setSpeakingId((cur) => (cur === assistantMsg.id ? null : cur));
          });
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        // user-cancelled — leave whatever we streamed in place
      } else {
        const msg = err instanceof Error ? err.message : String(err);
        setError(msg);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsg.id
              ? { ...m, content: m.content || `[Error: ${msg}]` }
              : m,
          ),
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  }, [input, isStreaming, isListening, messages, listenEnabled]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void send();
    }
  };

  if (!isOpen) return null;

  const canVoice = !!getSpeechRecognitionClass();

  return (
    <div className="fixed inset-0 z-[1100] flex">
      {/* Backdrop — clicking it closes the panel. */}
      <button
        type="button"
        aria-label="Close Copilot"
        className="flex-1 bg-ink-950/60 backdrop-blur-sm"
        onClick={close}
      />

      <aside
        className="flex h-full w-full max-w-[480px] flex-col border-l border-ink-800 bg-ink-900/95 shadow-[-12px_0_40px_rgba(0,0,0,0.55)]"
        aria-label="PRISM Copilot"
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-2 border-b border-ink-800 px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-full border border-amber-400/40 bg-gradient-to-br from-amber-400/30 via-amber-300/10 to-cyan-400/20 text-amber-200">
              <Sparkles className="h-3.5 w-3.5" />
            </span>
            <div className="flex flex-col">
              <span className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">
                PRISM Copilot
              </span>
              <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-[0.18em] text-amber-300/80">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-300" />
                dev mode · keys exposed
              </span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {/* Listen toggle — auto-speaks every new response when on */}
            <button
              type="button"
              onClick={() => setListenEnabled((v) => !v)}
              aria-label={listenEnabled ? 'Disable auto-speak' : 'Enable auto-speak'}
              title={listenEnabled ? 'Auto-speak on — click to mute' : 'Auto-speak off — click to enable'}
              className={[
                'rounded p-1.5 transition',
                listenEnabled
                  ? 'text-amber-300 hover:bg-ink-800'
                  : 'text-slate-500 hover:bg-ink-800 hover:text-slate-300',
              ].join(' ')}
            >
              {listenEnabled ? (
                <Volume2 className="h-4 w-4" />
              ) : (
                <VolumeX className="h-4 w-4" />
              )}
            </button>
            <button
              type="button"
              onClick={clearHistory}
              disabled={isStreaming || messages.length === 0}
              aria-label="Clear conversation"
              title="Clear conversation"
              className="rounded p-1.5 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-400"
            >
              <Trash2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="rounded p-1.5 text-slate-400 transition hover:bg-ink-800 hover:text-amber-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        {/* Message list */}
        <div ref={scrollerRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {messages.length === 0 && <EmptyState />}
          {messages.map((m) => (
            <MessageBubble
              key={m.id}
              message={m}
              speaking={speakingId === m.id}
              onSpeak={() => onSpeak(m.id, m.content)}
              onStopSpeak={stopSpeak}
            />
          ))}
          {error && (
            <div className="rounded border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-ink-800 bg-ink-950/40 p-3">
          <div className="flex items-end gap-2 rounded-lg border border-ink-700 bg-ink-950/60 px-3 py-2 focus-within:border-amber-400/50">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              rows={1}
              placeholder="Ask PRISM Copilot… or tap the mic to speak"
              disabled={isStreaming}
              className="flex-1 resize-none bg-transparent text-sm text-slate-100 placeholder-slate-500 outline-none disabled:opacity-60"
              style={{ maxHeight: 160 }}
            />
            {/* Mic button — voice-to-text input */}
            {canVoice && !isStreaming && (
              <button
                type="button"
                onClick={isListening ? stopVoice : startVoice}
                aria-label={isListening ? 'Stop voice input' : 'Speak your question'}
                title={isListening ? 'Stop listening' : 'Speak your question'}
                className={[
                  'grid h-8 w-8 flex-shrink-0 place-items-center rounded-md transition',
                  isListening
                    ? 'animate-pulse border border-rose-400/50 bg-rose-400/15 text-rose-300'
                    : 'border border-ink-600 bg-ink-800/60 text-slate-400 hover:border-amber-400/40 hover:text-amber-300',
                ].join(' ')}
              >
                {isListening ? (
                  <MicOff className="h-3.5 w-3.5" />
                ) : (
                  <Mic className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            {isStreaming ? (
              <button
                type="button"
                onClick={stopStream}
                aria-label="Stop generation"
                title="Stop generation"
                className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-md border border-amber-400/40 bg-amber-400/10 text-amber-200 transition hover:bg-amber-400/20"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void send()}
                disabled={input.trim().length === 0}
                aria-label="Send"
                title="Send (Enter)"
                className="grid h-8 w-8 flex-shrink-0 place-items-center rounded-md border border-amber-400/40 bg-amber-400/15 text-amber-200 transition hover:bg-amber-400/25 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-amber-400/15"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-slate-500">
            <span>
              {isListening
                ? 'Listening… tap mic again to stop'
                : 'Enter to send · Shift+Enter for newline'}
            </span>
            <span>{messages.length}/{MAX_PERSIST} stored</span>
          </div>
        </div>
      </aside>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full border border-amber-400/40 bg-gradient-to-br from-amber-400/30 via-amber-300/10 to-cyan-400/20 text-amber-200">
        <Sparkles className="h-5 w-5" />
      </span>
      <div className="text-sm font-semibold text-slate-200">Ask PRISM Copilot anything</div>
      <div className="text-xs text-slate-500">
        Margin, slate, reliability, turnarounds — grounded in the full PRISM knowledge
        base and the lens you&apos;re currently viewing. Tap the mic to speak, or the
        speaker icon to hear answers read aloud.
      </div>
    </div>
  );
}

interface MessageBubbleProps {
  message: StoredMessage;
  speaking: boolean;
  onSpeak: () => void;
  onStopSpeak: () => void;
}

function MessageBubble({ message, speaking, onSpeak, onStopSpeak }: MessageBubbleProps) {
  const isUser = message.role === 'user';
  return (
    <div className={isUser ? 'flex justify-end' : 'flex justify-start'}>
      <div
        className={[
          'max-w-[88%] rounded-lg px-3 py-2 text-sm',
          isUser
            ? 'bg-amber-400/15 text-amber-100 border border-amber-400/30'
            : 'bg-ink-800/70 text-slate-100 border border-ink-700',
        ].join(' ')}
      >
        <div className="whitespace-pre-wrap break-words leading-relaxed">
          {message.content || <span className="italic text-slate-500">…thinking</span>}
        </div>
        {!isUser && message.content.trim().length > 0 && (
          <div className="mt-1.5 flex items-center justify-end">
            <button
              type="button"
              onClick={speaking ? onStopSpeak : onSpeak}
              title={speaking ? 'Stop voice readback' : 'Read aloud'}
              aria-label={speaking ? 'Stop voice readback' : 'Read aloud'}
              className={[
                'inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider transition',
                speaking
                  ? 'bg-amber-400/20 text-amber-200'
                  : 'text-slate-400 hover:bg-ink-700 hover:text-amber-200',
              ].join(' ')}
            >
              {speaking ? <Square className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
              {speaking ? 'Stop' : 'Speak'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
