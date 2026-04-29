import { useTarSchedulerStore } from '../stores/useTarSchedulerStore';
import { dateToPercent, durationToPercent, todayPercent, MONTHS_2026, TOTAL_DAYS, formatDateRange } from '../lib/gantt';
import { AlertTriangle, CheckCircle } from 'lucide-react';
import type { Project, OptimizationResult } from '../types';

const TYPE_COLOR: Record<string, string> = {
  TAR:         'bg-danger/70 border-danger/50',
  Capex:       'bg-accent/70 border-accent/50',
  Maintenance: 'bg-ok/70 border-ok/50',
};

const TYPE_TEXT: Record<string, string> = {
  TAR:         'text-danger',
  Capex:       'text-accent',
  Maintenance: 'text-ok',
};

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

export function DashboardPage() {
  const { sites, projects, scenarios, results, activeScenarioId, selectedProjectId,
          showRiskBands, showResourceHeatmap, setActiveScenario, setSelectedProject,
          toggleRiskBands, toggleResourceHeatmap } = useTarSchedulerStore();

  const scenario = scenarios.find((s) => s.id === activeScenarioId)!;
  const result   = results[activeScenarioId];
  const todayPct = todayPercent();

  const selectedProject = selectedProjectId
    ? projects.find((p) => p.id === selectedProjectId)
    : null;
  const selectedEntry = selectedProject
    ? scenario.schedule.find((e) => e.projectId === selectedProject.id)
    : null;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Multi-Site TAR & Capex Scheduler</h1>
          <p className="text-xs text-slate-400">Calendar Year 2026 · {projects.length} projects across {sites.length} sites</p>
        </div>
        {/* Scenario selector */}
        <div className="flex items-center gap-2">
          {scenarios.map((s) => (
            <button
              key={s.id}
              onClick={() => setActiveScenario(s.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors ${
                activeScenarioId === s.id
                  ? 'bg-accent-600 text-white'
                  : 'border border-ink-600 text-slate-400 hover:border-ink-500 hover:text-white'
              }`}
            >
              {s.name}
            </button>
          ))}
        </div>
      </div>

      {/* Optimization banner */}
      {result && (
        <div className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 text-xs ${
          result.status === 'feasible'
            ? 'border-ok/30 bg-ok/5 text-ok'
            : 'border-danger/30 bg-danger/5 text-danger'
        }`}>
          {result.status === 'feasible'
            ? <CheckCircle className="h-4 w-4 shrink-0" />
            : <AlertTriangle className="h-4 w-4 shrink-0" />
          }
          <span className="font-semibold">
            {result.status === 'feasible' ? 'Feasible' : 'Infeasible'} —{' '}
            {result.resourceConflicts.length > 0
              ? `${result.resourceConflicts.length} resource conflict${result.resourceConflicts.length > 1 ? 's' : ''} detected`
              : 'No resource conflicts'}
          </span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-300">Margin Impact: <span className="font-semibold text-white">{fmt$(result.totalMarginImpact)}</span></span>
          <span className="text-slate-400">·</span>
          <span className="text-slate-400">Runtime: {result.runtimeSeconds}s</span>
        </div>
      )}

      {/* Conflict alerts */}
      {result?.resourceConflicts.map((c, i) => (
        <div key={i} className="flex items-center gap-3 rounded-lg border border-warn/30 bg-warn/5 px-4 py-2 text-xs">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warn" />
          <span className="font-medium text-warn">Resource Conflict</span>
          <span className="text-slate-300">{c.resourceType} — {c.date}: <span className="font-semibold text-white">{c.demand}</span> demanded vs <span className="text-ok">{c.capacity}</span> capacity</span>
          <span className="ml-auto text-warn font-semibold">+{c.overloadBy} overload</span>
        </div>
      ))}

      {/* Toggles */}
      <div className="flex items-center gap-3 text-xs">
        <button
          onClick={toggleRiskBands}
          className={`rounded border px-3 py-1.5 transition-colors ${showRiskBands ? 'border-accent/40 bg-accent/10 text-accent' : 'border-ink-600 text-slate-400 hover:border-ink-500 hover:text-white'}`}
        >
          Risk Bands {showRiskBands ? 'ON' : 'OFF'}
        </button>
        <button
          onClick={toggleResourceHeatmap}
          className={`rounded border px-3 py-1.5 transition-colors ${showResourceHeatmap ? 'border-accent/40 bg-accent/10 text-accent' : 'border-ink-600 text-slate-400 hover:border-ink-500 hover:text-white'}`}
        >
          Resource Heatmap {showResourceHeatmap ? 'ON' : 'OFF'}
        </button>
        <div className="ml-auto flex items-center gap-3 text-slate-500">
          <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded bg-danger/70" /> TAR</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded bg-accent/70" /> Capex</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-4 rounded bg-ok/70" /> Maintenance</span>
        </div>
      </div>

      {/* Gantt chart */}
      <div className="panel overflow-x-auto p-4">
        {/* Month headers */}
        <div className="mb-2 flex text-xs text-slate-500" style={{ minWidth: 800 }}>
          <div className="w-40 shrink-0" />
          <div className="relative flex-1">
            {MONTHS_2026.map((m) => (
              <span
                key={m.label}
                className="absolute text-center"
                style={{
                  left: `${(MONTHS_2026.slice(0, MONTHS_2026.indexOf(m)).reduce((s, x) => s + x.days, 0) / TOTAL_DAYS) * 100}%`,
                  width: `${(m.days / TOTAL_DAYS) * 100}%`,
                }}
              >
                {m.label}
              </span>
            ))}
          </div>
        </div>

        {/* Month dividers + today line */}
        <div className="relative mb-3 h-px bg-ink-700" style={{ minWidth: 800 }}>
          <div className="absolute left-40 right-0 h-full">
            {MONTHS_2026.map((m, i) => {
              const leftPct = (MONTHS_2026.slice(0, i).reduce((s, x) => s + x.days, 0) / TOTAL_DAYS) * 100;
              return (
                <div
                  key={m.label}
                  className="absolute top-0 h-4 border-l border-ink-700"
                  style={{ left: `${leftPct}%` }}
                />
              );
            })}
          </div>
        </div>

        {/* Rows per site */}
        <div className="space-y-4" style={{ minWidth: 800 }}>
          {sites.map((site) => {
            const siteProjects = projects.filter((p) => p.siteId === site.id);
            return (
              <div key={site.id}>
                <div className="mb-1 flex items-center text-xs font-semibold text-slate-300">
                  <div className="w-40 shrink-0">{site.name}</div>
                </div>
                <div className="space-y-2">
                  {siteProjects.map((proj) => {
                    const entry = scenario.schedule.find((e) => e.projectId === proj.id);
                    if (!entry) return null;
                    const leftPct  = dateToPercent(entry.startDate);
                    const widthPct = durationToPercent(entry.startDate, entry.finishDate);
                    const p10Left  = dateToPercent(entry.p10Start);
                    const p90Left  = dateToPercent(entry.p90Start);
                    const p90W     = durationToPercent(entry.p90Start, entry.p90Finish);
                    const isSelected = selectedProjectId === proj.id;
                    const hasConflict = result?.resourceConflicts.some((c) => c.projects.includes(proj.id));

                    return (
                      <div key={proj.id} className="flex items-center">
                        <div className="w-40 shrink-0 pr-3 text-xs text-slate-400 truncate">
                          <span className={TYPE_TEXT[proj.type]}>{proj.type}</span>
                          {' '}· {proj.unitId}
                        </div>
                        <div className="relative flex-1 h-7">
                          {/* Today line */}
                          <div
                            className="absolute top-0 z-10 h-full w-px bg-accent/50"
                            style={{ left: `${todayPct}%` }}
                          />

                          {/* P10–P90 risk band */}
                          {showRiskBands && (
                            <div
                              className="absolute top-1 h-5 rounded bg-slate-600/20 border border-slate-600/30"
                              style={{ left: `${p10Left}%`, width: `${p90Left + p90W - p10Left}%` }}
                            />
                          )}

                          {/* Main bar */}
                          <button
                            onClick={() => setSelectedProject(isSelected ? null : proj.id)}
                            title={proj.name}
                            className={`absolute top-1 h-5 rounded border transition-all hover:brightness-110 ${
                              TYPE_COLOR[proj.type]
                            } ${isSelected ? 'ring-2 ring-white/40' : ''} ${hasConflict ? 'ring-2 ring-warn' : ''}`}
                            style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          >
                            <span className="px-1.5 text-[10px] font-semibold text-white truncate block">
                              {proj.name}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Resource heatmap */}
        {showResourceHeatmap && (
          <ResourceHeatmap scenarioId={activeScenarioId} />
        )}
      </div>

      {/* Hover/selected card */}
      {selectedProject && selectedEntry && (
        <ProjectCard project={selectedProject} entry={selectedEntry} result={result} />
      )}

      {/* KPI cards */}
      <div className="grid grid-cols-4 gap-3">
        <KpiCard label="Projects" value={String(projects.length)} />
        <KpiCard label="Sites" value={String(sites.length)} />
        <KpiCard label="Total Budget" value={fmt$(projects.reduce((s, p) => s + p.budget, 0))} />
        <KpiCard
          label="Resource Conflicts"
          value={String(result?.resourceConflicts.length ?? 0)}
          warn={!!result?.resourceConflicts.length}
        />
      </div>
    </div>
  );
}

function KpiCard({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`panel p-4 ${warn ? 'border-warn/30' : ''}`}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`mt-1 text-xl font-bold ${warn ? 'text-warn' : 'text-white'}`}>{value}</div>
    </div>
  );
}

function ProjectCard({ project, entry, result }: {
  project: Project;
  entry: { p10Finish: string; p50Finish: string; p90Finish: string; p10Start: string; p50Start: string; p90Start: string; startDate: string; finishDate: string };
  result: OptimizationResult | undefined;
}) {
  const craftReq = project.resourceRequirements.find((r) => r.resourceType === 'craft');
  const hasConflict = result?.resourceConflicts.some((c) => c.projects.includes(project.id));

  function fmt$(n: number): string {
    if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
    if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
    return `$${n}`;
  }

  return (
    <div className={`panel p-4 border ${hasConflict ? 'border-warn/40' : 'border-ink-700'}`}>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">{project.name}</h2>
          <div className="text-xs text-slate-400">{project.type} · Priority {project.priorityIndex}/100</div>
        </div>
        {hasConflict && (
          <span className="flex items-center gap-1 text-xs text-warn">
            <AlertTriangle className="h-3.5 w-3.5" /> Resource Conflict
          </span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
        <div><span className="text-slate-400">Planned Window:</span> <span className="text-slate-200">{formatDateRange(entry.startDate, entry.finishDate)}</span></div>
        <div><span className="text-slate-400">Duration:</span> <span className="text-slate-200">{project.durationDays} days (P50)</span></div>
        <div><span className="text-slate-400">Budget:</span> <span className="text-slate-200">{fmt$(project.budget)}</span></div>
        <div><span className="text-slate-400">Margin/day:</span> <span className="text-slate-200">{project.marginImpactPerDay ? fmt$(project.marginImpactPerDay) : '—'}</span></div>
        {craftReq && (
          <div><span className="text-slate-400">Craft Peak:</span> <span className="text-slate-200">{craftReq.peakDemand} workers</span></div>
        )}
        {project.regulatoryDeadline && (
          <div><span className="text-slate-400">Reg. Deadline:</span> <span className="text-warn">{project.regulatoryDeadline}</span></div>
        )}
      </div>
      {/* Risk bands */}
      <div className="mt-3 border-t border-ink-700 pt-3">
        <div className="mb-1 text-xs font-semibold text-slate-400">Risk Bands (P10 / P50 / P90)</div>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div>
            <span className="text-slate-500">Start: </span>
            <span className="font-mono text-slate-300">{entry.p10Start} / {entry.p50Start} / {entry.p90Start}</span>
          </div>
          <div>
            <span className="text-slate-500">Finish: </span>
            <span className="font-mono text-slate-300">{entry.p10Finish} / {entry.p50Finish} / {entry.p90Finish}</span>
          </div>
        </div>
      </div>
      {/* Constraints */}
      {project.constraints.length > 0 && (
        <div className="mt-3 border-t border-ink-700 pt-3">
          <div className="mb-1 text-xs font-semibold text-slate-400">Constraints</div>
          <div className="space-y-1">
            {project.constraints.map((c) => (
              <div key={c.id} className="flex items-start gap-2 text-xs">
                <span className={`shrink-0 rounded px-1 py-0.5 text-[10px] font-semibold ${c.hardOrSoft === 'hard' ? 'bg-danger/20 text-danger' : 'bg-warn/20 text-warn'}`}>
                  {c.hardOrSoft.toUpperCase()}
                </span>
                <span className="text-slate-300">{c.description}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ResourceHeatmap({ scenarioId }: { scenarioId: string }) {
  const { scenarios, projects } = useTarSchedulerStore();
  const scenario = scenarios.find((s) => s.id === scenarioId)!;

  const dailyCraft: Record<string, number> = {};

  for (const entry of scenario.schedule) {
    const proj = projects.find((p) => p.id === entry.projectId);
    if (!proj) continue;
    const craftReq = proj.resourceRequirements.find((r) => r.resourceType === 'craft');
    if (!craftReq) continue;

    const start = new Date(entry.startDate);
    const finish = new Date(entry.finishDate);
    const cur = new Date(start);
    while (cur <= finish) {
      const key = cur.toISOString().slice(0, 10);
      dailyCraft[key] = (dailyCraft[key] ?? 0) + craftReq.avgDemand;
      cur.setDate(cur.getDate() + 1);
    }
  }

  const capacity = 300;
  const weeks: { label: string; dates: string[] }[] = [];
  const start = new Date('2026-08-01');
  const end   = new Date('2026-10-31');
  let cur = new Date(start);
  while (cur <= end) {
    const weekDates: string[] = [];
    for (let d = 0; d < 7 && cur <= end; d++) {
      weekDates.push(cur.toISOString().slice(0, 10));
      cur.setDate(cur.getDate() + 1);
    }
    weeks.push({ label: weekDates[0].slice(5, 10), dates: weekDates });
  }

  return (
    <div className="mt-4 border-t border-ink-700 pt-4">
      <div className="mb-2 text-xs font-semibold text-slate-300">Craft Labor Demand — Aug through Oct</div>
      <div className="flex flex-wrap gap-1">
        {weeks.map((week) => {
          const demand = Math.max(...week.dates.map((d) => dailyCraft[d] ?? 0));
          const pct = demand / capacity;
          const cls = pct >= 1 ? 'bg-danger/70 text-white' : pct >= 0.8 ? 'bg-warn/70 text-white' : pct >= 0.5 ? 'bg-yellow-400/60 text-ink-900' : 'bg-ok/40 text-white';
          return (
            <div key={week.label} className={`flex flex-col items-center rounded px-2 py-1.5 text-center ${cls}`} style={{ minWidth: 48 }}>
              <span className="text-[10px] font-mono">{week.label}</span>
              <span className="text-[11px] font-bold">{demand || '—'}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex items-center gap-3 text-[10px] text-slate-500">
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-ok/40" /> &lt;150 craft</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-yellow-400/60" /> 150–240</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-warn/70" /> 240–300</span>
        <span className="flex items-center gap-1"><span className="h-2 w-3 rounded bg-danger/70" /> &gt;300 (overload)</span>
        <span className="ml-auto">Capacity: {capacity} craft</span>
      </div>
    </div>
  );
}
