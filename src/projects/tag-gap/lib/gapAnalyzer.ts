import type { Compressor, SiteTag, McoreInfrastructureCosts } from '../types';
import { getTagsForCompressor } from '../data/echoTags';
import { matchEchoTagsToSite } from './tagMatcher';
import { buildGapResults, groupMcore, summarize } from './decisionEngine';

export function analyzeCompressor(compressor: Compressor, mcoreInfra?: McoreInfrastructureCosts): Compressor {
  const echoTags = getTagsForCompressor(compressor.stages);
  const matchMap = matchEchoTagsToSite(echoTags, compressor.siteTagList);
  const rawResults = buildGapResults(echoTags, matchMap);
  const { updated: gapResults, groups: mcoreGroups } = groupMcore(rawResults, mcoreInfra);

  const {
    mustHaveTotal,
    mustHaveMissing,
    totalInstrumentationCost,
    totalMcoreApproachCost,
    recommendedApproachCost,
  } = summarize(gapResults);

  const instrOnly = gapResults.filter((r) => r.finalDecision === 'instrumentation').length;
  const mcoreCount = gapResults.filter((r) => r.finalDecision === 'mcore').length;
  const recommendedApproach =
    instrOnly === 0 && mcoreCount === 0
      ? 'none'
      : instrOnly === 0
      ? 'mcore'
      : mcoreCount === 0
      ? 'instrumentation'
      : 'mixed';

  return {
    ...compressor,
    gapResults,
    mcoreGroups,
    mustHaveTotal,
    mustHaveMissing,
    totalInstrumentationCost,
    totalMcoreApproachCost,
    recommendedApproachCost,
    recommendedApproach,
    analysisComplete: true,
    lastAnalyzed: new Date().toISOString(),
  };
}

export function coveragePercent(compressor: Compressor): number {
  const total = compressor.gapResults.length;
  if (total === 0) return 0;
  const present = compressor.gapResults.filter(
    (r) => r.status === 'matched' || r.status === 'fuzzy_match',
  ).length;
  return Math.round((present / total) * 100);
}

export function mustHaveCoveragePercent(compressor: Compressor): number {
  const total = compressor.mustHaveTotal;
  if (total === 0) return 100;
  return Math.round(((total - compressor.mustHaveMissing) / total) * 100);
}

export function tagUploadFromText(raw: string): SiteTag[] {
  const lines = raw.trim().split('\n');
  if (lines.length === 0) return [];

  // Auto-detect CSV vs TSV vs single-column
  const delim = lines[0].includes('\t') ? '\t' : ',';
  const header = lines[0].split(delim).map((h) => h.trim().toLowerCase().replace(/"/g, ''));

  const tagCol = header.findIndex((h) => h.includes('tag') || h.includes('name') || h.includes('id'));
  const descCol = header.findIndex((h) => h.includes('desc') || h.includes('descript'));
  const unitCol = header.findIndex((h) => h.includes('unit') || h.includes('eu'));

  const dataStart = tagCol >= 0 ? 1 : 0;
  const results: SiteTag[] = [];

  for (let i = dataStart; i < lines.length; i++) {
    const parts = lines[i].split(delim).map((p) => p.trim().replace(/"/g, ''));
    const tagName = tagCol >= 0 ? parts[tagCol] : parts[0];
    if (!tagName) continue;
    results.push({
      tagName,
      description: descCol >= 0 ? parts[descCol] : undefined,
      unit: unitCol >= 0 ? parts[unitCol] : undefined,
    });
  }
  return results;
}
