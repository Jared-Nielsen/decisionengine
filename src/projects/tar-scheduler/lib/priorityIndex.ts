import type { Project } from '../types';

interface PriorityFactors {
  hse: number;           // 0-100, weight 20%
  reliability: number;   // 0-100, weight 20%
  marginUplift: number;  // 0-100, weight 20%
  regulatoryUrgency: number; // 0-100, weight 15%
  complexity: number;    // 0-100, weight 10%
  resourceIntensity: number; // 0-100, weight 10%
  interdependencies: number; // 0-100, weight 5%
}

export function computePriorityIndex(p: Project): number {
  const factors = deriveFactors(p);
  const score =
    factors.hse             * 0.20 +
    factors.reliability     * 0.20 +
    factors.marginUplift    * 0.20 +
    factors.regulatoryUrgency * 0.15 +
    factors.complexity      * 0.10 +
    factors.resourceIntensity * 0.10 +
    factors.interdependencies * 0.05;
  return Math.round(Math.min(100, Math.max(0, score)));
}

function deriveFactors(p: Project): PriorityFactors {
  const marginScore = Math.min(100, (p.marginImpactPerDay / 200_000) * 100);

  const daysToReg = p.regulatoryDeadline
    ? Math.max(0, (new Date(p.regulatoryDeadline).getTime() - Date.now()) / 86_400_000)
    : 999;
  const regulatoryScore = p.regulatoryDeadline
    ? daysToReg < 60 ? 100 : daysToReg < 120 ? 80 : daysToReg < 180 ? 60 : 40
    : 0;

  const totalCraft = p.resourceRequirements.find((r) => r.resourceType === 'craft')?.peakDemand ?? 0;
  const resourceScore = Math.min(100, (totalCraft / 250) * 100);

  const interdepScore = Math.min(100, p.interdependencies.length * 40);

  const complexityScore = p.type === 'TAR' ? 80 : p.type === 'Capex' ? 60 : 40;

  return {
    hse: p.hseScore,
    reliability: p.reliabilityScore,
    marginUplift: marginScore,
    regulatoryUrgency: regulatoryScore,
    complexity: complexityScore,
    resourceIntensity: resourceScore,
    interdependencies: interdepScore,
  };
}
