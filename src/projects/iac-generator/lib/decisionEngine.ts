import type {
  GeneratorInputs,
  DecisionEngineResult,
  DecisionEntry,
  DeploymentParameters,
  DecisionEngineMetrics,
  EnvStage,
  ScaleOption,
} from '../types';
import { BLUEPRINT_BY_ID } from '../data/blueprints';

const CC_REGEX = /^CC-[A-Z0-9]{4,8}$/;
const PID_REGEX = /^PRJ-[A-Z0-9]{4,8}$/;

const SOVEREIGNTY_CONFIG = {
  'north-sea': {
    location: 'uksouth',
    secondary: 'ukwest',
    displayName: 'UK South',
    complianceChecklist: false,
  },
  'middle-east': {
    location: 'uaenorth',
    secondary: null,
    displayName: 'UAE North',
    complianceChecklist: true,
  },
  americas: {
    location: 'eastus2',
    secondary: null,
    displayName: 'East US 2',
    complianceChecklist: false,
  },
  global: {
    location: 'westeurope',
    secondary: null,
    displayName: 'West Europe (nearest low-cost)',
    complianceChecklist: false,
  },
} as const;

// ── Rₘ = (E × S) · Φ ─────────────────────────────────────────────────────────
const E_FACTOR: Record<EnvStage, number> = { development: 1, staging: 2, production: 3 };
const S_FACTOR: Record<ScaleOption, number> = { small: 1, medium: 2, large: 3 };
const PHI: Record<ScaleOption, number> = { small: 1.0, medium: 1.5, large: 2.5 };

// Blueprints where Lₛ analysis applies (midstream, real-time, latency-sensitive)
const LATENCY_SENSITIVE = new Set(['pipeline-leak-detect', 'pipeline-scada']);
const LS_THRESHOLD = 100;

