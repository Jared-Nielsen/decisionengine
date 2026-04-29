import { useState } from 'react';
import { AlertTriangle, ChevronRight, RotateCcw, Zap, ArrowRight } from 'lucide-react';
import { useRseStore } from '../stores/useRseStore';
import type { Branch, RiskLevel } from '../types';

const UNITS = [
  'CDU — Crude Distillation Unit',
  'VDU — Vacuum Distillation Unit',
  'FCC — Fluid Catalytic Cracker',
  'Delayed Coker',
  'HCU — Hydrocracker',
  'HDT — Hydrotreater',
  'Catalytic Reformer',
  'Amine Treater',
  'SRU — Sulfur Recovery Unit',
  'Product Blending',
];

const RISK_META: Record<RiskLevel, { pill: string; bar: string; label: string }> = {
  low:      { pill: 'border-ok/40 bg-ok/10 text-ok',               bar: 'bg-ok',         label: 'Low Risk'      },
  medium:   { pill: 'border-yellow-400/40 bg-yellow-400/10 text-yellow-400', bar: 'bg-yellow-400', label: 'Medium Risk' },
  high:     { pill: 'border-warn/40 bg-warn/10 text-warn',          bar: 'bg-warn',       label: 'High Risk'     },
  critical: { pill: 'border-danger/40 bg-danger/10 text-danger',    bar: 'bg-danger',     label: 'Critical Risk' },
};

const ENV_API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;

