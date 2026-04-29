import type { Compressor, Site, TagGapResult } from '../types';

function csvRow(cells: (string | number)[]): string {
  return cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');
}

export function exportCompressorGapCsv(site: Site, compressor: Compressor): string {
  const header = csvRow([
    'Site', 'Compressor', 'Tag ID', 'Tag Name', 'Category', 'Subcategory',
    'Priority', 'Unit', 'Instrument Type', 'Status', 'Match Confidence %',
    'Matched DCS Tag', 'Safety Critical', 'mcore Eligible',
    'Final Decision', 'Decision Reason', 'Decision Confidence %',
    'Instrument Cost ($)', 'mcore Cost ($)',
  ]);

  const rows = compressor.gapResults.map((r: TagGapResult) =>
    csvRow([
      site.name, compressor.name,
      r.echoTag.id, r.echoTag.name, r.echoTag.category, r.echoTag.subcategory,
      r.echoTag.priority, r.echoTag.unit, r.echoTag.instrumentType,
      r.status, r.matchConfidence,
      r.matchedSiteTagName ?? '',
      r.echoTag.safetyCritical ? 'Yes' : 'No',
      r.echoTag.mcoreEligible ? 'Yes' : 'No',
      r.finalDecision, r.decisionReason, r.decisionConfidence,
      r.instrumentationCost?.total ?? 0,
      r.mcoreCost?.total ?? 0,
    ]),
  );

  return [header, ...rows].join('\n');
}

export function exportAllSitesCsv(sites: Site[]): string {
  const header = csvRow([
    'Site', 'Location', 'DCS Type', 'Compressor', 'Type', 'Stages',
    'Must-Have Total', 'Must-Have Missing', 'Must-Have Coverage %',
    'Total Instr Cost ($)', 'Total mcore Cost ($)', 'Recommended Cost ($)',
    'Recommended Approach', 'Last Analyzed',
  ]);

  const rows: string[] = [];
  for (const site of sites) {
    for (const comp of site.compressors) {
      if (!comp.analysisComplete) continue;
      const coverage = comp.mustHaveTotal > 0
        ? Math.round(((comp.mustHaveTotal - comp.mustHaveMissing) / comp.mustHaveTotal) * 100)
        : 100;
      rows.push(csvRow([
        site.name, site.location, site.dcsType,
        comp.name, comp.type, comp.stages,
        comp.mustHaveTotal, comp.mustHaveMissing, coverage,
        comp.totalInstrumentationCost,
        comp.totalMcoreApproachCost,
        comp.recommendedApproachCost,
        comp.recommendedApproach,
        comp.lastAnalyzed ?? '',
      ]));
    }
  }

  return [header, ...rows].join('\n');
}

export function downloadCsv(filename: string, csv: string): void {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
