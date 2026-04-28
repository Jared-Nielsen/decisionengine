import type { ForecastedAsset, ForecastResult } from '../types';

const PDF_STYLES = `
  body { font-family: Arial, sans-serif; font-size: 11px; color: #1e1e2e; margin: 24px; }
  h1 { font-size: 16px; margin: 0 0 4px; }
  h2 { font-size: 13px; margin: 20px 0 8px; }
  p.meta { font-size: 10px; color: #666; margin: 0 0 16px; }
  table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
  th { background: #1e1e2e; color: #fff; text-align: left; padding: 6px 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
  td { padding: 5px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
  tr:nth-child(even) td { background: #f9fafb; }
  .badge { display: inline-block; border-radius: 3px; padding: 1px 6px; font-size: 9px; font-weight: 700; }
  .badge-critical { background: #fee2e2; color: #991b1b; }
  .badge-high { background: #fef3c7; color: #92400e; }
  .badge-medium { background: #e0f2fe; color: #075985; }
  .badge-low { background: #e5e7eb; color: #374151; }
  .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 24px; }
  .summary-card { border: 1px solid #e5e7eb; border-radius: 6px; padding: 12px; }
  .summary-card .val { font-size: 20px; font-weight: 700; }
  .summary-card .lbl { font-size: 10px; color: #666; margin-top: 2px; }
  @media print { body { margin: 0; } }
`;

function printPdf(title: string, bodyHtml: string): void {
  const win = window.open('', '_blank');
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title><style>${PDF_STYLES}</style></head><body>${bodyHtml}</body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

function critBadge(c: string): string {
  const cls = c === 'Critical' ? 'badge-critical' : c === 'High' ? 'badge-high' : c === 'Medium' ? 'badge-medium' : 'badge-low';
  return `<span class="badge ${cls}">${c}</span>`;
}

export function exportAssets(assets: ForecastedAsset[]): void {
  const rows = assets.map((a) => `
    <tr>
      <td style="font-family:monospace;font-size:9px">${a.id}</td>
      <td>${a.name}</td>
      <td>${a.assetClass}</td>
      <td>${a.vendor}</td>
      <td>${a.location}</td>
      <td>${critBadge(a.criticality)}</td>
      <td style="text-align:right">${a.ageYears.toFixed(1)}</td>
      <td>${a.lifecycleStatus}</td>
      <td>${a.eosDate}</td>
      <td style="text-align:right">$${a.replacementCost.toLocaleString()}</td>
      <td style="text-align:right">${a.riskScore.toFixed(0)}</td>
    </tr>`).join('');

  const html = `
    <h1>Asset Lifecycle Inventory</h1>
    <p class="meta">Generated ${new Date().toLocaleString()} · ${assets.length} assets</p>
    <table>
      <thead><tr>
        <th>Asset ID</th><th>Name</th><th>Class</th><th>Vendor</th><th>Location</th>
        <th>Criticality</th><th>Age (yr)</th><th>Status</th><th>EoS Date</th>
        <th>Replacement Cost</th><th>Risk Score</th>
      </tr></thead>
      <tbody>${rows}</tbody>
    </table>`;

  printPdf('Asset Lifecycle Inventory', html);
}

export function exportForecast(forecast: ForecastResult): void {
  const summaryCards = `
    <div class="summary-grid">
      <div class="summary-card">
        <div class="val">$${(forecast.totalCapex1yr / 1e6).toFixed(1)}M</div>
        <div class="lbl">1-Year CAPEX (2026)</div>
      </div>
      <div class="summary-card">
        <div class="val">$${(forecast.totalCapex3yr / 1e6).toFixed(1)}M</div>
        <div class="lbl">3-Year CAPEX (2026–2028)</div>
      </div>
      <div class="summary-card">
        <div class="val">$${(forecast.totalCapex5yr / 1e6).toFixed(1)}M</div>
        <div class="lbl">5-Year CAPEX (2026–2030)</div>
      </div>
    </div>`;

  const detailRows = forecast.baseline.flatMap((yr) =>
    yr.replacements.map((a) => `
      <tr>
        <td style="text-align:center;font-weight:700">${yr.year}</td>
        <td style="font-family:monospace;font-size:9px">${a.id}</td>
        <td>${a.name}</td>
        <td>${a.type}</td>
        <td>${a.vendor}</td>
        <td>${a.location}</td>
        <td>${critBadge(a.criticality)}</td>
        <td>${a.eosDate}</td>
        <td style="text-align:right">${a.ageYears.toFixed(1)}</td>
        <td style="text-align:right">$${a.replacementCost.toLocaleString()}</td>
        <td style="text-align:right">${a.riskScore.toFixed(0)}</td>
      </tr>`),
  ).join('');

  const html = `
    <h1>Asset Lifecycle Budget Forecast</h1>
    <p class="meta">Generated ${new Date().toLocaleString()}</p>
    ${summaryCards}
    <h2>Year-by-Year Replacements</h2>
    <table>
      <thead><tr>
        <th>Year</th><th>Asset ID</th><th>Name</th><th>Type</th><th>Vendor</th>
        <th>Location</th><th>Criticality</th><th>EoS Date</th><th>Age (yr)</th>
        <th>Replacement Cost</th><th>Risk Score</th>
      </tr></thead>
      <tbody>${detailRows}</tbody>
    </table>`;

  printPdf('Asset Lifecycle Forecast', html);
}
