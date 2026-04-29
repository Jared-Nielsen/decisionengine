import { useTarSchedulerStore } from '../stores/useTarSchedulerStore';
import type { ResourceType } from '../types';

function fmt$(n: number): string {
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

const RESOURCE_TYPE_ORDER: ResourceType[] = ['craft', 'crane', 'NDE', 'scaffold', 'OEM'];

const TYPE_LABEL: Record<ResourceType, string> = {
  craft:   'Craft Labor',
  crane:   'Cranes',
  NDE:     'NDE Crews',
  scaffold:'Scaffold',
  OEM:     'OEM Technicians',
};

export function ResourcesPage() {
  const { resources, projects, scenarios, sites, activeScenarioId } = useTarSchedulerStore();
  const scenario = scenarios.find((s) => s.id === activeScenarioId)!;

  // Build peak demand per resource type across overlapping projects
  const peakByType: Record<ResourceType, { demand: number; projects: string[] }> = {
    craft:    { demand: 0, projects: [] },
    crane:    { demand: 0, projects: [] },
    NDE:      { demand: 0, projects: [] },
    scaffold: { demand: 0, projects: [] },
    OEM:      { demand: 0, projects: [] },
  };

  // Find peak overlap window (Sep 8–14: HCU + FCC + pump)
  for (const entry of scenario.schedule) {
    const proj = projects.find((p) => p.id === entry.projectId);
    if (!proj) continue;
    for (const req of proj.resourceRequirements) {
      peakByType[req.resourceType].demand += req.peakDemand;
      if (!peakByType[req.resourceType].projects.includes(proj.name)) {
        peakByType[req.resourceType].projects.push(proj.name);
      }
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Resources</h1>
        <p className="text-xs text-slate-400">Shared contractor pool across {sites.length} sites</p>
      </div>

      {/* Resource pool cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {RESOURCE_TYPE_ORDER.map((type) => {
          const res = resources.filter((r) => r.type === type);
          const sharedRes = res.find((r) => r.shared);
          const totalCapacity = res.reduce((s, r) => s + r.dailyCapacity, 0);
          const peak = peakByType[type];
          const utilizationPct = totalCapacity > 0 ? Math.round((peak.demand / totalCapacity) * 100) : 0;
          const overloaded = peak.demand > totalCapacity;

          return (
            <div key={type} className={`panel p-4 ${overloaded ? 'border-danger/30' : ''}`}>
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">{TYPE_LABEL[type]}</h3>
                <span className={`text-xs font-bold ${overloaded ? 'text-danger' : utilizationPct >= 80 ? 'text-warn' : 'text-ok'}`}>
                  {utilizationPct}% utilized
                </span>
              </div>

              {/* Utilization bar */}
              <div className="mb-3 h-2 w-full overflow-hidden rounded-full bg-ink-700">
                <div
                  className={`h-full rounded-full transition-all ${overloaded ? 'bg-danger/70' : utilizationPct >= 80 ? 'bg-warn/70' : 'bg-ok/70'}`}
                  style={{ width: `${Math.min(100, utilizationPct)}%` }}
                />
              </div>

              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Peak Demand</span>
                  <span className={`font-semibold ${overloaded ? 'text-danger' : 'text-white'}`}>
                    {peak.demand} {type === 'craft' ? 'workers' : 'units'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Capacity</span>
                  <span className="font-semibold text-ok">{totalCapacity}</span>
                </div>
                {sharedRes && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Cost Rate</span>
                    <span className="font-mono text-slate-300">{fmt$(sharedRes.costRate)}/day</span>
                  </div>
                )}
                {overloaded && (
                  <div className="mt-2 rounded border border-danger/20 bg-danger/5 px-2 py-1 text-danger">
                    Overload by {peak.demand - totalCapacity} · requires deconfliction
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Site-specific resources */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Site-Specific Resources</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-ink-700 text-left text-slate-400">
              <th className="pb-2 font-medium">Resource</th>
              <th className="pb-2 font-medium">Type</th>
              <th className="pb-2 font-medium">Site</th>
              <th className="pb-2 font-medium">Capacity</th>
              <th className="pb-2 font-medium">Shared</th>
              <th className="pb-2 text-right font-medium">Cost/Day</th>
            </tr>
          </thead>
          <tbody>
            {resources.map((r) => (
              <tr key={r.id} className="border-b border-ink-700/40 hover:bg-ink-800/30">
                <td className="py-2 font-medium text-slate-200">{r.name}</td>
                <td className="py-2 capitalize text-slate-400">{TYPE_LABEL[r.type]}</td>
                <td className="py-2 text-slate-400">
                  {r.siteId ? sites.find((s) => s.id === r.siteId)?.name : 'All Sites'}
                </td>
                <td className="py-2 font-mono text-slate-200">{r.dailyCapacity}</td>
                <td className="py-2">
                  {r.shared
                    ? <span className="pill border border-ok/30 bg-ok/10 text-ok">Shared</span>
                    : <span className="pill border border-ink-600 text-slate-500">Site-only</span>
                  }
                </td>
                <td className="py-2 text-right font-mono text-slate-300">{fmt$(r.costRate)}/day</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Project resource requirements */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Project Resource Requirements</h2>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-ink-700 text-left text-slate-400">
              <th className="pb-2 font-medium">Project</th>
              <th className="pb-2 text-center font-medium">Craft Peak</th>
              <th className="pb-2 text-center font-medium">Cranes</th>
              <th className="pb-2 text-center font-medium">NDE</th>
              <th className="pb-2 text-center font-medium">Scaffold</th>
              <th className="pb-2 text-center font-medium">OEM</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((p) => {
              const req = (type: ResourceType) => p.resourceRequirements.find((r) => r.resourceType === type);
              return (
                <tr key={p.id} className="border-b border-ink-700/40 hover:bg-ink-800/30">
                  <td className="py-2">
                    <div className="font-medium text-slate-200">{p.name}</div>
                    <div className="text-slate-500">{p.type} · {sites.find((s) => s.id === p.siteId)?.name}</div>
                  </td>
                  <td className="py-2 text-center font-mono text-slate-300">{req('craft')?.peakDemand ?? '—'}</td>
                  <td className="py-2 text-center font-mono text-slate-300">{req('crane')?.peakDemand ?? '—'}</td>
                  <td className="py-2 text-center font-mono text-slate-300">{req('NDE')?.peakDemand ?? '—'}</td>
                  <td className="py-2 text-center font-mono text-slate-300">{req('scaffold')?.peakDemand ?? '—'}</td>
                  <td className="py-2 text-center font-mono text-slate-300">{req('OEM')?.peakDemand ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
