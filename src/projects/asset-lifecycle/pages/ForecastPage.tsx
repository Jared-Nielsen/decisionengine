import { useState } from 'react';
import { Download, AlertTriangle } from 'lucide-react';
import { useAssetLifecycleStore } from '../stores/useAssetLifecycleStore';
import { exportForecast } from '../lib/export';
import type { AssetType } from '../types';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

const TYPE_LABEL: Record<AssetType, string> = {
  firewall: 'Firewall', switch: 'Switch', router: 'Router', server: 'Server',
  storage: 'Storage', plc: 'PLC/DCS', rtu: 'RTU', 'industrial-switch': 'Ind. Switch',
  sensor: 'Sensor', hmi: 'HMI',
};

const YEARS = [2026, 2027, 2028, 2029, 2030];

export function ForecastPage() {
  const forecast = useAssetLifecycleStore((s) => s.forecast);
  const budgetThreshold = useAssetLifecycleStore((s) => s.budgetThreshold);
  const [selectedYear, setSelectedYear] = useState(2026);

  if (!forecast) return null;

  const yearData = forecast.baseline.find((y) => y.year === selectedYear);
  const maxCapex = Math.max(...forecast.baseline.map((y) => y.capex), 1);

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">Budget Forecast</h1>
          <p className="text-xs text-slate-400">
            CAPEX and OPEX projections · baseline scenario · 3.5% annual inflation
          </p>
        </div>
        <button
          onClick={() => exportForecast(forecast)}
          className="btn border border-ink-600 text-slate-300 hover:border-ink-500 hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-3">
        <SummaryCard label="1-Year CAPEX (2026)" value={fmt$(forecast.totalCapex1yr)} warn />
        <SummaryCard label="3-Year CAPEX (2026–2028)" value={fmt$(forecast.totalCapex3yr)} />
        <SummaryCard label="5-Year CAPEX (2026–2030)" value={fmt$(forecast.totalCapex5yr)} />
      </div>

      {/* Year selector + chart */}
      <div className="panel p-4">
        <div className="mb-4 flex items-center gap-2">
          {YEARS.map((yr) => (
            <button
              key={yr}
              onClick={() => setSelectedYear(yr)}
              className={`rounded px-3 py-1.5 text-sm font-medium transition-colors ${
                selectedYear === yr
                  ? 'bg-accent-600 text-white'
                  : 'border border-ink-600 text-slate-400 hover:border-ink-500 hover:text-white'
              }`}
            >
              {yr}
            </button>
          ))}
        </div>

        {/* Bar comparison */}
        <div className="mb-6 space-y-2">
          {forecast.baseline.map((yr) => {
            const pct = maxCapex ? Math.round((yr.capex / maxCapex) * 100) : 0;
            const isSelected = yr.year === selectedYear;
            const overBudget = yr.capex > budgetThreshold;
            return (
              <button
                key={yr.year}
                onClick={() => setSelectedYear(yr.year)}
                className="w-full text-left"
              >
                <div className="mb-0.5 flex items-center justify-between text-xs">
                  <span className={`flex items-center gap-1.5 font-mono font-medium ${isSelected ? 'text-accent' : 'text-slate-400'}`}>
                    {yr.year}
                    {overBudget && (
                      <AlertTriangle className="h-3 w-3 text-warn" />
                    )}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-slate-400">{yr.replacements.length} replacements</span>
                    <span className={`font-semibold ${overBudget ? 'text-warn' : 'text-white'}`}>{fmt$(yr.capex)}</span>
                    {overBudget && (
                      <span className="text-warn text-[10px]">+{fmt$(yr.capex - budgetThreshold)} over cap</span>
                    )}
                    <span className="text-slate-500">+ {fmt$(yr.opex)}/yr OPEX</span>
                  </div>
                </div>
                <div className={`h-4 w-full overflow-hidden rounded bg-ink-700 ${isSelected ? 'ring-1 ring-accent/40' : ''} ${overBudget ? 'ring-1 ring-warn/30' : ''}`}>
                  <div
                    className={`h-full transition-all ${
                      overBudget ? 'bg-warn/70' : isSelected ? 'bg-accent-600' : 'bg-ink-500'
                    }`}
                    style={{ width: `${Math.max(pct, yr.capex > 0 ? 1 : 0)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Threshold indicator */}
        <div className="mb-4 flex items-center gap-2 text-xs text-slate-500">
          <span className="h-1 w-4 border-t border-dashed border-warn/60" />
          <span>Budget threshold: <span className="font-mono text-warn">{fmt$(budgetThreshold)}</span>/yr — set on Dashboard</span>
        </div>

        {/* OPEX line */}
        <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-800/40 px-3 py-2 text-xs">
          <span className="text-slate-400">Annual OPEX (all maintenance contracts):</span>
          <span className="font-semibold text-white">{fmt$(forecast.totalAnnualOpex)}/yr</span>
          <span className="ml-auto text-slate-500">
            5-yr total OPEX: {fmt$(forecast.totalAnnualOpex * 5)}
          </span>
        </div>
      </div>

      {/* Year detail */}
      {yearData && (
        <div className="panel p-4">
          <div className="mb-3 flex items-baseline gap-3">
            <h2 className="text-sm font-semibold text-white">{selectedYear} — Scheduled Replacements</h2>
            <span className="text-xs text-slate-400">
              {yearData.replacements.length} assets · total {fmt$(yearData.capex)} CAPEX
            </span>
            {yearData.capex > budgetThreshold && (
              <span className="ml-auto flex items-center gap-1 text-xs text-warn">
                <AlertTriangle className="h-3 w-3" />
                {fmt$(yearData.capex - budgetThreshold)} over threshold
              </span>
            )}
          </div>

          {yearData.replacements.length === 0 ? (
            <p className="text-xs text-slate-500">No replacements scheduled for {selectedYear}.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-ink-700 text-left text-slate-400">
                    <th className="pb-2 font-medium">Asset</th>
                    <th className="pb-2 font-medium">Type</th>
                    <th className="pb-2 font-medium">Location</th>
                    <th className="pb-2 font-medium">Criticality</th>
                    <th className="pb-2 font-medium">EoS</th>
                    <th className="pb-2 font-medium">Age</th>
                    <th className="pb-2 text-right font-medium">Est. Cost</th>
                    <th className="pb-2 text-right font-medium">Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {[...yearData.replacements]
                    .sort((a, b) => b.replacementCost - a.replacementCost)
                    .map((a) => {
                      const riskCls = a.riskScore >= 70 ? 'text-danger' : a.riskScore >= 50 ? 'text-warn' : 'text-yellow-400';
                      const critCls = a.criticality === 'critical' ? 'text-danger' : a.criticality === 'high' ? 'text-warn' : a.criticality === 'medium' ? 'text-yellow-400' : 'text-ok';
                      return (
                        <tr key={a.id} className="border-b border-ink-700/40 hover:bg-ink-800/30">
                          <td className="py-2">
                            <div className="font-medium text-slate-200">{a.name}</div>
                            <div className="text-slate-500">{a.vendor} {a.model}</div>
                          </td>
                          <td className="py-2 text-slate-400">{TYPE_LABEL[a.type]}</td>
                          <td className="py-2 text-slate-400">{a.location}</td>
                          <td className={`py-2 font-medium capitalize ${critCls}`}>{a.criticality}</td>
                          <td className="py-2 font-mono text-slate-400">{a.eosDate.slice(0, 7)}</td>
                          <td className="py-2 font-mono text-slate-400">{a.ageYears.toFixed(1)} yr</td>
                          <td className="py-2 text-right font-semibold text-white">{fmt$(a.replacementCost)}</td>
                          <td className={`py-2 text-right font-mono font-bold ${riskCls}`}>{a.riskScore}</td>
                        </tr>
                      );
                    })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink-600">
                    <td colSpan={6} className="pt-2 text-right text-xs font-medium text-slate-400">
                      Total CAPEX {selectedYear}
                    </td>
                    <td className="pt-2 text-right text-sm font-bold text-white">
                      {fmt$(yearData.capex)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, warn }: { label: string; value: string; warn?: boolean }) {
  return (
    <div className={`panel p-4 ${warn ? 'border-danger/30' : ''}`}>
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`mt-1 text-xl font-bold ${warn ? 'text-danger' : 'text-white'}`}>{value}</div>
    </div>
  );
}
