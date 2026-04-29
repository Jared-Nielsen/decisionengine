import { useTarSchedulerStore } from '../stores/useTarSchedulerStore';
import { formatDateRange } from '../lib/gantt';
import { AlertTriangle } from 'lucide-react';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

const TYPE_PILL: Record<string, string> = {
  TAR:         'border-danger/40 bg-danger/10 text-danger',
  Capex:       'border-accent/40 bg-accent/10 text-accent',
  Maintenance: 'border-ok/40 bg-ok/10 text-ok',
};

const CRIT_PILL = (score: number) =>
  score >= 85 ? 'text-danger' : score >= 70 ? 'text-warn' : score >= 55 ? 'text-yellow-400' : 'text-ok';

export function ProjectsPage() {
  const { projects, sites, scenarios, results, activeScenarioId } = useTarSchedulerStore();
  const scenario = scenarios.find((s) => s.id === activeScenarioId)!;
  const result   = results[activeScenarioId];

  const sorted = [...projects].sort((a, b) => b.priorityIndex - a.priorityIndex);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Projects</h1>
        <p className="text-xs text-slate-400">{projects.length} projects · sorted by Priority Index</p>
      </div>

      <div className="space-y-3">
        {sorted.map((proj) => {
          const entry = scenario.schedule.find((e) => e.projectId === proj.id);
          const site = sites.find((s) => s.id === proj.siteId);
          const craftReq = proj.resourceRequirements.find((r) => r.resourceType === 'craft');
          const hasConflict = result?.resourceConflicts.some((c) => c.projects.includes(proj.id));

          return (
            <div key={proj.id} className={`panel p-4 ${hasConflict ? 'border-warn/30' : ''}`}>
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className={`pill border ${TYPE_PILL[proj.type]}`}>{proj.type}</span>
                    <h2 className="text-sm font-semibold text-white">{proj.name}</h2>
                    {hasConflict && (
                      <span className="flex items-center gap-1 text-xs text-warn">
                        <AlertTriangle className="h-3 w-3" /> Conflict
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {site?.name} · {proj.unitId}
                    {proj.regulatoryDeadline && (
                      <span className="ml-2 text-warn">Reg. deadline: {proj.regulatoryDeadline}</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <div className={`text-xl font-bold ${CRIT_PILL(proj.priorityIndex)}`}>
                    {proj.priorityIndex}
                    <span className="text-sm font-normal text-slate-500">/100</span>
                  </div>
                  <div className="text-xs text-slate-500">Priority Index</div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-4">
                <div>
                  <div className="text-slate-500">Planned Window</div>
                  <div className="font-medium text-slate-200">
                    {entry ? formatDateRange(entry.startDate, entry.finishDate) : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500">Duration</div>
                  <div className="font-medium text-slate-200">{proj.durationDays} days</div>
                </div>
                <div>
                  <div className="text-slate-500">Budget</div>
                  <div className="font-medium text-slate-200">{fmt$(proj.budget)}</div>
                </div>
                <div>
                  <div className="text-slate-500">Margin / Day</div>
                  <div className="font-medium text-slate-200">
                    {proj.marginImpactPerDay ? fmt$(proj.marginImpactPerDay) : '—'}
                  </div>
                </div>
              </div>

              {/* Priority bar */}
              <div className="mt-3">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                  <div
                    className={`h-full rounded-full ${CRIT_PILL(proj.priorityIndex).replace('text-', 'bg-')}/70`}
                    style={{ width: `${proj.priorityIndex}%` }}
                  />
                </div>
              </div>

              {/* Resource summary */}
              <div className="mt-3 flex flex-wrap gap-3 text-xs">
                {proj.resourceRequirements.map((r) => (
                  <span key={r.resourceType} className="text-slate-400">
                    <span className="font-medium text-slate-200">{r.peakDemand}</span> {r.resourceType} peak
                  </span>
                ))}
              </div>

              {/* Constraints */}
              {proj.constraints.some((c) => c.hardOrSoft === 'hard') && (
                <div className="mt-3 flex flex-wrap gap-2 text-xs">
                  {proj.constraints.filter((c) => c.hardOrSoft === 'hard').map((c) => (
                    <span key={c.id} className="flex items-center gap-1 rounded border border-danger/30 bg-danger/5 px-2 py-0.5 text-danger">
                      <AlertTriangle className="h-3 w-3" /> {c.description}
                    </span>
                  ))}
                </div>
              )}

              {/* Risk bands */}
              {entry && (
                <div className="mt-3 border-t border-ink-700/60 pt-2 text-xs text-slate-500">
                  Slip risk: P50 +{proj.riskProfile.slipDistribution.p50}d · P90 +{proj.riskProfile.slipDistribution.p90}d
                  {craftReq && (
                    <span className="ml-3">Craft: {craftReq.peakDemand} peak / {craftReq.avgDemand} avg</span>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
