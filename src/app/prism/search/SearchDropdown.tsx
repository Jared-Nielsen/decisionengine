import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search, X } from 'lucide-react';
import { streamChat } from '@/lib/claude';
import { hasAnthropic } from '@/lib/env';
import { type RefineryMeta } from '../refinery/RefineryContext';
import { useRefineryData } from '../refinery/RefineryDataContext';
import { formatKpiValue } from '../pages/Analytics.data';
import type { QuarterSelection } from '../quarter/QuarterContext';
import { PRISM_CORPUS } from './searchCorpus';

// ---------------------------------------------------------------------------
// System prompt — closed-corpus search (PRISM docs + synthesized data only)
// ---------------------------------------------------------------------------

// Navigation paths Claude is allowed to link to.
const PRISM_NAV_PATHS = `
PRISM navigation paths (use these exactly when forming markdown links):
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
  [Data Foundation](/prism/data-foundation)
`;

const SEARCH_SYSTEM = `You are PRISM Search — Marathon Petroleum's embedded refinery intelligence engine.

STRICT RULE: Answer ONLY using the PRISM Knowledge Base provided below and the live data context injected with each query. Do NOT use any external knowledge, internet sources, EIA publications, public industry databases, or information outside of this knowledge base. If a question cannot be answered from this knowledge base and the provided live data, say: "That information is not available in the PRISM knowledge base."

Answer rules:
  • Be direct — 1 to 6 sentences for factual queries; up to 12 lines for complex ones.
  • Use refinery units as defined in the knowledge base: $/bbl, MMBtu/bbl, kbd, kpph, vol%, wt%, RVP, cetane, EII.
  • When you mention a PRISM lens or page that has a navigation path listed below, format it as a markdown link: [Lens Name](/prism/path). Only link to paths listed in the navigation paths section.
  • Reference the specific PRISM lens or KPI group when answering data questions.
  • When a live KPI snapshot is provided in context, interpret it and flag any anomalies vs. targets stated in the knowledge base.
  • Never claim to have changed a setpoint or sent a work order.
  • Never invent KPI values, refinery names, or capabilities not described below.

${PRISM_NAV_PATHS}
=== PRISM KNOWLEDGE BASE ===
${PRISM_CORPUS}`;

// ---------------------------------------------------------------------------
// Context builder — injects live refinery + quarter + KPI snapshot
// ---------------------------------------------------------------------------

interface ContextArgs {
  query: string;
  refinery: RefineryMeta;
  quarter: QuarterSelection;
  kpiLines: string[];
}

