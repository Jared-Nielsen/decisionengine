// Algorithm 2: PI Tag → CDF Asset Entity Matching (SRD §6, Algo 2)
import type { EntityMatchResult } from '../types';

const TAG_PATTERN = /^(?<site>[A-Z]{3,4})\.(?<unit>[A-Z]+\d*)\.(?<instrument>[A-Z]+-\d+)\.(?<measure>[A-Z]+)$/;

function normalizePart(s: string): string {
  return s.toLowerCase().replace(/-/g, '');
}

// Step 1: Deterministic parse (handles ~75% of tags per SRD)
export function parseTagName(tagName: string): {
  siteCode: string; unitCode: string; instrumentId: string; measureType: string;
} | null {
  const m = TAG_PATTERN.exec(tagName);
  if (!m?.groups) return null;
  return {
    siteCode:     m.groups['site'].toLowerCase(),
    unitCode:     m.groups['unit'].toLowerCase(),
    instrumentId: m.groups['instrument'].toUpperCase(),
    measureType:  m.groups['measure'].toUpperCase(),
  };
}

function candidateAssetId(siteCode: string, unitCode: string, instrumentId: string): string {
  return `mpc_${siteCode}_${unitCode}_${normalizePart(instrumentId)}`;
}

// Known asset set (simulates CDF asset lookup)
function assetExists(externalId: string, knownAssets: Set<string>): boolean {
  return knownAssets.has(externalId);
}

// Step 2: ML-assisted bigram similarity (simulated)
function bigramSimilarity(a: string, b: string): number {
  const bigrams = (s: string) => {
    const bg = new Set<string>();
    for (let i = 0; i < s.length - 1; i++) bg.add(s.slice(i, i + 2));
    return bg;
  };
  const ba = bigrams(a.toLowerCase());
  const bb = bigrams(b.toLowerCase());
  if (ba.size === 0 && bb.size === 0) return 1;
  if (ba.size === 0 || bb.size === 0) return 0;
  let inter = 0;
  for (const g of ba) if (bb.has(g)) inter++;
  return inter / (ba.size + bb.size - inter);
}

export function matchTagToAsset(
  tagName: string,
  knownAssets: Set<string>,
): EntityMatchResult {
  const parsed = parseTagName(tagName);

  if (parsed) {
    const candidate = candidateAssetId(parsed.siteCode, parsed.unitCode, parsed.instrumentId);
    if (assetExists(candidate, knownAssets)) {
      return { tagName, candidateAssetId: candidate, matchMethod: 'DETERMINISTIC', confidence: 1.0, needsReview: false };
    }

    // Fuzzy fallback among assets with same site+unit prefix
    const prefix = `mpc_${parsed.siteCode}_${parsed.unitCode}_`;
    let bestId = '';
    let bestScore = 0;
    for (const a of knownAssets) {
      if (!a.startsWith(prefix)) continue;
      const score = bigramSimilarity(candidate, a);
      if (score > bestScore) { bestScore = score; bestId = a; }
    }

    if (bestScore >= 0.90) {
      return { tagName, candidateAssetId: bestId, matchMethod: 'ML', confidence: bestScore, needsReview: false };
    }
    if (bestScore >= 0.70) {
      return { tagName, candidateAssetId: bestId, matchMethod: 'ML', confidence: bestScore, needsReview: true };
    }
  }

  return { tagName, candidateAssetId: '', matchMethod: 'UNMATCHED', confidence: 0, needsReview: true };
}

export function matchTagsBatch(
  tagNames: string[],
  knownAssets: Set<string>,
): {
  matched: EntityMatchResult[];
  reviewQueue: EntityMatchResult[];
  unmatched: EntityMatchResult[];
  matchRate: number;
} {
  const matched: EntityMatchResult[] = [];
  const reviewQueue: EntityMatchResult[] = [];
  const unmatched: EntityMatchResult[] = [];

  for (const tn of tagNames) {
    const r = matchTagToAsset(tn, knownAssets);
    if (r.matchMethod === 'UNMATCHED') unmatched.push(r);
    else if (r.needsReview) reviewQueue.push(r);
    else matched.push(r);
  }

  const matchRate = tagNames.length > 0
    ? (matched.length + reviewQueue.length) / tagNames.length
    : 0;

  return { matched, reviewQueue, unmatched, matchRate };
}

// Build known asset set from site/unit/equipment data
export function buildKnownAssetSet(
  sites: Array<{ siteCode: string; units: Array<{ unitCode: string; equipment: Array<{ assetExternalId: string }> }> }>,
): Set<string> {
  const s = new Set<string>();
  for (const site of sites) {
    s.add(`mpc_${site.siteCode.toLowerCase()}`);
    for (const unit of site.units) {
      s.add(`mpc_${site.siteCode.toLowerCase()}_${unit.unitCode.toLowerCase()}`);
      for (const equip of unit.equipment) {
        s.add(equip.assetExternalId);
      }
    }
  }
  return s;
}
