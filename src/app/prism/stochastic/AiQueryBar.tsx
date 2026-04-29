// =============================================================================
// AiQueryBar  —  natural-language query over the 10 stochastic solutions.
//
// The user types a question ("which solution should I run when crude prices
// are spiking?"), the PRISM AI engine is given the catalog of every
// STOCHASTIC_USE_CASES entry and asked to recommend the single best fit *or*
// a small combination when the question spans multiple capabilities. The
// streamed answer is rendered in-page below the input.
//
// Output contract: the engine returns JSON of shape
//   {
//     "summary": "...",          // 1–2 sentence answer
//     "picks": [
//       { "slug": "refinery-lp", "why": "..." },
//       ...
//     ],
//     "combination": "..."       // optional, when multiple picks are needed together
//   }
// We render `summary`, then a card per pick with a deep-link, then the
// combination notes. If JSON parsing fails we fall back to plain text.
// =============================================================================
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Loader2,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { streamChat } from '@/lib/claude';
import { hasAnthropic } from '@/lib/env';
import { STOCHASTIC_USE_CASES, formatRoi } from './nav';
import { useBacktest, type SolverAggregate } from './backtest';

interface RecommendationPick {
  slug: string;
  why: string;
}

interface RecommendationDoc {
  summary: string;
  picks: RecommendationPick[];
  combination?: string;
}

const SAMPLE_PROMPTS = [
  'Crude prices are spiking — which solver gives me the most resilient slate?',
  'I need an 8-week S&OP plan plus a risk envelope on the result.',
  'How do I close octane giveaway across the gasoline blend?',
  'Operator wants closed-loop setpoint moves the APC will accept — what stack?',
];

function buildSystemPrompt(
  bySolver: Map<string, SolverAggregate>,
): string {
  const catalog = STOCHASTIC_USE_CASES.map((u) => {
    const live = bySolver.get(u.slug);
    const liveLine =
      live && live.count >= 3
        ? `  backtest: ${live.count} runs, realised ${formatRoi(live.realizedAnnualUsd)}/yr (ratio ${(live.realizationRatio * 100).toFixed(0)}% of expected, acceptance ${(live.acceptanceRate * 100).toFixed(0)}%, top tags: ${live.topScenarioTags.map((t) => t.tag).join(' | ') || 'n/a'})`
        : '  backtest: insufficient runs in dataset';
    return [
      `- slug: ${u.slug}`,
      `  title: ${u.title}`,
      `  formulation: ${u.formulationLabel}`,
      `  scale: ${u.scale}`,
      `  sla: ${u.sla}`,
      `  modeled_roi: ${formatRoi(u.roiUsdPerYear)} (confidence ${(u.roiConfidence * 100).toFixed(0)}%, payback ${u.paybackMonths}mo)`,
      liveLine,
      `  scenario_fit: ${u.scenarioFit.join('; ')}`,
      `  blurb: ${u.blurb}`,
    ].join('\n');
  }).join('\n');

  return [
    'You are PRISM — Marathon Petroleum\'s enterprise value-optimization platform.',
    'Speak as PRISM in the first person ("PRISM recommends...", "I\'d run..."). Do',
    'not refer to Claude, Anthropic, an AI model, or any underlying engine. The',
    'user is on PRISM\'s Stochastic Optimizer hub and wants to know which of the 10',
    'solver implementations below will best answer their question. Sometimes the',
    'right answer is a single solver; sometimes it is a combination (eg run a',
    'deterministic LP first, wrap it in a Monte Carlo, then hand the targets to RL).',
    '',
    'When the user\'s question matches multiple solvers, prefer the solver with the',
    'best `scenario_fit` match first — then break ties by realised backtest ROI',
    '(when present), then modeled_roi × confidence. The backtest line is ground',
    'truth: a 50% realisation ratio outweighs a higher modeled_roi. Cite specific',
    'figures (eg "realised 28M/yr at 92% ratio over 47 runs") in your `why` so the',
    'recommendation is traceable.',
    '',
    'CATALOG:',
    catalog,
    '',
    'OUTPUT CONTRACT (strict, machine-parsed):',
    'Respond with a SINGLE JSON object. No prose, no markdown fences. Shape:',
    '{',
    '  "summary": "1–2 sentences answering the user directly",',
    '  "picks": [ { "slug": "<one of the catalog slugs>", "why": "1–2 sentences citing the user\'s question, the matching scenario_fit, and/or the modeled ROI" } ],',
    '  "combination": "OPTIONAL — when 2+ picks should run together, explain the order/handoff in 1–2 sentences"',
    '}',
    'Pick 1 to 3 solvers. Use the slug exactly as listed. If the user\'s question is',
    'unrelated to refining optimization, set picks = [] and explain that in summary.',
  ].join('\n');
}

