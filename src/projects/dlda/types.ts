// ─── Primitive unions ────────────────────────────────────────────────────────

export type OrderStatus       = 'available' | 'planned' | 'in_progress' | 'completed' | 'cancelled';
export type ShiftPeriod       = 'AM' | 'PM' | 'NIGHT';
export type ProductClass      = 'fuel' | 'crude' | 'ethanol' | 'specialty' | 'jet';
export type AssignmentStatus  = 'pending' | 'accepted' | 'rejected' | 'in_flight';
export type CarrierType       = 'fleet' | 'overflow';
export type OptimizerStatus   = 'idle' | 'running' | 'completed' | 'failed';
export type TaskType          = 'pretrip' | 'deadhead' | 'load' | 'drive' | 'unload' | 'swap' | 'preload' | 'posttrip';
export type UnassignedReason  = 'no_driver' | 'hos_infeasible' | 'no_cert' | 'no_equipment' | 'window_missed' | 'overflow_candidate';
export type AuditAction       = 'manual_assign' | 'manual_unassign' | 'plan_accepted' | 'plan_rejected' | 'override' | 'replan' | 'driver_duty_change';
export type OptimizationProfile = 'REGULAR_OPTIMIZED' | 'ETHANOL_OPTIMIZED_24H' | 'REVENUE_MAXIMIZED';

// ─── Master data ─────────────────────────────────────────────────────────────

export interface HOS {
  remainingDriveMin:  number;
  remainingDutyMin:   number;
  remainingCycleMin:  number;
}

export interface Driver {
  driverId:            string;
  name:                string;
  fleet:               string;
  region:              string;
  homeDepot:           string;
  hosRule:             '8day_70hr' | '7day_60hr';
  status:              'active' | 'inactive' | 'terminated';
  certifications:      string[];   // e.g. ['CRUDE', 'JET', 'TERM_A']
  rtChexId?:           string;
  outOfRegionEligible: boolean;
  hos:                 HOS;
}

export interface DriverSchedule {
  driverId:   string;
  date:       string;        // YYYY-MM-DD
  shift:      ShiftPeriod;
  shiftStart: string;        // ISO datetime
  shiftEnd:   string;        // ISO datetime
  onDuty:     boolean;
}

export interface Tractor {
  tractorId:    string;
  fleet:        string;
  homeTerminal: string;
  available:    boolean;
  inService:    boolean;
  hasPump:      boolean;
  type:         string;
  certifications: string[];
}

export interface TrailerCompartment {
  compartmentId:  string;
  capacityGallons: number;
  productCompat:  ProductClass[];
}

export interface Trailer {
  trailerId:       string;
  fleet:           string;
  homeTerminal:    string;
  available:       boolean;
  inService:       boolean;
  compartments:    TrailerCompartment[];
  vttCertified:    boolean;
  dedicatedProduct?: ProductClass;   // jet-only, etc.
}

export interface OperatingHours {
  open:  string;   // HH:mm
  close: string;
}

export interface Site {
  siteId:                string;
  name:                  string;
  address:               string;
  lat:                   number;
  lng:                   number;
  region:                string;
  fleet:                 string;
  operatingHours:        OperatingHours;
  allowedProducts:       ProductClass[];
  requiredCertifications: string[];
  inventoryControl:      'fleet' | '3pl';
  notes?:                string;
}

export interface Terminal {
  terminalId:            string;
  name:                  string;
  address:               string;
  lat:                   number;
  lng:                   number;
  region:                string;
  operatingHours:        OperatingHours;
  requiredCertifications: string[];
  availableProducts:     ProductClass[];
}

export interface TankInventory {
  tankId:           string;
  siteId:           string;
  product:          ProductClass;
  capacityGallons:  number;
  currentGallons:   number;
  minGallons:       number;
  maxGallons:       number;
  dailyUsageGallons: number;
  retainTimestamp:  string;   // ISO — when level hits min
  runoutTimestamp:  string;   // ISO — when level hits 0
  defaultTerminal:  string;
  secondaryTerminal?: string;
}

export interface Product {
  productCode:     string;
  name:            string;
  class:           ProductClass;
  dotName:         string;
  weightPerGallon: number;
}

// ─── Transactional ───────────────────────────────────────────────────────────

export interface OrderDeliveryProduct {
  code:    string;
  gallons: number;
}

export interface DeliveryWindow {
  earliest: string;   // ISO — retain (don't deliver before)
  latest:   string;   // ISO — runout (must deliver before)
}

