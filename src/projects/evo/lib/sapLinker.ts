// Algorithm 3: SAP ↔ CDF Asset Entity Linking (SRD §6, Algo 3)
import type { SAPEquipment } from '../types';

export interface SAPLinkResult {
  sapEquipmentId: string;
  candidateCdfAssetId: string;
  matchMethod: 'FL_DETERMINISTIC' | 'DESCRIPTION_SIMILARITY' | 'TRIANGLE_VALIDATED' | 'UNMATCHED';
  confidence: number;
  needsReview: boolean;
}

// Step 1: Parse SAP functional location (e.g. "GCBR-CDU01-P-101-A")
function parseFunctionalLocation(fl: string): { siteCode: string; unitCode: string; equipCode: string } | null {
  const parts = fl.split('-');
  if (parts.length < 3) return null;
  const siteCode = parts[0].toLowerCase();
  const unitCode = parts[1].toLowerCase();
  const equipCode = parts.slice(2).join('_').toLowerCase();
  return { siteCode, unitCode, equipCode };
}

function buildCdfId(siteCode: string, unitCode: string, equipCode: string): string {
  return `mpc_${siteCode}_${unitCode}_${equipCode}`;
}

// Step 2: Jaccard similarity with numeric-token and unit-code weighting
function tokenize(s: string): string[] {
  return s.toLowerCase().split(/[\s\-_]+/).filter(Boolean);
}

function jaccardWeighted(a: string, b: string): number {
  const ta = tokenize(a);
  const tb = tokenize(b);
  const setA = new Set(ta);
  const setB = new Set(tb);

  let intersect = 0;
  for (const t of setA) {
    if (setB.has(t)) {
      // Weight numeric tokens ×2, others ×1
      intersect += /\d+/.test(t) ? 2 : 1;
    }
  }

  // Build weighted union denominator
  let union = 0;
  const allTokens = new Set([...setA, ...setB]);
  for (const t of allTokens) {
    union += /\d+/.test(t) ? 2 : 1;
  }

  return union === 0 ? 0 : intersect / union;
}

export function linkSAPEquipment(
  equip: SAPEquipment,
  knownAssets: Set<string>,
  piMatchedAssets?: Map<string, string>, // sapEquipId → cdfAssetId from Algorithm 2 cross-validation
): SAPLinkResult {
  // Step 1: Deterministic FL join
  const parsed = parseFunctionalLocation(equip.functionalLocation);
  if (parsed) {
    const candidate = buildCdfId(parsed.siteCode, parsed.unitCode, parsed.equipCode);
    if (knownAssets.has(candidate)) {
      // Triangle validation: if Algorithm 2 also agrees, elevate to 1.0
      const piMatch = piMatchedAssets?.get(equip.equipmentId);
      if (piMatch === candidate) {
        return { sapEquipmentId: equip.equipmentId, candidateCdfAssetId: candidate, matchMethod: 'TRIANGLE_VALIDATED', confidence: 1.0, needsReview: false };
      }
      return { sapEquipmentId: equip.equipmentId, candidateCdfAssetId: candidate, matchMethod: 'FL_DETERMINISTIC', confidence: 1.0, needsReview: false };
    }
  }

  // Step 2: Description similarity against assets with same site+unit prefix
  const prefix = parsed ? `mpc_${parsed.siteCode}_${parsed.unitCode}_` : '';
  let bestId = '';
  let bestScore = 0;

  for (const assetId of knownAssets) {
    if (prefix && !assetId.startsWith(prefix)) continue;
    const score = jaccardWeighted(equip.description, assetId.replace('mpc_', '').replace(/_/g, ' '));
    if (score > bestScore) { bestScore = score; bestId = assetId; }
  }

  if (bestScore >= 0.90) {
    return { sapEquipmentId: equip.equipmentId, candidateCdfAssetId: bestId, matchMethod: 'DESCRIPTION_SIMILARITY', confidence: bestScore, needsReview: false };
  }
  if (bestScore >= 0.70) {
    return { sapEquipmentId: equip.equipmentId, candidateCdfAssetId: bestId, matchMethod: 'DESCRIPTION_SIMILARITY', confidence: bestScore, needsReview: true };
  }

  return { sapEquipmentId: equip.equipmentId, candidateCdfAssetId: '', matchMethod: 'UNMATCHED', confidence: 0, needsReview: true };
}

export function linkSAPEquipmentBatch(
  equipment: SAPEquipment[],
  knownAssets: Set<string>,
): {
  linked: SAPLinkResult[];
  reviewQueue: SAPLinkResult[];
  unmatched: SAPLinkResult[];
  linkRate: number;
} {
  const linked: SAPLinkResult[] = [];
  const reviewQueue: SAPLinkResult[] = [];
  const unmatched: SAPLinkResult[] = [];

  for (const e of equipment) {
    const r = linkSAPEquipment(e, knownAssets);
    if (r.matchMethod === 'UNMATCHED') unmatched.push(r);
    else if (r.needsReview) reviewQueue.push(r);
    else linked.push(r);
  }

  const linkRate = equipment.length > 0
    ? (linked.length + reviewQueue.length) / equipment.length
    : 0;

  return { linked, reviewQueue, unmatched, linkRate };
}
