// =============================================================================
// Backtested-deployment synthesiser.
//
// Deterministic — same seed → same dataset across reloads. The window is the
// trailing 18 months ending today. Per solver we draw a count proportional to
// the modelled run rate (high-frequency solvers like the daily LP get more
// deployments than the once-a-quarter Lagrangian decomposition).
// =============================================================================
import { STOCHASTIC_USE_CASES } from '../nav';
import type { BacktestDataset, Deployment, DeploymentStatus } from './types';

export const BACKTEST_SCHEMA_VERSION = 1;
const WINDOW_MONTHS = 18;

const SITES: Array<{ id: string; weight: number }> = [
  { id: 'galveston-bay',  weight: 6 },
  { id: 'garyville',      weight: 5 },
  { id: 'robinson',       weight: 3 },
  { id: 'catlettsburg',   weight: 3 },
  { id: 'canton',         weight: 2 },
  { id: 'detroit',        weight: 3 },
  { id: 'salt-lake-city', weight: 2 },
  { id: 'mandan',         weight: 1 },
  { id: 'el-paso',        weight: 1 },
  { id: 'st-paul-park',   weight: 2 },
  { id: 'anacortes',      weight: 2 },
  { id: 'kenai',          weight: 1 },
  { id: 'martinez',       weight: 3 },
];

/** ~ runs per year. Driven by the SLA bucket of each solver. */
const RUNS_PER_YEAR_BY_SOLVER: Record<string, number> = {
  'refinery-lp':         260, // daily
  'pooling-blend':       180, // most weekdays
  'multi-period':         52, // weekly
  'yield-minlp':          26, // bi-weekly
  'hydrogen-network':     12, // monthly
  'hen-cleaning':          8, // ~6-weekly
  'crude-stochastic':     12, // monthly cargo programme
  'margin-montecarlo':    52, // weekly risk review
  'rl-setpoint':         320, // closed-loop, batched into daily reports
  'multi-site-decomp':     6, // bi-monthly fleet rebalance
};

// ─── Deterministic RNG ───────────────────────────────────────────────────────

function makeRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function gauss(rng: () => number): number {
  // Box-Muller — clipped to ±3σ to avoid wild outliers in a small dataset.
  const u = Math.max(1e-9, rng());
  const v = Math.max(1e-9, rng());
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.max(-3, Math.min(3, z));
}

