import { Link } from 'react-router-dom';
import { ArrowRight, Cpu } from 'lucide-react';
import { PageScaffold } from '../PageScaffold';
import { STOCHASTIC_USE_CASES, type StochasticUseCase } from './nav';

const CLASS_TINT: Record<StochasticUseCase['formulation'], string> = {
  'lp-milp':     '#fbbf24',
  minlp:         '#fb923c',
  stochastic:    '#a78bfa',
  'monte-carlo': '#38bdf8',
  rl:            '#22d3ee',
  hybrid:        '#34d399',
};

export function StochasticHub() {
  return (
    <PageScaffold
      title="Stochastic Optimizer"
      subtitle="The mathematical core. Top-10 implementations live below — every other lens calls into one of them."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 3xl:grid-cols-4 4xl:grid-cols-5">
        {STOCHASTIC_USE_CASES.map((u, i) => {
          const Icon = u.icon;
          const tint = CLASS_TINT[u.formulation];
          return (
            <Link
              key={u.slug}
              to={u.slug}
              className={[
                'group relative flex flex-col gap-3 rounded-xl border bg-ink-900/70 p-5 backdrop-blur-sm transition',
                u.highlight
                  ? 'border-amber-400/40 hover:border-amber-300/70 hover:shadow-[0_0_30px_rgba(251,191,36,0.18)]'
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
              {u.highlight && (
                <span className="absolute right-3 top-3 rounded-full border border-amber-400/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-300">
                  Highest ROI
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
