import { useMemo, useState } from 'react';
import { BookOpen, ChevronRight, Search, Sigma } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { VIZ_FORMULAS } from '../formulas';
import type { VizFormulaSet } from '../types';

interface AppGroup {
  appSlug: string;
  appLabel: string;
  vizes: VizFormulaSet[];
}

function groupByApp(sets: VizFormulaSet[]): AppGroup[] {
  const map = new Map<string, AppGroup>();
  for (const v of sets) {
    const existing = map.get(v.appSlug);
    if (existing) {
      existing.vizes.push(v);
    } else {
      map.set(v.appSlug, { appSlug: v.appSlug, appLabel: v.appLabel, vizes: [v] });
    }
  }
  return Array.from(map.values()).sort((a, b) => a.appLabel.localeCompare(b.appLabel));
}

function vizMatches(v: VizFormulaSet, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  if (v.appLabel.toLowerCase().includes(needle)) return true;
  if (v.label.toLowerCase().includes(needle)) return true;
  if (v.vizId.toLowerCase().includes(needle)) return true;
  for (const f of v.formulas) {
    if (f.label.toLowerCase().includes(needle)) return true;
    if (f.output.symbol.toLowerCase().includes(needle)) return true;
    for (const i of f.inputs) {
      if (i.symbol.toLowerCase().includes(needle)) return true;
      if (i.label.toLowerCase().includes(needle)) return true;
    }
  }
  return false;
}

export function FormulaIndexView() {
  const { openFormulasForViz } = useReference();
  const [query, setQuery] = useState('');
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const groups = useMemo(() => groupByApp(VIZ_FORMULAS), []);
  const filteredGroups = useMemo(() => {
    if (!query) return groups;
    return groups
      .map((g) => ({ ...g, vizes: g.vizes.filter((v) => vizMatches(v, query)) }))
      .filter((g) => g.vizes.length > 0);
  }, [groups, query]);

  const totalFormulas = useMemo(
    () => VIZ_FORMULAS.reduce((acc, v) => acc + v.formulas.length, 0),
    [],
  );

  const toggleGroup = (slug: string) => {
    setOpenGroups((prev) => ({ ...prev, [slug]: !(prev[slug] ?? true) }));
  };

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-3">
        <div className="rounded-md border border-amber-400/30 bg-amber-400/10 p-1.5 text-amber-300">
          <BookOpen className="h-4 w-4" />
        </div>
        <div>
          <div className="text-base font-semibold text-slate-100">Formula Reference</div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {VIZ_FORMULAS.length} viz{VIZ_FORMULAS.length === 1 ? '' : 'es'} ·{' '}
            {totalFormulas} formula{totalFormulas === 1 ? '' : 's'}
          </div>
        </div>
      </header>

      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search apps, vizes, formulas, symbols..."
          className="w-full rounded-md border border-ink-700 bg-ink-950/60 py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-600 focus:border-amber-400/40 focus:outline-none"
        />
      </div>

      {filteredGroups.length === 0 && (
        <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-6 text-center text-xs text-slate-500">
          {VIZ_FORMULAS.length === 0
            ? 'No formulas have been registered yet.'
            : 'No matches for that search.'}
        </div>
      )}

      <div className="space-y-2">
        {filteredGroups.map((g) => {
          const isOpen = openGroups[g.appSlug] ?? true;
          return (
            <section key={g.appSlug} className="rounded-lg border border-ink-700 bg-ink-950/40">
              <button
                type="button"
                onClick={() => toggleGroup(g.appSlug)}
                className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
              >
                <div className="flex items-center gap-2">
                  <ChevronRight
                    className={`h-3.5 w-3.5 text-slate-500 transition-transform ${
                      isOpen ? 'rotate-90' : ''
                    }`}
                  />
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-200">
                    {g.appLabel}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">{g.appSlug}</span>
                </div>
                <span className="rounded-full bg-ink-800 px-1.5 py-0.5 text-[10px] text-slate-400">
                  {g.vizes.length}
                </span>
              </button>
              {isOpen && (
                <ul className="space-y-1 border-t border-ink-800 px-2 py-2">
                  {g.vizes.map((v) => (
                    <li key={v.vizId}>
                      <button
                        type="button"
                        onClick={() => openFormulasForViz(v.vizId)}
                        className="group flex w-full items-center justify-between gap-2 rounded-md border border-transparent px-2 py-1.5 text-left transition hover:border-amber-400/30 hover:bg-ink-800/60"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="rounded bg-ink-900 px-1.5 py-0.5 font-mono text-[10px] text-amber-300/90 group-hover:text-amber-200">
                            {v.vizId}
                          </span>
                          <span className="truncate text-xs text-slate-200">{v.label}</span>
                        </div>
                        <div className="flex flex-shrink-0 items-center gap-1.5 text-[10px] text-slate-500">
                          <Sigma className="h-3 w-3" />
                          <span className="font-mono">{v.formulas.length}</span>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
