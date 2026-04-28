import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Search } from 'lucide-react';
import { useReferenceManifest } from './useReferenceManifest';
import type { Formula, FormulaToken, FormulaTokenKind } from '@/projects/reference-types';

/**
 * Formulas reference page.
 *
 * - Sub-left-nav lists every formula in the active engine's manifest, grouped
 *   by `section`. Selection is local component state (the URL still points at
 *   `/ref/formulas`; deep-linking individual formulas is intentionally out of
 *   scope so that engines with different formula sets keep stable URLs).
 * - Right pane renders the selected formula with colour-coded tokens and a
 *   symbol legend. Variable tokens expose a tooltip with their `meaning`.
 * - Top-of-page quick search filters by title, summary text, symbol name, and
 *   symbol description; matching characters are highlighted in the title list.
 */

const TOKEN_CLASS: Record<FormulaTokenKind, string> = {
  var: 'text-accent-400',
  const: 'text-amber-300',
  op: 'text-slate-400',
  fn: 'text-violet-300',
  unit: 'text-emerald-300',
  paren: 'text-slate-500',
  plain: 'text-slate-200',
};

/** Tokens that should butt against the next/previous token without a gap. */
function noGapAfter(t: FormulaToken): boolean {
  if (t.kind === 'paren' && (t.text === '(' || t.text === '[' || t.text === '{')) return true;
  if (t.kind === 'fn') return true;
  return false;
}
function noGapBefore(t: FormulaToken): boolean {
  if (t.kind === 'paren' && (t.text === ')' || t.text === ']' || t.text === '}')) return true;
  if (t.kind === 'plain' && /^[ᵢⁿ²³_·]/.test(t.text)) return true;
  if (t.kind === 'plain' && t.text.startsWith('_')) return true;
  if (t.kind === 'op' && t.text === ',') return true;
  return false;
}

