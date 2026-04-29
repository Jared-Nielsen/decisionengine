import { useMemo, useState, useCallback } from 'react';
import { Search, Copy, Check, FlaskConical, Play } from 'lucide-react';
import { useReferenceManifest } from './useReferenceManifest';
import type { TestCase } from '@/projects/reference-types';

type StatusFilter = 'all' | 'covered' | 'partial' | 'planned';

const STATUS_STYLES: Record<NonNullable<TestCase['status']>, string> = {
  covered: 'bg-ok/15 text-ok border-ok/30',
  partial: 'bg-warn/15 text-warn border-warn/30',
  planned: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

interface GroupSummary {
  group: string;
  count: number;
  covered: number;
  partial: number;
  planned: number;
}

export function TestCasesPage() {
  const { manifest } = useReferenceManifest();
  const cases = manifest.testCases;

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const filtered = useMemo<TestCase[]>(() => {
    const q = search.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter !== 'all' && (c.status ?? 'planned') !== statusFilter) return false;
      if (!q) return true;
      const hay = [
        c.title,
        c.rationale,
        c.id,
        c.group,
        c.implementedAt ?? '',
        ...c.inputs.map((i) => `${i.label} ${i.value}`),
        ...c.expects.map((e) => `${e.label} ${e.value}`),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [cases, statusFilter, search]);

  const groups = useMemo<GroupSummary[]>(() => {
    const map = new Map<string, GroupSummary>();
    for (const c of filtered) {
      const g = map.get(c.group) ?? { group: c.group, count: 0, covered: 0, partial: 0, planned: 0 };
      g.count += 1;
      const s = c.status ?? 'planned';
      if (s === 'covered') g.covered += 1;
      else if (s === 'partial') g.partial += 1;
      else g.planned += 1;
      map.set(c.group, g);
    }
    return [...map.values()].sort((a, b) => a.group.localeCompare(b.group));
  }, [filtered]);

  const totals = useMemo(() => {
    let covered = 0;
    let partial = 0;
    let planned = 0;
    for (const c of cases) {
      const s = c.status ?? 'planned';
      if (s === 'covered') covered += 1;
      else if (s === 'partial') partial += 1;
      else planned += 1;
    }
    const total = cases.length || 1;
    return {
      covered,
      partial,
      planned,
      total: cases.length,
      pctCovered: (covered / total) * 100,
      pctPartial: (partial / total) * 100,
      pctPlanned: (planned / total) * 100,
    };
  }, [cases]);

  // Pick the first available case if nothing is selected (or selection has been filtered out).
  const visibleByGroup = useMemo<Map<string, TestCase[]>>(() => {
    const map = new Map<string, TestCase[]>();
    for (const c of filtered) {
      const arr = map.get(c.group) ?? [];
      arr.push(c);
      map.set(c.group, arr);
    }
    return map;
  }, [filtered]);

  const effectiveGroup =
    activeGroup && visibleByGroup.has(activeGroup) ? activeGroup : groups[0]?.group ?? null;

  const groupCases: TestCase[] = effectiveGroup ? visibleByGroup.get(effectiveGroup) ?? [] : [];
  const effectiveCase: TestCase | null =
    groupCases.find((c) => c.id === activeCaseId) ?? groupCases[0] ?? null;

  const handleCopy = useCallback(async (path: string) => {
    try {
      await navigator.clipboard.writeText(path);
      setCopied(path);
      window.setTimeout(() => setCopied(null), 1400);
    } catch {
      // ignore — older browsers
    }
  }, []);

  return (
    <div className="space-y-3">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-white">{manifest.engineName} · Test Cases</h2>
          <p className="text-sm text-slate-400">
            Engineer-verifiable scenarios that prove every failure-mode pathway and cross-cutting
            feature behaves as documented.
          </p>
        </div>
        <div className="hidden gap-1 text-right text-xs text-slate-400 sm:flex sm:flex-col">
          <span>
            <span className="font-semibold text-white">{totals.total}</span> total cases
          </span>
          <span>
            <span className="text-ok">{totals.covered} covered</span> ·{' '}
            <span className="text-warn">{totals.partial} partial</span> ·{' '}
            <span className="text-slate-300">{totals.planned} planned</span>
          </span>
        </div>
      </header>

      {/* Coverage bar */}
      <div className="panel p-3">
        <div className="mb-1 flex items-center justify-between text-[11px] uppercase tracking-wider text-slate-500">
          <span>Coverage</span>
          <span>
            {Math.round(totals.pctCovered)}% covered · {Math.round(totals.pctPartial)}% partial ·{' '}
            {Math.round(totals.pctPlanned)}% planned
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-ink-850">
          <div className="flex h-full">
            <div
              className="h-full bg-ok transition-all"
              style={{ width: `${totals.pctCovered}%` }}
              title={`${totals.covered} covered`}
            />
            <div
              className="h-full bg-warn transition-all"
              style={{ width: `${totals.pctPartial}%` }}
              title={`${totals.partial} partial`}
            />
            <div
              className="h-full bg-slate-500 transition-all"
              style={{ width: `${totals.pctPlanned}%` }}
              title={`${totals.planned} planned`}
            />
          </div>
        </div>
      </div>

      {/* Filter strip */}
      <div className="panel flex flex-wrap items-center gap-2 p-2">
        <div className="flex items-center gap-1">
          {(['all', 'covered', 'partial', 'planned'] as StatusFilter[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`pill border capitalize ${
                statusFilter === s
                  ? 'border-accent-500/50 bg-accent-500/15 text-accent-400'
                  : 'border-ink-700 text-slate-300 hover:bg-ink-800'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <div className="ml-auto flex flex-1 items-center gap-1.5 rounded-md border border-ink-700 bg-ink-850 px-2 py-1 text-sm">
          <Search className="h-3.5 w-3.5 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, inputs, expects, implementation path…"
            className="w-full bg-transparent text-slate-200 placeholder:text-slate-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Two-column body */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[15rem,1fr]">
        {/* Sub-left-nav by group */}
        <aside className="panel p-2">
          <div className="mb-1 px-1 text-[10px] uppercase tracking-wider text-slate-500">
            Failure mode / feature
          </div>
          {groups.length === 0 ? (
            <div className="px-2 py-3 text-xs text-slate-500">No cases match the current filter.</div>
          ) : (
            <ul className="space-y-0.5">
              {groups.map((g) => (
                <li key={g.group}>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveGroup(g.group);
                      setActiveCaseId(null);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm transition-colors ${
                      effectiveGroup === g.group
                        ? 'bg-ink-800 text-white'
                        : 'text-slate-300 hover:bg-ink-800 hover:text-white'
                    }`}
                  >
                    <span className="truncate">{g.group}</span>
                    <span className="pill border border-ink-700 bg-ink-850 text-slate-400">
                      {g.count}
                    </span>
                  </button>
                  {effectiveGroup === g.group && (
                    <ul className="mt-0.5 ml-2 space-y-0.5 border-l border-ink-700 pl-2">
                      {(visibleByGroup.get(g.group) ?? []).map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            onClick={() => setActiveCaseId(c.id)}
                            className={`flex w-full items-center gap-2 rounded px-2 py-1 text-left text-xs transition-colors ${
                              effectiveCase?.id === c.id
                                ? 'bg-accent-500/10 text-accent-400'
                                : 'text-slate-400 hover:bg-ink-800 hover:text-slate-200'
                            }`}
                          >
                            <FlaskConical className="h-3 w-3 shrink-0" />
                            <span className="truncate">{c.title}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
        </aside>

        {/* Selected case */}
        <section className="min-w-0 space-y-3">
          {effectiveCase ? (
            <CaseCard
              testCase={effectiveCase}
              copied={copied}
              onCopy={handleCopy}
            />
          ) : (
            <div className="panel p-6 text-center text-sm text-slate-500">
              No cases match the current filter.
            </div>
          )}

          {/* Other cases in this group, condensed */}
          {effectiveGroup && groupCases.length > 1 && (
            <div className="space-y-2">
              <div className="px-1 text-[10px] uppercase tracking-wider text-slate-500">
                Other cases in “{effectiveGroup}”
              </div>
              <ul className="space-y-2">
                {groupCases
                  .filter((c) => c.id !== effectiveCase?.id)
                  .map((c) => (
                    <li key={c.id}>
                      <button
                        type="button"
                        onClick={() => setActiveCaseId(c.id)}
                        className="panel panel-hover flex w-full items-center justify-between gap-3 px-3 py-2 text-left"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm text-white">{c.title}</div>
                          <div className="truncate text-xs text-slate-400">{c.rationale}</div>
                        </div>
                        <StatusPill status={c.status ?? 'planned'} />
                      </button>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CaseCard({
  testCase,
  copied,
  onCopy,
}: {
  testCase: TestCase;
  copied: string | null;
  onCopy: (path: string) => void;
}) {
  const status = testCase.status ?? 'planned';
  return (
    <article className="panel p-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-slate-500">
            <span className="font-mono text-accent-400">{testCase.group}</span>
            <span>·</span>
            <span className="font-mono">{testCase.id}</span>
          </div>
          <h3 className="mt-0.5 text-lg font-semibold text-white">{testCase.title}</h3>
          <p className="mt-1 text-sm text-slate-300">{testCase.rationale}</p>
        </div>
        <StatusPill status={status} />
      </header>

      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <KvTable title="Inputs" rows={testCase.inputs} />
        <KvTable title="Expects" rows={testCase.expects} />
      </div>

      <div className="mt-4 grid gap-3 md:grid-cols-[1fr,auto]">
        <div className="panel border-ink-700 bg-ink-850/60 p-3">
          <div className="text-[11px] uppercase tracking-wider text-slate-500">Implemented at</div>
          <div className="mt-1 flex items-start justify-between gap-2">
            <code className="break-all font-mono text-xs text-accent-400">
              {testCase.implementedAt ?? '—'}
            </code>
            {testCase.implementedAt && (
              <button
                type="button"
                onClick={() => onCopy(testCase.implementedAt as string)}
                className="btn-ghost shrink-0 px-2 py-1 text-[11px]"
                title="Copy path"
              >
                {copied === testCase.implementedAt ? (
                  <>
                    <Check className="h-3 w-3" /> Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" /> Copy
                  </>
                )}
              </button>
            )}
          </div>
        </div>
        {testCase.runKey && (
          <div className="flex items-center">
            <button
              type="button"
              onClick={() =>
                window.alert(
                  `scenario "${testCase.runKey}" will be loaded — wire up in a follow-up`,
                )
              }
              className="btn-primary"
            >
              <Play className="h-3.5 w-3.5" />
              Load scenario into demo data
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

function StatusPill({ status }: { status: NonNullable<TestCase['status']> }) {
  return (
    <span className={`pill border capitalize ${STATUS_STYLES[status]}`}>{status}</span>
  );
}

function KvTable({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: string }[];
}) {
  return (
    <div className="panel border-ink-700 bg-ink-850/60 p-3">
      <div className="mb-2 text-[11px] uppercase tracking-wider text-slate-500">{title}</div>
      {rows.length === 0 ? (
        <div className="text-xs text-slate-500">— none —</div>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((r, i) => (
            <li
              key={`${r.label}-${i}`}
              className="grid grid-cols-[minmax(0,9rem),1fr] items-baseline gap-2"
            >
              <span className="truncate text-xs text-slate-400">{r.label}</span>
              <code className="break-words font-mono text-xs text-slate-200">{r.value}</code>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