export function SimulatorPage() {
  const {
    loading, error, lastResult, scenarioHistory,
    scenarioInput, unitSelection, contextInput,
    setInput, runInitialSimulation, selectBranch, resetSession,
  } = useRseStore();

  const [localApiKey, setLocalApiKey] = useState('');
  const effectiveKey = ENV_API_KEY || localApiKey;

  function handleRun() {
    if (!effectiveKey || !scenarioInput.trim()) return;
    runInitialSimulation(effectiveKey);
  }

  function handleSelectBranch(branch: Branch) {
    if (!effectiveKey) return;
    selectBranch(branch, effectiveKey);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-lg font-semibold text-white">What-If Scenario Simulator</h1>
          <p className="text-xs text-slate-400">
            Describe a refinery condition · receive branching operator decision paths
          </p>
        </div>
        {lastResult && (
          <button
            onClick={resetSession}
            className="btn border border-ink-600 text-slate-300 hover:border-ink-500 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            New Scenario
          </button>
        )}
      </div>

      {/* API key input — only shown if env var not set */}
      {!ENV_API_KEY && (
        <div className="panel p-4">
          <label className="block text-xs font-medium text-slate-300">
            Anthropic API Key
            <span className="ml-2 text-slate-500">(or set VITE_ANTHROPIC_API_KEY in .env.local)</span>
          </label>
          <input
            type="password"
            value={localApiKey}
            onChange={(e) => setLocalApiKey(e.target.value)}
            placeholder="sk-ant-..."
            className="mt-2 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 font-mono text-xs text-white placeholder-slate-600 focus:border-danger/60 focus:outline-none"
          />
        </div>
      )}

      {/* Breadcrumb trail */}
      {scenarioHistory.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 text-xs">
          <span className="text-slate-500">Path:</span>
          {scenarioHistory.map((step, i) => (
            <span key={i} className="flex items-center gap-1">
              {i > 0 && <ChevronRight className="h-3 w-3 text-slate-600" />}
              <span className="rounded border border-ink-700 bg-ink-800 px-2 py-0.5 text-slate-300">
                <span className="mr-1 text-slate-500">Step {i + 1}:</span>
                {step.action}
              </span>
            </span>
          ))}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className={`grid gap-5 ${lastResult ? 'grid-cols-1 lg:grid-cols-[1fr_320px]' : 'grid-cols-1'}`}>
        {/* Left: results or initial input */}
        <div className="space-y-4">
          {lastResult ? (
            <>
              {/* Escalation banner */}
              {lastResult.escalation_required && (
                <div className="flex items-start gap-3 rounded-lg border border-danger/40 bg-danger/10 px-4 py-3">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  <div>
                    <div className="text-sm font-bold text-danger">Escalation Required</div>
                    <div className="mt-0.5 text-xs text-danger/80">{lastResult.escalation_note}</div>
                  </div>
                </div>
              )}

              {/* Scenario title + summary */}
              <div className="panel p-4">
                <h2 className="text-base font-semibold text-white">{lastResult.scenario_title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{lastResult.situation_summary}</p>

                {/* Current conditions */}
                {lastResult.current_conditions.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-2 text-xs font-semibold text-slate-400">Current Conditions</div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <thead>
                          <tr className="border-b border-ink-700 text-left text-slate-500">
                            <th className="pb-1.5 font-medium">Unit</th>
                            <th className="pb-1.5 font-medium">Parameter</th>
                            <th className="pb-1.5 font-medium">Value</th>
                            <th className="pb-1.5 font-medium">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {lastResult.current_conditions.map((c, i) => (
                            <tr key={i} className="border-b border-ink-700/40">
                              <td className="py-1.5 text-slate-300">{c.unit}</td>
                              <td className="py-1.5 text-slate-400">{c.parameter}</td>
                              <td className="py-1.5 font-mono text-slate-200">{c.value}</td>
                              <td className="py-1.5">
                                <span className={`pill border ${
                                  c.status === 'critical' ? 'border-danger/40 bg-danger/10 text-danger' :
                                  c.status === 'warning'  ? 'border-warn/40 bg-warn/10 text-warn' :
                                  'border-ok/40 bg-ok/10 text-ok'
                                }`}>{c.status}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {/* Recommendation */}
                <div className="mt-4 flex items-start gap-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs">
                  <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                  <div>
                    <span className="font-semibold text-accent">Recommended: Branch {lastResult.recommended_path}</span>
                    <span className="ml-2 text-slate-300">{lastResult.recommended_reason}</span>
                  </div>
                </div>
              </div>

              {/* Branch cards */}
              <div className="space-y-3">
                {lastResult.branches.map((branch) => {
                  const risk = RISK_META[branch.risk_level];
                  const isRecommended = branch.id === lastResult.recommended_path;
                  return (
                    <div
                      key={branch.id}
                      className={`panel p-4 ${isRecommended ? 'border-accent/30' : ''}`}
                    >
                      {/* Branch header */}
                      <div className="mb-3 flex items-center gap-2">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-700 text-xs font-bold text-white">
                          {branch.id}
                        </span>
                        <span className="flex-1 text-sm font-semibold text-white">{branch.action}</span>
                        {isRecommended && (
                          <span className="pill border border-accent/40 bg-accent/10 text-accent text-[10px]">Recommended</span>
                        )}
                        <span className={`pill border ${risk.pill}`}>{risk.label}</span>
                      </div>

                      {/* Risk bar */}
                      <div className="mb-3 h-0.5 w-full rounded bg-ink-700">
                        <div className={`h-full rounded ${risk.bar}/60`} style={{ width: branch.risk_level === 'low' ? '25%' : branch.risk_level === 'medium' ? '50%' : branch.risk_level === 'high' ? '75%' : '100%' }} />
                      </div>

                      <p className="mb-3 text-xs leading-relaxed text-slate-300">{branch.description}</p>

                      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="rounded border border-ink-700 bg-ink-800/50 px-3 py-2 text-xs">
                          <div className="mb-1 font-semibold text-slate-400">Immediate Effect (15–30 min)</div>
                          <div className="text-slate-300">{branch.immediate_effect}</div>
                        </div>
                        <div className="rounded border border-ink-700 bg-ink-800/50 px-3 py-2 text-xs">
                          <div className="mb-1 font-semibold text-slate-400">Downstream Impact</div>
                          <div className="text-slate-300">{branch.downstream_impact}</div>
                        </div>
                      </div>

                      <div className="mb-3 rounded border border-warn/10 bg-warn/5 px-3 py-2 text-xs text-slate-400">
                        <span className="font-semibold text-warn/80">Risk: </span>{branch.risk_note}
                      </div>

                      <button
                        onClick={() => handleSelectBranch(branch)}
                        disabled={loading}
                        className={`flex w-full items-center justify-center gap-2 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                          isRecommended
                            ? 'border-accent/40 bg-accent/10 text-accent hover:bg-accent/20'
                            : 'border-ink-600 text-slate-300 hover:border-ink-500 hover:text-white'
                        } disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        {loading ? 'Simulating…' : <>Select Branch {branch.id} <ArrowRight className="h-3.5 w-3.5" /></>}
                      </button>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            /* Initial input form */
            <div className="panel p-6">
              <h2 className="mb-4 text-sm font-semibold text-white">Describe the Scenario</h2>
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    What-If Scenario <span className="text-danger">*</span>
                  </label>
                  <textarea
                    value={scenarioInput}
                    onChange={(e) => setInput('scenarioInput', e.target.value)}
                    rows={4}
                    placeholder="e.g., FCC pump suction pressure drops 15 psi over 10 minutes. Feed rate is holding but riser temperature is starting to decline."
                    className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-danger/60 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">Focused Unit</label>
                  <select
                    value={unitSelection}
                    onChange={(e) => setInput('unitSelection', e.target.value)}
                    className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white focus:border-danger/60 focus:outline-none"
                  >
                    <option value="">Not specified</option>
                    {UNITS.map((u) => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300">
                    Current Operating Context
                    <span className="ml-2 text-slate-500">optional</span>
                  </label>
                  <textarea
                    value={contextInput}
                    onChange={(e) => setInput('contextInput', e.target.value)}
                    rows={3}
                    placeholder="e.g., Feed rate 42 MBPD, riser temp 998°F trending down, catalyst circulation normal."
                    className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-danger/60 focus:outline-none"
                  />
                </div>
                <button
                  onClick={handleRun}
                  disabled={loading || !effectiveKey || !scenarioInput.trim()}
                  className="btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                      Simulating…
                    </span>
                  ) : (
                    <span className="flex items-center justify-center gap-2">
                      <Zap className="h-3.5 w-3.5" /> Run Simulation
                    </span>
                  )}
                </button>
                {!effectiveKey && (
                  <p className="text-center text-xs text-danger/70">Enter an API key above to run simulations.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right: context inputs when results are showing */}
        {lastResult && (
          <div className="space-y-4">
            <div className="panel p-4">
              <h3 className="mb-3 text-xs font-semibold text-slate-300">Simulation Context</h3>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs text-slate-500">Scenario</label>
                  <p className="mt-1 text-xs text-slate-300">{scenarioInput}</p>
                </div>
                {unitSelection && (
                  <div>
                    <label className="block text-xs text-slate-500">Focused Unit</label>
                    <p className="mt-1 text-xs text-slate-300">{unitSelection}</p>
                  </div>
                )}
                <div>
                  <label className="block text-xs text-slate-500">Depth</label>
                  <p className="mt-1 text-xs font-mono text-slate-300">
                    Step {scenarioHistory.length + 1}
                  </p>
                </div>
              </div>
            </div>

            {loading && (
              <div className="panel p-4 text-center">
                <span className="mx-auto mb-2 block h-6 w-6 animate-spin rounded-full border-2 border-ink-600 border-t-danger" />
                <p className="text-xs text-slate-400">Simulating next decision point…</p>
              </div>
            )}

            <div className="rounded-lg border border-ink-700 bg-ink-900/50 px-4 py-3 text-xs text-slate-500">
              Select a branch above to advance the simulation to the next decision point.
              The engine maintains full context across all steps.
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
