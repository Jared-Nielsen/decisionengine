// Algorithm 7: Logistics Constraint Impact Calculator (SRD §6, Algo 7)
import type { LogisticsConstraint, PipelineSegment, CrudeSlateItem, RefineryMarginCalculation } from '../types';

export interface ConstraintImpact {
  constraintId: string;
  affectedSiteCodes: string[];
  volumeLossBPD: number;
  hasSubstitute: boolean;
  additionalCostPerBbl: number;
  marginImpactPerDay: number;
  substituteOptions: Array<{ segmentId: string; tariffDelta: number }>;
}

// Step 1: identify affected refineries from constraint's segment
export function getAffectedSites(
  constraint: LogisticsConstraint,
  segments: PipelineSegment[],
): string[] {
  const seg = segments.find(s => s.segmentId === constraint.segmentId);
  if (!seg) return [];
  return [seg.toRefinery];
}

// Step 2: calculate volume loss
export function calculateVolumeLoss(
  constraint: LogisticsConstraint,
  segment: PipelineSegment,
): number {
  const constrainedFlow = segment.currentFlowBPD * (1 - constraint.volumeReductionPct / 100);
  return Math.round(segment.currentFlowBPD - constrainedFlow);
}

// Step 3: find substitute routes (other segments with spare capacity to same refinery)
export function findSubstituteRoutes(
  toRefinery: string,
  excludeSegmentId: string,
  segments: PipelineSegment[],
): Array<{ segmentId: string; availableCapacity: number; tariffPerBbl: number }> {
  return segments
    .filter(s =>
      s.toRefinery === toRefinery &&
      s.segmentId !== excludeSegmentId &&
      s.isActive &&
      s.currentFlowBPD < s.capacityBPD * 0.90,
    )
    .map(s => ({
      segmentId: s.segmentId,
      availableCapacity: Math.round(s.capacityBPD * 0.90 - s.currentFlowBPD),
      tariffPerBbl: s.tariffPerBbl,
    }));
}

// Step 4: net margin impact
export function calculateConstraintImpact(
  constraint: LogisticsConstraint,
  segments: PipelineSegment[],
  _slates: Map<string, CrudeSlateItem[]>,
  margins: Map<string, RefineryMarginCalculation>,
): ConstraintImpact {
  const seg = segments.find(s => s.segmentId === constraint.segmentId);
  if (!seg) {
    return {
      constraintId: constraint.constraintId,
      affectedSiteCodes: [],
      volumeLossBPD: 0,
      hasSubstitute: false,
      additionalCostPerBbl: 0,
      marginImpactPerDay: constraint.marginImpactEstimate ?? 0,
      substituteOptions: [],
    };
  }

  const affectedSiteCodes = [seg.toRefinery];
  const volumeLossBPD = calculateVolumeLoss(constraint, seg);
  const substitutes = findSubstituteRoutes(seg.toRefinery, seg.segmentId, segments);
  const hasSubstitute = substitutes.length > 0;

  let marginImpactPerDay = 0;
  const substituteOptions: ConstraintImpact['substituteOptions'] = [];

  if (hasSubstitute) {
    // Use cheapest substitute; compute additional cost vs. original tariff
    const cheapest = substitutes.reduce((a, b) => a.tariffPerBbl < b.tariffPerBbl ? a : b);
    const additionalCostPerBbl = cheapest.tariffPerBbl - seg.tariffPerBbl;
    marginImpactPerDay = Math.round(additionalCostPerBbl * volumeLossBPD);
    substituteOptions.push({ segmentId: cheapest.segmentId, tariffDelta: additionalCostPerBbl });
  } else {
    // No substitute — all margin on lost barrels is lost
    const margin = margins.get(seg.toRefinery);
    const netMarginPerBbl = margin?.netMargin ?? 9.0;
    marginImpactPerDay = Math.round(netMarginPerBbl * volumeLossBPD);
  }

  return {
    constraintId: constraint.constraintId,
    affectedSiteCodes,
    volumeLossBPD,
    hasSubstitute,
    additionalCostPerBbl: hasSubstitute ? substituteOptions[0]?.tariffDelta ?? 0 : 0,
    marginImpactPerDay,
    substituteOptions,
  };
}

export function calculateAllConstraintImpacts(
  constraints: LogisticsConstraint[],
  segments: PipelineSegment[],
  _slates: Map<string, CrudeSlateItem[]>,
  margins: Map<string, RefineryMarginCalculation>,
): ConstraintImpact[] {
  const empty = new Map<string, CrudeSlateItem[]>();
  return constraints.map(c => calculateConstraintImpact(c, segments, empty, margins));
}
