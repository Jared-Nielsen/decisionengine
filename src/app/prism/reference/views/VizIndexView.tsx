// =============================================================================
// VizIndexView
// -----------------------------------------------------------------------------
// Searchable / filterable index of every visualization registered in
// `VIZ_FORMULAS`. Combines the 70 stochastic-app vizes with the 14
// intelligence-lens stub catalog (see `formulas/intelligence-viz.ts`).
//
// UX: a search input, a row of app/group filter chips, then a list of cards
// — one per viz — each clickable to jump straight into the formula slide-out
// for that viz.
// =============================================================================
import { useMemo, useState } from 'react';
import { ArrowRight, BarChart3, Search } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { VIZ_FORMULAS } from '../formulas';
import type { VizFormulaSet } from '../types';

interface AppGroup {
  appSlug: string;
  appLabel: string;
  count: number;
}

function uniqueAppGroups(sets: VizFormulaSet[]): AppGroup[] {
  const map = new Map<string, AppGroup>();
  for (const v of sets) {
    const cur = map.get(v.appSlug);
    if (cur) cur.count += 1;
    else map.set(v.appSlug, { appSlug: v.appSlug, appLabel: v.appLabel, count: 1 });
  }
  return Array.from(map.values()).sort((a, b) => a.appLabel.localeCompare(b.appLabel));
}

function vizMatches(v: VizFormulaSet, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  return (
    v.label.toLowerCase().includes(needle) ||
    v.appLabel.toLowerCase().includes(needle) ||
    v.vizId.toLowerCase().includes(needle)
  );
}

export function VizIndexView() {
  const { openFormulasForViz } = useReference();
  const [query, setQuery] = useState('');
  const [activeApp, setActiveApp] = useState<string | null>(null);

  const groups = useMemo(() => uniqueAppGroups(VIZ_FORMULAS), []);

  const filtered = useMemo(() => {
    return VIZ_FORMULAS.filter((v) => {
      if (activeApp && v.appSlug !== activeApp) return false;
      if (!vizMatches(v, query)) return false;
      return true;
    }).sort((a, b) => {
      // Alphabetical by app, then by label, so the list is stable as you filter.
      if (a.appLabel !== b.appLabel) return a.appLabel.localeCompare(b.appLabel);
      return a.label.localeCompare(b.label);
    });
  }, [query, activeApp]);

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-3">
        <div className="rounded-md border border-amber-400/30 bg-amber-400/10 p-1.5 text-amber-300">
          <BarChart3 className="h-4 w-4" />
        </div>
        <div>
          <div className="text-base font-semibold text-slate-100">Visualizations</div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {VIZ_FORMULAS.length} viz{VIZ_FORMULAS.length === 1 ? '' : 'es'} ·{' '}
            {groups.length} app{groups.length === 1 ? '' : 's'} · search by name, app, or vizId
          </div>
        </div>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search vizes…"
          className="w-full rounded-md border border-ink-700 bg-ink-950/60 py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-amber-400/40 focus:outline-none"
        />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        <FilterChip
          label="All"
          count={VIZ_FORMULAS.length}
          active={activeApp === null}
          onClick={() => setActiveApp(null)}
        />
        {groups.map((g) => (
          <FilterChip
            key={g.appSlug}
            label={g.appLabel}
            count={g.count}
            active={activeApp === g.appSlug}
            onClick={() => setActiveApp(activeApp === g.appSlug ? null : g.appSlug)}
          />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-6 text-center text-xs text-slate-500">
          No matches.
        </div>
      )}

      <ul className="space-y-1.5">
        {filtered.map((v) => (
          <li key={v.vizId}>
            <button
              type="button"
              onClick={() => openFormulasForViz(v.vizId)}
              className="group flex w-full items-center justify-between gap-3 rounded-lg border border-ink-700 bg-ink-950/40 px-3 py-2.5 text-left transition hover:border-amber-400/40 hover:bg-ink-800/60"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300/90 group-hover:text-amber-200">
                    {v.vizId}
                  </span>
                  <span className="rounded-full border border-ink-700 bg-ink-900/60 px-1.5 py-0.5 text-[9.5px] uppercase tracking-[0.16em] text-slate-400">
                    {v.appLabel}
                  </span>
                  {v.formulas.length === 0 && (
                    <span className="rounded-full border border-slate-500/40 bg-slate-500/10 px-1.5 py-0.5 text-[9.5px] uppercase tracking-wider text-slate-400">
                      stub
                    </span>
                  )}
                </div>
                <div className="truncate text-[13px] text-slate-100">{v.label}</div>
              </div>
              <div className="flex flex-shrink-0 items-center gap-1.5 text-[10.5px] text-slate-400 transition group-hover:text-amber-200">
                <span>Open formulas</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FilterChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick(): void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10.5px] uppercase tracking-[0.14em] transition',
        active
          ? 'border-amber-400/60 bg-amber-400/10 text-amber-200'
          : 'border-ink-700 bg-ink-950/50 text-slate-400 hover:border-amber-400/40 hover:text-amber-200',
      ].join(' ')}
    >
      <span>{label}</span>
      <span className="rounded-full bg-ink-900 px-1 font-mono text-[9.5px] text-slate-400">
        {count}
      </span>
    </button>
  );
}
