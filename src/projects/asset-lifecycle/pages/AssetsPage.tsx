import { useState } from 'react';
import { Download } from 'lucide-react';
import { useAssetLifecycleStore } from '../stores/useAssetLifecycleStore';
import { exportAssets } from '../lib/export';
import type { AssetClass, AssetType, CriticalityRating, ForecastedAsset, LifecycleStatus } from '../types';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

const STATUS_META: Record<LifecycleStatus, { label: string; pill: string }> = {
  eol:             { label: 'Past EoS',      pill: 'border-danger/30 bg-danger/10 text-danger' },
  'eol-imminent':  { label: '<12 Mo',        pill: 'border-warn/30 bg-warn/10 text-warn' },
  approaching:     { label: '1–2 Yr',        pill: 'border-yellow-400/30 bg-yellow-400/10 text-yellow-400' },
  healthy:         { label: 'Healthy',       pill: 'border-ok/30 bg-ok/10 text-ok' },
  'non-refreshable': { label: 'Non-Refresh', pill: 'border-slate-500/30 bg-slate-500/10 text-slate-400' },
};

const CRIT_META: Record<CriticalityRating, { label: string; cls: string }> = {
  critical: { label: 'Critical', cls: 'text-danger' },
  high:     { label: 'High',     cls: 'text-warn' },
  medium:   { label: 'Medium',   cls: 'text-yellow-400' },
  low:      { label: 'Low',      cls: 'text-ok' },
};

const TYPE_LABEL: Record<AssetType, string> = {
  firewall: 'Firewall', switch: 'Switch', router: 'Router', server: 'Server',
  storage: 'Storage', plc: 'PLC/DCS', rtu: 'RTU', 'industrial-switch': 'Ind. Switch',
  sensor: 'Sensor', hmi: 'HMI',
};

const STATUSES: LifecycleStatus[] = ['eol', 'eol-imminent', 'approaching', 'healthy', 'non-refreshable'];
const CLASSES: AssetClass[] = ['IT', 'OT'];