function buildContextHint({ query, refinery, quarter, kpiLines }: ContextArgs): string {
  return [
    `SEARCH CONTEXT`,
    `  Query      : "${query}"`,
    `  Page       : ${typeof window !== 'undefined' ? window.location.pathname : '/prism'}`,
    `  Refinery   : ${refinery.name} (${refinery.short}) · ${refinery.state} · ${refinery.region} · ${refinery.capacity}`,
    `  Period     : Q${quarter.quarter} ${quarter.year}`,
    kpiLines.length > 0
      ? `  KPI snapshot (selected refinery):\n${kpiLines.map((l) => `    ${l}`).join('\n')}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');
}

// ---------------------------------------------------------------------------
// Markdown-link renderer — parses [text](url) tokens and renders <Link>
// ---------------------------------------------------------------------------

const MD_LINK = /\[([^\]]+)\]\(([^)]+)\)/g;

function renderWithLinks(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  MD_LINK.lastIndex = 0;
  while ((m = MD_LINK.exec(text)) !== null) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const [, label, href] = m;
    nodes.push(
      href.startsWith('/') ? (
        <Link
          key={m.index}
          to={href}
          className="text-amber-300 underline underline-offset-2 hover:text-amber-200"
        >
          {label}
        </Link>
      ) : (
        <a
          key={m.index}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="text-amber-300 underline underline-offset-2 hover:text-amber-200"
        >
          {label}
        </a>
      ),
    );
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

interface SearchDropdownProps {
  query: string;
  refinery: RefineryMeta;
  quarter: QuarterSelection;
  onClose: () => void;
}

export function SearchDropdown({ query, refinery, quarter, onClose }: SearchDropdownProps) {
  const { getKpis } = useRefineryData();
  const [answer, setAnswer] = useState('');
  const [isStreaming, setIsStreaming] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [onClose]);

  // Close on Escape
  useEffect(() => {
    const handle = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handle);
    return () => document.removeEventListener('keydown', handle);
  }, [onClose]);

  // Build KPI snapshot lines from pre-loaded refinery data
  const kpiLines = useCallback((): string[] => {
    const kpis = getKpis(refinery.id);
    const heroIds = [
      'margin-realized', 'margin-321-capture', 'energy-eii',
      'energy-scope12', 'rel-mech-avail', 'rel-oee', 'cap-rate', 'cap-acceptance',
    ];
    return heroIds
      .map((id) => {
        const k = kpis.find((x) => x.id === id);
        if (!k) return null;
        const val = `${formatKpiValue(k)}${k.unit ? ' ' + k.unit : ''}`;
        const tgt = k.target != null ? ` (target ${k.target}${k.unit ? ' ' + k.unit : ''})` : '';
        const flag = k.tone !== 'ok' && k.tone !== 'neutral' ? ` ⚑ ${k.tone.toUpperCase()}` : '';
        return `${k.label}: ${val}${tgt}${flag}`;
      })
      .filter((l): l is string => l !== null);
  }, [getKpis, refinery.id]);

  // Stream the answer on mount (single-shot, no conversation history)
  useEffect(() => {
    if (!hasAnthropic()) {
      setError('VITE_ANTHROPIC_API_KEY not configured.');
      setIsStreaming(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setAnswer('');
    setIsStreaming(true);
    setError(null);

    const contextHint = buildContextHint({
      query,
      refinery,
      quarter,
      kpiLines: kpiLines(),
    });

    (async () => {
      try {
        let acc = '';
        for await (const chunk of streamChat({
          messages: [{ role: 'user', content: query }],
          system: SEARCH_SYSTEM,
          contextHint,
          signal: controller.signal,
          maxTokens: 600,
        })) {
          acc += chunk;
          setAnswer(acc);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : String(err));
      } finally {
        abortRef.current = null;
        setIsStreaming(false);
      }
    })();

    return () => controller.abort();
  }, [query, refinery, quarter, kpiLines]);

  return (
    <div
      ref={containerRef}
      className="absolute left-0 top-full z-[1200] mt-1.5 w-full min-w-[440px] rounded-lg border border-ink-700 bg-ink-900 shadow-[0_12px_40px_rgba(0,0,0,0.65)] ring-1 ring-black/20"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 border-b border-ink-800 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Search className="h-3 w-3 flex-shrink-0 text-amber-400" />
          <span className="truncate text-xs font-medium text-slate-200">{query}</span>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          {isStreaming && (
            <span className="flex items-center gap-1 text-[10px] text-amber-400">
              <Loader2 className="h-3 w-3 animate-spin" />
              thinking
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="rounded p-0.5 text-slate-500 transition hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Answer body */}
      <div className="max-h-72 overflow-y-auto px-4 py-3">
        {error ? (
          <p className="text-xs text-rose-300">{error}</p>
        ) : answer ? (
          <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-slate-200">
            {isStreaming ? answer : renderWithLinks(answer)}
            {isStreaming && (
              <span className="ml-0.5 inline-block h-[13px] w-0.5 animate-pulse rounded-sm bg-amber-400 align-text-bottom" />
            )}
          </div>
        ) : (
          <p className="text-xs italic text-slate-500">…thinking</p>
        )}
      </div>

      {/* Footer — attribution + refinery/quarter context */}
      <div className="flex items-center justify-between border-t border-ink-800 px-3 py-1.5 text-[10px] text-slate-600">
        <span>PRISM Search · Claude</span>
        <span>
          {refinery.short} · Q{quarter.quarter} {quarter.year}
        </span>
      </div>
    </div>
  );
}