export function FormulasPage() {
  const { manifest } = useReferenceManifest();
  const formulas = manifest.formulas;
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(formulas[0]?.id ?? '');
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef<number | null>(null);

  const q = query.trim().toLowerCase();

  const matches = useMemo(() => {
    if (!q) return new Set(formulas.map((f) => f.id));
    const next = new Set<string>();
    for (const f of formulas) {
      const haystack = [
        f.title,
        f.summary,
        ...f.symbols.map((s) => `${s.symbol} ${s.description}`),
        ...f.expression.map((t) => t.text),
      ]
        .join(' ')
        .toLowerCase();
      if (haystack.includes(q)) next.add(f.id);
    }
    return next;
  }, [q, formulas]);

  // Group formulas by section, preserving the order in which sections first appear.
  const sections = useMemo(() => {
    const order: string[] = [];
    const map = new Map<string, Formula[]>();
    for (const f of formulas) {
      if (!map.has(f.section)) {
        map.set(f.section, []);
        order.push(f.section);
      }
      map.get(f.section)!.push(f);
    }
    return order.map((name) => ({ name, items: map.get(name)! }));
  }, [formulas]);

  // Auto-snap selection into the filtered set when the query changes.
  useEffect(() => {
    if (!matches.has(selectedId)) {
      const first = formulas.find((f) => matches.has(f.id));
      if (first) setSelectedId(first.id);
    }
  }, [matches, formulas, selectedId]);

  const selected = formulas.find((f) => f.id === selectedId) ?? formulas[0];

  function handleCopy(path: string) {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(path).then(() => {
      setCopied(true);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
      copyTimer.current = window.setTimeout(() => setCopied(false), 1400);
    });
  }

  if (!selected) {
    return (
      <div className="space-y-3">
        <header>
          <h2 className="text-xl font-semibold text-white">Formulas</h2>
          <p className="text-sm text-slate-400">
            No formulas declared yet for {manifest.engineName}.
          </p>
        </header>
        <div className="panel p-6 text-center text-sm text-slate-500">Empty.</div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">Formulas</h2>
          <p className="text-sm text-slate-400">
            {manifest.engineName} engineering math, with implementation citations.
          </p>
        </div>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-2 top-2.5 h-3.5 w-3.5 text-slate-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, symbol, description…"
            className="w-full rounded-md border border-ink-700 bg-ink-850 py-1.5 pl-7 pr-2 text-sm text-slate-200 placeholder:text-slate-500 focus:border-accent-500/60 focus:outline-none"
          />
        </div>
      </header>

      <div className="grid gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <FormulaListNav
          sections={sections}
          matches={matches}
          query={q}
          selectedId={selected.id}
          onSelect={setSelectedId}
        />
        <FormulaDetail formula={selected} onCopyPath={handleCopy} copied={copied} />
      </div>
    </div>
  );
}

// ───────────────────────────── sub-components ─────────────────────────────

function FormulaListNav({
  sections,
  matches,
  query,
  selectedId,
  onSelect,
}: {
  sections: { name: string; items: Formula[] }[];
  matches: Set<string>;
  query: string;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const totalMatches = sections.reduce(
    (sum, s) => sum + s.items.filter((f) => matches.has(f.id)).length,
    0,
  );
  return (
    <aside className="panel sticky top-2 max-h-[calc(100vh-7rem)] overflow-y-auto p-2">
      <div className="px-2 pb-2 pt-1 text-[10px] uppercase tracking-wider text-slate-500">
        Formulas {query ? `· ${totalMatches} match${totalMatches === 1 ? '' : 'es'}` : ''}
      </div>
      <nav className="space-y-3">
        {sections.map((section) => {
          const visible = section.items.filter((f) => matches.has(f.id));
          if (visible.length === 0) return null;
          return (
            <div key={section.name}>
              <div className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {section.name}
              </div>
              <ul className="mt-1 space-y-0.5">
                {visible.map((f) => {
                  const active = f.id === selectedId;
                  return (
                    <li key={f.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(f.id)}
                        className={`w-full rounded-md px-2 py-1.5 text-left text-xs transition-colors ${
                          active
                            ? 'bg-accent-500/15 text-white ring-1 ring-accent-500/40'
                            : 'text-slate-300 hover:bg-ink-800 hover:text-white'
                        }`}
                      >
                        <Highlight text={f.title} query={query} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
        {totalMatches === 0 && (
          <div className="p-3 text-center text-xs text-slate-500">No matches.</div>
        )}
      </nav>
    </aside>
  );
}

function FormulaDetail({
  formula,
  onCopyPath,
  copied,
}: {
  formula: Formula;
  onCopyPath: (path: string) => void;
  copied: boolean;
}) {
  return (
    <article className="space-y-4">
      <div className="panel p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-[10px] uppercase tracking-wider text-slate-500">
              {formula.section}
            </div>
            <h3 className="text-lg font-semibold text-white">{formula.title}</h3>
          </div>
          <div className="font-mono text-[10px] text-slate-500">{formula.id}</div>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{formula.summary}</p>
      </div>

      <div className="panel p-4">
        <div className="text-[10px] uppercase tracking-wider text-slate-500">Expression</div>
        <ExpressionRow expression={formula.expression} />
        <Legend />
      </div>

      <div className="panel p-4">
        <div className="mb-2 text-[10px] uppercase tracking-wider text-slate-500">
          Symbol legend
        </div>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wider text-slate-500">
                <th className="border-b border-ink-700 py-1.5 pr-3">Symbol</th>
                <th className="border-b border-ink-700 py-1.5 pr-3">Description</th>
                <th className="border-b border-ink-700 py-1.5 pr-3">Unit</th>
                <th className="border-b border-ink-700 py-1.5">Source</th>
              </tr>
            </thead>
            <tbody>
              {formula.symbols.map((s, i) => (
                <tr key={`${s.symbol}-${i}`} className="align-top">
                  <td className="border-b border-ink-800 py-1.5 pr-3 font-mono text-accent-400">
                    {s.symbol}
                  </td>
                  <td className="border-b border-ink-800 py-1.5 pr-3 text-slate-300">
                    {s.description}
                  </td>
                  <td className="border-b border-ink-800 py-1.5 pr-3 font-mono text-emerald-300">
                    {s.unit ?? '—'}
                  </td>
                  <td className="border-b border-ink-800 py-1.5 text-xs text-slate-400">
                    {s.source ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(formula.implementedAt || (formula.references && formula.references.length > 0)) && (
        <div className="panel p-4 space-y-3">
          {formula.implementedAt && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Implemented at
              </div>
              <button
                type="button"
                onClick={() => onCopyPath(formula.implementedAt!)}
                className="mt-1 inline-flex items-center gap-2 rounded-md border border-ink-700 bg-ink-850 px-2 py-1 font-mono text-xs text-accent-400 transition-colors hover:border-accent-500/50 hover:bg-ink-800"
                title="Copy path"
              >
                <span>{formula.implementedAt}</span>
                {copied ? (
                  <Check className="h-3 w-3 text-ok" />
                ) : (
                  <Copy className="h-3 w-3 text-slate-500" />
                )}
              </button>
            </div>
          )}
          {formula.references && formula.references.length > 0 && (
            <div>
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                References
              </div>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {formula.references.map((r) => (
                  <li
                    key={r}
                    className="pill border border-ink-600 bg-ink-850 text-slate-300"
                    title={r}
                  >
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

function ExpressionRow({ expression }: { expression: FormulaToken[] }) {
  return (
    <div className="mt-2 overflow-x-auto rounded-md border border-ink-700 bg-ink-950/60 px-3 py-3">
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-2 font-mono text-lg leading-snug">
        {expression.map((token, i) => {
          const previous = i > 0 ? expression[i - 1] : undefined;
          const tight = (previous && noGapAfter(previous)) || noGapBefore(token);
          return (
            <ExpressionToken
              key={`${i}-${token.text}`}
              token={token}
              tight={Boolean(tight && i > 0)}
            />
          );
        })}
      </div>
    </div>
  );
}

function ExpressionToken({ token, tight }: { token: FormulaToken; tight: boolean }) {
  const cls = TOKEN_CLASS[token.kind];
  const interactive = (token.kind === 'var' || token.kind === 'fn' || token.kind === 'const') && token.meaning;
  const tightClass = tight ? '-ml-1.5' : '';
  if (interactive) {
    return (
      <span className={`group relative inline-flex ${tightClass}`}>
        <span
          className={`${cls} cursor-help underline decoration-dotted decoration-slate-600 underline-offset-4 transition-colors hover:decoration-slate-300`}
          tabIndex={0}
        >
          {token.text}
        </span>
        <span className="pointer-events-none absolute left-1/2 top-full z-20 mt-2 hidden w-60 -translate-x-1/2 rounded-md border border-ink-700 bg-ink-850 px-3 py-2 text-xs font-normal normal-case text-slate-200 shadow-lg group-hover:block group-focus-within:block">
          <span className={`mr-1 font-mono ${cls}`}>{token.text}</span>
          <span className="text-slate-300">{token.meaning}</span>
        </span>
      </span>
    );
  }
  return <span className={`${cls} ${tightClass}`}>{token.text}</span>;
}

function Legend() {
  const items: { kind: FormulaTokenKind; label: string }[] = [
    { kind: 'var', label: 'variable' },
    { kind: 'const', label: 'constant' },
    { kind: 'fn', label: 'function' },
    { kind: 'unit', label: 'unit' },
    { kind: 'op', label: 'operator' },
    { kind: 'paren', label: 'paren' },
    { kind: 'plain', label: 'text' },
  ];
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-wider text-slate-500">
      {items.map(({ kind, label }) => (
        <span key={kind} className="inline-flex items-center gap-1">
          <span className={`font-mono normal-case tracking-normal ${TOKEN_CLASS[kind]}`}>
            Aa
          </span>
          {label}
        </span>
      ))}
    </div>
  );
}

function Highlight({ text, query }: { text: string; query: string }) {
  if (!query) return <>{text}</>;
  const lower = text.toLowerCase();
  const idx = lower.indexOf(query);
  if (idx < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, idx)}
      <mark className="rounded-sm bg-accent-500/30 px-0.5 text-white">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}
