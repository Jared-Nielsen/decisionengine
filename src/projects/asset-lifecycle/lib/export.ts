import type { ForecastedAsset, ForecastResult } from '../types';

function download(filename: string, csv: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function row(cells: (string | number)[]): string {
  return cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');
}

export function exportAssets(assets: ForecastedAsset[]): void {
  const header = row([
    'Asset ID', 'Name', 'Class', 'Type', 'Vendor', 'Model', 'Serial Number',
    'Location', 'Location Type', 'Region',
    'Purchase Date', 'Install Date', 'EoL Date', 'EoS Date',
    'Age (Years)', 'Years to EoS', 'Lifecycle Status',
    'Criticality', 'Risk Exposure', 'Vulnerability Severity',
    'Compliance Required', 'Non-Refreshable',
    'Purchase Price ($)', 'Maintenance Contract ($/yr)',
    'Replacement Year', 'Replacement Cost ($)', 'Risk Score',
  ]);

  const lines = assets.map((a) =>
    row([
      a.id, a.name, a.assetClass, a.type, a.vendor, a.model, a.serialNumber,
      a.location, a.locationType, a.region,
      a.purchaseDate, a.installDate, a.eolDate, a.eosDate,
      a.ageYears.toFixed(1), a.yearsToEos.toFixed(1), a.lifecycleStatus,
      a.criticality, a.riskExposure, a.vulnerabilitySeverity ?? 'none',
      a.complianceRequired ? 'Yes' : 'No', a.nonRefreshable ? 'Yes' : 'No',
      a.purchasePrice, a.maintenanceContractCost,
      a.replacementYear === 9999 ? 'N/A' : a.replacementYear,
      a.replacementCost, a.riskScore,
    ]),
  );

  download('asset-lifecycle-inventory.csv', [header, ...lines].join('\n'));
}

export function exportForecast(forecast: ForecastResult): void {
  const summaryHeader = row(['Horizon', 'Total CAPEX ($)', 'Annual OPEX ($)']);
  const summaryLines = [
    row(['1-Year (2026)', forecast.totalCapex1yr, forecast.totalAnnualOpex]),
    row(['3-Year (2026–2028)', forecast.totalCapex3yr, forecast.totalAnnualOpex]),
    row(['5-Year (2026–2030)', forecast.totalCapex5yr, forecast.totalAnnualOpex]),
  ];

  const detailHeader = row([
    'Year', 'Asset ID', 'Asset Name', 'Type', 'Vendor', 'Model',
    'Location', 'Criticality', 'EoS Date', 'Age (Years)',
    'Replacement Cost ($)', 'Risk Score',
  ]);

  const detailLines = forecast.baseline.flatMap((yr) =>
    yr.replacements.map((a) =>
      row([
        yr.year, a.id, a.name, a.type, a.vendor, a.model,
        a.location, a.criticality, a.eosDate, a.ageYears.toFixed(1),
        a.replacementCost, a.riskScore,
      ]),
    ),
  );

  const csv = [
    'ASSET LIFECYCLE BUDGET FORECAST',
    '',
    '=== SUMMARY ===',
    summaryHeader,
    ...summaryLines,
    '',
    '=== YEAR-BY-YEAR REPLACEMENTS ===',
    detailHeader,
    ...detailLines,
  ].join('\n');

  download('asset-lifecycle-forecast.csv', csv);
}
