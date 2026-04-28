import type { ValidationCriterion } from '@/projects/reference-types';

/**
 * Auditor-grade validation checklist for the Compressor PdM engine.
 *
 * Groups follow the standard reliability-audit framework:
 *   • Threshold Conformance
 *   • Statistical Soundness
 *   • Decision Repeatability
 *   • Optimizer Feasibility
 *   • Alert Hygiene
 *   • Performance
 *   • Data Provenance
 *   • Sign-off
 */
export const validation: ValidationCriterion[] = [
  // ────────────── Threshold Conformance ──────────────
  {
    id: 'thr-rod-drop-ariel',
    group: 'Threshold Conformance',
    title: 'Rod-drop thresholds match Ariel published bands (30 / 45–60 mils)',
    check:
      'rod_drop SensorSpec warn = 30 mils, crit between 45 and 60 mils, higherIsWorse = true.',
    procedure:
      'Open src/projects/compressor-pdm/data/sensorSpecs.ts. Inspect SENSOR_SPECS.rod_drop. Cross-check with Ariel JG-series service bulletin §4.2.',
    passCriteria: 'spec.warn === 30 && 45 <= spec.crit <= 60 && spec.higherIsWorse === true',
    sampleRequirement: 'Single configuration record (deterministic).',
    confidence: 'Exact match required — no statistical tolerance.',
    evidenceLocation: 'src/projects/compressor-pdm/data/sensorSpecs.ts',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'thr-vibration-iso-api',
    group: 'Threshold Conformance',
    title: 'Vibration thresholds anchor to API 670 / ISO 20816-1 zones',
    check:
      'vibration_rms thresholds map to ISO 20816-1 Zone B/C boundary for the relevant frame class (recip vs centrifugal).',
    procedure:
      'For each compressor.kind, confirm the SensorSpec.warn matches the ISO 20816-1 Zone B/C boundary and SensorSpec.crit matches the Zone C/D boundary.',
    passCriteria:
      'recip: warn ≈ 0.5 ips, crit ≈ 1.0 ips · centrifugal: warn ≈ 0.3 ips, crit ≈ 0.6 ips (±5 %).',
    sampleRequirement: 'One spec per compressor kind.',
    confidence: '±5 % tolerance acceptable to absorb unit conversion (mm/s ↔ ips).',
    evidenceLocation: 'src/projects/compressor-pdm/data/sensorSpecs.ts',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'thr-valve-dp-api618',
    group: 'Threshold Conformance',
    title: 'Valve ΔP thresholds align with API 618 service-bulletin guidance',
    check:
      'valve_dp warn = +5 psi over baseline; crit = +12 psi over baseline OR +30 °F discharge-temp delta.',
    procedure:
      'Inspect SENSOR_SPECS.valve_dp and the failureMode "valve-degradation" alert/dangerText for verbatim values.',
    passCriteria: 'spec.warn === +5 psi && spec.crit === +12 psi (or paired temp delta = +30 °F).',
    evidenceLocation:
      'src/projects/compressor-pdm/data/sensorSpecs.ts + src/projects/compressor-pdm/data/failureModes.ts',
    signoffRole: 'Reliability Engineer',
  },

  // ────────────── Statistical Soundness ──────────────
  {
    id: 'stat-slope-min-samples',
    group: 'Statistical Soundness',
    title: 'Slope estimation requires at least 8 samples',
    check:
      'estimateRul refuses to project a finite daysToCritical from fewer than 8 history points.',
    procedure:
      'Feed estimateRul a sensor with 7 readings, then 8 readings. Verify the 7-sample call returns no entry for that sensor and the 8-sample call returns a finite value.',
    passCriteria: 'history.length < 8 ⇒ no RUL row emitted; history.length ≥ 8 ⇒ RUL emitted when slope > 0.',
    sampleRequirement: 'At least 8 samples (≥ 8 hours @ 1 Hz, ≥ 8 days @ daily aggregation).',
    confidence: '95 % CI half-width on slope ≤ 20 % of slope magnitude.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/analytics.ts → estimateRul()',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'stat-zscore-baseline',
    group: 'Statistical Soundness',
    title: 'Z-score baseline uses first 2/3 of the history window',
    check:
      'sensorStats.recentZ is computed from the first 2/3 of the series, with the most recent sample as the test point.',
    procedure:
      'Inject a synthetic series with a known step at sample index = floor(2N/3). Confirm sensorStats.recentZ exceeds 3 only after the step is in the test window.',
    passCriteria: 'baseline split index === floor(history.length * 2 / 3); recentZ uses bMean / bStd of that baseline.',
    sampleRequirement: 'At least 240 samples (14 days @ hourly aggregation).',
    confidence: '95 % CI on baseline mean half-width ≤ 0.1 σ.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/analytics.ts → sensorStats()',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'stat-fft-bins',
    group: 'Statistical Soundness',
    title: 'FFT bin count adequate to resolve 1× / 2× / 3× orders',
    check:
      'For a 1200 RPM compressor (20 Hz fundamental), the FFT chart resolves 1×, 2×, 3× as distinct bins with at least 4 bins of separation.',
    procedure:
      'Render FftChart with synthetic 20 Hz, 40 Hz, 60 Hz spectral lines. Confirm peak indices are separated by ≥ 4 bins and width-at-half-max < 2 bins.',
    passCriteria: 'bin width ≤ 1 Hz @ 1024-point FFT and 2048 Hz sample rate.',
    sampleRequirement: 'At least 1 second / 2048 samples per spectrum.',
    confidence: 'Frequency resolution Δf = fs / N ≤ 1 Hz.',
    evidenceLocation: 'src/projects/compressor-pdm/components/FftChart.tsx',
    signoffRole: 'Controls Engineer',
  },

  // ────────────── Decision Repeatability ──────────────
  {
    id: 'rep-deterministic-decisions',
    group: 'Decision Repeatability',
    title: 'Same input dataset produces identical MaintenanceTask set',
    check:
      'Feeding the same Compressor[] state into decisions.ts twice produces structurally equal MaintenanceTask[] (deep equality on category, action, recommendedInDays).',
    procedure:
      'Snapshot decideMaintenance(state) once. Re-run on a fresh import of the same state. Compare via JSON.stringify after sorting tasks by id.',
    passCriteria: 'JSON.stringify(sortedA) === JSON.stringify(sortedB) for 100 % of runs.',
    sampleRequirement: 'At least 50 distinct compressor states, ≥ 1000 task generations.',
    confidence: 'Determinism is binary — 100 % required.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/decisions.ts (planned snapshot test)',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'rep-demo-seed',
    group: 'Decision Repeatability',
    title: 'Demo dataset is reproducible from a fixed seed',
    check:
      'demoData loader accepts a seed and produces byte-identical Compressor[] output across runs.',
    procedure:
      'Call generateDemoDataset({ seed: 42 }) twice in fresh contexts. Compare via deep equality.',
    passCriteria: 'deepEqual(run1, run2) === true; first sample timestamp delta === 0.',
    evidenceLocation: 'src/projects/compressor-pdm/data/demoData.ts',
    signoffRole: 'Controls Engineer',
  },

  // ────────────── Optimizer Feasibility ──────────────
  {
    id: 'opt-status-feasible',
    group: 'Optimizer Feasibility',
    title: 'Solver returns optimal or feasible status (never infeasible-silent)',
    check:
      'When the optimizer solves, result.status ∈ {"optimal", "feasible"}; "infeasible" is surfaced explicitly with notes.',
    procedure:
      'Run the optimizer on the standard MPLX 6-compressor demo. Inspect result.status and result.notes.',
    passCriteria: 'status ∈ {"optimal","feasible"} for 100 % of well-formed inputs; "infeasible" returns ≥ 1 note explaining why.',
    sampleRequirement: 'At least 20 distinct schedule problems exercised.',
    confidence: 'Deterministic — no statistical tolerance.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/optimization.ts',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'opt-greedy-only-on-fallback',
    group: 'Optimizer Feasibility',
    title: 'Greedy fallback only triggers when HiGHS WASM fails',
    check:
      'When WebAssembly is available, the HiGHS path runs; greedy runs only on WASM failure or unavailability.',
    procedure:
      'Mock typeof WebAssembly === "undefined" and run optimizer; expect solver === "greedy". Restore WebAssembly and re-run; expect solver === "highs".',
    passCriteria: 'solver === "greedy" iff WebAssembly unavailable OR HiGHS load throws.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/optimization.ts',
    signoffRole: 'Controls Engineer',
  },
  {
    id: 'opt-budget-respected',
    group: 'Optimizer Feasibility',
    title: 'Total scheduled cost never exceeds configured budget',
    check:
      'Σ(schedule[i].estimatedCostUsd) ≤ params.budgetUsd for every successful schedule.',
    procedure:
      'Run greedySchedule with a tight budget and verify the dropped tasks raise an "over budget" note while the kept tasks sum to ≤ budget.',
    passCriteria: 'Σ cost ≤ budget for 100 % of runs; over-budget tasks surface a note.',
    evidenceLocation:
      'src/projects/compressor-pdm/lib/optimization.test.ts → "skips tasks that exceed budget"',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'opt-concurrency-cap',
    group: 'Optimizer Feasibility',
    title: 'Concurrent outages never exceed the configured cap',
    check:
      'For every day in the planning horizon, at most params.maxConcurrentOutages tasks are simultaneously in progress.',
    procedure:
      'Bucket schedule entries by day. For each day, count active tasks (startDay ≤ d < startDay + durationDays). Confirm count ≤ cap.',
    passCriteria: 'max(daily concurrency) ≤ params.maxConcurrentOutages for 100 % of runs.',
    evidenceLocation:
      'src/projects/compressor-pdm/lib/optimization.test.ts → "respects max concurrent outages"',
    signoffRole: 'Operations Manager',
  },

  // ────────────── Alert Hygiene ──────────────
  {
    id: 'alert-traceability',
    group: 'Alert Hygiene',
    title: 'Every alert traces to a sensor and a failure mode',
    check:
      'Each Alert object carries non-null sensor (SensorKind) and failureMode (FailureModeId) fields.',
    procedure:
      'Iterate the active alerts list in useCompressorStore. Confirm alert.sensor and alert.failureMode are both populated.',
    passCriteria: '100 % of alerts have non-null sensor && non-null failureMode.',
    sampleRequirement: 'At least 100 generated alerts across the demo.',
    confidence: 'Hard requirement — no statistical tolerance.',
    evidenceLocation: 'src/projects/compressor-pdm/stores/useCompressorStore.ts',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'alert-ack-persists',
    group: 'Alert Hygiene',
    title: 'Acknowledgement persists across reload',
    check:
      'After ackAlert(id), reloading the page (re-hydrating from idb-keyval) preserves alert.acked === true.',
    procedure:
      'Ack one alert. Trigger persistence flush. Reload the page. Inspect the alert by id and confirm acked === true.',
    passCriteria: '100 % of acked alerts retain acked === true after reload.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/persistence.ts',
    signoffRole: 'Operations Manager',
  },
  {
    id: 'alert-no-duplicates',
    group: 'Alert Hygiene',
    title: 'No duplicate alerts within a 30-minute window per (compressor, sensor, failureMode)',
    check:
      'The alert dedupe key (compressorId, sensor, failureMode) cannot fire more than once per 30 minutes.',
    procedure:
      'Inject a sustained threshold breach for 2 hours. Count alerts emitted with matching key. Confirm count ≤ 4.',
    passCriteria: 'For any 30-minute window: at most 1 alert per (compressorId, sensor, failureMode) tuple.',
    sampleRequirement: 'At least 24 hours of synthetic breach data.',
    evidenceLocation: 'src/projects/compressor-pdm/stores/useCompressorStore.ts (dedupe logic)',
    signoffRole: 'Reliability Engineer',
  },

  // ────────────── Performance ──────────────
  {
    id: 'perf-twin-fps',
    group: 'Performance',
    title: '3D twin maintains ≥ 30 fps on mid-range hardware',
    check:
      'CompressorTwin3D averages ≥ 30 fps over a 60-second observation on a mid-range laptop (Intel Iris Xe / Apple M1).',
    procedure:
      'Open /p/compressor-pdm/twin. Run the browser performance profiler for 60 s. Read mean fps from the timeline.',
    passCriteria: 'mean fps ≥ 30 over 60 s; p99 frame time ≤ 50 ms.',
    sampleRequirement: '60-second profile, no other tabs hot.',
    confidence: 'Variability ±3 fps acceptable.',
    evidenceLocation: 'src/projects/compressor-pdm/components/CompressorTwin3D.tsx',
    signoffRole: 'Controls Engineer',
  },
  {
    id: 'perf-highs-solve-time',
    group: 'Performance',
    title: 'HiGHS solve completes in under 5 s for a typical station',
    check:
      'For a 6-compressor / 30-day horizon problem, HiGHS returns within 5 seconds wall-clock.',
    procedure:
      'Time optimizeSchedule on the standard MPLX demo. Repeat 10 runs; report median and p95.',
    passCriteria: 'p95 wall-clock ≤ 5,000 ms; median ≤ 2,000 ms.',
    sampleRequirement: '10 runs per hardware target.',
    confidence: '±20 % tolerance for browser thermal throttling.',
    evidenceLocation: 'src/projects/compressor-pdm/lib/optimization.ts',
    signoffRole: 'Controls Engineer',
  },

  // ────────────── Data Provenance ──────────────
  {
    id: 'prov-thresholds-cited',
    group: 'Data Provenance',
    title: 'Every threshold cites a standard or OEM source',
    check:
      'Each FailureMode entry has a non-empty source (one of: API-670, API-618, ISO-20816-1, ariel, solar, OEM bulletin).',
    procedure:
      'Iterate FAILURE_MODE_LIST; for each entry, assert source is set and is one of the canonical values.',
    passCriteria: '≥ 99 % of failure modes have a cited source; missing sources flagged in the audit log.',
    sampleRequirement: 'All declared failure modes (currently 8).',
    evidenceLocation: 'src/projects/compressor-pdm/data/failureModes.ts',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'prov-sensor-units',
    group: 'Data Provenance',
    title: 'Every sensor declares a unit and conversion provenance',
    check:
      'Each SensorSpec has a unit field; thresholds are expressed in that unit; conversion factors (e.g. mm/s ↔ ips) are documented in code comments.',
    procedure:
      'Open sensorSpecs.ts. Confirm every spec has unit set; spot-check 3 sensors for inline conversion-source comments.',
    passCriteria: '100 % of specs have unit set; ≥ 1 conversion source comment per non-SI sensor.',
    evidenceLocation: 'src/projects/compressor-pdm/data/sensorSpecs.ts',
    signoffRole: 'Reliability Engineer',
  },

  // ────────────── Sign-off ──────────────
  {
    id: 'signoff-reliability',
    group: 'Sign-off',
    title: 'Reliability Engineer sign-off on threshold and decision logic',
    check:
      'A named reliability engineer has reviewed all Threshold Conformance and Decision Repeatability criteria and recorded approval.',
    procedure:
      'Reliability engineer toggles every Threshold Conformance + Decision Repeatability criterion to "audited" and exports the audit JSON.',
    passCriteria: '100 % of those groups audited === true; signed audit-export file archived with engineer name.',
    evidenceLocation: 'localStorage audit state + exported audit JSON',
    signoffRole: 'Reliability Engineer',
  },
  {
    id: 'signoff-controls',
    group: 'Sign-off',
    title: 'Controls Engineer sign-off on optimizer and performance',
    check:
      'A named controls engineer has reviewed all Optimizer Feasibility and Performance criteria.',
    procedure:
      'Controls engineer toggles every Optimizer Feasibility + Performance criterion to "audited" and signs the export.',
    passCriteria: '100 % of those groups audited === true; signed audit-export file archived.',
    evidenceLocation: 'localStorage audit state + exported audit JSON',
    signoffRole: 'Controls Engineer',
  },
  {
    id: 'signoff-ops',
    group: 'Sign-off',
    title: 'Operations Manager sign-off on alert hygiene and concurrency',
    check:
      'The Operations Manager has reviewed Alert Hygiene and operational-concurrency aspects of Optimizer Feasibility.',
    procedure:
      'Ops manager toggles every Alert Hygiene criterion + the concurrency cap criterion to "audited" and signs the export.',
    passCriteria: '100 % of those criteria audited === true; signed audit-export file archived.',
    evidenceLocation: 'localStorage audit state + exported audit JSON',
    signoffRole: 'Operations Manager',
  },
];