function pickWeighted<T extends { weight: number }>(items: T[], rng: () => number): T {
  const total = items.reduce((s, it) => s + it.weight, 0);
  let r = rng() * total;
  for (const it of items) {
    r -= it.weight;
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

function hashString(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  }
  return h >>> 0;
}

// ─── Synth ───────────────────────────────────────────────────────────────────

export function buildBacktestDataset(now: Date = new Date()): BacktestDataset {
  const windowEnd = now;
  const windowStart = new Date(windowEnd.getTime());
  windowStart.setMonth(windowStart.getMonth() - WINDOW_MONTHS);
  const windowDays = Math.max(
    1,
    Math.round((windowEnd.getTime() - windowStart.getTime()) / 86_400_000),
  );

  const deployments: Deployment[] = [];

  for (const u of STOCHASTIC_USE_CASES) {
    const runsPerYear = RUNS_PER_YEAR_BY_SOLVER[u.slug] ?? 12;
    const targetCount = Math.max(
      4,
      Math.round((runsPerYear * WINDOW_MONTHS) / 12 * 0.4), // 40% sampling
    );

    const rng = makeRng(hashString(u.slug) ^ 0xa11774);

    // Per-solver duration profile — daily LP is hours, multi-period is weeks.
    const baseDurationDays =
      u.slug === 'refinery-lp' ? 1 :
      u.slug === 'rl-setpoint' ? 0.5 :
      u.slug === 'pooling-blend' ? 1 :
      u.slug === 'margin-montecarlo' ? 0.05 :
      u.slug === 'yield-minlp' ? 3 :
      u.slug === 'hydrogen-network' ? 14 :
      u.slug === 'hen-cleaning' ? 28 :
      u.slug === 'crude-stochastic' ? 30 :
      u.slug === 'multi-period' ? 7 :
      u.slug === 'multi-site-decomp' ? 14 :
      2;

    // Per-deployment expected uplift = annual ROI / runs-per-year, jittered.
    const meanUpliftPerRun = u.roiUsdPerYear / Math.max(1, runsPerYear);

    for (let i = 0; i < targetCount; i++) {
      const offset = Math.floor(rng() * windowDays);
      const startedAt = new Date(windowStart.getTime() + offset * 86_400_000);
      const durJitter = 0.6 + rng() * 0.8; // 0.6×–1.4×
      const durationDays = Math.max(0.05, baseDurationDays * durJitter);
      const endedAt = new Date(startedAt.getTime() + durationDays * 86_400_000);

      const site = pickWeighted(SITES, rng);

      // Status mix
      const statusRoll = rng();
      let status: DeploymentStatus;
      if (statusRoll < 0.06) status = 'rolled-back';
      else if (statusRoll < 0.13) status = 'partial';
      else if (statusRoll < 0.18) status = 'accepted-no-impact';
      else status = 'shipped';

      // Acceptance behaviour — latency anti-correlated with confidence.
      const accepted = status !== 'rolled-back' || rng() < 0.5;
      const acceptanceLatencyMin = Math.max(
        1,
        Math.round((1 - u.roiConfidence) * 90 + gauss(rng) * 18),
      );

      // Expected uplift — ex-ante claim with jitter around the mean.
      const expectedJitter = 0.7 + rng() * 0.6;
      const expectedUpliftUsd = meanUpliftPerRun * expectedJitter;

      // Realised uplift — multiplicative noise around the expected value,
      // biased by status. Mean realisation factor around solver confidence.
      let realizationFactor: number;
      switch (status) {
        case 'shipped':
          realizationFactor = u.roiConfidence + gauss(rng) * 0.18;
          break;
        case 'partial':
          realizationFactor = (u.roiConfidence * 0.55) + gauss(rng) * 0.12;
          break;
        case 'accepted-no-impact':
          realizationFactor = gauss(rng) * 0.08;
          break;
        case 'rolled-back':
          realizationFactor = -0.25 + gauss(rng) * 0.08;
          break;
      }
      // Clamp to a sane range.
      realizationFactor = Math.max(-0.4, Math.min(1.4, realizationFactor));
      const realizedUpliftUsd = +(expectedUpliftUsd * realizationFactor).toFixed(2);

      // Pick 1–2 scenario tags from the solver's scenarioFit phrases.
      const tagCount = 1 + (rng() < 0.4 ? 1 : 0);
      const tags = new Set<string>();
      for (let k = 0; k < tagCount; k++) {
        const idx = Math.floor(rng() * u.scenarioFit.length);
        tags.add(u.scenarioFit[idx]);
      }

      const id = `dep-${formatYm(startedAt)}-${site.id}-${u.slug}-${String(i + 1).padStart(3, '0')}`;
      deployments.push({
        id,
        solverSlug: u.slug,
        siteId: site.id,
        scenarioTags: Array.from(tags),
        startedAt: startedAt.toISOString(),
        endedAt: endedAt.toISOString(),
        durationDays: +durationDays.toFixed(2),
        expectedUpliftUsd: +expectedUpliftUsd.toFixed(2),
        realizedUpliftUsd,
        acceptedByOperator: accepted,
        acceptanceLatencyMin,
        status,
      });
    }
  }

  // Stable ordering — newest first.
  deployments.sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  return {
    meta: {
      version: BACKTEST_SCHEMA_VERSION,
      generatedAt: now.toISOString(),
      windowStartIso: windowStart.toISOString(),
      windowEndIso: windowEnd.toISOString(),
      count: deployments.length,
    },
    deployments,
  };
}

function formatYm(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}${m}`;
}
