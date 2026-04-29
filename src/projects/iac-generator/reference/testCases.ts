import type { TestCase } from '@/projects/reference-types';

export const testCases: TestCase[] = [
  // ── Decision Engine 4: Tag Validation ─────────────────────────────────────
  {
    id: 'de4-cc-valid',
    group: 'DE-4 Tag Validation',
    title: 'Valid Cost Center format passes tag validation',
    rationale: 'The generator must accept any CC-XXXXXX value (4–8 uppercase alphanumeric chars after the prefix) and propagate it as a resource tag without modification.',
    inputs: [
      { label: 'costCenter', value: 'CC-MID001' },
      { label: 'projectId', value: 'PRJ-GATE01' },
    ],
    expects: [
      { label: 'result.errors', value: '[] (empty)' },
      { label: 'result.valid', value: 'true (assuming blueprint + other inputs filled)' },
      { label: 'result.parameters.tags.CostCenter', value: '"CC-MID001"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts:runDecisionEngine → CC_REGEX test',
    status: 'covered',
  },
  {
    id: 'de4-cc-missing',
    group: 'DE-4 Tag Validation',
    title: 'Missing Cost Center blocks generation',
    rationale: 'Decision Engine 4 mandates CostCenter on every resource. An empty field must halt the generator immediately — no Terraform should be emitted.',
    inputs: [
      { label: 'costCenter', value: '""  (empty string)' },
      { label: 'projectId', value: 'PRJ-GATE01' },
    ],
    expects: [
      { label: 'result.errors', value: 'contains "Cost Center is required"' },
      { label: 'result.valid', value: 'false' },
      { label: 'generateCode() called?', value: 'No — blocked by result.valid === false' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts:runDecisionEngine → !ccRaw check',
    status: 'covered',
  },
  {
    id: 'de4-cc-bad-format',
    group: 'DE-4 Tag Validation',
    title: 'Malformed Cost Center fails format check',
    rationale: 'Freeform Cost Centers would break SAP reconciliation. Strict format CC-XXXXXX must be enforced even if a value is supplied.',
    inputs: [
      { label: 'costCenter', value: '"MIDSTREAM-01" (missing CC- prefix)' },
      { label: 'projectId', value: 'PRJ-GATE01' },
    ],
    expects: [
      { label: 'result.errors', value: 'contains "CC-XXXXXX"' },
      { label: 'result.valid', value: 'false' },
      { label: 'DE-4 decision.status', value: '"fail"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → CC_REGEX = /^CC-[A-Z0-9]{4,8}$/',
    status: 'covered',
  },
  {
    id: 'de4-pid-missing',
    group: 'DE-4 Tag Validation',
    title: 'Missing Project ID blocks generation independently',
    rationale: 'ProjectID is an independent required field. Missing CC and missing PID produce two separate fail entries — both must be surfaced simultaneously.',
    inputs: [
      { label: 'costCenter', value: 'CC-MID001' },
      { label: 'projectId', value: '""  (empty)' },
    ],
    expects: [
      { label: 'result.errors', value: 'contains "Project ID is required"' },
      { label: 'result.errors.length', value: '1 (only PID error)' },
      { label: 'result.valid', value: 'false' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → !pidRaw check',
    status: 'covered',
  },

  // ── Decision Engine 5: Multi-AZ Enforcement ───────────────────────────────
  {
    id: 'de5-prod-small-upgrade',
    group: 'DE-5 Multi-AZ Enforcement',
    title: 'Production + Small automatically upgrades to Medium (Multi-AZ)',
    rationale: 'Mission-critical Production deployments must never be single-zone. DE-5 silently overrides the scale selection and warns the user — the override must not block generation.',
    inputs: [
      { label: 'envStage', value: '"production"' },
      { label: 'scale', value: '"small"' },
    ],
    expects: [
      { label: 'result.warnings', value: 'contains "Production requires Multi-AZ"' },
      { label: 'result.parameters.availabilityZones', value: 'true' },
      { label: 'result.parameters.instanceTier', value: '"high"' },
      { label: 'DE-5 decision.status', value: '"warn"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → Production + Small override block',
    status: 'covered',
  },
  {
    id: 'de5-prod-medium-pass',
    group: 'DE-5 Multi-AZ Enforcement',
    title: 'Production + Medium passes DE-5 without warning',
    rationale: 'When the operator correctly selects Medium or Large for Production, DE-5 confirms compliance without override — no spurious warnings should appear.',
    inputs: [
      { label: 'envStage', value: '"production"' },
      { label: 'scale', value: '"medium"' },
    ],
    expects: [
      { label: 'result.warnings', value: '[] (empty)' },
      { label: 'result.parameters.availabilityZones', value: 'true' },
      { label: 'DE-5 decision.status', value: '"pass"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → Production + non-small branch',
    status: 'covered',
  },

  // ── Decision Engine 8: Auto-Shutdown ─────────────────────────────────────
  {
    id: 'de8-dev-shutdown',
    group: 'DE-8 Auto-Shutdown Policy',
    title: 'Development environment enforces auto_shutdown_time = 2200 UTC',
    rationale: 'Development resources are frequently left running. DE-8 enforces an auto-shutdown policy to prevent cloud waste — this must be reflected in the generated HCL and cannot be disabled by the operator.',
    inputs: [
      { label: 'envStage', value: '"development"' },
    ],
    expects: [
      { label: 'result.parameters.autoShutdown', value: 'true' },
      { label: 'generated HCL', value: 'contains auto_shutdown_time = "2200"' },
      { label: 'DE-8 decision.status', value: '"applied"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → autoShutdown = (envStage === "development")',
    status: 'covered',
  },
  {
    id: 'de8-prod-no-shutdown',
    group: 'DE-8 Auto-Shutdown Policy',
    title: 'Production environment does NOT apply auto-shutdown',
    rationale: 'Auto-shutdown on a Production mission-critical system would cause an outage. DE-8 must only fire for Development — Staging and Production must not include the shutdown directive.',
    inputs: [
      { label: 'envStage', value: '"production"' },
    ],
    expects: [
      { label: 'result.parameters.autoShutdown', value: 'false' },
      { label: 'generated HCL', value: 'does NOT contain auto_shutdown_time' },
      { label: 'DE-8 decision entry', value: 'absent (no entry for non-Dev)' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → autoShutdown = false for non-dev',
    status: 'covered',
  },

  // ── Decision Engine 2: Data Sovereignty ──────────────────────────────────
  {
    id: 'de2-north-sea-secondary',
    group: 'DE-2 Data Sovereignty',
    title: 'North Sea (UK) activates secondary region in same jurisdiction',
    rationale: 'UK GDPR and the Data Protection Act 2018 prohibit pipeline telemetry leaving the UK. DE-2 must configure ukwest as the secondary region — no other region is acceptable as a secondary for uksouth.',
    inputs: [
      { label: 'sovereignty', value: '"north-sea"' },
    ],
    expects: [
      { label: 'result.parameters.location', value: '"uksouth"' },
      { label: 'result.parameters.secondaryLocation', value: '"ukwest"' },
      { label: 'DE-2 decision.status', value: '"applied"' },
      { label: 'DE-2 decision.outcome', value: 'contains "ukwest" and "UK jurisdiction"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → SOVEREIGNTY_CONFIG["north-sea"]',
    status: 'covered',
  },
  {
    id: 'de2-middle-east-checklist',
    group: 'DE-2 Data Sovereignty',
    title: 'Middle East (UAE) activates regulatory compliance checklist',
    rationale: 'The UAE Personal Data Protection Law (PDPL) requires explicit compliance steps before go-live. DE-2 must flag the compliance_checklist parameter, which the deployment guide then surfaces as a mandatory pre-go-live task.',
    inputs: [
      { label: 'sovereignty', value: '"middle-east"' },
    ],
    expects: [
      { label: 'result.parameters.location', value: '"uaenorth"' },
      { label: 'result.parameters.complianceChecklist', value: 'true' },
      { label: 'generated HCL', value: 'contains compliance_checklist = "uae-pipeline-v2"' },
      { label: 'deploymentSteps', value: 'contains UAE compliance checklist step' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → SOVEREIGNTY_CONFIG["middle-east"].complianceChecklist',
    status: 'covered',
  },

  // ── Decision Engine 6: Latency / IoT Edge ────────────────────────────────
  {
    id: 'de6-ls-above-threshold',
    group: 'DE-6 Latency Sensitivity',
    title: 'High Lₛ score injects IoT Edge module (BP1 / BP3)',
    rationale: 'Remote field sites with poor WAN connectivity cannot rely on cloud-round-trip latency for real-time anomaly detection. When Lₛ > 100, the generator must inject an IoT Edge compute module instead of a cloud-only path.',
    inputs: [
      { label: 'blueprintId', value: '"pipeline-leak-detect"' },
      { label: 'latencyDistanceKm', value: '200 km' },
      { label: 'latencyBandwidthMbps', value: '2 Mbps' },
      { label: 'latencyJitterMs', value: '30 ms' },
      { label: 'Lₛ calculation', value: '200 ÷ 2 + 30 = 130 (> 100 threshold)' },
    ],
    expects: [
      { label: 'result.parameters.iotEdgeInjected', value: 'true' },
      { label: 'result.metrics.latencySensitivityScore', value: '130' },
      { label: 'DE-6 decision.status', value: '"applied"' },
      { label: 'generated HCL', value: 'contains IoT Edge injection block' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → LS_THRESHOLD = 100 check',
    status: 'covered',
  },
  {
    id: 'de6-ls-below-threshold',
    group: 'DE-6 Latency Sensitivity',
    title: 'Low Lₛ score — cloud-only path retained',
    rationale: 'A well-connected field site with adequate bandwidth does not need Edge compute overhead. When Lₛ ≤ 100, the generator must not inject IoT Edge — doing so would add unnecessary infrastructure cost.',
    inputs: [
      { label: 'blueprintId', value: '"pipeline-leak-detect"' },
      { label: 'latencyDistanceKm', value: '20 km' },
      { label: 'latencyBandwidthMbps', value: '100 Mbps' },
      { label: 'latencyJitterMs', value: '5 ms' },
      { label: 'Lₛ calculation', value: '20 ÷ 100 + 5 = 5.2 (≤ 100 threshold)' },
    ],
    expects: [
      { label: 'result.parameters.iotEdgeInjected', value: 'false' },
      { label: 'result.metrics.latencySensitivityScore', value: '5.2' },
      { label: 'DE-6 decision.status', value: '"pass"' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts → LS_THRESHOLD = 100 check',
    status: 'covered',
  },

  // ── Reproducibility ───────────────────────────────────────────────────────
  {
    id: 'reproducibility-determinism',
    group: 'Reproducibility',
    title: 'Identical inputs always produce hash-matched Terraform output',
    rationale: 'The Soundness Rubric §4 requires "Scientific Grade" reproducibility. The generator must be a pure function of its inputs — no timestamps, random values, or environment-specific data should appear in the HCL body.',
    inputs: [
      { label: 'Run 1 inputs', value: '{ blueprintId: "sovereign-perimeter", envStage: "production", scale: "medium", sovereignty: "north-sea", costCenter: "CC-MID001", projectId: "PRJ-GATE01" }' },
      { label: 'Run 2 inputs', value: '(identical to Run 1)' },
    ],
    expects: [
      { label: 'sha256(Run1.terraform)', value: '=== sha256(Run2.terraform)' },
      { label: 'Run1.terraform === Run2.terraform', value: 'true (character-for-character identical except generated date comment)' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/codeGenerator.ts — all output is derived from inputs only',
    status: 'partial',
  },
];