export function AiQueryBar() {
  const [query, setQuery] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [raw, setRaw] = useState<string>('');
  const [parsed, setParsed] = useState<RecommendationDoc | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const { bySolver } = useBacktest();

  const slugIndex = useMemo(
    () => new Map(STOCHASTIC_USE_CASES.map((u) => [u.slug, u])),
    [],
  );

  const submit = useCallback(
    async (q: string) => {
      const trimmed = q.trim();
      if (!trimmed) return;
      if (!hasAnthropic()) {
        setError(
          'PRISM AI engine is not configured. Set VITE_ANTHROPIC_API_KEY in .env to enable the AI query.',
        );
        return;
      }
      // Cancel any in-flight stream first.
      if (abortRef.current) abortRef.current.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;

      setError(null);
      setRaw('');
      setParsed(null);
      setStreaming(true);

      let acc = '';
      try {
        for await (const chunk of streamChat({
          system: buildSystemPrompt(bySolver),
          messages: [{ role: 'user', content: trimmed }],
          maxTokens: 800,
          signal: ctrl.signal,
        })) {
          acc += chunk;
          setRaw(acc);
        }
        // Try to parse the final accumulated string as JSON.
        const doc = tryParseRecommendation(acc);
        if (doc) {
          setParsed(doc);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') {
          // Silently swallow user-initiated stops.
        } else {
          setError((err as Error)?.message ?? 'Query failed.');
        }
      } finally {
        if (abortRef.current === ctrl) abortRef.current = null;
        setStreaming(false);
      }
    },
    [bySolver],
  );

  const stop = useCallback(() => {
    if (abortRef.current) abortRef.current.abort();
  }, []);

  const clear = useCallback(() => {
    stop();
    setQuery('');
    setRaw('');
    setParsed(null);
    setError(null);
  }, [stop]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(query);
  };

  return (
    <section className="rounded-xl border border-amber-400/30 bg-gradient-to-br from-ink-900/80 via-ink-900/60 to-ink-950/80 p-4 shadow-[0_0_30px_rgba(251,191,36,0.06)]">
      <header className="mb-3 flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-200">
            Ask the optimizer
          </div>
          <div className="text-[11px] text-slate-500">
            Describe a problem — PRISM picks the best solver (or combination) from the 10 below.
          </div>
        </div>
      </header>

      <form onSubmit={onSubmit} className="flex items-center gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder='e.g. "I need to hedge a 5-day price spike across all 7 refineries"'
          disabled={streaming}
          className="flex-1 rounded-md border border-ink-700 bg-ink-950/60 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 outline-none transition focus:border-amber-400/50 disabled:opacity-60"
        />
        {streaming ? (
          <button
            type="button"
            onClick={stop}
            className="inline-flex items-center gap-1.5 rounded-md border border-rose-400/40 bg-rose-400/10 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-rose-200 transition hover:bg-rose-400/20"
            title="Stop streaming"
          >
            <Square className="h-3.5 w-3.5" />
            Stop
          </button>
        ) : (
          <>
            <button
              type="submit"
              disabled={!query.trim()}
              className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-amber-200 transition hover:bg-amber-400/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Send className="h-3.5 w-3.5" />
              Ask
            </button>
            {(query || raw || parsed || error) && (
              <button
                type="button"
                onClick={clear}
                aria-label="Clear"
                title="Clear"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-ink-700 bg-ink-950/60 text-slate-400 transition hover:border-amber-400/40 hover:text-amber-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </>
        )}
      </form>

      {/* Sample prompts (only when there's no result yet). */}
      {!streaming && !raw && !parsed && !error && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SAMPLE_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setQuery(p);
                submit(p);
              }}
              className="rounded-full border border-ink-700 bg-ink-950/60 px-2.5 py-1 text-[10px] text-slate-400 transition hover:border-amber-400/40 hover:text-amber-200"
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Streaming / parsed output. */}
      {(streaming || raw || parsed || error) && (
        <div className="mt-4 rounded-lg border border-ink-700 bg-ink-950/60 p-3">
          {error && (
            <div className="text-[12px] text-rose-300">{error}</div>
          )}

          {!error && streaming && !parsed && (
            <div className="flex items-center gap-2 text-[12px] text-slate-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Thinking…
            </div>
          )}

          {!error && parsed && (
            <div className="space-y-3">
              <p className="text-[13px] leading-relaxed text-slate-100">
                {parsed.summary}
              </p>

              {parsed.picks.length > 0 && (
                <ul className="space-y-2">
                  {parsed.picks.map((pick, i) => {
                    const u = slugIndex.get(pick.slug);
                    if (!u) return null;
                    const Icon = u.icon;
                    return (
                      <li key={`${pick.slug}-${i}`}>
                        <Link
                          to={u.slug}
                          className="group flex items-start gap-3 rounded-lg border border-ink-700 bg-ink-900/60 p-2.5 transition hover:border-amber-400/40 hover:bg-ink-900/90"
                        >
                          <span className="grid h-8 w-8 flex-none place-items-center rounded-md border border-amber-400/30 bg-amber-400/10 text-amber-200">
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
                                Pick {i + 1}
                              </span>
                              <span className="text-[10px] text-slate-500">
                                {u.formulationLabel}
                              </span>
                            </div>
                            <div className="text-sm font-semibold text-slate-100">
                              {u.title}
                            </div>
                            <div className="mt-0.5 text-[12px] leading-snug text-slate-400">
                              {pick.why}
                            </div>
                          </div>
                          <ArrowRight className="mt-1 h-4 w-4 flex-none text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-300" />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}

              {parsed.combination && (
                <div className="rounded-md border border-amber-400/20 bg-amber-400/5 p-2 text-[12px] text-amber-100/90">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-300">
                    How to combine ·{' '}
                  </span>
                  {parsed.combination}
                </div>
              )}
            </div>
          )}

          {!error && !parsed && raw && !streaming && (
            // Fall-back: raw text when JSON parsing fails.
            <pre className="whitespace-pre-wrap break-words text-[12px] leading-relaxed text-slate-200">
              {raw}
            </pre>
          )}
        </div>
      )}
    </section>
  );
}

function tryParseRecommendation(s: string): RecommendationDoc | null {
  if (!s || !s.trim()) return null;
  // Be lenient — look for the first '{' and last '}'.
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start < 0 || end <= start) return null;
  const candidate = s.slice(start, end + 1);
  try {
    const obj = JSON.parse(candidate) as Partial<RecommendationDoc>;
    if (typeof obj.summary !== 'string') return null;
    if (!Array.isArray(obj.picks)) return null;
    const picks = obj.picks
      .filter(
        (p): p is RecommendationPick =>
          p &&
          typeof p === 'object' &&
          typeof p.slug === 'string' &&
          typeof p.why === 'string',
      )
      .slice(0, 3);
    return {
      summary: obj.summary,
      picks,
      combination:
        typeof obj.combination === 'string' && obj.combination.trim().length > 0
          ? obj.combination
          : undefined,
    };
  } catch {
    return null;
  }
}
