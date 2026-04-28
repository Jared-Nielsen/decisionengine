import { useState } from 'react';
import { ChevronRight, ChevronDown, Building2, Zap, Wrench, AlertTriangle, TrendingUp } from 'lucide-react';
import { useEVOStore } from '../stores/useEVOStore';
import type { EVOSite, EVOUnit } from '../types';

function marginColor(margin: number): string {
  if (margin >= 11) return 'text-ok';
  if (margin >= 8.5) return 'text-accent';
  if (margin >= 7) return 'text-warn';
  return 'text-danger';
}

function UnitRow({ unit }: {
  unit: EVOUnit;
}) {
  const [open, setOpen] = useState(false);
  const utilizationPct = unit.maxRateBPD > 0
    ? Math.round((unit.currentRateBPD / unit.maxRateBPD) * 100)
    : 0;

  return (
    <div className="border-b border-ink-800 last:border-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center gap-2 px-4 py-2 text-left hover:bg-ink-800/40"
      >
        {open ? <ChevronDown className="h-3 w-3 text-slate-500" /> : <ChevronRight className="h-3 w-3 text-slate-500" />}
        <Zap className="h-3.5 w-3.5 text-accent" />
        <span className="flex-1 font-mono text-xs text-slate-200">{unit.unitCode}</span>
        <span className="text-xs text-slate-400">{unit.unitType}</span>
        <span className={`ml-4 text-xs font-mono ${utilizationPct >= 90 ? 'text-ok' : utilizationPct >= 75 ? 'text-warn' : 'text-slate-400'}`}>
          {utilizationPct}%
        </span>
        {unit.isOnConstraint && (
          <span className="ml-2 rounded bg-warn/20 px-1.5 py-0.5 text-[9px] font-semibold text-warn">CONSTRAINED</span>
        )}
        {unit.nextTADate && (
          <span className="ml-2 text-[10px] text-slate-500">TA: {unit.nextTADate}</span>
        )}
      </button>

      {open && (
        <div className="ml-10 border-l border-ink-700 pl-3 pb-2 pr-4">
          <div className="mb-1 flex flex-wrap gap-4 py-1 text-xs text-slate-400">
            <span>Current: <span className="text-white font-mono">{unit.currentRateBPD.toLocaleString()} BPD</span></span>
            <span>Max: <span className="text-white font-mono">{unit.maxRateBPD.toLocaleString()} BPD</span></span>
            <span>Efficiency: <span className="text-white font-mono">{(unit.currentEfficiency * 100).toFixed(1)}%</span></span>
          </div>
          <div className="mt-1 text-[10px] text-slate-500 font-medium uppercase tracking-wider mb-1">Equipment ({unit.equipment.length})</div>
          <div className="grid grid-cols-2 gap-1">
            {unit.equipment.map(e => (
              <div key={e.assetExternalId} className="flex items-center gap-1.5 rounded bg-ink-800/40 px-2 py-1">
                <Wrench className="h-3 w-3 shrink-0 text-slate-500" />
                <span className="truncate text-[10px] text-slate-300">{e.description}</span>
                <span className={`ml-auto shrink-0 text-[9px] font-bold ${e.criticality === 'A' ? 'text-danger' : e.criticality === 'B' ? 'text-warn' : 'text-slate-500'}`}>
                  {e.criticality}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function SiteCard({ site }: { site: EVOSite }) {
  const [open, setOpen] = useState(false);
  const conditions = useEVOStore(s => s.seeqConditions) ?? [];
  const tas = useEVOStore(s => s.turnarounds) ?? [];

  const activeAnomalies = conditions.filter(c => c.siteCode === site.siteCode && c.isActive);
  const upcomingTAs = tas.filter(t => t.siteCode === site.siteCode && t.status !== 'COMPLETED');
  const margin = site.currentMarginPerBbl ?? 0;

  const totalCurrentRate = site.units.reduce((s, u) => {
    return u.unitCode.startsWith('CDU') ? s + u.currentRateBPD : s;
  }, 0);

  return (
    <div className="panel overflow-hidden p-0">
      <button
        onClick={() => setOpen(o => !o)}
        className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-ink-800/30"
      >
        {open ? <ChevronDown className="h-4 w-4 text-slate-500" /> : <ChevronRight className="h-4 w-4 text-slate-500" />}
        <Building2 className="h-4 w-4 text-accent" />
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-white text-sm">{site.name}</span>
            <span className="rounded bg-ink-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">{site.siteCode}</span>
            <span className="text-xs text-slate-500">{site.state}</span>
          </div>
          <div className="mt-0.5 flex items-center gap-4 text-xs text-slate-400">
            <span>{(site.capacityBPD / 1000).toFixed(0)} MBPD capacity</span>
            <span>{site.units.length} units</span>
            <span>{totalCurrentRate.toLocaleString()} BPD crude charge</span>
          </div>
        </div>
        <div className="text-right">
          <div className={`text-base font-bold tabular-nums ${marginColor(margin)}`}>
            ${margin.toFixed(2)}/bbl
          </div>
          <div className="text-[10px] text-slate-500">net margin</div>
        </div>
        {activeAnomalies.length > 0 && (
          <AlertTriangle className="h-4 w-4 text-warn" aria-label={`${activeAnomalies.length} active anomaly`} />
        )}
        {upcomingTAs.length > 0 && (
          <span className="rounded bg-blue-500/20 px-1.5 py-0.5 text-[9px] font-semibold text-blue-400">TA {upcomingTAs.length}</span>
        )}
      </button>

      {open && (
        <div className="border-t border-ink-700">
          {activeAnomalies.length > 0 && (
            <div className="border-b border-ink-700 bg-warn/5 px-4 py-2">
              {activeAnomalies.map(a => (
                <div key={a.seeqId} className="flex items-center gap-2 text-xs text-warn">
                  <AlertTriangle className="h-3 w-3 shrink-0" />
                  <span>{a.name}</span>
                  {a.assignedKpiImpact && (
                    <span className="ml-auto font-mono">
                      ${(Math.abs(a.assignedKpiImpact) / 1e6).toFixed(1)}M/day impact
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
          {upcomingTAs.length > 0 && (
            <div className="border-b border-ink-700 bg-blue-500/5 px-4 py-2">
              {upcomingTAs.map(ta => (
                <div key={ta.taId} className="flex items-center gap-2 text-xs text-blue-400">
                  <TrendingUp className="h-3 w-3 shrink-0" />
                  <span>{ta.taName}</span>
                  <span className="ml-auto text-slate-400">
                    {ta.plannedStartDate} · {ta.estimatedDurationDays}d · ${(ta.estimatedCostUSD / 1e6).toFixed(0)}M
                  </span>
                </div>
              ))}
            </div>
          )}
          <div>
            {site.units.map(u => (
              <UnitRow key={u.unitCode} unit={u} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function KnowledgeGraphPage() {
  const sites = useEVOStore(s => s.sites) ?? [];
  const [filter, setFilter] = useState('');

  const filtered = filter
    ? sites.filter(s =>
        s.name.toLowerCase().includes(filter.toLowerCase()) ||
        s.siteCode.toLowerCase().includes(filter.toLowerCase()) ||
        s.state.toLowerCase().includes(filter.toLowerCase()),
      )
    : sites;

  const totalUnits = sites.reduce((sum, s) => sum + s.units.length, 0);
  const totalEquip = sites.reduce((sum, s) =>
    sum + s.units.reduce((us, u) => us + u.equipment.length, 0), 0);
  const constrainedUnits = sites.reduce((sum, s) =>
    sum + s.units.filter(u => u.isOnConstraint).length, 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-white">Knowledge Graph — Asset Hierarchy</h1>
        <p className="text-xs text-slate-400">
          Company → Refinery → Process Unit → Equipment · {sites.length} sites · {totalUnits} units · {totalEquip} equipment nodes
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Refineries" value={sites.length} />
        <KpiCard label="Process Units" value={totalUnits} />
        <KpiCard label="Equipment Nodes" value={totalEquip} />
        <KpiCard label="On Constraint" value={constrainedUnits} textCls="text-warn" />
      </div>

      {/* Ontology legend */}
      <div className="panel flex flex-wrap gap-4 p-3 text-xs">
        <span className="flex items-center gap-1.5 text-slate-400">
          <Building2 className="h-3.5 w-3.5 text-accent" /> Refinery (Site)
        </span>
        <span className="flex items-center gap-1.5 text-slate-400">
          <Zap className="h-3.5 w-3.5 text-accent" /> Process Unit
        </span>
        <span className="flex items-center gap-1.5 text-slate-400">
          <Wrench className="h-3.5 w-3.5 text-slate-500" /> Equipment
        </span>
        <span className="flex items-center gap-1.5 text-slate-400">
          <AlertTriangle className="h-3.5 w-3.5 text-warn" /> Active Anomaly
        </span>
        <span className="flex items-center gap-1.5 text-slate-400">
          <TrendingUp className="h-3.5 w-3.5 text-blue-400" /> Turnaround
        </span>
      </div>

      {/* Search */}
      <input
        type="text"
        placeholder="Filter refineries by name, code, or state…"
        value={filter}
        onChange={e => setFilter(e.target.value)}
        className="w-full rounded-md border border-ink-700 bg-ink-800 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-accent focus:outline-none"
      />

      {/* Site cards */}
      <div className="space-y-2">
        {filtered.map(site => (
          <SiteCard key={site.siteCode} site={site} />
        ))}
        {filtered.length === 0 && (
          <p className="text-sm text-slate-400">No refineries match the filter.</p>
        )}
      </div>
    </div>
  );
}

function KpiCard({ label, value, textCls = 'text-white' }: { label: string; value: number; textCls?: string }) {
  return (
    <div className="panel p-3">
      <div className={`text-xl font-bold tabular-nums ${textCls}`}>{value.toLocaleString()}</div>
      <div className="text-xs text-slate-400">{label}</div>
    </div>
  );
}
