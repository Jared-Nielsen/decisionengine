/**
 * Number formatting helpers used by the Data Sources page and side panel.
 * Centralised so the page header strip, the node card, and the edge panel
 * speak the same units.
 */

const NF = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const NFInt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return '—';
  if (digits === 0) return NFInt.format(value);
  return new Intl.NumberFormat('en-US', { maximumFractionDigits: digits }).format(value);
}

export function formatHz(rps: number): string {
  if (!Number.isFinite(rps) || rps <= 0) return '—';
  if (rps >= 1) return `${NF.format(rps)} Hz`;
  if (rps >= 0.01) return `${NF.format(rps)} Hz`;
  // Very low rates — express per-minute or per-day so the number reads.
  const perMin = rps * 60;
  if (perMin >= 0.5) return `${NF.format(perMin)}/min`;
  const perDay = rps * 86400;
  if (perDay >= 0.5) return `${NF.format(perDay)}/day`;
  return `${NF.format(perDay)}/day`;
}

export function formatBytes(bps: number): string {
  if (!Number.isFinite(bps) || bps < 0) return '—';
  if (bps >= 1_000_000_000) return `${NF.format(bps / 1_000_000_000)} GB/s`;
  if (bps >= 1_000_000) return `${NF.format(bps / 1_000_000)} MB/s`;
  if (bps >= 1_000) return `${NF.format(bps / 1_000)} KB/s`;
  return `${NFInt.format(bps)} B/s`;
}

/** Sum sensor / external throughputs into an aggregate ingest rate. */
export function aggregateThroughput(
  items: { throughput?: { recordsPerSec: number; bytesPerSec: number } }[],
): { recordsPerSec: number; bytesPerSec: number } {
  let r = 0;
  let b = 0;
  for (const it of items) {
    if (!it.throughput) continue;
    r += it.throughput.recordsPerSec;
    b += it.throughput.bytesPerSec;
  }
  return { recordsPerSec: r, bytesPerSec: b };
}
