import { useEffect } from 'react';
import {
  AlertTriangle, ArrowRight, Clock, Eye, EyeOff,
  RotateCcw, Shield, Target, Trophy, Zap,
} from 'lucide-react';
import { PageScaffold } from '../PageScaffold';
import { useRseStore } from '../../../projects/rse/stores/useRseStore';
import type { Branch, RiskLevel } from '../../../projects/rse/types';
import { ProcessGauges } from './whatif/ProcessGauges';
import { DecisionTree } from './whatif/DecisionTree';
import { UnitFlowDiagram } from './whatif/UnitFlowDiagram';

// Refineries sourced from GeoCommandPost.data.ts and MultiSiteDecomp.data.ts
const REFINERIES = [
  'Galveston Bay, TX',
  'Garyville, LA',
  'Catlettsburg, KY',
  'Robinson, IL',
  'Detroit, MI',
  'Canton, OH',
  'St. Paul Park, MN',
  'Los Angeles (Carson), CA',
  'Anacortes, WA',
  'Mandan, ND',
  'Salt Lake City, UT',
  'El Paso, TX',
];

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

const PRESET_SCENARIOS = [
  {
    label: 'FCC feed pump suction loss',
    text: 'FCC main feed pump suction pressure has dropped 15 psi over the last 10 minutes. Feed rate is holding for now but riser temperature is beginning to decline. No alarms have triggered yet but the trend is clear.',
    unit: 'FCC — Fluid Catalytic Cracker',
  },
  {
    label: 'CDU crude feed rate cut 10%',
    text: 'Crude feed to the CDU has been cut 10% due to an upstream pipeline restriction. All downstream units are currently at normal rates. Crude preheat train temperatures are stable.',
    unit: 'CDU — Crude Distillation Unit',
  },
  {
    label: 'Hydrocracker reactor delta-P rising',
    text: 'Reactor bed delta-P across the HCU first reactor has risen 12 psi in the last 4 hours. Feed rate is at design, reactor temperatures are normal. No catalyst skips detected.',
    unit: 'HCU — Hydrocracker',
  },
  {
    label: 'Amine treater lean loading high — H2S slip risk',
    text: 'Lean amine circulation rate to the main absorber has dropped 20% due to a pump issue. H2S loading on the lean amine is rising. Tail gas H2S is approaching the environmental trip point.',
    unit: 'Amine Treater',
  },
  {
    label: 'Delayed coker drum switch timing missed',
    text: 'The coker drum switch sequence was initiated 8 minutes late due to a DCS communication fault. Drum pressure is at the upper operating limit. The deheading valve on the filling drum has not fully seated.',
    unit: 'Delayed Coker',
  },
  {
    label: 'Reformer severity increase — catalyst age concern',
    text: 'Product blending is calling for 2 additional RON points from the reformer to meet premium gasoline spec. Catalyst age is at 60% of cycle, and current severity is already at 98 RON target. Reactor temperatures are near design limits.',
    unit: 'Catalytic Reformer',
  },
  {
    label: 'VDU vacuum loss — atmospheric residue backup',
    text: 'VDU vacuum has dropped from 5 mmHg to 18 mmHg over the last 30 minutes. Ejector system appears to be the cause. Atmospheric residue is backing up in the transfer line. CDU is at 97 MBPD.',
    unit: 'VDU — Vacuum Distillation Unit',
  },
  {
    label: 'SRU tail gas H2S exceedance approaching',
    text: 'SRU tail gas analyzer is reading 350 ppm H2S, approaching the 500 ppm permit limit. Claus furnace temperatures are normal. Amine treater on the tail gas unit is showing reduced efficiency. Wind is toward the community fence line.',
    unit: 'SRU — Sulfur Recovery Unit',
  },
  {
    label: 'Hydrotreater feed heater trip — temperature loss',
    text: 'HDT charge heater has tripped on a flame failure. Feed is still flowing at 35 MBPD. Reactor inlet temperature is dropping at 2°F per minute. High-pressure recycle gas is at normal flow.',
    unit: 'HDT — Hydrotreater',
  },
  {
    label: 'FCC regenerator temperature excursion',
    text: 'FCC regenerator dense bed temperature has risen 35°F in 20 minutes and is approaching the afterburn detection threshold. Catalyst circulation appears normal. Air blower is at design capacity. No feed changes have been made.',
    unit: 'FCC — Fluid Catalytic Cracker',
  },
];

