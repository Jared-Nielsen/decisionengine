// ─── Silo 2: Data Foundation & Integration — TypeScript Types ────────────────
// Synthesized schemas for all six EVO data source families.

// ── Source 1: AVEVA PI System ────────────────────────────────────────────────

export type PITagMeasure =
  | 'FLOW'
  | 'TEMP'
  | 'PRESS'
  | 'LEVEL'
  | 'QUALITY'
  | 'VIBRATION'
  | 'CURRENT'
  | 'EFFICIENCY'
  | 'POSITION';

export interface PITag {
  tagName: string;
  siteCode: string;
  unitCode: string;
  instrumentId: string;
  measureType: PITagMeasure;
  value: number;
  unit: string;
  timestamp: string;
  quality: 'Good' | 'Bad' | 'Uncertain' | 'Substituted';
  piServerName: string;
  piAfPath?: string;
  // enriched during normalization
  isStale?: boolean;
  outlierZ?: number;
  qualityFlag?: string;
}

export interface PIHistoricalRecord {
  tagName: string;
  startTime: string;
  endTime: string;
  intervalSeconds: number;
  samples: Array<{ timestamp: string; value: number; quality: string }>;
}

// ── Source 2: Seeq ────────────────────────────────────────────────────────────

export type SeeqFormulaType =
  | 'EFFICIENCY'
  | 'YIELD'
  | 'ENERGY_RATE'
  | 'THROUGHPUT'
  | 'QUALITY'
  | 'ANOMALY_SCORE'
  | 'CONDITION';

export interface SeeqSignal {
  seeqId: string;
  name: string;
  description: string;
  siteCode: string;
  unitCode: string;
  formulaType: SeeqFormulaType;
  outputUnit: string;
  currentValue: number;
  currentTimestamp: string;
  normalRangeLow: number;
  normalRangeHigh: number;
  isAnomaly: boolean;
  anomalySeverity?: 'Low' | 'Medium' | 'High';
  anomalyStartTime?: string;
  sourceTagNames: string[];
}

export interface SeeqCondition {
  seeqId: string;
  name: string;
  siteCode: string;
  unitCode: string;
  isActive: boolean;
  startTime: string;
  endTime?: string;
  durationMinutes?: number;
  assignedKpiImpact?: number;
}

// ── Source 3: DRA ─────────────────────────────────────────────────────────────

export interface DistillationPoint {
  tempF: number;
  volumePct: number;
}

export interface CrudeYield {
  unitCode: string;
  lightNaphthaVol: number;
  heavyNaphthaVol: number;
  distillateVol: number;
  dieselVol: number;
  residVol: number;
  lossVol: number;
}

export interface CrudeAssay {
  assayId: string;
  crudeName: string;
  crudeOrigin: string;
  apiGravity: number;
  sulfurPct: number;
  viscosity: number;
  rvp: number;
  nitrogenPpm: number;
  saltPtb: number;
  distillationCurve: DistillationPoint[];
  yieldsByUnit: Record<string, CrudeYield>;
  lastUpdated: string;
}

export interface CrudeSlateItem {
  crudeName: string;
  volume: number;
  cost: number;
  origin: string;
  pipelinePath?: string;
}

export interface UnitPlan {
  unitCode: string;
  plannedRate: number;
  minRate: number;
  maxRate: number;
  plannedYield: Record<string, number>;
  plannedEnergy: number;
  isOnConstraint: boolean;
  constraintType?: 'RATE' | 'ENERGY' | 'QUALITY' | 'DOWNSTREAM_CAPACITY';
}

export interface RefineryPlan {
  planId: string;
  siteCode: string;
  planDate: string;
  generatedAt: string;
  crudeSlate: CrudeSlateItem[];
  unitPlans: UnitPlan[];
  totalCrudeRate: number;
  targetMargin: number;
  planVersion: number;
}

// ── Source 4: SAP ERP ─────────────────────────────────────────────────────────

