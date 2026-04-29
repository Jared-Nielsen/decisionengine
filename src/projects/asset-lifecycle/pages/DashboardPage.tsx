import { useState } from 'react';
import { AlertTriangle, ShieldAlert, DollarSign, Layers, Bell } from 'lucide-react';
import { useAssetLifecycleStore } from '../stores/useAssetLifecycleStore';
import type { AssetType, LifecycleStatus } from '../types';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

const STATUS_META: Record<LifecycleStatus, { label: string; bar: string; text: string; dot: string }> = {
  eol:             { label: 'Past EoS',      bar: 'bg-danger',       text: 'text-danger',       dot: 'bg-danger' },
  'eol-imminent':  { label: '<12 Months',    bar: 'bg-warn',         text: 'text-warn',         dot: 'bg-warn' },
  approaching:     { label: '1–2 Years',     bar: 'bg-yellow-400',   text: 'text-yellow-400',   dot: 'bg-yellow-400' },
  healthy:         { label: 'Healthy',       bar: 'bg-ok',           text: 'text-ok',           dot: 'bg-ok' },
  'non-refreshable': { label: 'Non-Refresh', bar: 'bg-slate-500',    text: 'text-slate-400',    dot: 'bg-slate-500' },
};

const TYPE_LABEL: Record<AssetType, string> = {
  firewall: 'Firewall', switch: 'Switch', router: 'Router', server: 'Server',
  storage: 'Storage', plc: 'PLC/DCS', rtu: 'RTU', 'industrial-switch': 'Ind. Switch',
  sensor: 'Sensor/Instrument', hmi: 'HMI',
};

const ASSET_TYPES: AssetType[] = [
  'firewall', 'switch', 'router', 'server', 'storage',
  'plc', 'rtu', 'industrial-switch', 'sensor', 'hmi',
];