const PRESET_CONTEXTS = [
  {
    label: 'Full throughput — all units online',
    text: 'CDU at 98 MBPD, all downstream units online and at design rates. Crude slate 55% medium sour, 45% light sweet. Hydrogen balance tight — SMR at 94% capacity. All product specs on target.',
  },
  {
    label: 'Post-turnaround restart — HCU day 2',
    text: 'HCU restarted 48 hours ago following a 42-day major TAR. Currently ramping from 60% to 80% design rate. Catalyst is fresh (first cycle, day 2). Reactor temperatures are being increased at 5°F/hr per startup procedure.',
  },
  {
    label: 'Heavy crude campaign — high residue load',
    text: 'Processing 70% heavy sour crude (API 22, sulfur 3.2%). CDU at 94 MBPD, VDU at full design capacity. Coker and FCC feed rates elevated. Amine system handling elevated H2S loads. SOx emissions near normal limits.',
  },
  {
    label: 'Winter distillate demand peak — heating oil premium',
    text: 'Heating oil crack spread at $28/bbl. Running maximum distillate mode — HDT at design, reformer severity reduced to conserve hydrogen for HCU. Gasoline blending constrained by octane. CDU cut-point shifted heavy to maximize distillate.',
  },
  {
    label: 'Hydrogen network constraint — SMR at max',
    text: 'Steam methane reformer at 97% capacity, producing 42 MMSCFD. HCU hydrogen demand at 38 MMSCFD. Reformer pulling 3.8 MMSCFD from purge gas recovery. H2 header pressure 15 psi below normal. No spare SMR capacity available.',
  },
  {
    label: 'Reduced throughput — crude supply disruption',
    text: 'Crude pipeline operating at 80% capacity due to upstream maintenance. CDU running 82 MBPD, down from 97 MBPD. All downstream units reduced proportionally. Tankage building in crude storage. Product rundown rates cut to match.',
  },
  {
    label: 'High ambient temperature — cooling water at limit',
    text: 'Air temperature 96°F, cooling water return temperature 92°F (design max 95°F). Air-fin exchangers at full fan speed. Several overhead condensers approaching tube-side temperature limits. FCC wet gas compressor running warm.',
  },
  {
    label: 'Catalyst age — FCC end-of-run approaching',
    text: 'FCC equilibrium catalyst activity (MAT) at 62, approaching the 58 threshold for fresh catalyst addition. Conversion declining 0.3% per day. Gasoline yield dropping. Slurry production increasing. Next equilibrium catalyst delivery in 5 days.',
  },
  {
    label: 'Tight product tankage — rundown constrained',
    text: 'Gasoline blend tanks at 88% capacity. Distillate tanks at 82%. Pipeline nominations for next 24 hours will not clear enough space for full production. CDU may need rate reduction in 6 hours if tankage does not open.',
  },
  {
    label: 'Normal operations — stable, all specs met',
    text: 'CDU at 95 MBPD, all units at design rates, crude slate 50/50 medium sour and light sweet. All product specs comfortably in target. Hydrogen balance in surplus by 1.2 MMSCFD. No alarms active. Shift change in 2 hours.',
  },
];

const RISK_META: Record<RiskLevel, { pill: string; bar: string; label: string }> = {
  low:      { pill: 'border-ok/40 bg-ok/10 text-ok',                           bar: 'bg-ok',         label: 'Low Risk'      },
  medium:   { pill: 'border-yellow-400/40 bg-yellow-400/10 text-yellow-400',   bar: 'bg-yellow-400', label: 'Medium Risk'   },
  high:     { pill: 'border-warn/40 bg-warn/10 text-warn',                     bar: 'bg-warn',       label: 'High Risk'     },
  critical: { pill: 'border-danger/40 bg-danger/10 text-danger',               bar: 'bg-danger',     label: 'Critical Risk' },
};

