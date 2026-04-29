import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, Cpu, Database, TrendingUp } from 'lucide-react';
import { PageScaffold } from '../PageScaffold';
import {
  STOCHASTIC_USE_CASES,
  formatRoi,
  topRoiSlug as staticTopRoiSlug,
  type StochasticUseCase,
} from './nav';
import { AiQueryBar } from './AiQueryBar';
import { useBacktest } from './backtest';

const CLASS_TINT: Record<StochasticUseCase['formulation'], string> = {
  'lp-milp':     '#fbbf24',
  minlp:         '#fb923c',
  stochastic:    '#a78bfa',
  'monte-carlo': '#38bdf8',
  rl:            '#22d3ee',
  hybrid:        '#34d399',
};

export function StochasticHub() {
  const { dataset, fleet, bySolver, loading } = useBacktest();

  // Live "highest ROI" — pick the solver with the largest realised annual
  // uplift in the backtest. Fall back to the static estimate while the
  // dataset is still loading from IDB.
  const liveTopRoiSlug = useMemo(() => {
    if (!bySolver || bySolver.size === 0) return staticTopRoiSlug;
    let bestSlug = staticTopRoiSlug;
    let bestUsd = -Infinity;
    for (const [slug, agg] of bySolver) {
      if (agg.realizedAnnualUsd > bestUsd) {
        bestUsd = agg.realizedAnnualUsd;
        bestSlug = slug;
      }
    }
    return bestSlug;
  }, [bySolver]);

  return (
    <PageScaffold
      title="Stochastic Optimizer"
      subtitle="The mathematical core. Top-10 implementations live below — every other lens calls into one of them."
    >
      <div className="mb-5">
        <AiQueryBar />
      </div>

      {/* Backtest banner — calls out the trailing window the cards are scored on */}
      {dataset && fleet && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-cyan-400/20 bg-cyan-400/5 px-3 py-2 text-[11px] text-slate-300">
          <div className="flex items-center gap-2">
            <Database className="h-3.5 w-3.5 text-cyan-300" />
            <span className="font-semibold uppercase tracking-[0.18em] text-cyan-200">
              Backtested deployments
            </span>
            <span className="text-slate-500">
              · {fleet.deployments.toLocaleString()} runs ·{' '}
              {new Date(dataset.meta.windowStartIso).toLocaleDateString(undefined, {
                month: 'short',
                year: '2-digit',
              })}{' '}
              –{' '}
              {new Date(dataset.meta.windowEndIso).toLocaleDateString(undefined, {
                month: 'short',
                year: '2-digit',
              })}
            </span>
          </div>
          <div className="flex items-center gap-3 font-mono">
            <span>
              realised <span className="text-emerald-300">{formatRoi(fleet.totalRealizedUsd)}</span>{' '}
              <span className="text-slate-500">/ window</span>
            </span>
            <span>
              ratio{' '}
              <span className="text-amber-200">
                {(fleet.realizationRatio * 100).toFixed(0)}%
              </span>
            </span>
            <span>
              acceptance{' '}
              <span className="text-cyan-200">
                {(fleet.acceptanceRate * 100).toFixed(0)}%
              </span>
            </span>
          </div>
        </div>
      )}
      {loading && !dataset && (
        <div className="mb-4 rounded-lg border border-ink-700 bg-ink-900/50 px-3 py-2 text-[11px] text-slate-500">
          Loading backtest dataset from IndexedDB…
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {STOCHASTIC_USE_CASES.map((u, i) => {
          const Icon = u.icon;
          const tint = CLASS_TINT[u.formulation];
          const isTopRoi = u.slug === liveTopRoiSlug;
          const live = bySolver.get(u.slug);
          // Prefer the realised annual figure when we have at least a few
          // deployments to back it up; otherwise show the static estimate.
          const displayRoiUsd =
            live && live.count >= 3 ? live.realizedAnnualUsd : u.roiUsdPerYear;
          const displayConfidence =
            live && live.count >= 3 ? live.realizationConfidence : u.roiConfidence;
          return (
            <Link
              key={u.slug}
              to={u.slug}
              className={[
                'group relative flex flex-col gap-3 rounded-xl border bg-ink-900/70 p-5 backdrop-blur-sm transition',
                isTopRoi
                  ? 'border-amber-300/70 shadow-[0_0_24px_rgba(251,191,36,0.12)] hover:border-amber-200 hover:shadow-[0_0_30px_rgba(251,191,36,0.22)]'
                  : u.highlight
                  ? 'border-amber-400/30 hover:border-amber-300/60 hover:shadow-[0_0_24px_rgba(251,191,36,0.12)]'
                  : 'border-ink-700 hover:border-ink-600 hover:shadow-[0_0_24px_rgba(34,211,238,0.06)]',
              ].join(' ')}
            >
              <div className="flex items-center gap-3">
                <span
                  className="grid h-10 w-10 place-items-center rounded-lg border"
                  style={{
                    color: tint,
                    borderColor: `${tint}55`,
                    background: `${tint}10`,
                  }}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <div
                    className="text-[10px] font-semibold uppercase tracking-[0.2em]"
                    style={{ color: tint }}
                  >
                    {u.formulationLabel}
                  </div>
                  <div className="text-base font-semibold leading-tight text-white">
                    {u.title}
                  </div>
                </div>
                <span
                  className="grid h-6 w-6 place-items-center rounded-full border border-ink-700 bg-ink-850 font-mono text-[10px] text-slate-400"
                  title="Top-10 rank"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
              </div>
              <p className="text-sm leading-relaxed text-slate-400">{u.blurb}</p>

              {/* ROI strip — backed by live IDB backtest dataset when ≥3 runs exist */}
              <div className="rounded-md border border-ink-800 bg-ink-950/60 px-2.5 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
                    <TrendingUp className="h-3 w-3 text-amber-300" />
                    {live && live.count >= 3 ? 'Backtest ROI' : 'Modeled ROI'}
                  </span>
                  <span className="font-mono text-[12px] font-semibold text-amber-200">
                    {formatRoi(displayRoiUsd)}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 font-mono text-[10px] text-slate-500">
                  <span>
                    {live && live.count >= 3 ? (
                      <>
                        runs{' '}
                        <span className="text-slate-300">{live.count}</span>
                      </>
                    ) : (
                      <>
                        payback{' '}
                        <span className="text-slate-300">{u.paybackMonths}mo</span>
                      </>
                    )}
                  </span>
                  <span title={`Confidence: ${(displayConfidence * 100).toFixed(0)}%`}>
                    conf{' '}
                    <span className="text-slate-300">
                      {(displayConfidence * 100).toFixed(0)}%
                    </span>
                  </span>
                  {live && live.count >= 3 && (
                    <span title="Realised / expected ratio">
                      ratio{' '}
                      <span
                        className={
                          live.realizationRatio >= 0.9
                            ? 'text-emerald-300'
                            : live.realizationRatio >= 0.7
                            ? 'text-amber-300'
                            : 'text-rose-300'
                        }
                      >
                        {(live.realizationRatio * 100).toFixed(0)}%
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-auto flex items-end justify-between gap-2 border-t border-ink-800 pt-3 font-mono text-[10px] text-slate-500">
                <div className="space-y-0.5">
                  <div>
                    <span className="text-slate-600">size · </span>
                    {u.scale}
                  </div>
                  <div>
                    <span className="text-slate-600">SLA · </span>
                    <span className="text-slate-300">{u.sla}</span>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-300" />
              </div>

              {/* Singular winner — only one card gets this. */}
              {isTopRoi && (
                <span
                  className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-300/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-200 shadow-[0_0_12px_rgba(251,191,36,0.3)]"
                  title={`Highest realised ROI across the backtest window (${formatRoi(displayRoiUsd)})`}
                >
                  <Award className="h-3 w-3" />
                  Highest ROI
                </span>
              )}
              {/* Tier-1 pill for the other strong-ROI solvers — clearly a tier, not a winner. */}
              {!isTopRoi && u.highlight && (
                <span
                  className="absolute right-3 top-3 rounded-full border border-amber-400/30 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300/80"
                  title="Tier-1 ROI band"
                >
                  Tier-1
                </span>
              )}
            </Link>
          );
        })}
      </div>
      <div className="mt-6 flex items-center gap-2 text-[11px] text-slate-500">
        <Cpu className="h-3.5 w-3.5" />
        <span>
          Top-10 implementations from the Stochastic Optimization SRD. Click any tile to
          open its prototype.
        </span>
      </div>
    </PageScaffold>
  );
}
