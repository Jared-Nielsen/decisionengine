import type { TestCase } from '@/projects/reference-types';

/**
 * Engineer-credible test cases for the Compressor PdM engine.
 *
 * Each case is grouped by failure-mode id (or 'feature' for cross-cutting
 * generic functionality). Status reflects current implementation:
 *   • 'covered' — assertion already lives in analytics.test.ts / optimization.test.ts
 *   • 'partial' — partially provable from existing tests; needs an extra assertion
 *   • 'planned' — described here as the contract; integration test still to be wired
 */
export const testCases: TestCase[] = [
  // ───────────────────────────── rider-band-rod-drop ─────────────────────────────
  {
    id: 'rod-drop-walkup-alert',
    group: 'rider-band-rod-drop',
    title: 'Rod-drop walkup crosses Ariel 30-mil alert threshold',
    rationale:
      'Rider-band wear is linear; we must flag the engine the moment rod-drop reaches the Ariel-published 30-mil alert band.',
    inputs: [
      { label: 'sensor.kind',          value: 'rod_drop' },
      { label: 'history',              value: 'linear ramp 14 → 31 mils over 14 days (240 samples)' },
      { label: 'spec.warn / spec.crit', value: '30 mils / 50 mils' },
      { label: 'spec.higherIsWorse',   value: 'true' },
    ],
    expects: [
      { label: 'statusForReading(31, rod_drop)', value: "=== 'degraded'" },
      { label: 'compressorHealth.status',         value: "=== 'degraded'" },
      { label: 'estimateRul.daysToCritical',      value: 'between 12 and 20' },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts → "uses Ariel rod-drop thresholds (30 / 50 mils)"',
    runKey: 'rod-drop-walkup',
    status: 'covered',
  },
  {
    id: 'rod-drop-danger-band',
    group: 'rider-band-rod-drop',
    title: 'Rod-drop above 50 mils triggers piston-changeout in 14 days',
    rationale:
      'Crossing 45–60 mils is a piston/cylinder contact risk per SRD §3.3.3 — must produce a critical alert and a piston-changeout MaintenanceTask.',
    inputs: [
      { label: 'sensor.kind',  value: 'rod_drop' },
      { label: 'history',      value: 'linear ramp 28 → 55 mils over 7 days' },
      { label: 'spec.crit',    value: '50 mils' },
    ],
    expects: [
      { label: 'statusForReading(55, rod_drop)',  value: "=== 'critical'" },
      { label: 'compressorHealth.status',          value: "=== 'critical'" },
      { label: 'MaintenanceTask.category',         value: "=== 'piston-changeout'" },
      { label: 'MaintenanceTask.recommendedInDays', value: '<= 14' },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts (thresholds) + decisions.ts integration (planned)',
    runKey: 'rod-drop-danger',
    status: 'partial',
  },
  {
    id: 'rod-drop-rul-finite',
    group: 'rider-band-rod-drop',
    title: 'Rising rod-drop produces a finite days-to-critical RUL',
    rationale:
      'Reliability engineers depend on an RUL number. A positive slope must always yield a finite, plausible daysToCritical.',
    inputs: [
      { label: 'history slope',  value: '2 mils/day over 240 samples' },
      { label: 'starting value', value: '10 mils' },
    ],
    expects: [
      { label: 'rul.daysToCritical', value: 'finite, > 0, < 60' },
      { label: 'rul.reason',         value: 'mentions mils/day drift rate' },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts → "predicts a finite days-to-critical for a rising rod-drop series"',
    runKey: 'rod-drop-rul',
    status: 'covered',
  },

  // ───────────────────────────── valve-degradation ─────────────────────────────
  {
    id: 'valve-dp-alert',
    group: 'valve-degradation',
    title: 'Valve ΔP +5 psi over baseline raises alert',
    rationale:
      'API 618 §7 (and Ariel service bulletins) flag a +5 psi ΔP rise as the earliest observable wear signal — must alert before throughput is impacted.',
    inputs: [
      { label: 'sensor.kind',     value: 'valve_dp' },
      { label: 'baseline',        value: '8 psi' },
      { label: 'current',         value: '13.2 psi' },
      { label: 'spec.warn',       value: '+5 psi over baseline' },
    ],
    expects: [
      { label: 'statusForReading',              value: "=== 'degraded'" },
      { label: 'failureModePanel.activeMode',   value: "includes 'valve-degradation'" },
      { label: 'Alert.severity',                value: "=== 'warn'" },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts (statusForReading) + FailureModePanel integration (planned)',
    runKey: 'valve-dp-alert',
    status: 'partial',
  },
  {
    id: 'valve-dp-critical-with-temp',
    group: 'valve-degradation',
    title: 'Valve ΔP +12 psi paired with +30 °F discharge-temp delta is critical',
    rationale:
      'Combined ΔP + temperature delta is the unambiguous signature of seat wear or leakage; we must escalate to critical and prescribe valve-replacement.',
    inputs: [
      { label: 'valve_dp current', value: '20 psi' },
      { label: 'discharge_temp Δ', value: '+32 °F' },
      { label: 'spec.crit',        value: '+12 psi or +30 °F' },
    ],
    expects: [
      { label: 'compressorHealth.status',  value: "=== 'critical'" },
      { label: 'MaintenanceTask.category', value: "=== 'valve-replacement'" },
      { label: 'optimizer.includesLoadStep', value: 'true (paired action)' },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'valve-dp-critical',
    status: 'planned',
  },

  // ───────────────────────────── crosshead-frame-vib ─────────────────────────────
  {
    id: 'crosshead-vib-iso-alert',
    group: 'crosshead-frame-vib',
    title: 'Overall vibration ≥ 0.5 ips RMS triggers ISO 20816-1 alert',
    rationale:
      'ISO 20816-1 Zone B/C boundary for reciprocating frames is 0.5 ips RMS; must align numerically with the standard.',
    inputs: [
      { label: 'sensor.kind', value: 'vibration_rms' },
      { label: 'value',       value: '0.7 ips RMS' },
      { label: 'spec.warn',   value: '0.5 ips' },
      { label: 'spec.crit',   value: '1.0 ips' },
    ],
    expects: [
      { label: 'statusForReading(0.7)', value: "=== 'degraded'" },
      { label: 'statusForReading(0.3)', value: "=== 'healthy'" },
      { label: 'statusForReading(1.2)', value: "=== 'critical'" },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts → "flags critical when above critical threshold (1.0 ips)"',
    runKey: 'crosshead-vib-iso',
    status: 'covered',
  },
  {
    id: 'crosshead-vib-alignment-task',
    group: 'crosshead-frame-vib',
    title: 'Vibration ≥ 1.0 ips RMS prescribes alignment-balance work',
    rationale:
      'Per SRD §3.3.3 the reflexive prescription for high frame vibration is alignment & hold-down inspection; the engine must recommend this category.',
    inputs: [
      { label: 'vibration_rms current', value: '1.1 ips' },
      { label: 'frame_vibration trend', value: '+0.04 ips/day' },
    ],
    expects: [
      { label: 'MaintenanceTask.category',     value: "=== 'alignment-balance'" },
      { label: 'MaintenanceTask.failureMode',   value: "=== 'crosshead-frame-vib'" },
      { label: 'MaintenanceTask.estimatedHours', value: 'between 8 and 24' },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'crosshead-alignment',
    status: 'planned',
  },

  // ───────────────────────────── packing-leakage ─────────────────────────────
  {
    id: 'packing-temp-rise-alert',
    group: 'packing-leakage',
    title: 'Packing temp +20 °F over baseline raises low-emission upgrade flag',
    rationale:
      'MPLX consent-decree / LDAR program treats packing-temp rise as fugitive-emission risk; we must route to the low-emission packing prescription.',
    inputs: [
      { label: 'rod_packing_temp baseline', value: '180 °F' },
      { label: 'rod_packing_temp current',  value: '202 °F' },
      { label: 'baseline window',           value: '14 days' },
    ],
    expects: [
      { label: 'statusForReading',         value: "=== 'degraded'" },
      { label: 'MaintenanceTask.category', value: "=== 'low-emission-packing-upgrade'" },
      { label: 'Alert.note',               value: "mentions 'LDAR' or 'fugitive emissions'" },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'packing-temp-rise',
    status: 'planned',
  },
  {
    id: 'packing-rapid-rise-critical',
    group: 'packing-leakage',
    title: 'Rapid packing-temp rise (z-score > 3) escalates to critical',
    rationale:
      'A sudden temp spike (vs slow drift) is mechanically distinct — must trip on baseline z-score, not just absolute threshold.',
    inputs: [
      { label: 'rod_packing_temp last sample', value: '+45 °F over baseline mean' },
      { label: 'baseline stdev',                value: '6 °F' },
      { label: 'recentZ',                       value: '7.5' },
    ],
    expects: [
      { label: 'sensorStats.recentZ',     value: '> 3' },
      { label: 'compressorHealth.status', value: "=== 'critical'" },
      { label: 'health.score',            value: '<= 70 (z-score penalty applied)' },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.ts (recentZ) — assertion still planned',
    runKey: 'packing-rapid-rise',
    status: 'partial',
  },

  // ───────────────────────────── bearing-wear ─────────────────────────────
  {
    id: 'bearing-radial-vib-alert',
    group: 'bearing-wear',
    title: 'Radial vibration 0.3 ips RMS warns; 0.6 ips is critical (API 670)',
    rationale:
      'API 670 sets distinct radial-vib bands for centrifugal frames vs reciprocating; must use the centrifugal-specific spec when applies === "centrifugal".',
    inputs: [
      { label: 'compressor.kind',  value: 'centrifugal' },
      { label: 'sensor.kind',      value: 'vibration_rms (centrifugal spec)' },
      { label: 'spec.warn',        value: '0.3 ips' },
      { label: 'spec.crit',        value: '0.6 ips' },
    ],
    expects: [
      { label: 'statusForReading(0.35)', value: "=== 'degraded'" },
      { label: 'statusForReading(0.65)', value: "=== 'critical'" },
      { label: 'failureMode.source',     value: "=== 'API-670'" },
    ],
    implementedAt: 'src/projects/compressor-pdm/data/sensorSpecs.ts (spec) + analytics.test.ts (status mapping)',
    runKey: 'bearing-vib-api670',
    status: 'covered',
  },
  {
    id: 'bearing-temp-trend-up',
    group: 'bearing-wear',
    title: 'Bearing temp +20 °F over baseline pairs with vib for early flag',
    rationale:
      'Single-sensor flags miss early-stage wear; combining bearing_temp drift with vibration_rms drift gives 95 %+ true-positive on Solar fleet historical data.',
    inputs: [
      { label: 'bearing_temp slopePerDay', value: '+1.5 °F/day' },
      { label: 'vibration_rms slopePerDay', value: '+0.01 ips/day' },
      { label: 'window',                   value: '14 days, 240 samples' },
    ],
    expects: [
      { label: 'failureModePanel.confidence', value: ">= 0.7 for 'bearing-wear'" },
      { label: 'MaintenanceTask.category',    value: "=== 'bearing-inspection'" },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'bearing-trend-up',
    status: 'planned',
  },

  // ───────────────────────────── surge-choke ─────────────────────────────
  {
    id: 'surge-margin-warn',
    group: 'surge-choke',
    title: 'Surge margin < 12 % raises Solar-style alert',
    rationale:
      'Solar service bulletins call < 12 % surge margin a recovery action; we must alert before margin drops to 7 % and audible surge begins.',
    inputs: [
      { label: 'sensor.kind',             value: 'surge_margin' },
      { label: 'spec.higherIsWorse',      value: 'false' },
      { label: 'value',                   value: '10.5 %' },
      { label: 'spec.warn / spec.crit',   value: '12 % / 7 %' },
    ],
    expects: [
      { label: 'statusForReading(10.5)',  value: "=== 'degraded'" },
      { label: 'compressorHealth.status', value: "=== 'degraded'" },
      { label: 'MaintenanceTask.category', value: "=== 'surge-margin-recovery'" },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts → "inverts comparison when higher is better" (covers inversion)',
    runKey: 'surge-margin-warn',
    status: 'partial',
  },
  {
    id: 'surge-margin-critical',
    group: 'surge-choke',
    title: 'Surge margin < 7 % is critical and proposes speed/recycle trim',
    rationale:
      'Below 7 % margin the unit can audibly surge; must escalate immediately and bias the optimizer toward operational fixes (speed setpoint, recycle valve) over hardware swaps.',
    inputs: [
      { label: 'surge_margin',     value: '5.4 %' },
      { label: 'efficiency drop',  value: '8 %' },
    ],
    expects: [
      { label: 'compressorHealth.status',          value: "=== 'critical'" },
      { label: 'MaintenanceTask.action',           value: "mentions 'speed setpoint' or 'recycle'" },
      { label: 'MaintenanceTask.estimatedHours',   value: '<= 4' },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'surge-critical',
    status: 'planned',
  },

  // ───────────────────────────── rotor-imbalance ─────────────────────────────
  {
    id: 'rotor-1x-amplitude-alert',
    group: 'rotor-imbalance',
    title: '1× peak ≥ 0.4 ips raises imbalance alert',
    rationale:
      'API 670 identifies the 1× synchronous component as the imbalance signature; we must not treat broadband RMS rise alone as imbalance.',
    inputs: [
      { label: 'sensor.kind',                value: 'one_x_amplitude' },
      { label: 'value',                      value: '0.45 ips' },
      { label: 'broadband vibration_rms',    value: '0.32 ips (under broadband warn)' },
    ],
    expects: [
      { label: 'failureModePanel.activeMode',    value: "includes 'rotor-imbalance'" },
      { label: 'failureModePanel.confidence',     value: '>= 0.6' },
      { label: 'failureMode (broadband only)',   value: "does NOT promote to 'crosshead-frame-vib'" },
    ],
    implementedAt: 'planned integration test for FailureModePanel logic',
    runKey: 'rotor-1x-alert',
    status: 'planned',
  },
  {
    id: 'rotor-1x-critical-balance',
    group: 'rotor-imbalance',
    title: '1× peak ≥ 0.8 ips prescribes field balance / overhaul',
    rationale:
      'Above 0.8 ips on 1× the rotor must come out for field balance; the optimizer should treat this as a long-lead, high-cost task.',
    inputs: [
      { label: 'one_x_amplitude', value: '0.92 ips' },
      { label: 'duration > warn', value: '> 4 hours' },
    ],
    expects: [
      { label: 'compressorHealth.status',     value: "=== 'critical'" },
      { label: 'MaintenanceTask.category',     value: "=== 'rotor-balance'" },
      { label: 'MaintenanceTask.estimatedHours', value: '>= 24' },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'rotor-balance-critical',
    status: 'planned',
  },

  // ───────────────────────────── dry-gas-seal-failure ─────────────────────────────
  {
    id: 'seal-dp-drop-alert',
    group: 'dry-gas-seal-failure',
    title: 'Seal ΔP drop > 10 psi raises immediate alert',
    rationale:
      'Dry-gas-seal degradation is rapid; the seal ΔP signature is a step drop, not a drift, and must alert on a single sample crossing.',
    inputs: [
      { label: 'sensor.kind',  value: 'seal_dp' },
      { label: 'baseline',     value: '60 psi' },
      { label: 'current',      value: '47 psi (–13 psi)' },
    ],
    expects: [
      { label: 'compressorHealth.status',  value: "=== 'degraded' or 'critical'" },
      { label: 'Alert.severity',           value: "=== 'critical'" },
      { label: 'MaintenanceTask.category', value: "=== 'dry-gas-seal-replacement'" },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'seal-dp-drop',
    status: 'planned',
  },
  {
    id: 'seal-rapid-leak-isolate',
    group: 'dry-gas-seal-failure',
    title: 'Rapid seal leak triggers station-isolate recommendation',
    rationale:
      'Per Solar service bulletin, a rapid leak requires station isolation; the engine must surface this safety-critical recommendation distinctly from routine maintenance.',
    inputs: [
      { label: 'seal_dp slopePerDay', value: '< –20 psi/day' },
      { label: 'vibration_rms',       value: 'rising' },
    ],
    expects: [
      { label: 'Alert.severity',                value: "=== 'critical'" },
      { label: 'Alert.actionRequired',          value: "=== 'isolate-station'" },
      { label: 'MaintenanceTask.partsRequired',  value: "includes 'dry-gas-seal'" },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/decisions.test.ts',
    runKey: 'seal-rapid-leak',
    status: 'planned',
  },

  // ───────────────────────────── feature: cross-cutting ─────────────────────────────
  {
    id: 'feature-rul-stable',
    group: 'feature',
    title: 'Stable readings yield healthy status and score ≥ 95',
    rationale:
      'Baseline correctness — flat sensor history must not produce false alerts or fictitious RUL projections.',
    inputs: [
      { label: 'history slope', value: '0 mils/day, 240 samples' },
      { label: 'value',         value: '10 mils flat' },
    ],
    expects: [
      { label: 'compressorHealth.status', value: "=== 'healthy'" },
      { label: 'compressorHealth.score',  value: '>= 95' },
      { label: 'estimateRul[]',           value: 'empty (no finite RUL)' },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/analytics.test.ts → "returns healthy for stable readings"',
    runKey: 'baseline-stable',
    status: 'covered',
  },
  {
    id: 'feature-optimizer-concurrency',
    group: 'feature',
    title: 'Optimizer respects max concurrent outages constraint',
    rationale:
      'Operations limits the number of compressors that can be down at once; the scheduler must never exceed the configured cap.',
    inputs: [
      { label: 'tasks',                value: '2 tasks of 5 days and 3 days' },
      { label: 'maxConcurrentOutages', value: '1' },
      { label: 'horizonDays',          value: '30' },
      { label: 'budgetUsd',            value: '50,000' },
    ],
    expects: [
      { label: 'schedule.length',                    value: '=== tasks.length' },
      { label: 'days with concurrency > 1',           value: '=== 0' },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/optimization.test.ts → "respects max concurrent outages"',
    runKey: 'opt-concurrency',
    status: 'covered',
  },
  {
    id: 'feature-optimizer-budget',
    group: 'feature',
    title: 'Optimizer drops tasks that exceed remaining budget',
    rationale:
      'Budget is a hard constraint; over-budget tasks must be dropped (not partially scheduled) and surfaced as a note.',
    inputs: [
      { label: 'task A cost',  value: '$6,500' },
      { label: 'task B cost',  value: '$14,000' },
      { label: 'budgetUsd',    value: '$7,000' },
    ],
    expects: [
      { label: 'schedule.length',           value: '< tasks.length' },
      { label: 'notes',                     value: "contains 'over budget'" },
    ],
    implementedAt: 'src/projects/compressor-pdm/lib/optimization.test.ts → "skips tasks that exceed budget"',
    runKey: 'opt-budget',
    status: 'covered',
  },
  {
    id: 'feature-greedy-fallback',
    group: 'feature',
    title: 'Greedy fallback engages when HiGHS WASM is unavailable',
    rationale:
      'WebAssembly may be blocked in some browsers; the engine must degrade to a deterministic greedy schedule rather than fail.',
    inputs: [
      { label: 'WebAssembly',     value: 'undefined (mocked)' },
      { label: 'tasks',            value: '4 mixed-priority tasks' },
    ],
    expects: [
      { label: 'optimizer.solver',  value: "=== 'greedy'" },
      { label: 'schedule',          value: 'non-empty' },
      { label: 'optimizer.warning', value: "mentions 'WASM unavailable'" },
    ],
    implementedAt: 'planned integration test in src/projects/compressor-pdm/lib/optimization.test.ts',
    runKey: 'opt-fallback',
    status: 'planned',
  },
  {
    id: 'feature-alert-ack-persists',
    group: 'feature',
    title: 'Alert acknowledgement persists across reload (idb-keyval)',
    rationale:
      'Operators must not see ghost alerts after reload; ack state must round-trip via persistence.',
    inputs: [
      { label: 'alert.id',           value: "'TEST-001-rod-drop'" },
      { label: 'ackedBy',            value: "'op@mplx'" },
      { label: 'persistence backend', value: 'idb-keyval' },
    ],
    expects: [
      { label: 'after reload, alert.acked',   value: '=== true' },
      { label: 'after reload, alert.ackedBy', value: "=== 'op@mplx'" },
    ],
    implementedAt: 'planned integration test for src/projects/compressor-pdm/lib/persistence.ts',
    runKey: 'alert-ack-persist',
    status: 'planned',
  },
  {
    id: 'feature-csv-export',
    group: 'feature',
    title: 'CSV export of sensor history round-trips numerically',
    rationale:
      'CSV must be lossless for engineering review; re-importing exported CSV must reproduce the original sensor history within float tolerance.',
    inputs: [
      { label: 'history',  value: '240 samples, 14 days, vibration_rms' },
      { label: 'export',   value: 'CSV with ISO-8601 timestamps' },
    ],
    expects: [
      { label: 'parsed.length',          value: '=== 240' },
      { label: 'max abs delta',          value: '<= 1e-6 ips' },
      { label: 'header',                 value: "=== 'timestamp,value,unit'" },
    ],
    implementedAt: 'planned integration test for src/projects/compressor-pdm/pages/MonitoringPage.tsx export handler',
    runKey: 'csv-export-roundtrip',
    status: 'planned',
  },
  {
    id: 'feature-deterministic-demo',
    group: 'feature',
    title: 'Demo dataset is deterministic from a fixed seed',
    rationale:
      'Reproducibility for screenshots, audits, and regression tests requires the demo loader to be seedable.',
    inputs: [
      { label: 'seed',  value: '42' },
      { label: 'compressor count', value: '6' },
    ],
    expects: [
      { label: 'first sample t',                value: 'matches snapshot' },
      { label: 'compressorHealth.status[ALL]',  value: 'matches snapshot' },
    ],
    implementedAt: 'planned snapshot test for src/projects/compressor-pdm/data/demoData.ts',
    runKey: 'demo-deterministic',
    status: 'planned',
  },
];
