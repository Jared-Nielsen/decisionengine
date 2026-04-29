import { useState, useMemo } from 'react';
import { useAssetLifecycleStore } from '../stores/useAssetLifecycleStore';
import { runScenario } from '../lib/scenarios';
import type { AssetType, ForecastedAsset, ScenarioParams, ScenarioType } from '../types';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

const SCENARIOS: { type: ScenarioType; label: string; desc: string }[] = [
  { type: 'baseline',             label: 'Baseline',             desc: 'Current refresh schedule, no changes.' },
  { type: 'extend',               label: 'Extend Refresh Cycle', desc: 'Delay all replacements by N years.' },
  { type: 'accelerate',           label: 'Accelerate Refresh',   desc: 'Pull forward all replacements by N years.' },
  { type: 'high-risk-only',       label: 'High-Risk Only',       desc: 'Replace only critical and high criticality assets.' },
  { type: 'budget-cap',           label: 'Budget Cap',           desc: 'Limit annual CAPEX; defer lowest-risk assets.' },
  { type: 'vendor-consolidation', label: 'Vendor Consolidation', desc: 'Standardize on fewer vendors; model volume-discount savings.' },
];

export function ScenariosPage() {
  const forecasted = useAssetLifecycleStore((s) => s.forecasted);
  const forecast = useAssetLifecycleStore((s) => s.forecast);
  const [scenarioType, setScenarioType] = useState<ScenarioType>('extend');
  const [adjustYears, setAdjustYears] = useState(2);
  const [budgetCap, setBudgetCap] = useState(500_000);
  const [consolidationDiscount, setConsolidationDiscount] = useState(15);

  const params: ScenarioParams = useMemo(() => ({
    type: scenarioType,
    adjustYears: scenarioType === 'extend' || scenarioType === 'accelerate' ? adjustYears : undefined,
    budgetCapPerYear: scenarioType === 'budget-cap' ? budgetCap : undefined,
    consolidationDiscount: scenarioType === 'vendor-consolidation' ? consolidationDiscount / 100 : undefined,
  }), [scenarioType, adjustYears, budgetCap, consolidationDiscount]);

  const result = useMemo(() => {
    if (!forecast) return null;
    return runScenario(forecasted, params, forecast.totalCapex5yr);
  }, [forecasted, params, forecast]);

  if (!forecast || !result) return null;

  const maxCapex = Math.max(
    ...forecast.baseline.map((y) => y.capex),
    ...result.years.map((y) => y.capex),
    1,
  );

  const deltaSign = result.capexVsBaseline >= 0 ? '+' : '';
  const deltaCls = result.capexVsBaseline > 0 ? 'text-danger' : result.capexVsBaseline < 0 ? 'text-ok' : 'text-slate-400';

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Scenario Modeling</h1>
        <p className="text-xs text-slate-400">
          Simulate alternative refresh strategies and compare 5-year CAPEX impact
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr]">
        {/* Controls */}
        <div className="space-y-4">
          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">Scenario</h2>
            <div className="space-y-2">
              {SCENARIOS.map((s) => (
                <label
                  key={s.type}
                  className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition-colors ${
                    scenarioType === s.type
                      ? 'border-accent/40 bg-accent/5'
                      : 'border-ink-700 hover:border-ink-600'
                  }`}
                >
                  <input
                    type="radio"
                    name="scenario"
                    className="mt-0.5 accent-cyan-400"
                    checked={scenarioType === s.type}
                    onChange={() => setScenarioType(s.type)}
                  />
                  <div>
                    <div className={`text-xs font-medium ${scenarioType === s.type ? 'text-accent' : 'text-white'}`}>
                      {s.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">{s.desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Parameters */}
          {(scenarioType === 'extend' || scenarioType === 'accelerate') && (
            <div className="panel p-4">
              <label className="block text-xs font-medium text-slate-300">
                Adjust by (years)
                <input
                  type="range" min={1} max={5} step={1}
                  value={adjustYears}
                  onChange={(e) => setAdjustYears(Number(e.target.value))}
                  className="mt-2 w-full accent-cyan-400"
                />
                <div className="mt-1 text-right font-mono text-accent">{adjustYears} yr</div>
              </label>
            </div>
          )}

          {scenarioType === 'budget-cap' && (
            <div className="panel p-4">
              <label className="block text-xs font-medium text-slate-300">
                Annual CAPEX cap (USD)
                <input
                  type="number" min={50_000} max={5_000_000} step={50_000}
                  value={budgetCap}
                  onChange={(e) => setBudgetCap(Number(e.target.value))}
                  className="mt-2 w-full rounded border border-ink-600 bg-ink-800 px-2 py-1.5 font-mono text-sm text-white focus:border-accent/60 focus:outline-none"
                />
                <div className="mt-1 text-right font-mono text-accent">{fmt$(budgetCap)}</div>
              </label>
            </div>
          )}

          {scenarioType === 'vendor-consolidation' && (
            <>
              <div className="panel p-4">
                <label className="block text-xs font-medium text-slate-300">
                  Volume discount (%)
                  <input
                    type="range" min={5} max={30} step={1}
                    value={consolidationDiscount}
                    onChange={(e) => setConsolidationDiscount(Number(e.target.value))}
                    className="mt-2 w-full accent-cyan-400"
                  />
                  <div className="mt-1 flex justify-between text-slate-500">
                    <span>5% (modest)</span>
                    <span className="font-mono text-accent font-medium">{consolidationDiscount}%</span>
                    <span>30% (aggressive)</span>
                  </div>
                </label>
                <p className="mt-2 text-xs text-slate-500">
                  Applied to replacement costs for asset types where you currently have multiple vendors.
                </p>
              </div>
              <VendorDiversityPanel forecasted={forecasted} />
            </>
          )}
        </div>

        {/* Results */}
        <div className="space-y-4">
          {/* Summary comparison */}
          <div className="grid grid-cols-3 gap-3">
            <div className="panel p-3">
              <div className="text-xs text-slate-400">Baseline 5-Yr CAPEX</div>
              <div className="mt-1 text-lg font-bold text-white">{fmt$(forecast.totalCapex5yr)}</div>
            </div>
            <div className="panel p-3">
              <div className="text-xs text-slate-400">Scenario 5-Yr CAPEX</div>
              <div className="mt-1 text-lg font-bold text-white">{fmt$(result.totalCapex5yr)}</div>
            </div>
            <div className="panel p-3">
              <div className="text-xs text-slate-400">Delta vs Baseline</div>
              <div className={`mt-1 text-lg font-bold ${deltaCls}`}>
                {deltaSign}{fmt$(result.capexVsBaseline)}
              </div>
            </div>
          </div>

          {/* Side-by-side bar chart */}
          <div className="panel p-4">
            <h2 className="mb-3 text-sm font-semibold text-white">Year-by-Year Comparison</h2>
            <div className="space-y-4">
              {forecast.baseline.map((base, i) => {
                const scen = result.years[i];
                const basePct = Math.round((base.capex / maxCapex) * 100);
                const scenPct = Math.round((scen.capex / maxCapex) * 100);
                return (
                  <div key={base.year}>
                    <div className="mb-1 text-xs font-medium text-slate-300">{base.year}</div>
                    <div className="space-y-1">
                      <div>
                        <div className="mb-0.5 flex justify-between text-xs text-slate-500">
                          <span>Baseline</span>
                          <span>{fmt$(base.capex)} ({base.replacements.length} assets)</span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded bg-ink-700">
                          <div className="h-full bg-ink-500 transition-all" style={{ width: `${basePct}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="mb-0.5 flex justify-between text-xs text-slate-400">
                          <span>Scenario</span>
                          <span className={scen.capex < base.capex ? 'text-ok' : scen.capex > base.capex ? 'text-danger' : ''}>
                            {fmt$(scen.capex)} ({scen.replacements.length} assets)
                          </span>
                        </div>
                        <div className="h-3 w-full overflow-hidden rounded bg-ink-700">
                          <div
                            className={`h-full transition-all ${scen.capex < base.capex ? 'bg-ok/70' : scen.capex > base.capex ? 'bg-danger/70' : 'bg-accent-600/70'}`}
                            style={{ width: `${scenPct}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Deferred assets */}
          {result.deferredAssets.length > 0 && (
            <div className="panel p-4">
              <h2 className="mb-1 text-sm font-semibold text-white">
                Deferred Assets ({result.deferredAssets.length})
              </h2>
              <p className="mb-3 text-xs text-slate-400">
                Assets that exceed the budget cap and are deferred to the next year.
                These carry elevated risk.
              </p>
              <div className="space-y-2">
                {result.deferredAssets.map((a) => (
                  <div key={a.id} className="flex items-center gap-3 rounded border border-warn/20 bg-warn/5 px-3 py-2 text-xs">
                    <span className="h-2 w-2 shrink-0 rounded-full bg-warn" />
                    <span className="flex-1 font-medium text-slate-200">{a.name}</span>
                    <span className="text-slate-400">{a.location}</span>
                    <span className="font-semibold text-white">{fmt$(a.replacementCost)}</span>
                    <span className="font-mono font-bold text-warn">{a.riskScore}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const TYPE_LABEL: Record<AssetType, string> = {
  firewall: 'Firewall', switch: 'Switch', router: 'Router', server: 'Server',
  storage: 'Storage', plc: 'PLC/DCS', rtu: 'RTU', 'industrial-switch': 'Ind. Switch',
  sensor: 'Sensor', hmi: 'HMI',
};

function VendorDiversityPanel({ forecasted }: { forecasted: ForecastedAsset[] }) {
  const byType = new Map<AssetType, Set<string>>();
  for (const a of forecasted) {
    if (!byType.has(a.type)) byType.set(a.type, new Set());
    byType.get(a.type)!.add(a.vendor);
  }
  const multiVendorTypes = [...byType.entries()]
    .filter(([, vendors]) => vendors.size > 1)
    .sort((a, b) => b[1].size - a[1].size);

  if (multiVendorTypes.length === 0) return null;

  return (
    <div className="panel p-4">
      <h3 className="mb-1 text-xs font-semibold text-white">Vendor Sprawl — Consolidation Targets</h3>
      <p className="mb-3 text-xs text-slate-500">Asset types with multiple vendors eligible for discount</p>
      <div className="space-y-2">
        {multiVendorTypes.map(([type, vendors]) => (
          <div key={type} className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-300">{TYPE_LABEL[type]}</span>
              <span className="text-slate-500">{vendors.size} vendors</span>
            </div>
            <div className="flex flex-wrap gap-1">
              {[...vendors].map((v) => (
                <span key={v} className="pill border border-ink-600 bg-ink-800 text-slate-400">{v}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
