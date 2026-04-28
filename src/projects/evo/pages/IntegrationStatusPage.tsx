import { useState } from 'react';
import { CheckCircle2, AlertTriangle, XCircle, HelpCircle, Wrench, Truck } from 'lucide-react';
import { useEVOStore } from '../stores/useEVOStore';
import type { LogisticsConstraint, SAPTurnaroundEvent, RefineryMarginCalculation } from '../types';

function fmtAge(isoStr: string): string {
  const ageSec = Math.round((Date.now() - new Date(isoStr).getTime()) / 1000);
  if (ageSec < 60) return `${ageSec}s`;
  if (ageSec < 3600) return `${Math.floor(ageSec / 60)}m`;
  if (ageSec < 86400) return `${Math.floor(ageSec / 3600)}h`;
  return `${Math.floor(ageSec / 86400)}d`;
}

function fmtDollar(n: number): string {
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`;
  if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
}

const STATUS_CONFIG = {
  OK:      { icon: <CheckCircle2 className="h-4 w-4 text-ok" />, dot: 'bg-ok', label: 'OK' },
  STALE:   { icon: <AlertTriangle className="h-4 w-4 text-warn" />, dot: 'bg-warn', label: 'Stale' },
  ERROR:   { icon: <XCircle className="h-4 w-4 text-danger" />, dot: 'bg-danger', label: 'Error' },
  UNKNOWN: { icon: <HelpCircle className="h-4 w-4 text-slate-400" />, dot: 'bg-slate-500', label: 'Unknown' },
} as const;

function MarginRow({ calc }: { calc: RefineryMarginCalculation }) {
  return (
    <tr className="border-b border-ink-800">
      <td className="px-4 py-2 font-mono text-xs text-white">{calc.siteCode}</td>
      <td className="px-4 py-2 text-right font-mono text-xs text-white">${calc.netMargin.toFixed(2)}</td>
      <td className="px-4 py-2 text-right font-mono text-xs">
        <span className={calc.marginVsPlan >= 0 ? 'text-ok' : 'text-danger'}>
          {calc.marginVsPlan >= 0 ? '+' : ''}{fmtDollar(calc.marginVsPlan)}/day
        </span>
      </td>
      {calc.isAlert && (
        <td className="px-4 py-2">
          <span className={`rounded px-1.5 py-0.5 text-[9px] font-semibold ${calc.alertSeverity === 'HIGH' ? 'bg-danger/20 text-danger' : 'bg-warn/20 text-warn'}`}>
            {calc.alertSeverity}
          </span>
        </td>
      )}
      {!calc.isAlert && <td />}
    </tr>
  );
}

function ConstraintRow({ c }: { c: LogisticsConstraint }) {
  const daysToStart = Math.round((new Date(c.startDate).getTime() - Date.now()) / 86400000);
  const daysLabel = daysToStart > 0 ? `In ${daysToStart}d` : daysToStart === 0 ? 'Today' : 'Active';
  return (
    <div className="flex items-start gap-3 rounded-md border border-ink-700 bg-ink-800/40 p-3 text-xs">
      <Truck className="mt-0.5 h-4 w-4 shrink-0 text-warn" />
      <div className="flex-1 min-w-0">
        <div className="font-medium text-white">{c.description}</div>
        <div className="mt-0.5 flex flex-wrap gap-3 text-slate-400">
          <span>{c.constraintType}</span>
          <span>{c.startDate} → {c.endDate}</span>
          <span>−{c.volumeReductionPct}% flow</span>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-mono text-warn">{c.marginImpactEstimate ? fmtDollar(c.marginImpactEstimate) + '/day' : '—'}</div>
        <div className="text-[10px] text-slate-500">{daysLabel}</div>
      </div>
    </div>
  );
}

function TARow({ ta }: { ta: SAPTurnaroundEvent }) {
  const daysToStart = Math.round((new Date(ta.plannedStartDate).getTime() - Date.now()) / 86400000);
  return (
    <div className="flex items-start gap-3 rounded-md border border-ink-700 bg-ink-800/40 p-3 text-xs">
      <Wrench className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
      <div className="flex-1 min-w-0">
        <div className="font-medium text-white">{ta.taName}</div>
        <div className="mt-0.5 flex flex-wrap gap-3 text-slate-400">
          <span className={`font-semibold ${ta.taType === 'MAJOR' ? 'text-danger' : 'text-warn'}`}>{ta.taType}</span>
          <span>{ta.plannedStartDate} → {ta.plannedEndDate}</span>
          <span>{ta.estimatedDurationDays}d</span>
          <span className={`capitalize ${ta.status === 'ACTIVE' ? 'text-ok' : ta.status === 'APPROVED' ? 'text-accent' : 'text-slate-400'}`}>{ta.status}</span>
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className="font-mono text-blue-400">{fmtDollar(ta.estimatedCostUSD)}</div>
        <div className="text-[10px] text-slate-500">
          {daysToStart > 0 ? `In ${daysToStart}d` : 'Active'} · Risk {ta.riskScore}
        </div>
      </div>
    </div>
  );
}

export function IntegrationStatusPage() {
  const pipelines = useEVOStore(s => s.integrationPipelines) ?? [];
  const margins = useEVOStore(s => s.marginCalculations) ?? [];
  const constraints = useEVOStore(s => s.logisticsConstraints) ?? [];
  const tas = useEVOStore(s => s.turnarounds) ?? [];
  const workOrders = useEVOStore(s => s.workOrders) ?? [];

  const [tab, setTab] = useState<'pipelines' | 'margins' | 'logistics' | 'maintenance'>('pipelines');

  const errorCount = pipelines.filter(p => p.status === 'ERROR').length;
  const staleCount = pipelines.filter(p => p.status === 'STALE').length;
  const alertMargins = margins.filter(m => m.isAlert);
  const openWOs = workOrders.filter(w => w.status === 'OPEN' || w.status === 'IN_PROGRESS');

  const tabs = [
    { key: 'pipelines', label: 'Pipeline Health', badge: errorCount + staleCount },
    { key: 'margins', label: 'Margin Alerts', badge: alertMargins.length },
    { key: 'logistics', label: 'Logistics', badge: constraints.length },
    { key: 'maintenance', label: 'Maintenance', badge: openWOs.length },
  ] as const;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-white">Integration & Operations Status</h1>
        <p className="text-xs text-slate-400">
          Live pipeline heartbeats, margin alerts, logistics constraints, and maintenance queue
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: 'Pipeline Errors', value: errorCount, cls: 'text-danger' },
          { label: 'Stale Pipelines', value: staleCount, cls: 'text-warn' },
          { label: 'Margin Alerts', value: alertMargins.length, cls: 'text-warn' },
          { label: 'Open Work Orders', value: openWOs.length, cls: 'text-accent' },
        ].map(k => (
          <div key={k.label} className="panel p-3">
            <div className={`text-2xl font-bold tabular-nums ${k.cls}`}>{k.value}</div>
            <div className="text-xs text-slate-400">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as typeof tab)}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs transition-colors ${
              tab === t.key ? 'bg-ink-800 text-white' : 'text-slate-400 hover:bg-ink-800/50 hover:text-slate-200'
            }`}
          >
            {t.label}
            {t.badge > 0 && (
              <span className="rounded-full bg-warn/20 px-1.5 py-0.5 text-[9px] font-bold text-warn">
                {t.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === 'pipelines' && (
        <div className="space-y-2">
          {pipelines.map(p => {
            const cfg = STATUS_CONFIG[p.status];
            const slaExceeded = (Date.now() - new Date(p.lastRun).getTime()) / 1000 > p.freshnessSlaSeconds;
            return (
              <div key={p.name} className={`panel flex items-center gap-3 p-3 ${slaExceeded ? 'border border-warn/30 bg-warn/5' : ''}`}>
                <span className={`h-2 w-2 shrink-0 rounded-full ${cfg.dot}`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-white">{p.displayName}</span>
                    <span className="text-xs text-slate-400">{p.source}</span>
                    {slaExceeded && <span className="text-[10px] font-semibold text-warn">SLA BREACH</span>}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-slate-400">
                    <span>Every {p.intervalLabel}</span>
                    <span>Alert: {p.alertThreshold}</span>
                    <span>{p.recordsLastRun.toLocaleString()} records</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className={`flex items-center justify-end gap-1 text-xs ${cfg.label === 'OK' ? 'text-ok' : cfg.label === 'Stale' ? 'text-warn' : 'text-danger'}`}>
                    {cfg.icon} {cfg.label}
                  </div>
                  <div className="text-[10px] text-slate-500">{fmtAge(p.lastRun)} ago · {p.latencyMs}ms</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'margins' && (
        <div className="space-y-3">
          {alertMargins.length === 0 && (
            <p className="text-sm text-slate-400">No margin alerts at current thresholds.</p>
          )}
          {alertMargins.length > 0 && (
            <div className="panel overflow-hidden p-0">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-ink-700 text-left text-slate-400">
                    <th className="px-4 py-2 font-medium">Site</th>
                    <th className="px-4 py-2 font-medium text-right">Net Margin</th>
                    <th className="px-4 py-2 font-medium text-right">vs Plan</th>
                    <th className="px-4 py-2 font-medium">Severity</th>
                  </tr>
                </thead>
                <tbody>
                  {alertMargins.map(m => <MarginRow key={m.calcId} calc={m} />)}
                </tbody>
              </table>
            </div>
          )}
          <div>
            <h3 className="mb-2 text-sm font-semibold text-white">All Refineries — Current Margin</h3>
            <div className="panel overflow-hidden p-0">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-ink-700 text-left text-slate-400">
                    <th className="px-4 py-2 font-medium">Site</th>
                    <th className="px-4 py-2 font-medium text-right">Net Margin $/bbl</th>
                    <th className="px-4 py-2 font-medium text-right">vs Plan ($/day)</th>
                    <th className="px-4 py-2 font-medium">Alert</th>
                  </tr>
                </thead>
                <tbody>
                  {margins.map(m => <MarginRow key={m.calcId} calc={m} />)}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'logistics' && (
        <div className="space-y-3">
          <div className="space-y-2">
            {constraints.length === 0 && <p className="text-sm text-slate-400">No active logistics constraints.</p>}
            {constraints.map(c => <ConstraintRow key={c.constraintId} c={c} />)}
          </div>
          <div className="mt-3">
            <h3 className="mb-2 text-sm font-semibold text-white">Upcoming Turnarounds</h3>
            <div className="space-y-2">
              {tas
                .filter(t => t.status !== 'COMPLETED')
                .sort((a, b) => a.plannedStartDate.localeCompare(b.plannedStartDate))
                .map(ta => <TARow key={ta.taId} ta={ta} />)
              }
            </div>
          </div>
        </div>
      )}

      {tab === 'maintenance' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-4 text-xs text-slate-400">
            {(['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'] as const).map(st => {
              const count = workOrders.filter(w => w.status === st).length;
              return (
                <span key={st}>
                  <span className="font-semibold text-white">{count}</span> {st.replace('_', ' ')}
                </span>
              );
            })}
          </div>
          <div className="panel overflow-hidden p-0">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-ink-700 text-left text-slate-400">
                  <th className="px-3 py-2 font-medium">WO#</th>
                  <th className="px-3 py-2 font-medium">Site</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Description</th>
                  <th className="px-3 py-2 font-medium">Priority</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium text-right">Est. Cost</th>
                </tr>
              </thead>
              <tbody>
                {workOrders.slice(0, 30).map((wo, i) => (
                  <tr key={wo.workOrderId} className={`border-b border-ink-800 ${i % 2 === 0 ? '' : 'bg-ink-900/30'}`}>
                    <td className="px-3 py-1.5 font-mono text-slate-400">{wo.workOrderId}</td>
                    <td className="px-3 py-1.5 font-mono text-white">{wo.siteCode}</td>
                    <td className="px-3 py-1.5">
                      <span className="rounded bg-ink-700 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">{wo.woType}</span>
                    </td>
                    <td className="px-3 py-1.5 text-slate-300 max-w-[200px] truncate">{wo.shortDescription}</td>
                    <td className="px-3 py-1.5">
                      <span className={`font-bold ${wo.priority === '1' ? 'text-danger' : wo.priority === '2' ? 'text-warn' : 'text-slate-400'}`}>
                        P{wo.priority}
                      </span>
                    </td>
                    <td className="px-3 py-1.5">
                      <span className={`capitalize text-[10px] ${
                        wo.status === 'IN_PROGRESS' ? 'text-accent' :
                        wo.status === 'COMPLETED' ? 'text-ok' :
                        wo.status === 'CANCELLED' ? 'text-slate-500' : 'text-slate-300'
                      }`}>
                        {wo.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-slate-300">
                      ${(wo.estimatedCost / 1000).toFixed(0)}K
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {workOrders.length > 30 && (
              <div className="border-t border-ink-700 px-4 py-2 text-xs text-slate-500">
                Showing 30 of {workOrders.length} work orders
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
