// =============================================================================
// StochasticRoiBanner  —  topline-revenue-impact strip rendered at the top of
// every stochastic detail page. Mirrors the ROI strip on the hub card so the
// value the operator clicked through to see is the same value reinforced on
// arrival.
//
// Auto-resolves the slug from the URL when no `slug` prop is passed, so the
// component is drop-in across all 20 detail pages.
// =============================================================================
import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Award, TrendingUp } from 'lucide-react';
import { STOCHASTIC_USE_CASES, formatRoi, stochasticByPath, topRoiSlug } from './nav';

interface Props {
  slug?: string;
  className?: string;
}

export function StochasticRoiBanner({ slug, className }: Props) {
  const loc = useLocation();
  const resolvedSlug =
    slug ??
    loc.pathname
      .split('/')
      .filter(Boolean)
      .pop() ??
    '';
  const u = useMemo(() => stochasticByPath(resolvedSlug), [resolvedSlug]);
  const fleetTotal = useMemo(
    () => STOCHASTIC_USE_CASES.reduce((s, x) => s + x.roiUsdPerYear, 0),
    [],
  );
  if (!u) return null;
  const sharePct = (u.roiUsdPerYear / fleetTotal) * 100;
  const isTop = u.slug === topRoiSlug;
  const Icon = u.icon;

  return (
    <section
      className={[
        'rounded-xl border bg-gradient-to-br from-ink-900/80 via-ink-900/60 to-ink-950/80 p-4 backdrop-blur-sm',
        isTop ? 'border-amber-300/50 shadow-[0_0_24px_rgba(251,191,36,0.10)]' : 'border-amber-400/25',
        className ?? '',
      ].join(' ')}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 place-items-center rounded-lg border border-amber-400/40 bg-amber-400/10 text-amber-300">
            <Icon className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-200">
              Estimated topline impact
            </div>
            <div className="text-[11px] text-slate-500">
              {u.formulationLabel} · {u.scale} · SLA {u.sla}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span className="text-slate-500">
            ROI{' '}
            <span className="font-semibold text-amber-200" style={{ fontSize: '15px' }}>
              {formatRoi(u.roiUsdPerYear)}
            </span>
          </span>
          <span className="text-slate-500">
            payback <span className="text-slate-200">{u.paybackMonths}mo</span>
          </span>
          <span className="text-slate-500">
            conf <span className="text-slate-200">{(u.roiConfidence * 100).toFixed(0)}%</span>
          </span>
          <span className="text-slate-500">
            fleet share <span className="text-slate-200">{sharePct.toFixed(1)}%</span>
          </span>
          {isTop && (
            <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/70 bg-amber-300/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
              <Award className="h-3 w-3" />
              Highest ROI
            </span>
          )}
          {!isTop && u.highlight && (
            <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
              Tier-1
            </span>
          )}
        </div>
      </div>

      {u.scenarioFit.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]">
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
            <TrendingUp className="h-3 w-3 text-amber-300" />
            Scenarios this calculator dominates in
          </span>
          {u.scenarioFit.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-ink-700 bg-ink-950/60 px-2 py-0.5 text-[10px] text-slate-300"
            >
              {tag}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