export function DashboardPage() {
  const forecasted = useAssetLifecycleStore((s) => s.forecasted);
  const forecast = useAssetLifecycleStore((s) => s.forecast);
  const budgetThreshold = useAssetLifecycleStore((s) => s.budgetThreshold);
  const setBudgetThreshold = useAssetLifecycleStore((s) => s.setBudgetThreshold);
  const [editingThreshold, setEditingThreshold] = useState(false);
  const [thresholdInput, setThresholdInput] = useState('');

  if (!forecast) return null;

  const total = forecasted.length;
  const pastEol = forecasted.filter((a) => a.lifecycleStatus === 'eol').length;
  const imminent = forecasted.filter((a) => a.lifecycleStatus === 'eol-imminent').length;
  const maxCapex = Math.max(...forecast.baseline.map((y) => y.capex), 1);
  const exceededYears = forecast.baseline.filter((y) => y.capex > budgetThreshold);

  const statusOrder: LifecycleStatus[] = ['eol', 'eol-imminent', 'approaching', 'healthy', 'non-refreshable'];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Asset Lifecycle Dashboard</h1>
        <p className="text-xs text-slate-400">
          {total} assets tracked across IT and OT environments · forecast as of 2026-04-28
        </p>
      </div>

      {/* Budget threshold alert */}
      {exceededYears.length > 0 && (
        <div className="panel border-warn/40 bg-warn/5 flex flex-wrap items-center gap-3 p-4">
          <Bell className="h-4 w-4 shrink-0 text-warn" />
          <div className="flex-1 text-sm">
            <span className="font-semibold text-warn">Budget Threshold Alert — </span>
            <span className="text-slate-300">
              {exceededYears.length} year{exceededYears.length > 1 ? 's' : ''} exceed{exceededYears.length === 1 ? 's' : ''} your{' '}
              <span className="font-mono font-medium text-white">{fmt$(budgetThreshold)}</span> annual cap:{' '}
              {exceededYears.map((y) => (
                <span key={y.year} className="font-mono font-medium text-warn">
                  {y.year} ({fmt$(y.capex)}){' '}
                </span>
              ))}
            </span>
          </div>
          {editingThreshold ? (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                const n = Number(thresholdInput.replace(/[^0-9]/g, ''));
                if (n > 0) setBudgetThreshold(n);
                setEditingThreshold(false);
              }}
            >
              <input
                autoFocus
                type="number"
                min={0}
                step={50_000}
                defaultValue={budgetThreshold}
                onChange={(e) => setThresholdInput(e.target.value)}
                className="w-32 rounded border border-ink-600 bg-ink-800 px-2 py-1 font-mono text-xs text-white focus:border-warn/60 focus:outline-none"
              />
              <button type="submit" className="btn text-xs border border-warn/30 text-warn hover:bg-warn/10">Save</button>
              <button type="button" onClick={() => setEditingThreshold(false)} className="btn-ghost text-xs">Cancel</button>
            </form>
          ) : (
            <button
              onClick={() => { setThresholdInput(String(budgetThreshold)); setEditingThreshold(true); }}
              className="btn text-xs border border-warn/30 text-warn hover:bg-warn/10"
            >
              Set Threshold
            </button>
          )}
        </div>
      )}

      {/* No-alert state: threshold control still accessible when all years are under budget */}
      {exceededYears.length === 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-ink-700 bg-ink-800/30 px-4 py-2 text-xs text-slate-400">
          <Bell className="h-3.5 w-3.5 text-ok" />
          <span>All forecast years are within the <span className="font-mono text-white">{fmt$(budgetThreshold)}</span> annual budget threshold.</span>
          <button
            onClick={() => { setThresholdInput(String(budgetThreshold)); setEditingThreshold(true); }}
            className="ml-auto text-slate-500 underline hover:text-white"
          >
            {editingThreshold ? (
              <form
                className="flex items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const n = Number(thresholdInput.replace(/[^0-9]/g, ''));
                  if (n > 0) setBudgetThreshold(n);
                  setEditingThreshold(false);
                }}
              >
                <input
                  autoFocus
                  type="number"
                  min={0}
                  step={50_000}
                  defaultValue={budgetThreshold}
                  onChange={(e) => setThresholdInput(e.target.value)}
                  className="w-32 rounded border border-ink-600 bg-ink-800 px-2 py-1 font-mono text-xs text-white focus:outline-none"
                />
                <button type="submit" className="text-accent">Save</button>
                <button type="button" onClick={() => setEditingThreshold(false)} className="text-slate-500">Cancel</button>
              </form>
            ) : 'Change'}
          </button>
        </div>
      )}

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard icon={<Layers className="h-4 w-4 text-slate-400" />}
          label="Total Assets" value={String(total)} />
        <KpiCard icon={<ShieldAlert className="h-4 w-4 text-danger" />}
          label="Past EoS" value={String(pastEol)} textCls="text-danger" />
        <KpiCard icon={<AlertTriangle className="h-4 w-4 text-warn" />}
          label="EoS Within 12 Mo" value={String(imminent)} textCls="text-warn" />
        <KpiCard icon={<DollarSign className="h-4 w-4 text-yellow-400" />}
          label="5-Year CAPEX" value={fmt$(forecast.totalCapex5yr)} textCls="text-yellow-400" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* 5-Year Budget Curve */}
        <div className="panel p-4">
          <h2 className="mb-1 text-sm font-semibold text-white">5-Year CAPEX Forecast</h2>
          <p className="mb-4 text-xs text-slate-400">Inflation-adjusted replacement cost by year</p>
          <div className="space-y-3">
            {forecast.baseline.map((yr) => {
              const pct = maxCapex ? Math.round((yr.capex / maxCapex) * 100) : 0;
              const isUrgent = yr.capex === maxCapex;
              return (
                <div key={yr.year}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className="font-mono text-slate-300">{yr.year}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-400">{yr.replacements.length} replacements</span>
                      <span className={`font-semibold ${isUrgent ? 'text-danger' : 'text-white'}`}>
                        {fmt$(yr.capex)}
                      </span>
                    </div>
                  </div>
                  <div className="h-5 w-full overflow-hidden rounded bg-ink-700">
                    <div
                      className={`flex h-full items-center px-2 text-xs font-medium transition-all ${
                        isUrgent ? 'bg-danger/80 text-white' : 'bg-accent-600/70 text-ink-950'
                      }`}
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-ink-700 pt-3 text-xs">
            <span className="text-slate-400">Annual OPEX (maintenance contracts)</span>
            <span className="font-semibold text-white">{fmt$(forecast.totalAnnualOpex)}/yr</span>
          </div>
        </div>

        {/* Lifecycle Status Distribution */}
        <div className="panel p-4">
          <h2 className="mb-1 text-sm font-semibold text-white">Lifecycle Status Distribution</h2>
          <p className="mb-4 text-xs text-slate-400">All assets by EoS proximity</p>
          <div className="space-y-3">
            {statusOrder.map((status) => {
              const count = forecasted.filter((a) => a.lifecycleStatus === status).length;
              const pct = total ? Math.round((count / total) * 100) : 0;
              const meta = STATUS_META[status];
              return (
                <div key={status}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className={`font-medium ${meta.text}`}>{meta.label}</span>
                    <span className="text-slate-400">{count} assets · {pct}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-ink-700">
                    <div
                      className={`h-full rounded-full ${meta.bar} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Asset Aging Heatmap by Type */}
      <div className="panel p-4">
        <h2 className="mb-1 text-sm font-semibold text-white">Asset Aging by Type</h2>
        <p className="mb-3 text-xs text-slate-400">Count and lifecycle status per asset category</p>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-ink-700 text-left text-slate-400">
                <th className="pb-2 font-medium">Type</th>
                <th className="pb-2 text-center font-medium">Total</th>
                <th className="pb-2 text-center font-medium text-danger">Past EoS</th>
                <th className="pb-2 text-center font-medium text-warn">&lt;12 Mo</th>
                <th className="pb-2 text-center font-medium text-yellow-400">1–2 Yr</th>
                <th className="pb-2 text-center font-medium text-ok">Healthy</th>
                <th className="pb-2 font-medium">Avg Risk</th>
              </tr>
            </thead>
            <tbody>
              {ASSET_TYPES.map((type) => {
                const group = forecasted.filter((a) => a.type === type);
                if (group.length === 0) return null;
                const avgRisk = Math.round(group.reduce((s, a) => s + a.riskScore, 0) / group.length);
                const riskCls = avgRisk >= 70 ? 'text-danger' : avgRisk >= 50 ? 'text-warn' : avgRisk >= 30 ? 'text-yellow-400' : 'text-ok';
                return (
                  <tr key={type} className="border-b border-ink-700/50 hover:bg-ink-800/30">
                    <td className="py-2 font-medium text-slate-200">{TYPE_LABEL[type]}</td>
                    <td className="py-2 text-center text-slate-300">{group.length}</td>
                    <td className="py-2 text-center text-danger">
                      {group.filter((a) => a.lifecycleStatus === 'eol').length || '–'}
                    </td>
                    <td className="py-2 text-center text-warn">
                      {group.filter((a) => a.lifecycleStatus === 'eol-imminent').length || '–'}
                    </td>
                    <td className="py-2 text-center text-yellow-400">
                      {group.filter((a) => a.lifecycleStatus === 'approaching').length || '–'}
                    </td>
                    <td className="py-2 text-center text-ok">
                      {group.filter((a) => a.lifecycleStatus === 'healthy').length || '–'}
                    </td>
                    <td className="py-2">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-ink-700">
                          <div
                            className={`h-full rounded-full ${avgRisk >= 70 ? 'bg-danger' : avgRisk >= 50 ? 'bg-warn' : avgRisk >= 30 ? 'bg-yellow-400' : 'bg-ok'}`}
                            style={{ width: `${avgRisk}%` }}
                          />
                        </div>
                        <span className={`font-mono font-medium ${riskCls}`}>{avgRisk}</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top risk assets */}
      <div className="panel p-4">
        <h2 className="mb-1 text-sm font-semibold text-white">Top Priority Assets</h2>
        <p className="mb-3 text-xs text-slate-400">Highest risk score requiring immediate planning</p>
        <div className="space-y-2">
          {[...forecasted]
            .sort((a, b) => b.riskScore - a.riskScore)
            .slice(0, 6)
            .map((a) => {
              const meta = STATUS_META[a.lifecycleStatus];
              return (
                <div key={a.id} className="flex items-center gap-3 rounded-lg border border-ink-700 bg-ink-800/40 px-3 py-2 text-xs">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  <div className="min-w-0 flex-1">
                    <span className="font-medium text-slate-200">{a.name}</span>
                    <span className="ml-2 text-slate-500">{a.vendor} {a.model}</span>
                  </div>
                  <span className="shrink-0 text-slate-400">{a.location}</span>
                  <span className={`shrink-0 pill border ${
                    a.lifecycleStatus === 'eol' ? 'border-danger/30 bg-danger/10 text-danger' :
                    a.lifecycleStatus === 'eol-imminent' ? 'border-warn/30 bg-warn/10 text-warn' :
                    'border-yellow-400/30 bg-yellow-400/10 text-yellow-400'
                  }`}>
                    {meta.label}
                  </span>
                  <span className={`shrink-0 font-mono font-bold ${
                    a.riskScore >= 70 ? 'text-danger' : a.riskScore >= 50 ? 'text-warn' : 'text-yellow-400'
                  }`}>
                    {a.riskScore}
                  </span>
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  icon, label, value, textCls = 'text-white',
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  textCls?: string;
}) {
  return (
    <div className="panel p-4">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        {icon}
        <span>{label}</span>
      </div>
      <div className={`mt-1 text-2xl font-bold ${textCls}`}>{value}</div>
    </div>
  );
}
