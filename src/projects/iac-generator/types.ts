export type BlueprintId =
  | 'pipeline-leak-detect'
  | 'storage-terminal'
  | 'pipeline-scada'
  | 'refinery-predict-maint'
  | 'refinery-digital-twin'
  | 'refinery-ar-vr'
  | 'sovereign-perimeter'
  | 'refinery-audit-vault'
  | 'devops-runner-vnet';

export type EnvStage = 'development' | 'staging' | 'production';
export type ScaleOption = 'small' | 'medium' | 'large';
export type DataSovereignty = 'north-sea' | 'middle-east' | 'americas' | 'global';

export interface GeneratorInputs {
  blueprintId: BlueprintId | null;
  envStage: EnvStage;
  scale: ScaleOption;
  sovereignty: DataSovereignty;
  costCenter: string;
  projectId: string;
  /** Ls inputs — only relevant for latency-sensitive blueprints (BP1, BP3). */
  latencyDistanceKm: number;
  latencyBandwidthMbps: number;
  latencyJitterMs: number;
}

export type DecisionStatus = 'pass' | 'fail' | 'warn' | 'applied';

export interface DecisionEntry {
  engine: number;
  label: string;
  outcome: string;
  status: DecisionStatus;
}

export interface DeploymentParameters {
  module: string;
  moduleVersion: string;
  location: string;
  secondaryLocation: string | null;
  availabilityZones: boolean;
  instanceTier: 'low' | 'mid' | 'high';
  autoShutdown: boolean;
  blackBoxLogging: boolean;
  drEnabled: boolean;
  complianceChecklist: boolean;
  iotEdgeInjected: boolean;
  tags: {
    CostCenter: string;
    ProjectID: string;
    Environment: string;
    ManagedBy: string;
    DataSovereignty: string;
  };
}

export interface DecisionEngineMetrics {
  envFactor: number;
  scaleFactor: number;
  haConstant: number;
  redundancyMultiplier: number;
  latencySensitivityScore: number | null;
}

export interface DecisionEngineResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
  decisions: DecisionEntry[];
  parameters: DeploymentParameters;
  metrics: DecisionEngineMetrics;
}
