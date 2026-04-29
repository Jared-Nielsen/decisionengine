export type TagPriority = 'must_have' | 'nice_to_have' | 'optional';

export interface McoreInfrastructureCosts {
  networkRun: number;          // fiber/copper run to nearest network switch
  powerSupply: number;         // 24 VDC supply, conduit, and wiring
  panelWork: number;           // panel entry, cable glands, terminal blocks
  wirelessGateway: number;     // prorated share of site wireless gateway/AP
  networkCommissioning: number; // IP assignment, DCS tag wiring, network config
}

export type InstrumentType =
  | 'pressure_transmitter'
  | 'temperature_rtd'
  | 'temperature_tc'
  | 'vibration_sensor'
  | 'proximity_probe'
  | 'flow_meter_orifice'
  | 'flow_meter_ultrasonic'
  | 'level_transmitter'
  | 'speed_sensor'
  | 'power_meter'
  | 'current_transformer'
  | 'gas_analyzer';

export type DcsType = 'aveva_system_platform' | 'emerson_deltav' | 'other';

export type MatchStatus = 'matched' | 'fuzzy_match' | 'missing';

export type Recommendation = 'instrumentation' | 'mcore' | 'skip';

export type CompressorType = 'reciprocating' | 'centrifugal' | 'screw';

export interface EchoTag {
  id: string;
  name: string;
  description: string;
  category: string;
  subcategory: string;
  priority: TagPriority;
  unit: string;
  instrumentType: InstrumentType;
  stageDependent: boolean;
  stageNumber?: number;
  mcoreEligible: boolean;
  safetyCritical: boolean;
  keywords: string[];
}

export interface CostEstimate {
  equipment: number;
  installation: number;
  engineering: number;
  total: number;
}

export interface SiteTag {
  tagName: string;
  description?: string;
  unit?: string;
}

export interface TagGapResult {
  echoTag: EchoTag;
  status: MatchStatus;
  matchedSiteTagName?: string;
  matchConfidence: number;
  recommendation: Recommendation;
  instrumentationCost: CostEstimate | null;
  mcoreCost: CostEstimate | null;
  finalDecision: Recommendation;
  decisionReason: string;
  decisionConfidence: number;
}

export interface McoreGroup {
  id: string;
  area: string;
  tagIds: string[];
  unitSize: 'unit_8ch' | 'unit_16ch';
  mcoreCost: CostEstimate;
  individualCost: number;
  savings: number;
  infraCost: number;
}

export interface Compressor {
  id: string;
  name: string;
  type: CompressorType;
  stages: number;
  siteTagList: SiteTag[];
  gapResults: TagGapResult[];
  mcoreGroups: McoreGroup[];
  mustHaveTotal: number;
  mustHaveMissing: number;
  totalInstrumentationCost: number;
  totalMcoreApproachCost: number;
  recommendedApproachCost: number;
  recommendedApproach: 'instrumentation' | 'mcore' | 'mixed' | 'none';
  analysisComplete: boolean;
  lastAnalyzed: string | null;
}

export interface Site {
  id: string;
  name: string;
  location: string;
  dcsType: DcsType;
  compressors: Compressor[];
  mcoreInfra?: McoreInfrastructureCosts;  // if undefined, uses MCORE_INFRA_DEFAULTS
}