export interface SAPEquipment {
  equipmentId: string;
  functionalLocation: string;
  description: string;
  siteCode: string;
  unitCode: string;
  equipmentType: string;
  manufacturer: string;
  model: string;
  serialNumber: string;
  installDate: string;
  lastMajorOverhaul?: string;
  criticality: 'A' | 'B' | 'C';
  safetySystemTag?: string;
  isActive: boolean;
}

export type WOType = 'PM' | 'CM' | 'PdM' | 'TA' | 'MOC' | 'INSP';

export interface SAPWorkOrder {
  workOrderId: string;
  equipmentId: string;
  functionalLocation: string;
  siteCode: string;
  woType: WOType;
  shortDescription: string;
  longText?: string;
  priority: '1' | '2' | '3' | '4';
  status: 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  plannedStartDate: string;
  plannedEndDate: string;
  actualStartDate?: string;
  actualEndDate?: string;
  estimatedCost: number;
  actualCost?: number;
  technicianCount: number;
  estimatedHours: number;
  actualHours?: number;
  failureMode?: string;
  rootCause?: string;
  maintenanceActivities: string[];
}

export interface SAPTurnaroundEvent {
  taId: string;
  siteCode: string;
  unitCode: string;
  taName: string;
  taType: 'MAJOR' | 'MINOR' | 'TURNAROUND';
  plannedStartDate: string;
  plannedEndDate: string;
  estimatedDurationDays: number;
  estimatedCostUSD: number;
  plannedScope: string[];
  affectedUnits: string[];
  estimatedThroughputLossBPD: number;
  estimatedMarginImpactPerDay: number;
  riskScore: number;
  status: 'PLANNING' | 'APPROVED' | 'ACTIVE' | 'COMPLETED';
}

export interface SAPCostCenter {
  costCenter: string;
  siteCode: string;
  unitCode?: string;
  description: string;
  budgetYTD: number;
  actualYTD: number;
  forecastFY: number;
}

// ── Source 5: Internal Economics Models ───────────────────────────────────────

export interface ForwardPoint {
  deliveryDate: string;
  price: number;
}

export interface CommodityPrice {
  priceId: string;
  commodity: string;
  commodityType: 'CRUDE' | 'PRODUCT' | 'UTILITY' | 'LOGISTICS';
  deliveryLocation: string;
  priceDate: string;
  spotPrice: number;
  currency: 'USD';
  unit: 'BBL' | 'MMBTU' | 'MWH' | 'MSCF' | 'TON';
  forwardCurve: ForwardPoint[];
  source: 'OPIS' | 'ARGUS' | 'PLATTS' | 'INTERNAL';
  confidenceInterval?: { p10: number; p50: number; p90: number };
}

export interface MarginLever {
  description: string;
  marginImpactPerDay: number;
  feasibilityScore: number;
  constraintType?: string;
  siloRef: '3' | '4' | '5';
}

export interface RefineryMarginCalculation {
  calcId: string;
  siteCode: string;
  calcTimestamp: string;
  crudeSlate: CrudeSlateItem[];
  productPrices: Record<string, number>;
  utilityCosts: Record<string, number>;
  grossMargin: number;
  netMargin: number;
  dailyMarginUSD: number;
  marginVsPlan: number;
  topMarginLevers: MarginLever[];
  scenario: 'CURRENT' | 'BASE' | 'UPSIDE' | 'DOWNSIDE';
  isAlert?: boolean;
  alertSeverity?: 'LOW' | 'MEDIUM' | 'HIGH';
}

export interface UtilityCost {
  utilityCode: string;
  siteCode: string;
  effectiveDate: string;
  costPerUnit: number;
  unit: string;
  annualContractCap?: number;
}

// ── Source 6: MPLX Logistics ──────────────────────────────────────────────────