export interface OrderDelivery {
  siteId:   string;
  window:   DeliveryWindow;
  products: OrderDeliveryProduct[];
}

export interface Order {
  orderId:            string;
  status:             OrderStatus;
  pickupTerminal:     string;
  deliveries:         OrderDelivery[];
  priority: {
    runoutHours: number;
    retainHours: number;
  };
  freightRevenue:     number;
  freightCost:        number;
  assignedDriverId?:  string;
  assignedTractorId?: string;
  assignedTrailerId?: string;
  assignedCarrierType?: CarrierType;
  referenceId:        string;
  createdAt:          string;
}

// ─── Routing & time matrices ──────────────────────────────────────────────────

export interface TravelTimeEntry {
  from:       string;   // locationId (terminalId or siteId)
  to:         string;
  departHour: number;   // 0–23 for time-of-day effect
  minutes:    number;
  miles:      number;
}

export interface ServiceTimeEntry {
  locationId: string;
  commodity:  ProductClass;
  minutes:    number;
}

// ─── Optimization config ──────────────────────────────────────────────────────

export interface OptimizationWeights {
  revenue:    number;
  runout:     number;
  emptyMiles: number;
  late:       number;
}

export interface OptimizationProfileConfig {
  profile:     OptimizationProfile;
  label:       string;
  weights:     OptimizationWeights;
  description: string;
}

// ─── Assignment plan ──────────────────────────────────────────────────────────

export interface AssignmentTask {
  taskId:       string;
  type:         TaskType;
  locationId:   string;
  locationName: string;
  startTime:    string;   // ISO
  endTime:      string;
  orderId?:     string;
  miles?:       number;
  notes?:       string;
}

export interface DriverAssignment {
  driverId:          string;
  tractorId:         string;
  trailerId:         string;
  shift:             ShiftPeriod;
  tasks:             AssignmentTask[];
  orderIds:          string[];
  loadedMiles:       number;
  emptyMiles:        number;
  utilization:       number;   // 0–1
  estimatedRevenue:  number;
  estimatedCost:     number;
}

export interface UnassignedOrder {
  orderId:    string;
  reasonCode: UnassignedReason;
  reason:     string;
}

export interface CarrierAssignment {
  orderId:       string;
  carrierId:     string;
  carrierName:   string;
  priority:      number;
  estimatedCost: number;
}

export interface PlanKPIs {
  totalOrders:             number;
  assignedOrders:          number;
  overflowOrders:          number;
  unassignedOrders:        number;
  totalLoadedMiles:        number;
  totalEmptyMiles:         number;
  loadedMilesPct:          number;
  avgUtilization:          number;
  totalRevenue:            number;
  totalCost:               number;
  margin:                  number;
  runoutRiskOrders:        number;
  estimatedDetentionHours: number;
}

export interface OptimizationPlan {
  planId:             string;
  runId:              string;
  market:             string;
  profile:            OptimizationProfile;
  status:             AssignmentStatus;
  createdAt:          string;
  acceptedAt?:        string;
  driverAssignments:  DriverAssignment[];
  unassignedOrders:   UnassignedOrder[];
  carrierAssignments: CarrierAssignment[];
  kpis:               PlanKPIs;
  previousPlanId?:    string;
}

// ─── Audit & overrides ────────────────────────────────────────────────────────

export interface AuditEntry {
  entryId:   string;
  timestamp: string;
  userId:    string;
  action:    AuditAction;
  orderId?:  string;
  driverId?: string;
  before?:   unknown;
  after?:    unknown;
  reason?:   string;
}

// ─── Run config ───────────────────────────────────────────────────────────────

export interface OptimizationRunConfig {
  runId:             string;
  market:            string;
  planningWindow:    { start: string; end: string };
  selectedOrderIds:  string[];
  selectedDriverIds: string[];
  profile:           OptimizationProfile;
  warmStartPlanId?:  string;
  tripTimeOverrides?: TravelTimeEntry[];
}

// ─── Overflow carriers ────────────────────────────────────────────────────────

export interface OverflowCarrier {
  carrierId:   string;
  carrierName: string;
  costPerMile: number;
}

// ─── Feasibility (internal to lib, exported for store/UI) ────────────────────

export interface FeasibilityEdge {
  orderId:              string;
  driverId:             string;
  tractorId:            string;
  trailerId:            string;
  feasible:             boolean;
  violations:           string[];
  estimatedStartTime:   string;
  estimatedEndTime:     string;
  estimatedMiles:       number;
  estimatedDurationMin: number;
}