const RISK_BAR_WIDTH: Record<RiskLevel, string> = {
  low: '25%', medium: '50%', high: '75%', critical: '100%',
};

const API_KEY = import.meta.env.VITE_ANTHROPIC_API_KEY as string;

export function WhatIfSimulator() {
  const {
    loading, error, lastResult, scenarioHistory,
    scenarioInput, unitSelection, contextInput, challengeMode,
    setInput, runInitialSimulation, selectBranch, resetSession,
    initFromStorage, toggleChallengeMode,
  } = useRseStore();

  useEffect(() => { initFromStorage(); }, [initFromStorage]);

  function handleRun() {
    if (!scenarioInput.trim()) return;
    runInitialSimulation(API_KEY);
  }

  function handleSelectBranch(branch: Branch) {
    selectBranch(branch, API_KEY);
  }

  function applyPresetScenario(e: React.ChangeEvent<HTMLSelectElement>) {
    const idx = Number(e.target.value);
    if (idx < 0) return;
    const preset = PRESET_SCENARIOS[idx];
    setInput('scenarioInput', preset.text);
    setInput('unitSelection', preset.unit);
    e.target.value = '-1';
  }

  function applyPresetContext(e: React.ChangeEvent<HTMLSelectElement>) {
    const idx = Number(e.target.value);
    if (idx < 0) return;
    setInput('contextInput', PRESET_CONTEXTS[idx].text);
    e.target.value = '-1';
  }

  // Scorecard derived from history
  const totalDecisions = scenarioHistory.length;
  const recommendedFollowed = scenarioHistory.filter(
    (s) => s.branchId !== undefined && s.branchId === s.aiRecommendation,
  ).length;
  const escalationsCaught = scenarioHistory.filter((s) => s.escalationRequired).length;

  return (
    <PageScaffold
      title="What-If Simulator"
      subtitle="AI-powered branching scenario engine for refinery operations decision support."
      showQuarterSelector={false}
    >
      <div className="mx-auto max-w-5xl space-y-4">

        {/* Top controls */}
        <div className="flex items-center justify-end gap-2">
          {lastResult && (
            <>
              <button
                onClick={toggleChallengeMode}
                className={`btn text-xs border ${
                  challengeMode
                    ? 'border-warn/40 bg-warn/10 text-warn hover:bg-warn/20'
                    : 'border-ink-600 text-slate-400 hover:border-ink-500 hover:text-slate-300'
                }`}
              >
                {challengeMode ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                {challengeMode ? 'Challenge On' : 'Challenge Mode'}
              </button>
              <button
                onClick={resetSession}
                className="btn border border-ink-600 text-slate-300 hover:border-ink-500 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                New Scenario
              </button>
            </>
          )}
        </div>

        {/* Unit flow risk heatmap */}
        {lastResult && (
          <UnitFlowDiagram
            conditions={lastResult.current_conditions}
            unitSelection={unitSelection}
          />
        )}

        {/* Session scorecard */}
        {totalDecisions > 0 && (
          <div className="flex items-center gap-6 rounded-lg border border-ink-700 bg-ink-900/50 px-4 py-2.5">
            <div className="flex items-center gap-2 text-xs">
              <Trophy className="h-3.5 w-3.5 text-yellow-400/80" />
              <span className="text-slate-500">Decisions</span>
              <span className="font-mono font-semibold text-white">{totalDecisions}</span>
            </div>
            <div className="h-3 w-px bg-ink-700" />
            <div className="flex items-center gap-2 text-xs">
              <Target className="h-3.5 w-3.5 text-accent/70" />
              <span className="text-slate-500">AI matched</span>
              <span className={`font-mono font-semibold ${recommendedFollowed === totalDecisions ? 'text-ok' : 'text-white'}`}>
                {recommendedFollowed}/{totalDecisions}
              </span>
            </div>
            <div className="h-3 w-px bg-ink-700" />
            <div className="flex items-center gap-2 text-xs">
              <Shield className="h-3.5 w-3.5 text-warn/70" />
              <span className="text-slate-500">Escalations</span>
              <span className={`font-mono font-semibold ${escalationsCaught > 0 ? 'text-warn' : 'text-slate-400'}`}>
                {escalationsCaught}
              </span>
            </div>
            {challengeMode && (
              <>
                <div className="h-3 w-px bg-ink-700" />
                <div className="flex items-center gap-1.5 text-[10px] text-warn">
                  <EyeOff className="h-3 w-3" />
                  <span>Challenge mode active — recommendations hidden</span>
                </div>
              </>
            )}
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/5 px-4 py-3 text-xs text-danger">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Main grid */}
        <div className={`grid gap-5 ${lastResult ? 'grid-cols-1 lg:grid-cols-[1fr_300px]' : 'grid-cols-1'}`}>

          {/* Left column */}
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

                {/* Situation panel */}
                <div className="panel p-4">
                  <h2 className="text-base font-semibold text-white">{lastResult.scenario_title}</h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-300">{lastResult.situation_summary}</p>

                  {/* Animated process gauges */}
                  <ProcessGauges conditions={lastResult.current_conditions} />

                  {/* Recommendation callout (hidden in challenge mode) */}
                  {!challengeMode && (
                    <div className="mt-4 flex items-start gap-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2 text-xs">
                      <Zap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" />
                      <div>
                        <span className="font-semibold text-accent">
                          Recommended: Branch {lastResult.recommended_path}
                        </span>
                        <span className="ml-2 text-slate-300">{lastResult.recommended_reason}</span>
                      </div>
                    </div>
                  )}
                  {challengeMode && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-warn/20 bg-warn/5 px-3 py-2 text-xs text-warn/80">
                      <EyeOff className="h-3.5 w-3.5 shrink-0" />
                      <span>AI recommendation hidden — choose your path first</span>
                    </div>
                  )}
                </div>

                {/* Branch cards — animate in sequentially on each new result */}
                <div key={`branches-${scenarioHistory.length}`} className="space-y-4">
                  {lastResult.branches.map((branch, index) => {
                    const risk = RISK_META[branch.risk_level];
                    const isRecommended = !challengeMode && branch.id === lastResult.recommended_path;
                    return (
                      <div
                        key={branch.id}
                        className={`panel p-4 ${isRecommended ? 'border-accent/30' : ''}`}
                        style={{
                          animation: 'slideInFromRight 0.35s ease-out both',
                          animationDelay: `${index * 0.12}s`,
                        }}
                      >
                        {/* Card header */}
                        <div className="mb-3 flex items-center gap-2">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-700 text-xs font-bold text-white">
                            {branch.id}
                          </span>
                          <span className="flex-1 text-sm font-semibold text-white">{branch.action}</span>
                          {isRecommended && (
                            <span className="pill border border-accent/40 bg-accent/10 text-accent text-[10px]">
                              Recommended
                            </span>
                          )}
                          <span className={`pill border ${risk.pill}`}>{risk.label}</span>
                        </div>

                        {/* Risk bar */}
                        <div className="mb-3 h-0.5 w-full rounded bg-ink-700">
                          <div
                            className={`h-full rounded ${risk.bar}/60`}
                            style={{ width: RISK_BAR_WIDTH[branch.risk_level] }}
                          />
                        </div>

                        {/* Time-to-event chip */}
                        {branch.time_to_event && (
                          <div className="mb-3 flex items-center gap-1.5 text-[10px]">
                            <Clock className="h-3 w-3 shrink-0 text-warn/70" />
                            <span className="text-slate-500">If no action:</span>
                            <span className="font-medium text-warn/80">{branch.time_to_event}</span>
                          </div>
                        )}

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
                          {loading
                            ? 'Simulating…'
                            : <><ArrowRight className="h-3.5 w-3.5" /> Select Branch {branch.id}</>
                          }
                        </button>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              /* ── Input form ── */
              <div className="panel p-6">
                <h2 className="mb-4 text-sm font-semibold text-white">Set Up Scenario</h2>
                <div className="space-y-4">

                  <div>
                    <label className="block text-xs font-medium text-slate-300">Refinery</label>
                    <select
                      className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white focus:border-danger/60 focus:outline-none"
                      defaultValue=""
                      onChange={(e) => {
                        const ref = e.target.value;
                        if (!ref) return;
                        const prefix = `Refinery: ${ref}. `;
                        const current = contextInput.replace(/^Refinery: .+?\. /, '');
                        setInput('contextInput', prefix + current);
                      }}
                    >
                      <option value="">Select refinery (optional)</option>
                      {REFINERIES.map((r) => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      Preset Scenarios
                      <span className="ml-2 text-slate-500">— or write your own below</span>
                    </label>
                    <select
                      className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white focus:border-danger/60 focus:outline-none"
                      defaultValue="-1"
                      onChange={applyPresetScenario}
                    >
                      <option value="-1">Choose a preset scenario…</option>
                      {PRESET_SCENARIOS.map((s, i) => (
                        <option key={i} value={i}>{s.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-300">
                      What-If Scenario <span className="text-danger">*</span>
                    </label>
                    <textarea
                      value={scenarioInput}
                      onChange={(e) => setInput('scenarioInput', e.target.value)}
                      rows={4}
                      placeholder="Describe the refinery condition or event to simulate…"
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
                      Preset Operating Context
                      <span className="ml-2 text-slate-500">— or write your own below</span>
                    </label>
                    <select
                      className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white focus:border-danger/60 focus:outline-none"
                      defaultValue="-1"
                      onChange={applyPresetContext}
                    >
                      <option value="-1">Choose a context template…</option>
                      {PRESET_CONTEXTS.map((c, i) => (
                        <option key={i} value={i}>{c.label}</option>
                      ))}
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
                      placeholder="Current rates, temperatures, pressures, and any other relevant conditions…"
                      className="mt-1.5 w-full rounded border border-ink-600 bg-ink-800 px-3 py-2 text-sm text-white placeholder-slate-600 focus:border-danger/60 focus:outline-none"
                    />
                  </div>

                  <button
                    onClick={handleRun}
                    disabled={loading || !scenarioInput.trim()}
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
                </div>
              </div>
            )}
          </div>

          {/* Right sidebar */}
          {lastResult && (
            <div className="space-y-4">
              <DecisionTree
                scenarioInput={scenarioInput}
                scenarioHistory={scenarioHistory}
                lastResult={lastResult}
                challengeMode={challengeMode}
              />

              {loading && (
                <div className="panel p-4 text-center">
                  <span className="mx-auto mb-2 block h-6 w-6 animate-spin rounded-full border-2 border-ink-600 border-t-danger" />
                  <p className="text-xs text-slate-400">Simulating next decision point…</p>
                </div>
              )}

              <div className="rounded-lg border border-ink-700 bg-ink-900/50 px-4 py-3 text-xs text-slate-500">
                Select a branch to advance the simulation. Full context is maintained across all steps.
              </div>

              <div className="rounded-lg border border-warn/10 bg-warn/5 px-4 py-3 text-[10px] text-slate-500">
                <span className="font-semibold text-warn/70">Decision-Support Only: </span>
                All final operational decisions must be made by qualified Marathon Petroleum operations personnel.
                This tool does not control any physical process equipment.
              </div>
            </div>
          )}
        </div>

        {!lastResult && (
          <div className="rounded-lg border border-warn/10 bg-warn/5 px-4 py-3 text-[10px] text-slate-500">
            <span className="font-semibold text-warn/70">Decision-Support Only: </span>
            This system is a decision-support tool only. All final operational decisions must be made by qualified
            Marathon Petroleum operations personnel. The RSE does not control any physical process equipment and does
            not replace mandatory operating procedures, safety protocols, or supervisory oversight.
          </div>
        )}
      </div>
    </PageScaffold>
  );
}
