import type { Compressor, Site, TagGapResult } from '../types';

const PDF_STYLES = `
  body { font-family: Arial, sans-serif; font-size: 11px; color: #1e1e2e; margin: 24px; }
  h1 { font-size: 16px; margin: 0 0 4px; }
  p.meta { font-size: 10px; color: #666; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th { background: #1e1e2e; color: #fff; text-align: left; padding: 6px 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
  td { padding: 5px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tr:nth-child(even) td { background: #f9fafb; }
  .badge { display: inline-block; border-radius: 3px; padding: 1px 6px; font-size: 9px; font-weight: 700; }
  .badge-ok { background: #d1fae5; color: #065f46; }
  .badge-warn { background: #fef3c7; color: #92400e; }
  .badge-danger { background: #fee2e2; color: #991b1b; }
  .badge-skip { background: #e5e7eb; color: #374151; }
  @media print { body { margin: 0; } button { display: none; } }
`;

function printPdf(title: string, bodyHtml: string): void {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${PDF_STYLES}</style></head><body>${bodyHtml}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

function decisionBadge(decision: string): string {
  const cls = decision === 'instrumentation' ? 'badge-ok'
    : decision === 'mcore' ? 'badge-warn'
    : 'badge-skip';
  return `<span class="badge ${cls}">${decision}</span>`;
}

export function exportCompressorGapPdf(site: Site, compressor: Compressor): void {
  const rows = compressor.gapResults.map((r: TagGapResult) => `
    <tr>
      <td style="font-family:monospace">${r.echoTag.id}</td>
      <td>${r.echoTag.name}</td>
      <td>${r.echoTag.category}</td>
      <td>${r.echoTag.priority}</td>
      <td>${r.status}</td>
      <td style="text-align:right">${r.matchConfidence}%</td>
      <td>${r.matchedSiteTagName ?? '—'}</td>
      <td>${r.echoTag.safetyCritical ? 'Yes' : 'No'}</td>
      <td>${decisionBadge(r.finalDecision)}</td>
      <td style="text-align:right">$${(r.instrumentationCost?.total ?? 0).toLocaleString()}</td>
    </tr>`).join('');

  const html = `
    <h1>Tag Gap Analysis — ${site.name} / ${compressor.name}</h1>
    <p class="meta">Generated ${new Date().toLocaleString()} · ${compressor.gapResults.length} tags</p>
    <table>
      <thead><tr>
        <th>Tag ID</th><th>Name</th><th>Category</th><th>Priority</th>
        <th>Status</th><th>Confidence</th><th>Matched Tag</th>
        <th>Safety Critical</th><th>Decision</th><th>Instr Cost</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  printPdf(`Gap Analysis – ${site.name} ${compressor.name}`, html);
}

export function exportAllSitesPdf(sites: Site[]): void {
  const rows: string[] = [];
  for (const site of sites) {
    for (const comp of site.compressors) {
      if (!comp.analysisComplete) continue;
      const coverage = comp.mustHaveTotal > 0
        ? Math.round(((comp.mustHaveTotal - comp.mustHaveMissing) / comp.mustHaveTotal) * 100)
        : 100;
      rows.push(`
        <tr>
          <td>${site.name}</td>
          <td>${site.location}</td>
          <td>${site.dcsType}</td>
          <td>${comp.name}</td>
          <td>${comp.type}</td>
          <td style="text-align:right">${comp.stages}</td>
          <td style="text-align:right">${comp.mustHaveTotal}</td>
          <td style="text-align:right">${comp.mustHaveMissing}</td>
          <td style="text-align:right">${coverage}%</td>
          <td style="text-align:right">$${comp.totalInstrumentationCost.toLocaleString()}</td>
          <td style="text-align:right">$${comp.recommendedApproachCost.toLocaleString()}</td>
          <td>${comp.recommendedApproach}</td>
        </tr>`);
    }
  }

  const html = `
    <h1>Echo Tag Gap — All Sites Summary</h1>
    <p class="meta">Generated ${new Date().toLocaleString()} · ${sites.length} sites</p>
    <table>
      <thead><tr>
        <th>Site</th><th>Location</th><th>DCS</th><th>Compressor</th><th>Type</th>
        <th>Stages</th><th>Must-Have</th><th>Missing</th><th>Coverage</th>
        <th>Instr Cost</th><th>Recommended Cost</th><th>Approach</th>
      </tr></thead>
      <tbody>${rows.join('')}</tbody>
    </table>`;

  printPdf('Echo Tag Gap – All Sites', html);
}
