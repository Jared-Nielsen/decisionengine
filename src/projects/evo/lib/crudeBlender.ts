// Algorithm 6: Crude Assay Blending (SRD §6, Algo 6)
import type { CrudeAssay, CrudeSlateItem, BlendedCrudeProperties, DistillationPoint } from '../types';

const COMMON_TEMPS = [100, 150, 200, 250, 300, 350, 400, 450, 500, 550, 600, 650];

// Linear interpolation of a distillation curve at a given temperature
function interpolateCurve(curve: DistillationPoint[], tempF: number): number {
  if (curve.length === 0) return 0;
  if (tempF <= curve[0].tempF) return curve[0].volumePct;
  if (tempF >= curve[curve.length - 1].tempF) return curve[curve.length - 1].volumePct;

  for (let i = 0; i < curve.length - 1; i++) {
    const lo = curve[i];
    const hi = curve[i + 1];
    if (tempF >= lo.tempF && tempF <= hi.tempF) {
      const t = (tempF - lo.tempF) / (hi.tempF - lo.tempF);
      return lo.volumePct + t * (hi.volumePct - lo.volumePct);
    }
  }
  return 0;
}

// Step 1: volumetric weighting
function weightFractions(slate: CrudeSlateItem[]): Map<string, number> {
  const total = slate.reduce((s, c) => s + c.volume, 0);
  const fracs = new Map<string, number>();
  for (const c of slate) {
    fracs.set(c.crudeName, total > 0 ? c.volume / total : 0);
  }
  return fracs;
}

// Step 2: blend property calculation
function blendApiGravityAccurate(assays: CrudeAssay[], fracs: Map<string, number>): number {
  // Use specific gravity weighting for accuracy (SRD §6 Algo 6 Note)
  let blendSG = 0;
  for (const a of assays) {
    const frac = fracs.get(a.crudeName) ?? 0;
    const sg = 141.5 / (a.apiGravity + 131.5);
    blendSG += frac * sg;
  }
  return blendSG > 0 ? 141.5 / blendSG - 131.5 : 0;
}

// Step 3: blended distillation curve
function blendDistillationCurve(
  assays: CrudeAssay[],
  fracs: Map<string, number>,
): DistillationPoint[] {
  return COMMON_TEMPS.map(tempF => {
    let volPct = 0;
    for (const a of assays) {
      const frac = fracs.get(a.crudeName) ?? 0;
      volPct += frac * interpolateCurve(a.distillationCurve, tempF);
    }
    return { tempF, volumePct: parseFloat(volPct.toFixed(2)) };
  });
}

// Step 4: blended yield estimate per unit
function blendYields(
  assays: CrudeAssay[],
  fracs: Map<string, number>,
): Record<string, Record<string, number>> {
  const allUnits = new Set<string>();
  for (const a of assays) {
    for (const u of Object.keys(a.yieldsByUnit)) allUnits.add(u);
  }

  const result: Record<string, Record<string, number>> = {};
  for (const unit of allUnits) {
    const products = ['lightNaphthaVol', 'heavyNaphthaVol', 'distillateVol', 'dieselVol', 'residVol', 'lossVol'];
    result[unit] = {};
    for (const p of products) {
      let blended = 0;
      for (const a of assays) {
        const frac = fracs.get(a.crudeName) ?? 0;
        const yield_ = a.yieldsByUnit[unit];
        if (yield_) blended += frac * (yield_[p as keyof typeof yield_] as number ?? 0);
      }
      result[unit][p] = parseFloat(blended.toFixed(4));
    }
  }
  return result;
}

export function blendCrudeAssays(
  siteCode: string,
  slate: CrudeSlateItem[],
  assayLibrary: CrudeAssay[],
): BlendedCrudeProperties {
  const today = new Date().toISOString().split('T')[0];
  const fracs = weightFractions(slate);

  const assaysUsed = assayLibrary.filter(a => fracs.has(a.crudeName));
  if (assaysUsed.length === 0) {
    return {
      siteCode, date: today,
      apiGravity: 35, sulfurPct: 1.0, nitrogenPpm: 500,
      distCurve: COMMON_TEMPS.map(t => ({ tempF: t, volumePct: 0 })),
      blendedYields: {},
    };
  }

  const apiGravity = blendApiGravityAccurate(assaysUsed, fracs);
  const sulfurPct = assaysUsed.reduce((s, a) => s + (fracs.get(a.crudeName) ?? 0) * a.sulfurPct, 0);
  const nitrogenPpm = assaysUsed.reduce((s, a) => s + (fracs.get(a.crudeName) ?? 0) * a.nitrogenPpm, 0);
  const distCurve = blendDistillationCurve(assaysUsed, fracs);
  const blendedYields = blendYields(assaysUsed, fracs);

  return {
    siteCode,
    date: today,
    apiGravity: parseFloat(apiGravity.toFixed(2)),
    sulfurPct: parseFloat(sulfurPct.toFixed(3)),
    nitrogenPpm: Math.round(nitrogenPpm),
    distCurve,
    blendedYields,
  };
}
