// =============================================================================
// ExplainPopover  —  plain-language summary of a single visualization.
//
// Trigger: small "Explain" button rendered next to the Σ (formula) and DB
// (data-source) icons on each viz card. Clicking opens a popover positioned
// above the trigger (with a side-flipping fallback) that shows:
//
//   • a short title pulled from the viz's `VizFormulaSet.label`
//   • the plain-language explanation from `VizFormulaSet.explanation`
//   • a play/stop button that narrates the explanation via ElevenLabs (with
//     Web Speech fallback) — the same `speak()` used by the voice tour
//   • a language picker (default "EN") that opens a 11-option menu and, on
//     selection, translates both the on-screen text and the audio readback
//     into the chosen language via the Claude API
//
// All translations are cached in memory (see `lib/translate.ts`).
// =============================================================================
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  Globe,
  Loader2,
  MessageCircleQuestion,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { findVizFormulas } from './formulas';
import { speak, type SpeakHandle } from '@/lib/elevenlabs';
import { LANGUAGES, translate, findLanguage } from '@/lib/translate';
import { streamChat } from '@/lib/claude';
import { hasAnthropic } from '@/lib/env';
import type { VizFormulaSet } from './types';

interface ExplainPopoverProps {
  vizId: string;
  className?: string;
  /** Override the default language for this surface (eg. a session preference). */
  defaultLang?: string;
}

const STORAGE_KEY = 'prism.explain.lang';

function loadStoredLang(): string {
  if (typeof window === 'undefined') return 'en';
  return window.localStorage.getItem(STORAGE_KEY) || 'en';
}

function saveStoredLang(code: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, code);
  } catch {
    /* ignore */
  }
}

export function ExplainButton({ vizId, className, defaultLang }: ExplainPopoverProps) {
  const set = findVizFormulas(vizId);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);

  // Always render the icon — when no preset explanation is registered we
  // auto-generate one via Claude on first open and cache it.
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Explain this visualization"
        aria-label="Explain this visualization"
        className={[
          'inline-flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-md border border-ink-700 bg-ink-900/70 text-slate-400 transition',
          'hover:border-amber-400/50 hover:bg-ink-800 hover:text-amber-200',
          'focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/50',
          open ? 'border-amber-400/60 text-amber-200' : '',
          className ?? '',
        ].join(' ')}
      >
        <MessageCircleQuestion className="h-3.5 w-3.5" />
      </button>
      {open && (
        <ExplainPopover
          vizId={vizId}
          set={set}
          anchor={triggerRef.current}
          title={set?.label ?? 'Explain'}
          presetExplanation={set?.explanation}
          defaultLang={defaultLang ?? loadStoredLang()}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

interface ExplainPopoverInternalProps {
  vizId: string;
  set: VizFormulaSet | undefined;
  anchor: HTMLElement | null;
  title: string;
  presetExplanation: string | undefined;
  defaultLang: string;
  onClose: () => void;
}

const AUTO_CACHE_PREFIX = 'prism.explain.auto.';

function loadAutoExplanation(vizId: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(AUTO_CACHE_PREFIX + vizId);
  } catch {
    return null;
  }
}

function saveAutoExplanation(vizId: string, text: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(AUTO_CACHE_PREFIX + vizId, text);
  } catch {
    /* ignore */
  }
}

function buildAutoExplainPrompt(set: VizFormulaSet): string {
  const formulaLines = set.formulas
    .slice(0, 6)
    .map(
      (f) =>
        `- ${f.label}${f.plain ? ` :: ${f.plain}` : ''}${f.notes ? ` (${f.notes})` : ''}`,
    )
    .join('\n');
  return [
    `Visualization: ${set.label}`,
    `Parent app: ${set.appLabel}`,
    'Underlying formulas:',
    formulaLines || '(none registered)',
    '',
    'Write a 4-6 sentence plain-language explanation of what this visualization',
    'shows and how a refinery operator should read it. No bullet points, no',
    'markdown, no preamble — just the explanation paragraph. Avoid math notation.',
    'Refer to colors, axes, or layout the way a non-technical reader can imagine.',
  ].join('\n');
}