export function AssetsPage() {
  const forecasted = useAssetLifecycleStore((s) => s.forecasted);
  const [filterClass, setFilterClass] = useState<AssetClass | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<LifecycleStatus | 'all'>('all');
  const [filterCrit, setFilterCrit] = useState<CriticalityRating | 'all'>('all');
  const [sortKey, setSortKey] = useState<keyof ForecastedAsset>('riskScore');
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = forecasted
    .filter((a) => filterClass === 'all' || a.assetClass === filterClass)
    .filter((a) => filterStatus === 'all' || a.lifecycleStatus === filterStatus)
    .filter((a) => filterCrit === 'all' || a.criticality === filterCrit)
    .sort((a, b) => {
      const av = a[sortKey] as number | string;
      const bv = b[sortKey] as number | string;
      const cmp = av < bv ? -1 : av > bv ? 1 : 0;
      return sortAsc ? cmp : -cmp;
    });

  function toggleSort(key: keyof ForecastedAsset) {
    if (sortKey === key) setSortAsc((v) => !v);
    else { setSortKey(key); setSortAsc(false); }
  }

  function SortTh({ col, label }: { col: keyof ForecastedAsset; label: string }) {
    const active = sortKey === col;
    return (
      <th
        className={`cursor-pointer select-none pb-2 font-medium ${active ? 'text-white' : ''}`}
        onClick={() => toggleSort(col)}
      >
        {label}{active ? (sortAsc ? ' ↑' : ' ↓') : ''}
      </th>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Asset Inventory</h1>
          <p className="text-xs text-slate-400">
            {filtered.length} of {forecasted.length} assets · sorted by{' '}
            {sortKey === 'riskScore' ? 'risk score' : sortKey}
          </p>
        </div>
        <button
          onClick={() => exportAssets(filtered)}
          className="btn border border-ink-600 text-slate-300 hover:border-ink-500 hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-2 text-xs">
        <FilterGroup label="Class">
          <FilterBtn active={filterClass === 'all'} onClick={() => setFilterClass('all')}>All</FilterBtn>
          {CLASSES.map((c) => (
            <FilterBtn key={c} active={filterClass === c} onClick={() => setFilterClass(c)}>{c}</FilterBtn>
          ))}
        </FilterGroup>
        <FilterGroup label="Status">
          <FilterBtn active={filterStatus === 'all'} onClick={() => setFilterStatus('all')}>All</FilterBtn>
          {STATUSES.map((s) => (
            <FilterBtn key={s} active={filterStatus === s} onClick={() => setFilterStatus(s)}>
              {STATUS_META[s].label}
            </FilterBtn>
          ))}
        </FilterGroup>
        <FilterGroup label="Criticality">
          <FilterBtn active={filterCrit === 'all'} onClick={() => setFilterCrit('all')}>All</FilterBtn>
          {(['critical', 'high', 'medium', 'low'] as CriticalityRating[]).map((c) => (
            <FilterBtn key={c} active={filterCrit === c} onClick={() => setFilterCrit(c)}>
              {CRIT_META[c].label}
            </FilterBtn>
          ))}
        </FilterGroup>
      </div>

      {/* Asset table */}
      <div className="panel overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-ink-700">
            <tr className="text-left text-slate-400">
              <th className="px-3 pb-2 pt-3 font-medium">Asset</th>
              <th className="pb-2 pt-3 font-medium">Type</th>
              <SortTh col="ageYears" label="Age" />
              <SortTh col="eosDate" label="EoS Date" />
              <SortTh col="replacementYear" label="Replace Yr" />
              <SortTh col="replacementCost" label="Est. Cost" />
              <th className="pb-2 pt-3 font-medium">Criticality</th>
              <th className="pb-2 pt-3 font-medium">Status</th>
              <SortTh col="riskScore" label="Risk" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((a) => {
              const sm = STATUS_META[a.lifecycleStatus];
              const cm = CRIT_META[a.criticality];
              const riskCls = a.riskScore >= 70 ? 'text-danger' : a.riskScore >= 50 ? 'text-warn' : a.riskScore >= 30 ? 'text-yellow-400' : 'text-ok';
              return (
                <tr key={a.id} className="border-b border-ink-700/40 hover:bg-ink-800/30">
                  <td className="px-3 py-2">
                    <div className="font-medium text-slate-200">{a.name}</div>
                    <div className="mt-0.5 text-slate-500">{a.vendor} {a.model} · {a.location}</div>
                  </td>
                  <td className="py-2 text-slate-300">
                    <div>{a.assetClass}</div>
                    <div className="text-slate-500">{TYPE_LABEL[a.type]}</div>
                  </td>
                  <td className="py-2 font-mono text-slate-300">
                    {a.ageYears.toFixed(1)} yr
                  </td>
                  <td className={`py-2 font-mono ${a.yearsToEos <= 1 ? 'text-danger' : a.yearsToEos <= 2 ? 'text-warn' : 'text-slate-300'}`}>
                    {a.eosDate.slice(0, 7)}
                    {a.yearsToEos <= 0 && <span className="ml-1 text-danger">✕</span>}
                  </td>
                  <td className={`py-2 font-mono font-medium ${a.replacementYear === 9999 ? 'text-slate-500' : a.replacementYear <= 2026 ? 'text-danger' : a.replacementYear <= 2027 ? 'text-warn' : 'text-slate-300'}`}>
                    {a.replacementYear === 9999 ? '—' : a.replacementYear}
                  </td>
                  <td className="py-2 font-medium text-slate-200">
                    {a.replacementCost ? fmt$(a.replacementCost) : '—'}
                  </td>
                  <td className={`py-2 font-medium ${cm.cls}`}>{cm.label}</td>
                  <td className="py-2">
                    <span className={`pill border ${sm.pill}`}>{sm.label}</span>
                    {a.nonRefreshable && (
                      <span className="ml-1 text-slate-500">⚠ locked</span>
                    )}
                  </td>
                  <td className="py-2">
                    <div className="flex items-center gap-2">
                      <div className="h-1.5 w-12 overflow-hidden rounded-full bg-ink-700">
                        <div
                          className={`h-full rounded-full ${a.riskScore >= 70 ? 'bg-danger' : a.riskScore >= 50 ? 'bg-warn' : a.riskScore >= 30 ? 'bg-yellow-400' : 'bg-ok'}`}
                          style={{ width: `${a.riskScore}%` }}
                        />
                      </div>
                      <span className={`font-mono font-bold ${riskCls}`}>{a.riskScore}</span>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FilterGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-1">
      <span className="mr-1 text-slate-500">{label}:</span>
      {children}
    </div>
  );
}

function FilterBtn({
  active, onClick, children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded px-2 py-1 text-xs transition-colors ${
        active
          ? 'bg-accent-600 text-white'
          : 'border border-ink-600 text-slate-400 hover:border-ink-500 hover:text-white'
      }`}
    >
      {children}
    </button>
  );
}
