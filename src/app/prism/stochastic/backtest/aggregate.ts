// =============================================================================
// Derived aggregates over the backtest dataset.
// All functions are pure and side-effect-free; safe for `useMemo`.
// =============================================================================
import type { Deployment } from './types';

export interface SolverAggregate {
  solverSlug: string;
  count: number;
  acceptedCount: number;
  acceptanceRate: number;        // 0–1
  totalExpectedUsd: number;
  totalRealizedUsd: number;
  realizationRatio: number;      // realised / expected (1.0 = perfect)
  /** Annualised realised uplift inferred from the trailing window. */
  realizedAnnualUsd: number;
  /** Confidence proxy = clamp(1 − stderr(realisationFactor)). */
  realizationConfidence: number;
  meanLatencyMin: number;
  topScenarioTags: Array<{ tag: string; count: number }>;
  /** Monthly realised series — 18 buckets aligned to the dataset window. */
  monthlySeries: Array<{ ym: string; realizedUsd: number }>;
}

/** Group by `solverSlug` and produce a tidy aggregate per solver. */
export function aggregateBySolver(
  deployments: Deployment[],
  windowStartIso: string,
  windowEndIso: string,
): Map<string, SolverAggregate> {
  const result = new Map<string, SolverAggregate>();

  // Pre-bucket months once so every solver shares the same x-axis.
  const months = monthBuckets(windowStartIso, windowEndIso);

  // Index deployments by solver.
  const bySolver = new Map<string, Deployment[]>();
  for (const d of deployments) {
    const arr = bySolver.get(d.solverSlug) ?? [];
    arr.push(d);
    bySolver.set(d.solverSlug, arr);
  }

  const windowDays = Math.max(
    1,
    (Date.parse(windowEndIso) - Date.parse(windowStartIso)) / 86_400_000,
  );

  for (const [slug, runs] of bySolver) {
    const count = runs.length;
    const acceptedCount = runs.filter((r) => r.acceptedByOperator).length;
    const totalExpectedUsd = runs.reduce((s, r) => s + r.expectedUpliftUsd, 0);
    const totalRealizedUsd = runs.reduce((s, r) => s + r.realizedUpliftUsd, 0);

    // Realisation factor mean + stderr → confidence proxy.
    const factors = runs
      .filter((r) => r.expectedUpliftUsd > 1)
      .map((r) => r.realizedUpliftUsd / r.expectedUpliftUsd);
    const meanFactor = factors.length
      ? factors.reduce((s, x) => s + x, 0) / factors.length
      : 0;
    const variance = factors.length
      ? factors.reduce((s, x) => s + (x - meanFactor) ** 2, 0) / factors.length
      : 0;
    const stderr = Math.sqrt(variance);
    const realizationConfidence = Math.max(0, Math.min(1, 1 - stderr));

    const meanLatencyMin = runs.length
      ? runs.reduce((s, r) => s + r.acceptanceLatencyMin, 0) / runs.length
      : 0;

    // Tag counts.
    const tagCounts = new Map<string, number>();
    for (const r of runs) {
      for (const t of r.scenarioTags) {
        tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
      }
    }
    const topScenarioTags = Array.from(tagCounts.entries())
      .map(([tag, c]) => ({ tag, count: c }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    // Monthly series.
    const monthMap = new Map(months.map((m) => [m, 0]));
    for (const r of runs) {
      const ym = isoToYm(r.startedAt);
      if (monthMap.has(ym)) {
        monthMap.set(ym, (monthMap.get(ym) ?? 0) + r.realizedUpliftUsd);
      }
    }
    const monthlySeries = months.map((ym) => ({
      ym,
      realizedUsd: +(monthMap.get(ym) ?? 0).toFixed(2),
    }));

    const realizedAnnualUsd = (totalRealizedUsd / windowDays) * 365;

    result.set(slug, {
      solverSlug: slug,
      count,
      acceptedCount,
      acceptanceRate: count > 0 ? acceptedCount / count : 0,
      totalExpectedUsd,
      totalRealizedUsd,
      realizationRatio:
        totalExpectedUsd > 0 ? totalRealizedUsd / totalExpectedUsd : 0,
      realizedAnnualUsd,
      realizationConfidence,
      meanLatencyMin,
      topScenarioTags,
      monthlySeries,
    });
  }

  return result;
}

/** Fleet-wide totals for the dataset. */
export function aggregateFleet(deployments: Deployment[]) {
  const total = deployments.length;
  const accepted = deployments.filter((d) => d.acceptedByOperator).length;
  const totalExpected = deployments.reduce(
    (s, d) => s + d.expectedUpliftUsd,
    0,
  );
  const totalRealized = deployments.reduce(
    (s, d) => s + d.realizedUpliftUsd,
    0,
  );
  return {
    deployments: total,
    acceptedCount: accepted,
    acceptanceRate: total > 0 ? accepted / total : 0,
    totalExpectedUsd: totalExpected,
    totalRealizedUsd: totalRealized,
    realizationRatio:
      totalExpected > 0 ? totalRealized / totalExpected : 0,
  };
}

// ─── helpers ────────────────────────────────────────────────────────────────

function monthBuckets(startIso: string, endIso: string): string[] {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const months: string[] = [];
  const cursor = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  const stop = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  while (cursor <= stop) {
    months.push(
      `${cursor.getUTCFullYear()}${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`,
    );
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  return months;
}

function isoToYm(iso: string): string {
  const d = new Date(iso);
  return `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