function ExplainPopover({
  vizId,
  set,
  anchor,
  title,
  presetExplanation,
  defaultLang,
  onClose,
}: ExplainPopoverInternalProps) {
  const [lang, setLang] = useState<string>(defaultLang);
  // English source text — preset, generated, cached, or fallback.
  const [source, setSource] = useState<string>(
    () =>
      presetExplanation ??
      loadAutoExplanation(vizId) ??
      '',
  );
  const [text, setText] = useState<string>(source);
  const [loading, setLoading] = useState<boolean>(!source);
  const [showLangMenu, setShowLangMenu] = useState<boolean>(false);
  const [audioActive, setAudioActive] = useState<boolean>(false);
  const speakHandleRef = useRef<SpeakHandle | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  // Position the popover above the trigger; flip below if there's no room.
  const [position, setPosition] = useState<{ top: number; left: number; placement: 'top' | 'bottom' | 'right' }>({
    top: 0,
    left: 0,
    placement: 'top',
  });

  useEffect(() => {
    if (!anchor) return;
    const compute = () => {
      const rect = anchor.getBoundingClientRect();
      const W = 360;
      const H = 240; // approximate
      const margin = 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      // Prefer above. Fall back to below; if neither fits comfortably, pin to right.
      let placement: 'top' | 'bottom' | 'right' = 'top';
      let top = rect.top - H - margin;
      let left = rect.right - W;

      if (top < margin) {
        // Try below.
        if (rect.bottom + H + margin < vh) {
          placement = 'bottom';
          top = rect.bottom + margin;
        } else {
          placement = 'right';
          top = Math.max(margin, Math.min(rect.top, vh - H - margin));
          left = Math.min(rect.right + margin, vw - W - margin);
        }
      }
      // Clamp horizontally.
      left = Math.max(margin, Math.min(left, vw - W - margin));
      setPosition({ top, left, placement });
    };
    compute();
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);
    return () => {
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
    };
  }, [anchor]);

  // Close on outside click + escape.
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(e.target as Node) &&
        anchor &&
        !anchor.contains(e.target as Node)
      ) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [anchor, onClose]);

  // Stop any audio when closing.
  useEffect(() => {
    return () => {
      if (speakHandleRef.current) {
        try {
          speakHandleRef.current.stop();
        } catch {
          /* ignore */
        }
        speakHandleRef.current = null;
      }
    };
  }, []);

  // First-open auto-generate when no preset explanation exists.
  useEffect(() => {
    if (source) return;
    let cancelled = false;
    if (!set || !hasAnthropic()) {
      setSource(
        set
          ? `${set.label} — ${set.appLabel}. Plain-language summary not yet registered for this visualization.`
          : 'No reference entry registered for this visualization.',
      );
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    (async () => {
      try {
        let acc = '';
        for await (const chunk of streamChat({
          system:
            'You write short, friendly plain-language explanations of refinery / oil-and-gas optimization visualizations for operators. Output ONE paragraph, 4-6 sentences. No markdown, no headings, no preamble.',
          messages: [{ role: 'user', content: buildAutoExplainPrompt(set) }],
          maxTokens: 400,
        })) {
          acc += chunk;
          if (!cancelled) {
            setSource(acc);
            setText(acc);
          }
        }
        const trimmed = acc.trim();
        if (trimmed && !cancelled) {
          saveAutoExplanation(vizId, trimmed);
          setSource(trimmed);
        }
      } catch {
        if (!cancelled) {
          setSource(
            `${set.label} — auto-explanation unavailable (Claude request failed).`,
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // intentionally only run when source is empty
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Translate when language changes (or source becomes available).
  useEffect(() => {
    let cancelled = false;
    if (!source) return () => {
      cancelled = true;
    };
    if (lang === 'en') {
      setText(source);
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }
    setLoading(true);
    translate(source, lang)
      .then((t) => {
        if (!cancelled) {
          setText(t);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setText(source);
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [lang, source]);

  const stopAudio = useCallback(() => {
    if (speakHandleRef.current) {
      try {
        speakHandleRef.current.stop();
      } catch {
        /* ignore */
      }
      speakHandleRef.current = null;
    }
    setAudioActive(false);
  }, []);

  const playAudio = useCallback(() => {
    stopAudio();
    setAudioActive(true);
    try {
      const h = speak(text);
      speakHandleRef.current = h;
      h.done.finally(() => {
        if (speakHandleRef.current === h) {
          speakHandleRef.current = null;
          setAudioActive(false);
        }
      });
    } catch {
      setAudioActive(false);
    }
  }, [text, stopAudio]);

  const currentLang = useMemo(() => findLanguage(lang) ?? LANGUAGES[0], [lang]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Explain ${title}`}
      style={{
        position: 'fixed',
        top: position.top,
        left: position.left,
        width: 360,
        zIndex: 1300,
      }}
      className="rounded-xl border border-amber-400/40 bg-ink-900/95 p-3 shadow-[0_18px_40px_rgba(0,0,0,0.55)] backdrop-blur"
    >
      <header className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-200">
            Explain
          </div>
          <div className="truncate text-sm font-semibold text-white">{title}</div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          title="Close"
          className="inline-flex h-6 w-6 flex-none items-center justify-center rounded-md border border-ink-700 bg-ink-950/60 text-slate-300 transition hover:border-rose-400/50 hover:text-rose-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </header>

      <div
        className="max-h-64 overflow-y-auto pr-1 text-[12.5px] leading-relaxed text-slate-200"
        dir={currentLang.code === 'ar' ? 'rtl' : 'ltr'}
      >
        {loading ? (
          <span className="inline-flex items-center gap-1.5 text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Translating…
          </span>
        ) : (
          text
        )}
      </div>

      <footer className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={audioActive ? stopAudio : playAudio}
          className={[
            'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider transition',
            audioActive
              ? 'border-rose-400/50 bg-rose-400/10 text-rose-200 hover:bg-rose-400/20'
              : 'border-amber-400/40 bg-amber-400/10 text-amber-200 hover:bg-amber-400/20',
          ].join(' ')}
        >
          {audioActive ? (
            <>
              <Square className="h-3 w-3" />
              Stop
            </>
          ) : (
            <>
              <Volume2 className="h-3 w-3" />
              Listen
            </>
          )}
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowLangMenu((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-md border border-ink-700 bg-ink-950/60 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-300 transition hover:border-amber-400/40 hover:text-amber-200"
            title="Translate"
            aria-haspopup="listbox"
            aria-expanded={showLangMenu}
          >
            <Globe className="h-3 w-3" />
            {currentLang.label}
            <ChevronDown className="h-3 w-3" />
          </button>
          {showLangMenu && (
            <ul
              role="listbox"
              className="absolute right-0 top-full z-[1310] mt-1 max-h-56 w-40 overflow-y-auto rounded-md border border-ink-700 bg-ink-900/95 py-1 shadow-[0_18px_40px_rgba(0,0,0,0.55)] backdrop-blur"
            >
              {LANGUAGES.map((l) => (
                <li key={l.code}>
                  <button
                    type="button"
                    onClick={() => {
                      stopAudio();
                      setLang(l.code);
                      saveStoredLang(l.code);
                      setShowLangMenu(false);
                    }}
                    className={[
                      'flex w-full items-center justify-between gap-2 px-2 py-1 text-left text-[11px] transition',
                      l.code === lang
                        ? 'bg-amber-400/15 text-amber-200'
                        : 'text-slate-200 hover:bg-ink-800',
                    ].join(' ')}
                    role="option"
                    aria-selected={l.code === lang}
                  >
                    <span className="flex items-center gap-2">
                      <span className="inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded border border-ink-700 bg-ink-950/60 px-1 font-semibold uppercase tracking-wider">
                        {l.label}
                      </span>
                      <span className="truncate">{l.english}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </footer>
    </div>,
    document.body,
  );
}