export function runDecisionEngine(inputs: GeneratorInputs): DecisionEngineResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const decisions: DecisionEntry[] = [];

  // ── Decision Engine 4: Tag validation ─────────────────────────────────────
  const ccRaw = inputs.costCenter.trim().toUpperCase();
  const pidRaw = inputs.projectId.trim().toUpperCase();

  if (!ccRaw) {
    errors.push('Cost Center is required (format: CC-XXXXXX).');
    decisions.push({ engine: 4, label: 'Cost Center', outcome: 'Missing — generator halted', status: 'fail' });
  } else if (!CC_REGEX.test(ccRaw)) {
    errors.push(`Cost Center "${ccRaw}" is invalid. Expected format: CC-XXXXXX (e.g. CC-MID001).`);
    decisions.push({ engine: 4, label: 'Cost Center', outcome: `Invalid format: ${ccRaw}`, status: 'fail' });
  } else {
    decisions.push({ engine: 4, label: 'Cost Center', outcome: `Valid → tag CostCenter = "${ccRaw}"`, status: 'pass' });
  }

  if (!pidRaw) {
    errors.push('Project ID is required (format: PRJ-XXXXXX).');
    decisions.push({ engine: 4, label: 'Project ID', outcome: 'Missing — generator halted', status: 'fail' });
  } else if (!PID_REGEX.test(pidRaw)) {
    errors.push(`Project ID "${pidRaw}" is invalid. Expected format: PRJ-XXXXXX (e.g. PRJ-GATE01).`);
    decisions.push({ engine: 4, label: 'Project ID', outcome: `Invalid format: ${pidRaw}`, status: 'fail' });
  } else {
    decisions.push({ engine: 4, label: 'Project ID', outcome: `Valid → tag ProjectID = "${pidRaw}"`, status: 'pass' });
  }

  // ── Decision Engine 2: Data sovereignty ───────────────────────────────────
  const sovConfig = SOVEREIGNTY_CONFIG[inputs.sovereignty];

  if (inputs.sovereignty === 'north-sea') {
    decisions.push({
      engine: 2,
      label: 'Data Sovereignty',
      outcome: `Primary: ${sovConfig.location} · Secondary: ${sovConfig.secondary} (same UK jurisdiction)`,
      status: 'applied',
    });
  } else if (inputs.sovereignty === 'middle-east') {
    decisions.push({
      engine: 2,
      label: 'Data Sovereignty',
      outcome: `Region: ${sovConfig.location} · UAE regulatory compliance checklist activated`,
      status: 'applied',
    });
  } else {
    decisions.push({
      engine: 2,
      label: 'Data Sovereignty',
      outcome: `Region: ${sovConfig.location}`,
      status: 'pass',
    });
  }

  // ── Decision Engine 5: Production mandates Multi-AZ ───────────────────────
  let effectiveScale = inputs.scale;
  if (inputs.envStage === 'production' && inputs.scale === 'small') {
    effectiveScale = 'medium';
    warnings.push('Production requires Multi-AZ — scale automatically upgraded from Small to Medium.');
    decisions.push({
      engine: 5,
      label: 'Multi-AZ Enforcement',
      outcome: 'Production: Small → Medium override applied (availability_zones = true)',
      status: 'warn',
    });
  } else if (inputs.envStage === 'production') {
    decisions.push({
      engine: 5,
      label: 'Multi-AZ Enforcement',
      outcome: `Production: Multi-AZ confirmed (scale = ${inputs.scale})`,
      status: 'pass',
    });
  }

  const availabilityZones = effectiveScale !== 'small';

  // ── Decision Engine 8: Dev auto-shutdown ──────────────────────────────────
  const autoShutdown = inputs.envStage === 'development';
  if (autoShutdown) {
    decisions.push({
      engine: 8,
      label: 'Auto-Shutdown Policy',
      outcome: 'Development: auto_shutdown_time = "2200" UTC enforced',
      status: 'applied',
    });
  }

  // ── Decision Engine 6: Latency Sensitivity Score (Lₛ) ────────────────────
  // Applies to latency-sensitive midstream blueprints when field data is provided.
  const isLatencySensitive = inputs.blueprintId !== null && LATENCY_SENSITIVE.has(inputs.blueprintId);
  let latencySensitivityScore: number | null = null;
  let iotEdgeInjected = false;

  if (isLatencySensitive && inputs.latencyBandwidthMbps > 0) {
    const ls = parseFloat(
      (inputs.latencyDistanceKm / inputs.latencyBandwidthMbps + inputs.latencyJitterMs).toFixed(2),
    );
    latencySensitivityScore = ls;

    if (ls > LS_THRESHOLD) {
      iotEdgeInjected = true;
      decisions.push({
        engine: 6,
        label: 'Edge Compute (Lₛ)',
        outcome: `Lₛ = ${ls} > ${LS_THRESHOLD} threshold — Azure IoT Edge module injected (cloud-only path replaced)`,
        status: 'applied',
      });
    } else {
      decisions.push({
        engine: 6,
        label: 'Edge Compute (Lₛ)',
        outcome: `Lₛ = ${ls} ≤ ${LS_THRESHOLD} — cloud-only path is sufficient`,
        status: 'pass',
      });
    }
  }

  // ── Redundancy Multiplier (Rₘ = (E × S) · Φ) ─────────────────────────────
  const envFactor = E_FACTOR[inputs.envStage];
  const scaleFactor = S_FACTOR[effectiveScale];
  const haConstant = PHI[effectiveScale];
  const redundancyMultiplier = parseFloat((envFactor * scaleFactor * haConstant).toFixed(2));

  const blueprint = inputs.blueprintId ? BLUEPRINT_BY_ID[inputs.blueprintId] : null;

  const instanceTier =
    inputs.envStage === 'development' ? 'low'
    : inputs.envStage === 'staging' ? 'mid'
    : 'high';

  const blackBoxLogging = inputs.envStage === 'production';

  const parameters: DeploymentParameters = {
    module: blueprint?.module ?? 'module_unknown',
    moduleVersion: blueprint?.moduleVersion ?? '1.0',
    location: sovConfig.location,
    secondaryLocation: sovConfig.secondary ?? null,
    availabilityZones,
    instanceTier,
    autoShutdown,
    blackBoxLogging,
    drEnabled: effectiveScale === 'large',
    complianceChecklist: sovConfig.complianceChecklist,
    iotEdgeInjected,
    tags: {
      CostCenter: ccRaw,
      ProjectID: pidRaw,
      Environment: inputs.envStage,
      ManagedBy: 'IaC-Generator-D30',
      DataSovereignty: inputs.sovereignty,
    },
  };

  const metrics: DecisionEngineMetrics = {
    envFactor,
    scaleFactor,
    haConstant,
    redundancyMultiplier,
    latencySensitivityScore,
  };

  const valid = errors.length === 0 && inputs.blueprintId !== null;

  return { valid, errors, warnings, decisions, parameters, metrics };
}
