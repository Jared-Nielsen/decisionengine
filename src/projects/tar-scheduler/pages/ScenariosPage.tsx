import { useTarSchedulerStore } from '../stores/useTarSchedulerStore';
import { formatDateRange } from '../lib/gantt';
import { CheckCircle, AlertTriangle } from 'lucide-react';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

export function ScenariosPage() {
  const { scenarios, results, projects, sites, activeScenarioId, setActiveScenario } = useTarSchedulerStore();

  const baseResult = results['scen-q3'];
  const deconResult = results['scen-deconflict'];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Scenarios</h1>
        <p className="text-xs text-slate-400">Compare planning scenarios and select active schedule</p>
      </div>

      {/* Scenario cards */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {scenarios.map((scenario) => {
          const result = results[scenario.id];
          const isActive = activeScenarioId === scenario.id;
          const isFeasible = result?.status === 'feasible';

          return (
            <div
              key={scenario.id}
              className={`panel p-4 transition-colors ${isActive ? 'border-accent/40' : 'hover:border-ink-600 cursor-pointer'}`}
              onClick={() => !isActive && setActiveScenario(scenario.id)}
            >
              <div className="mb-3 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-white">{scenario.name}</h2>
                    {isActive && (
                      <span className="pill border border-accent/40 bg-accent/10 text-accent text-[10px]">Active</span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400">{scenario.description}</p>
                  <div className="mt-1 text-[10px] text-slate-500">Created by {scenario.createdBy}</div>
                </div>
                <div className={`flex items-center gap-1.5 text-xs font-semibold ${isFeasible ? 'text-ok' : 'text-danger'}`}>
                  {isFeasible
                    ? <CheckCircle className="h-4 w-4" />
                    : <AlertTriangle className="h-4 w-4" />
                  }
                  {isFeasible ? 'Feasible' : 'Infeasible'}
                </div>
              </div>

              {result && (
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg bg-ink-800/50 px-3 py-2">
                    <div className="text-slate-500">Margin Impact</div>
                    <div className="mt-0.5 text-base font-bold text-white">{fmt$(result.totalMarginImpact)}</div>
                  </div>
                  <div className="rounded-lg bg-ink-800/50 px-3 py-2">
                    <div className="text-slate-500">Resource Conflicts</div>
                    <div className={`mt-0.5 text-base font-bold ${result.resourceConflicts.length > 0 ? 'text-danger' : 'text-ok'}`}>
                      {result.resourceConflicts.length}
                    </div>
                  </div>
                  <div className="rounded-lg bg-ink-800/50 px-3 py-2">
                    <div className="text-slate-500">Runtime</div>
                    <div className="mt-0.5 text-base font-bold text-white">{result.runtimeSeconds}s</div>
                  </div>
                  <div className="rounded-lg bg-ink-800/50 px-3 py-2">
                    <div className="text-slate-500">Reg. Violations</div>
                    <div className={`mt-0.5 text-base font-bold ${result.regulatoryViolations > 0 ? 'text-danger' : 'text-ok'}`}>
                      {result.regulatoryViolations}
                    </div>
                  </div>
                </div>
              )}

              {!isActive && (
                <button
                  onClick={(e) => { e.stopPropagation(); setActiveScenario(scenario.id); }}
                  className="btn-primary mt-3 w-full text-xs"
                >
                  Set as Active
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Delta comparison */}
      {baseResult && deconResult && (
        <div className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">Scenario Comparison</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-ink-700 text-left text-slate-400">
                  <th className="pb-2 font-medium">Project</th>
                  <th className="pb-2 font-medium">Site</th>
                  <th className="pb-2 font-medium">Baseline Window</th>
                  <th className="pb-2 font-medium">De-conflicted Window</th>
                  <th className="pb-2 text-right font-medium">Shift</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((proj) => {
                  const baseEntry = scenarios.find((s) => s.id === 'scen-q3')?.schedule.find((e) => e.projectId === proj.id);
                  const deconEntry = scenarios.find((s) => s.id === 'scen-deconflict')?.schedule.find((e) => e.projectId === proj.id);
                  if (!baseEntry || !deconEntry) return null;

                  const baseStart = new Date(baseEntry.startDate).getTime();
                  const deconStart = new Date(deconEntry.startDate).getTime();
                  const shiftDays = Math.round((deconStart - baseStart) / 86_400_000);

                  return (
                    <tr key={proj.id} className="border-b border-ink-700/40 hover:bg-ink-800/30">
                      <td className="py-2">
                        <div className="font-medium text-slate-200">{proj.name}</div>
                        <div className="text-slate-500">{proj.type}</div>
                      </td>
                      <td className="py-2 text-slate-400">{sites.find((s) => s.id === proj.siteId)?.name}</td>
                      <td className="py-2 font-mono text-slate-300">{formatDateRange(baseEntry.startDate, baseEntry.finishDate)}</td>
                      <td className="py-2 font-mono text-slate-300">{formatDateRange(deconEntry.startDate, deconEntry.finishDate)}</td>
                      <td className={`py-2 text-right font-mono font-semibold ${shiftDays > 0 ? 'text-warn' : shiftDays < 0 ? 'text-ok' : 'text-slate-500'}`}>
                        {shiftDays === 0 ? '—' : `${shiftDays > 0 ? '+' : ''}${shiftDays}d`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Objective function delta */}
          <div className="mt-4 flex items-center gap-4 rounded-lg border border-ok/20 bg-ok/5 px-4 py-3 text-xs">
            <CheckCircle className="h-4 w-4 shrink-0 text-ok" />
            <div>
              <span className="font-semibold text-ok">De-conflicted scenario eliminates all resource conflicts</span>
              <span className="ml-2 text-slate-400">by shifting FCC TAR +14 days.</span>
            </div>
            <div className="ml-auto text-right">
              <div className="text-slate-400">Additional margin unlocked</div>
              <div className="font-bold text-ok">
                +{fmt$(deconResult.totalMarginImpact - baseResult.totalMarginImpact)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Constraint summary */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Hard Constraints — All Projects</h2>
        <div className="space-y-2">
          {projects.flatMap((p) =>
            p.constraints
              .filter((c) => c.hardOrSoft === 'hard')
              .map((c) => (
                <div key={c.id} className="flex items-center gap-3 rounded border border-danger/20 bg-danger/5 px-3 py-2 text-xs">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-danger" />
                  <span className="font-medium text-danger capitalize">{c.type}</span>
                  <span className="flex-1 text-slate-300">{c.description}</span>
                  <span className="text-slate-500">{p.name}</span>
                </div>
              ))
          )}
        </div>
      </div>
    </div>
  );
}
