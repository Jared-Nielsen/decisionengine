// =============================================================================
// _LayerTwoPanel  —  shared scaffold for the layer-2 stochastic prototypes
// (steam-balance, fuel-gas-balance, catalyst-cycle, outage-mc, hedging,
// inventory-rl, decarb-portfolio, column-generation, demurrage-mc).
//
// Each page wires up:
//   • a 4-tile KPI strip
//   • two viz panels (one chart, one table) with the Explain / Data /
//     Formula reference trio
//   • a deterministic dataset pulled from the page's slug for stable
//     visuals across reloads
// =============================================================================
import type { LucideIcon } from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';

export interface LayerTwoKpi {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  tone: 'ok' | 'warn' | 'danger' | 'neutral';
}

export interface LayerTwoSeries {
  /** label for the chart */
  label: string;
  /** 32-point sparkline */
  values: number[];
  /** target line (optional). */
  target?: number;
  /** colour. */
  color: string;
  unit?: string;
}

export interface LayerTwoTableRow {
  id: string;
  cells: Array<{ label: string; value: string; tone?: 'ok' | 'warn' | 'danger' }>;
}

export interface LayerTwoPanelProps {
  title: string;
  subtitle: string;
  highlight?: boolean;
  vizSlugPrefix: string;
  kpis: LayerTwoKpi[];
  chart: {
    title: string;
    subtitle: string;
    icon: LucideIcon;
    vizSlug: string;
    series: LayerTwoSeries[];
  };
  table: {
    title: string;
    subtitle: string;
    icon: LucideIcon;
    vizSlug: string;
    columns: string[];
    rows: LayerTwoTableRow[];
  };
}

export function LayerTwoPage({
  title,
  subtitle,
  highlight,
  vizSlugPrefix: _prefix,
  kpis,
  chart,
  table,
}: LayerTwoPanelProps) {
  void _prefix;
  return (
    <PageScaffold title={title} subtitle={subtitle} highlight={highlight}>
      <div className="space-y-4">
        <StochasticRoiBanner />

        <KpiStrip kpis={kpis} />

        <Panel
          vizId={chart.vizSlug}
          title={chart.title}
          subtitle={chart.subtitle}
          icon={<chart.icon className="h-4 w-4" />}
        >
          <SeriesChart series={chart.series} />
        </Panel>

        <Panel
          vizId={table.vizSlug}
          title={table.title}
          subtitle={table.subtitle}
          icon={<table.icon className="h-4 w-4" />}
        >
          <SimpleTable columns={table.columns} rows={table.rows} />
        </Panel>
      </div>
    </PageScaffold>
  );
}

function KpiStrip({ kpis }: { kpis: LayerTwoKpi[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {kpis.map((k) => {
        const tone =
          k.tone === 'ok'
            ? 'border-emerald-400/30 text-emerald-300'
            : k.tone === 'warn'
            ? 'border-amber-400/30 text-amber-300'
            : k.tone === 'danger'
            ? 'border-rose-400/30 text-rose-300'
            : 'border-ink-700 text-slate-200';
        return (
          <div key={k.label} className={`rounded-xl border bg-ink-900/60 p-3 ${tone}`}>
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
              {k.label}
            </div>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="font-mono text-xl text-white">{k.value}</span>
              {k.unit && <span className="text-[10px] text-slate-400">{k.unit}</span>}
            </div>
            {k.hint && <div className="mt-1 text-[10px] text-slate-500">{k.hint}</div>}
          </div>
        );
      })}
    </div>
  );
}

function SeriesChart({ series }: { series: LayerTwoSeries[] }) {
  const W = 1100;
  const H = 240;
  const padL = 50;
  const padR = 16;
  const padT = 18;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const all = series.flatMap((s) => s.values);
  const targets = series.map((s) => s.target).filter((t): t is number => t !== undefined);
  const min = Math.min(...all, ...targets) - 0.1;
  const max = Math.max(...all, ...targets) + 0.1;
  const span = Math.max(1e-6, max - min);
  const n = series[0]?.values.length ?? 1;

  const xFor = (i: number) => padL + (i / Math.max(1, n - 1)) * innerW;
  const yFor = (v: number) => padT + innerH * (1 - (v - min) / span);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} className="rounded-lg bg-ink-950/40">
      {[0, 0.25, 0.5, 0.75, 1].map((p) => {
        const v = min + p * span;
        return (
          <g key={p}>
            <line x1={padL} x2={W - padR} y1={yFor(v)} y2={yFor(v)} stroke="#1a2542" />
            <text x={padL - 6} y={yFor(v) + 3} fontSize={9} fill="#64748b" textAnchor="end">
              {v.toFixed(1)}
            </text>
          </g>
        );
      })}

      {series.map((s) => {
        const path = s.values
          .map((v, i) => `${i === 0 ? 'M' : 'L'}${xFor(i).toFixed(1)} ${yFor(v).toFixed(1)}`)
          .join(' ');
        return (
          <g key={s.label}>
            {s.target !== undefined && (
              <line
                x1={padL}
                x2={W - padR}
                y1={yFor(s.target)}
                y2={yFor(s.target)}
                stroke={s.color}
                strokeOpacity={0.5}
                strokeDasharray="4 4"
              />
            )}
            <path d={path} fill="none" stroke={s.color} strokeWidth={1.6} />
          </g>
        );
      })}

      {/* legend */}
      <g transform={`translate(${padL + 8}, ${padT + 4})`}>
        {series.map((s, i) => (
          <g key={s.label} transform={`translate(${i * 130}, 0)`}>
            <line x1={0} x2={20} y1={0} y2={0} stroke={s.color} strokeWidth={1.6} />
            <text x={26} y={3} fontSize={10} fill="#cbd5e1">
              {s.label}
              {s.unit ? ` (${s.unit})` : ''}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

function SimpleTable({
  columns,
  rows,
}: {
  columns: string[];
  rows: LayerTwoTableRow[];
}) {
  return (
    <div className="overflow-hidden rounded-md border border-ink-700">
      <table className="w-full text-[11px]">
        <thead className="bg-ink-850 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            {columns.map((c) => (
              <th key={c} className="px-2 py-1.5 text-left font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-t border-ink-800">
              {r.cells.map((c, i) => {
                const tone =
                  c.tone === 'ok'
                    ? 'text-emerald-300'
                    : c.tone === 'warn'
                    ? 'text-amber-300'
                    : c.tone === 'danger'
                    ? 'text-rose-300'
                    : 'text-slate-200';
                return (
                  <td key={i} className="px-2 py-1.5">
                    <span className="text-[9px] uppercase tracking-wider text-slate-600">
                      {c.label}
                    </span>
                    <div className={`font-mono ${tone}`}>{c.value}</div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── Deterministic 32-pt RNG used by the stub pages ──────────────────────────

export function makeSeries(
  seed: number,
  base: number,
  amplitude: number,
  trend = 0,
  n = 32,
): number[] {
  let t = seed >>> 0;
  const rng = () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: n }, (_, i) =>
    +(base + trend * i + (rng() - 0.5) * 2 * amplitude).toFixed(2),
  );
}
