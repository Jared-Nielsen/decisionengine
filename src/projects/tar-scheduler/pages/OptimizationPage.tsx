import { CheckCircle, AlertTriangle, XCircle } from 'lucide-react';
import { useTarSchedulerStore } from '../stores/useTarSchedulerStore';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

export function OptimizationPage() {
  const { scenarios, results, activeScenarioId, projects } = useTarSchedulerStore();
  const scenario = scenarios.find((s) => s.id === activeScenarioId)!;
  const result   = results[activeScenarioId];

  if (!result) return null;

  const isFeasible = result.status === 'feasible';
  const totalBudget = projects.reduce((s, p) => s + p.budget, 0);
  const totalCraftCost = projects.reduce((p, proj) => {
    const craftReq = proj.resourceRequirements.find((r) => r.resourceType === 'craft');
    return p + (craftReq?.avgDemand ?? 0) * proj.durationDays * 850;
  }, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Optimization Run</h1>
        <p className="text-xs text-slate-400">Scenario: {scenario.name}</p>
      </div>

      {/* Status panel */}
      <div className={`panel p-5 border ${isFeasible ? 'border-ok/30' : 'border-danger/30'}`}>
        <div className="flex items-center gap-4">
          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${isFeasible ? 'bg-ok/20' : 'bg-danger/20'}`}>
            {isFeasible
              ? <CheckCircle className="h-5 w-5 text-ok" />
              : <XCircle className="h-5 w-5 text-danger" />
            }
          </div>
          <div>
            <div className={`text-base font-bold ${isFeasible ? 'text-ok' : 'text-danger'}`}>
              {isFeasible ? 'Feasible Solution Found' : 'Infeasible — Constraint Violations'}
            </div>
            <div className="text-xs text-slate-400">Runtime: {result.runtimeSeconds}s · Objective: Maximize Margin – Risk Penalty – Resource Overload</div>
          </div>
          <div className="ml-auto text-right">
            <div className="text-xs text-slate-400">Objective Value</div>
            <div className={`text-lg font-bold ${isFeasible ? 'text-ok' : 'text-danger'}`}>
              {isFeasible ? '+' : ''}{fmt$(result.objectiveValue)}
            </div>
          </div>
        </div>
      </div>

      {/* Key outputs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="panel p-4">
          <div className="text-xs text-slate-400">Total Margin Impact</div>
          <div className="mt-1 text-xl font-bold text-white">{fmt$(result.totalMarginImpact)}</div>
        </div>
        <div className="panel p-4">
          <div className="text-xs text-slate-400">Risk-Adjusted Schedule</div>
          <div className="mt-1 text-xl font-bold text-white">P50</div>
        </div>
        <div className={`panel p-4 ${result.resourceConflicts.length > 0 ? 'border-danger/30' : ''}`}>
          <div className="text-xs text-slate-400">Resource Conflicts</div>
          <div className={`mt-1 text-xl font-bold ${result.resourceConflicts.length > 0 ? 'text-danger' : 'text-ok'}`}>
            {result.resourceConflicts.length}
          </div>
        </div>
        <div className={`panel p-4 ${result.regulatoryViolations > 0 ? 'border-danger/30' : ''}`}>
          <div className="text-xs text-slate-400">Regulatory Violations</div>
          <div className={`mt-1 text-xl font-bold ${result.regulatoryViolations > 0 ? 'text-danger' : 'text-ok'}`}>
            {result.regulatoryViolations}
          </div>
        </div>
      </div>

      {/* Resource conflicts detail */}
      {result.resourceConflicts.length > 0 && (
        <div className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">Resource Conflicts</h2>
          <div className="space-y-3">
            {result.resourceConflicts.map((c, i) => (
              <div key={i} className="rounded-lg border border-danger/20 bg-danger/5 p-3">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-danger" />
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-white capitalize">{c.resourceType} Overload — {c.date}</div>
                    <div className="mt-1 text-xs text-slate-300">
                      Demand: <span className="font-semibold text-danger">{c.demand}</span>
                      <span className="mx-2 text-slate-600">·</span>
                      Capacity: <span className="font-semibold text-ok">{c.capacity}</span>
                      <span className="mx-2 text-slate-600">·</span>
                      Overload: <span className="font-semibold text-warn">+{c.overloadBy}</span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {c.projects.map((pid) => {
                        const proj = projects.find((p) => p.id === pid);
                        return (
                          <span key={pid} className="pill border border-danger/30 bg-danger/10 text-danger text-[10px]">
                            {proj?.name ?? pid}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>
                {/* Resolution bar */}
                <div className="mt-3 text-xs">
                  <div className="mb-1 flex justify-between text-slate-400">
                    <span>Craft demand vs capacity</span>
                    <span>{c.demand}/{c.capacity}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded bg-ink-700">
                    <div className="h-full rounded bg-danger/70" style={{ width: `${Math.min(100, (c.demand / c.capacity) * 100)}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Budget summary */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Budget Summary</h2>
        <div className="space-y-2 text-xs">
          {projects.map((p) => {
            const budgetPct = Math.round((p.budget / totalBudget) * 100);
            return (
              <div key={p.id}>
                <div className="mb-0.5 flex items-center justify-between">
                  <span className="text-slate-300">{p.name}</span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-500">{p.type}</span>
                    <span className="font-semibold text-white">{fmt$(p.budget)}</span>
                  </div>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                  <div className="h-full rounded-full bg-accent/50" style={{ width: `${budgetPct}%` }} />
                </div>
              </div>
            );
          })}
          <div className="flex justify-between border-t border-ink-700 pt-2 font-semibold">
            <span className="text-slate-300">Total Project Budget</span>
            <span className="text-white">{fmt$(totalBudget)}</span>
          </div>
          <div className="flex justify-between text-slate-400">
            <span>Est. Craft Labor Cost</span>
            <span>{fmt$(totalCraftCost)}</span>
          </div>
        </div>
      </div>

      {/* Export options */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Export Options</h2>
        <div className="flex flex-wrap gap-2">
          {['Gantt Chart', 'Resource Curves', 'Constraint Violations', 'Priority Index Report'].map((label) => (
            <button
              key={label}
              className="btn border border-ink-600 text-slate-300 hover:border-ink-500 hover:text-white text-xs"
              onClick={() => {
                const rows = [['Project', 'Site', 'Start', 'Finish', 'Duration', 'Priority', 'Budget', 'Type']];
                projects.forEach((p) => {
                  const entry = scenario.schedule.find((e) => e.projectId === p.id);
                  rows.push([
                    p.name,
                    p.siteId,
                    entry?.startDate ?? '',
                    entry?.finishDate ?? '',
                    String(p.durationDays),
                    String(p.priorityIndex),
                    String(p.budget),
                    p.type,
                  ]);
                });
                const csv = rows.map((r) => r.map((c) => `"${c}"`).join(',')).join('\n');
                const blob = new Blob([csv], { type: 'text/csv' });
                const a = document.createElement('a');
                a.href = URL.createObjectURL(blob);
                a.download = `tar-scheduler-${scenario.id}-${label.toLowerCase().replace(/\s+/g, '-')}.csv`;
                a.click();
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