export interface PipelineSegment {
  segmentId: string;
  name: string;
  fromTerminal: string;
  toRefinery: string;
  capacityBPD: number;
  commodityType: 'CRUDE' | 'PRODUCT' | 'MIXED';
  currentFlowBPD: number;
  utilizationPct: number;
  tariffPerBbl: number;
  minNomBPD?: number;
  isActive: boolean;
  nextMaintenanceDate?: string;
}

export interface PipelineNomination {
  nominationId: string;
  segmentId: string;
  siteCode: string;
  nominationDate: string;
  nominatedVolume: number;
  confirmedVolume?: number;
  crudeGrade?: string;
  productCode?: string;
  status: 'SUBMITTED' | 'CONFIRMED' | 'REJECTED' | 'PARTIAL';
}

export interface TerminalInventory {
  terminalId: string;
  terminalName: string;
  tankId: string;
  productCode: string;
  currentVolumeBarrels: number;
  tankCapacityBarrels: number;
  fillPct: number;
  productGrade?: string;
  lastUpdated: string;
}

export interface LogisticsConstraint {
  constraintId: string;
  segmentId?: string;
  terminalId?: string;
  constraintType: 'MAINTENANCE' | 'REGULATORY' | 'WEATHER' | 'CAPACITY';
  startDate: string;
  endDate: string;
  volumeReductionPct: number;
  description: string;
  marginImpactEstimate?: number;
}

// ── Knowledge Graph / Asset Hierarchy ─────────────────────────────────────────

export interface EVOSite {
  siteCode: string;
  name: string;
  state: string;
  capacityBPD: number;
  lat: number;
  lon: number;
  units: EVOUnit[];
  currentMarginPerBbl?: number;
}

export interface EVOUnit {
  unitCode: string;
  siteCode: string;
  unitType: string;
  maxRateBPD: number;
  currentRateBPD: number;
  currentEfficiency: number;
  nextTADate?: string;
  isOnConstraint: boolean;
  equipment: EVOEquipment[];
}

export interface EVOEquipment {
  assetExternalId: string;
  sapEquipmentId: string;
  description: string;
  manufacturer: string;
  criticality: 'A' | 'B' | 'C';
  isActive: boolean;
}

// ── Data Quality ──────────────────────────────────────────────────────────────

export interface DataQualityScore {
  siteCode: string;
  timestamp: string;
  freshnessScore: number;
  completenessScore: number;
  accuracyScore: number;
  consistencyScore: number;
  totalScore: number;
  status: 'Excellent' | 'Good' | 'Degraded' | 'Poor';
}

// ── Integration Pipeline ──────────────────────────────────────────────────────

export interface IntegrationPipeline {
  name: string;
  displayName: string;
  source: string;
  intervalLabel: string;
  freshnessSlaSeconds: number;
  alertThreshold: string;
  lastRun: string;
  status: 'OK' | 'STALE' | 'ERROR' | 'UNKNOWN';
  latencyMs: number;
  recordsLastRun: number;
}

// ── Entity Matching ───────────────────────────────────────────────────────────

export interface EntityMatchResult {
  tagName: string;
  candidateAssetId: string;
  matchMethod: 'DETERMINISTIC' | 'ML' | 'UNMATCHED';
  confidence: number;
  needsReview: boolean;
}

// ── Lineage ───────────────────────────────────────────────────────────────────

export interface LineageRecord {
  resourceId: string;
  resourceType: 'timeseries' | 'event' | 'sequence' | 'asset';
  source: 'PI' | 'SAP' | 'DRA' | 'SEEQ' | 'ECON' | 'MPLX';
  tier: 'raw' | 'normalized' | 'enriched' | 'derived';
  lastRefreshedAt: string;
  dataQualityScore: number;
  confidenceScore: number;
  pipelineName: string;
}

// ── Blended Crude ─────────────────────────────────────────────────────────────

export interface BlendedCrudeProperties {
  siteCode: string;
  date: string;
  apiGravity: number;
  sulfurPct: number;
  nitrogenPpm: number;
  distCurve: DistillationPoint[];
  blendedYields: Record<string, Record<string, number>>;
}
