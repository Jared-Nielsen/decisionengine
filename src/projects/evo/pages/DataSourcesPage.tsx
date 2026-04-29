import { CheckCircle2, AlertTriangle, XCircle, HelpCircle } from 'lucide-react';
import { useEVOStore } from '../stores/useEVOStore';
import type { IntegrationPipeline } from '../types';

const STATUS_ICON: Record<IntegrationPipeline['status'], React.ReactNode> = {
  OK:      <CheckCircle2 className="h-4 w-4 text-ok" />,
  STALE:   <AlertTriangle className="h-4 w-4 text-warn" />,
  ERROR:   <XCircle className="h-4 w-4 text-danger" />,
  UNKNOWN: <HelpCircle className="h-4 w-4 text-slate-400" />,
};

const STATUS_TEXT: Record<IntegrationPipeline['status'], string> = {
  OK: 'text-ok', STALE: 'text-warn', ERROR: 'text-danger', UNKNOWN: 'text-slate-400',
};

function fmtAge(isoStr: string): string {
  const ageSec = Math.round((Date.now() - new Date(isoStr).getTime()) / 1000);
  if (ageSec < 60) return `${ageSec}s ago`;
  if (ageSec < 3600) return `${Math.floor(ageSec / 60)}m ago`;
  if (ageSec < 86400) return `${Math.floor(ageSec / 3600)}h ago`;
  return `${Math.floor(ageSec / 86400)}d ago`;
}

const SOURCE_FAMILIES = [
  { label: 'AVEVA PI System', description: 'Process historian — 26,000+ synthesized tags across 13 refineries', tags: ['FLOW','TEMP','PRESS','QUALITY','VIBRATION'], color: 'border-accent/40 bg-accent/5' },
  { label: 'Seeq Analytics', description: 'Calculated KPIs, anomaly detections, operating envelopes on top of PI data', tags: ['EFFICIENCY','YIELD','ANOMALY_SCORE'], color: 'border-purple-500/40 bg-purple-500/5' },
  { label: 'DRA (Decision Resource Automation)', description: 'LP plan outputs, crude assay library, unit operating constraints', tags: ['LP_PLAN','CRUDE_ASSAY','CONSTRAINTS'], color: 'border-blue-400/40 bg-blue-400/5' },
  { label: 'SAP ERP', description: 'Equipment master, maintenance work orders, turnaround events, cost centers', tags: ['EQUIPMENT','WORK_ORDERS','TURNAROUNDS'], color: 'border-orange-400/40 bg-orange-400/5' },
  { label: 'Internal Economics Models', description: 'Spot/forward crude & product prices, crack spreads, margin scenarios', tags: ['CRUDE_PRICES','PRODUCT_PRICES','MARGINS'], color: 'border-green-400/40 bg-green-400/5' },
  { label: 'MPLX Logistics', description: 'Pipeline nominations, capacity, terminal inventory, tariffs', tags: ['NOMINATIONS','CAPACITY','INVENTORY'], color: 'border-yellow-400/40 bg-yellow-400/5' },
];

export function DataSourcesPage() {
  const pipelines = useEVOStore((s) => s.integrationPipelines) ?? [];
  const sites = useEVOStore((s) => s.sites) ?? [];
  const piTags = useEVOStore((s) => s.piTags) ?? [];

  const okCount = pipelines.filter(p => p.status === 'OK').length;
  const staleCount = pipelines.filter(p => p.status === 'STALE').length;
  const errorCount = pipelines.filter(p => p.status === 'ERROR').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold text-white">Data Source Inventory</h1>
        <p className="text-xs text-slate-400">
          Six data source families · {sites.length} refineries · {piTags.length.toLocaleString()} synthesized PI tags
        </p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        <KpiCard label="Pipelines" value={pipelines.length} />
        <KpiCard label="OK" value={okCount} textCls="text-ok" />
        <KpiCard label="Stale" value={staleCount} textCls="text-warn" />
        <KpiCard label="Error" value={errorCount} textCls="text-danger" />
        <KpiCard label="PI Tags" value={piTags.length} />
        <KpiCard label="Refineries" value={sites.length} />
      </div>

      {/* Source family cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SOURCE_FAMILIES.map(f => (
          <div key={f.label} className={`panel border ${f.color} p-4`}>
            <div className="mb-1 font-medium text-white text-sm">{f.label}</div>
            <p className="mb-2 text-xs text-slate-400">{f.description}</p>
            <div className="flex flex-wrap gap-1">
              {f.tags.map(t => (
                <span key={t} className="rounded bg-ink-800 px-2 py-0.5 font-mono text-[10px] text-accent">
                  {t}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Integration pipeline table */}
      <div>
        <h2 className="mb-2 text-sm font-semibold text-white">Integration Pipelines</h2>
        <div className="panel overflow-hidden p-0">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-ink-700 text-left text-slate-400">
                <th className="px-4 py-2 font-medium">Pipeline</th>
                <th className="px-4 py-2 font-medium">Source</th>
                <th className="px-4 py-2 font-medium">Interval</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Last Run</th>
                <th className="px-4 py-2 font-medium text-right">Latency</th>
                <th className="px-4 py-2 font-medium text-right">Records</th>
              </tr>
            </thead>
            <tbody>
              {pipelines.map((p, i) => (
                <tr key={p.name} className={`border-b border-ink-800 ${i % 2 === 0 ? '' : 'bg-ink-900/30'}`}>
                  <td className="px-4 py-2 font-medium text-white">{p.displayName}</td>
                  <td className="px-4 py-2 text-slate-400">{p.source}</td>
                  <td className="px-4 py-2 font-mono text-slate-300">{p.intervalLabel}</td>
                  <td className="px-4 py-2">
                    <span className={`flex items-center gap-1 ${STATUS_TEXT[p.status]}`}>
                      {STATUS_ICON[p.status]}
                      {p.status}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-slate-400">{fmtAge(p.lastRun)}</td>
                  <td className="px-4 py-2 text-right font-mono text-slate-300">{p.latencyMs.toLocaleString()} ms</td>
                  <td className="px-4 py-2 text-right font-mono text-slate-300">{p.recordsLastRun.toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
