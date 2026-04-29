import { useMemo, type ReactNode } from 'react';
import { Boxes, Database, Calendar, TrendingDown, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  AGING_BUCKETS,
  PRODUCT_COLOR,
  PRODUCT_LABEL,
  buildAging,
  buildDoiTrend,
  buildForecast,
  buildKpis,
  buildObligations,
  buildTanks,
  buildWaterfall,
  type AgingCell,
  type DoiTrend,
  type ForecastDay,
  type KpiCard,
  type ObligationRow,
  type Product,
  type Tank,
  type WaterfallStep,
} from './InventoryCapital.data';

// ---------------------------------------------------------------------------
// Top-level page
// ---------------------------------------------------------------------------
export function InventoryCapital() {
  const { key, seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0x1f55e1)), [seedFor]);
  const tanks = useMemo(() => buildTanks(seedFor(0x21a7c0)), [seedFor]);
  const doi = useMemo(() => buildDoiTrend(seedFor(0x2cf701)), [seedFor]);
  const aging = useMemo(() => buildAging(seedFor(0x37d2b9)), [seedFor]);
  const waterfall = useMemo(() => buildWaterfall(), []);
  const obligations = useMemo(() => buildObligations(seedFor(0x4498aa)), [seedFor]);
  const forecast = useMemo(() => buildForecast(seedFor(0x5fa20c)), [seedFor]);

  return (
    <PageScaffold
      title="Inventory & Working Capital Optimization"
      subtitle="Tank levels, term obligations, and capital efficiency across the chain."
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="flex flex-col gap-6"
        >
        <KpiStrip kpis={kpis} />

        <SectionHeading
          icon={<Boxes className="h-4 w-4 text-amber-400" />}
          title="Tank Farm"
          desc="Fill %, capacity, and days-of-cover across active product tanks."
        />
        <TankFarm tanks={tanks} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <SectionHeading
              icon={<TrendingDown className="h-4 w-4 text-amber-400" />}
              title="Days of Inventory — 90 Day Trend"
              desc="Crude, intermediate, and finished products vs operating target band."
            />
            <DoiTrendChart trend={doi} />
          </div>
          <div>
            <SectionHeading
              icon={<Layers className="h-4 w-4 text-amber-400" />}
              title="Inventory Aging"
              desc="Volume by age bucket; flagged where aged > 30d."
            />
            <AgingHeatmap cells={aging} />
          </div>
        </div>

        <SectionHeading
          icon={<TrendingDown className="h-4 w-4 text-amber-400" />}
          title="Capital Release Waterfall"
          desc="Optimizer levers that compound to working-capital reduction."
        />
        <Waterfall steps={waterfall} />

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <SectionHeading
              icon={<Calendar className="h-4 w-4 text-amber-400" />}
              title="Term Obligation Calendar"
              desc="Next 8 weeks · supplier nominations and customer lifts with on-time risk."
            />
            <ObligationCalendar rows={obligations} />
          </div>
          <div>
            <SectionHeading
              icon={<Database className="h-4 w-4 text-amber-400" />}
              title="Demand vs Supply"
              desc="30-day expected supply (production + receipts) vs demand (sales + commitments)."
            />
            <ForecastChart days={forecast} />
          </div>
        </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ---------------------------------------------------------------------------
// Section heading
// ---------------------------------------------------------------------------
function SectionHeading({
  icon,
  title,
  desc,
}: {
  icon: ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-2">
      <div className="mt-0.5">{icon}</div>
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-[0.18em] text-slate-200">{title}</h2>
        <p className="text-xs text-slate-500">{desc}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// KPI strip
// ---------------------------------------------------------------------------
function KpiStrip({ kpis }: { kpis: KpiCard[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTile key={k.id} k={k} />
      ))}
    </div>
  );
}

function KpiTile({ k }: { k: KpiCard }) {
  const tone = k.tone;
  const toneColor =
    tone === 'ok'
      ? 'text-emerald-400'
      : tone === 'warn'
        ? 'text-amber-400'
        : tone === 'danger'
          ? 'text-rose-400'
          : 'text-slate-300';
  const deltaSign = k.delta > 0 ? '+' : '';
  return (
    <div className="panel panel-hover p-3">
      <div className="flex items-baseline justify-between gap-2">
        <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{k.label}</div>
        <div className={`font-mono text-[10px] ${toneColor}`}>
          {deltaSign}
          {k.delta.toFixed(1)}%
        </div>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1">
        <div className="font-mono text-xl text-white">{k.value}</div>
        {k.unit && <div className="text-[11px] text-slate-400">{k.unit}</div>}
      </div>
      <Sparkline values={k.spark} tone={tone} />
      <div className="mt-1 text-[10px] text-slate-500">{k.hint}</div>
    </div>
  );
}

function Sparkline({ values, tone }: { values: number[]; tone: KpiCard['tone'] }) {
  if (values.length === 0) return null;
  const W = 200;
  const H = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1e-6, max - min);
  const px = (i: number) => (i / (values.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / span) * (H - 4) - 2;
  const path = values
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
    .join(' ');
  const stroke =
    tone === 'ok'
      ? '#34d399'
      : tone === 'warn'
        ? '#fbbf24'
        : tone === 'danger'
          ? '#f87171'
          : '#22d3ee';
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H} className="mt-2">
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Tank Farm
// ---------------------------------------------------------------------------
function TankFarm({ tanks }: { tanks: Tank[] }) {
  // Group by product (for visual grouping with separators).
  const groups: Product[] = ['crude', 'gasoline', 'diesel', 'jet', 'distillate'];
  const groupedTanks = groups
    .map((g) => ({ product: g, items: tanks.filter((t) => t.product === g) }))
    .filter((g) => g.items.length > 0);

  const flatOrder: Tank[] = groupedTanks.flatMap((g) => g.items);
  const maxCap = Math.max(...flatOrder.map((t) => t.capacityKbbl));

  const W = 1100;
  const H = 280;
  const padTop = 20;
  const padBottom = 60;
  const innerH = H - padTop - padBottom;
  const slotW = W / flatOrder.length;
  const barW = Math.max(20, slotW * 0.62);

  // Compute group separators
  const sepX: number[] = [];
  let cum = 0;
  groupedTanks.forEach((g, gi) => {
    cum += g.items.length;
    if (gi < groupedTanks.length - 1) sepX.push(cum * slotW);
  });

  return (
    <div className="panel p-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-400">
        {groups.map((p) => (
          <span key={p} className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-sm" style={{ background: PRODUCT_COLOR[p] }} />
            <span>{PRODUCT_LABEL[p]}</span>
          </span>
        ))}
        <span className="ml-auto font-mono text-[10px] text-slate-500">
          {flatOrder.length} tanks · max capacity {maxCap.toLocaleString()} kbbl
        </span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* horizontal gridlines (capacity %) */}
        {[0.25, 0.5, 0.75, 1].map((g) => (
          <line
            key={g}
            x1={0}
            x2={W}
            y1={padTop + innerH - g * innerH}
            y2={padTop + innerH - g * innerH}
            stroke="#1a2542"
            strokeDasharray="3 4"
          />
        ))}
        {/* group separators */}
        {sepX.map((x, i) => (
          <line key={i} x1={x} x2={x} y1={padTop - 6} y2={padTop + innerH + 8} stroke="#243155" strokeDasharray="2 4" />
        ))}

        {flatOrder.map((t, i) => {
          const cx = i * slotW + slotW / 2;
          const x = cx - barW / 2;
          // Capacity bar height proportional to capacity / maxCap
          const fullH = (t.capacityKbbl / maxCap) * innerH;
          const filledH = fullH * (t.fillPct / 100);
          const yFull = padTop + innerH - fullH;
          const yFilled = padTop + innerH - filledH;
          const color = PRODUCT_COLOR[t.product];
          const flagColor =
            t.flag === 'high' ? '#f87171' : t.flag === 'low' ? '#fbbf24' : 'transparent';

          return (
            <g key={t.id}>
              {/* capacity outline */}
              <rect
                x={x}
                y={yFull}
                width={barW}
                height={fullH}
                fill="rgba(15,23,42,0.6)"
                stroke="#243155"
                strokeWidth="1"
                rx={2}
              />
              {/* fill */}
              <rect
                x={x}
                y={yFilled}
                width={barW}
                height={filledH}
                fill={color}
                opacity={0.85}
                rx={2}
              />
              {/* fill % label */}
              <text
                x={cx}
                y={yFilled - 4}
                textAnchor="middle"
                fontSize="9"
                fill="#e2e8f0"
                fontFamily="ui-monospace, monospace"
              >
                {t.fillPct}%
              </text>
              {/* days-of-cover pill at top of slot */}
              <text
                x={cx}
                y={padTop - 6}
                textAnchor="middle"
                fontSize="9"
                fill="#94a3b8"
                fontFamily="ui-monospace, monospace"
              >
                {t.daysOfCover.toFixed(1)}d
              </text>
              {/* tank id */}
              <text
                x={cx}
                y={padTop + innerH + 14}
                textAnchor="middle"
                fontSize="10"
                fill="#cbd5e1"
                fontFamily="ui-monospace, monospace"
              >
                {t.id}
              </text>
              {/* capacity */}
              <text
                x={cx}
                y={padTop + innerH + 26}
                textAnchor="middle"
                fontSize="9"
                fill="#64748b"
                fontFamily="ui-monospace, monospace"
              >
                {t.capacityKbbl}k
              </text>
              {/* flag dot */}
              {t.flag !== 'ok' && (
                <circle cx={x + barW - 3} cy={yFull + 4} r={3} fill={flagColor} />
              )}
            </g>
          );
        })}

        {/* axis label */}
        <text x={6} y={padTop + 10} fontSize="9" fill="#475569">capacity %</text>
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// DOI Trend chart
// ---------------------------------------------------------------------------
function DoiTrendChart({ trend }: { trend: DoiTrend }) {
  const W = 1000;
  const H = 240;
  const padL = 36;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allValues = trend.series.flatMap((s) => s.values);
  let vMin = Math.min(...allValues, trend.target.lo);
  let vMax = Math.max(...allValues, trend.target.hi);
  const pad = (vMax - vMin) * 0.12 || 1;
  vMin -= pad;
  vMax += pad;

  const px = (i: number) => padL + (i / (trend.days - 1)) * innerW;
  const py = (v: number) => padT + innerH - ((v - vMin) / (vMax - vMin)) * innerH;

  const targetTop = py(trend.target.hi);
  const targetBot = py(trend.target.lo);

  return (
    <div className="panel p-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px]">
        {trend.series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5 text-slate-300">
            <span className="h-0.5 w-4" style={{ background: s.color }} />
            <span>{s.label}</span>
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <span className="h-2 w-3 rounded-sm border border-amber-400/40 bg-amber-400/10" />
          <span>Target band {trend.target.lo}–{trend.target.hi}d</span>
        </span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">90-day window · daily</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* y gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={padT + g * innerH}
            y2={padT + g * innerH}
            stroke="#1a2542"
            strokeDasharray="3 4"
          />
        ))}
        {/* target band */}
        <rect
          x={padL}
          y={targetTop}
          width={innerW}
          height={Math.max(0, targetBot - targetTop)}
          fill="rgba(251, 191, 36, 0.08)"
          stroke="rgba(251, 191, 36, 0.35)"
          strokeDasharray="4 4"
        />
        {/* series */}
        {trend.series.map((s) => {
          const path = s.values
            .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
            .join(' ');
          return <path key={s.key} d={path} fill="none" stroke={s.color} strokeWidth="1.6" />;
        })}
        {/* y labels */}
        {[vMin, (vMin + vMax) / 2, vMax].map((v, i) => (
          <text
            key={i}
            x={padL - 6}
            y={py(v) + 3}
            fontSize="9"
            fill="#64748b"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
          >
            {v.toFixed(1)}d
          </text>
        ))}
        {/* x labels */}
        {[0, Math.floor(trend.days / 2), trend.days - 1].map((i) => (
          <text
            key={i}
            x={px(i)}
            y={H - 8}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            d-{trend.days - 1 - i}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Aging heatmap
// ---------------------------------------------------------------------------
function AgingHeatmap({ cells }: { cells: AgingCell[] }) {
  const products: Product[] = ['crude', 'gasoline', 'diesel', 'jet', 'distillate'];
  const max = Math.max(...cells.map((c) => c.volumeKbbl));

  const cellOf = (p: Product, b: AgingCell['bucket']): AgingCell | undefined =>
    cells.find((c) => c.product === p && c.bucket === b);

  const colorFor = (v: number) => {
    const t = Math.min(1, v / max);
    // amber gradient with cool low end
    const r = Math.round(20 + 230 * t);
    const g = Math.round(40 + 140 * t);
    const b = Math.round(80 - 70 * t);
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
        <span>Volume (kbbl) by age bucket</span>
        <span className="font-mono text-[10px] text-slate-500">flag = aged outlier</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-separate" style={{ borderSpacing: '4px' }}>
          <thead>
            <tr>
              <th className="w-24 text-left text-[10px] uppercase tracking-[0.18em] text-slate-500"> </th>
              {AGING_BUCKETS.map((b) => (
                <th
                  key={b}
                  className="text-center text-[10px] font-medium uppercase tracking-[0.12em] text-slate-500"
                >
                  {b} d
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p}>
                <td className="pr-2 text-left text-[11px] text-slate-300">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-sm" style={{ background: PRODUCT_COLOR[p] }} />
                    {PRODUCT_LABEL[p]}
                  </div>
                </td>
                {AGING_BUCKETS.map((b) => {
                  const c = cellOf(p, b);
                  if (!c) return <td key={b} />;
                  return (
                    <td key={b} className="relative">
                      <div
                        className="relative flex h-12 items-center justify-center rounded"
                        style={{
                          background: colorFor(c.volumeKbbl),
                          outline: c.flagged ? '1px solid rgba(248, 113, 113, 0.9)' : '1px solid rgba(36, 49, 85, 0.6)',
                        }}
                      >
                        <span className="font-mono text-[11px] text-ink-950">
                          {c.volumeKbbl.toLocaleString()}
                        </span>
                        {c.flagged && (
                          <span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-rose-400" />
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-slate-500">
        <span>low</span>
        <div className="mx-2 h-2 flex-1 rounded" style={{
          background: `linear-gradient(to right, ${colorFor(0)}, ${colorFor(max)})`,
        }} />
        <span>high</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Capital release waterfall
// ---------------------------------------------------------------------------
function Waterfall({ steps }: { steps: WaterfallStep[] }) {
  const W = 1100;
  const H = 260;
  const padT = 24;
  const padB = 38;
  const padL = 56;
  const padR = 12;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  // Build cumulative running totals.
  // Convention: first/last entries are absolute totals; lever values represent
  // capital RELEASED (so running total decreases by `value` for positives).
  const totals: number[] = [];
  let running = steps[0].value;
  steps.forEach((s, i) => {
    if (s.kind === 'total') {
      running = s.value;
      totals.push(running);
    } else {
      const before = running;
      const after = s.kind === 'positive' ? running - s.value : running + s.value;
      totals.push(before);
      running = after;
      if (i === steps.length - 1) totals.push(running);
    }
  });

  // value range for y
  const allLevels = steps.map((s, i) => {
    if (s.kind === 'total') return s.value;
    // For lever bar: bar spans from prevTotal to prevTotal - value
    const prev = i === 0 ? s.value : (totals[i] ?? steps[i - 1].value);
    const next = s.kind === 'positive' ? prev - s.value : prev + s.value;
    return [prev, next];
  }).flat();
  const yMax = Math.max(...allLevels) * 1.05;
  const yMin = Math.min(...allLevels) * 0.92;

  const slotW = innerW / steps.length;
  const barW = slotW * 0.6;

  const py = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  // Compute bar geometry
  type Bar = {
    label: string;
    kind: WaterfallStep['kind'];
    x: number;
    y: number;
    h: number;
    value: number;
    topVal: number;
    botVal: number;
    hint?: string;
  };
  const bars: Bar[] = [];
  let prevRun = steps[0].value;
  steps.forEach((s, i) => {
    const cx = padL + i * slotW + slotW / 2;
    const x = cx - barW / 2;
    if (s.kind === 'total') {
      const top = s.value;
      const bot = yMin;
      const y = py(top);
      const h = py(bot) - py(top);
      bars.push({ label: s.label, kind: 'total', x, y, h, value: s.value, topVal: top, botVal: bot, hint: s.hint });
      prevRun = s.value;
    } else if (s.kind === 'positive') {
      const top = prevRun;
      const bot = prevRun - s.value;
      const y = py(top);
      const h = py(bot) - py(top);
      bars.push({ label: s.label, kind: 'positive', x, y, h, value: s.value, topVal: top, botVal: bot, hint: s.hint });
      prevRun = bot;
    } else {
      const bot = prevRun;
      const top = prevRun + s.value; // s.value is positive here too
      const y = py(top);
      const h = py(bot) - py(top);
      bars.push({ label: s.label, kind: 'negative', x, y, h, value: s.value, topVal: top, botVal: bot, hint: s.hint });
      prevRun = top;
    }
  });

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm bg-slate-500/70" />
            <span>Total</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-3 rounded-sm" style={{ background: '#fbbf24' }} />
            <span>Capital released</span>
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-500">$M</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* y gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const y = padT + innerH * g;
          const v = yMax - g * (yMax - yMin);
          return (
            <g key={g}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#1a2542" strokeDasharray="3 4" />
              <text x={padL - 6} y={y + 3} fontSize="9" fill="#64748b" textAnchor="end" fontFamily="ui-monospace, monospace">
                ${v.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* connector lines between bars */}
        {bars.map((b, i) => {
          if (i === bars.length - 1) return null;
          const next = bars[i + 1];
          // Connector goes from current's "outflow" level to next's "inflow" level.
          let yLevel: number;
          if (b.kind === 'total') yLevel = py(b.topVal);
          else if (b.kind === 'positive') yLevel = py(b.botVal);
          else yLevel = py(b.topVal);
          return (
            <line
              key={`c-${i}`}
              x1={b.x + barW}
              x2={next.x}
              y1={yLevel}
              y2={yLevel}
              stroke="#475569"
              strokeDasharray="2 3"
            />
          );
        })}

        {bars.map((b) => {
          const fill =
            b.kind === 'total'
              ? '#475569'
              : b.kind === 'positive'
                ? '#fbbf24'
                : '#f87171';
          return (
            <g key={b.label}>
              <rect x={b.x} y={b.y} width={barW} height={Math.max(2, b.h)} fill={fill} opacity={0.85} rx={2} />
              {/* value label */}
              <text
                x={b.x + barW / 2}
                y={b.y - 6}
                fontSize="10"
                fill="#e2e8f0"
                textAnchor="middle"
                fontFamily="ui-monospace, monospace"
              >
                {b.kind === 'total' ? `$${b.value.toFixed(0)}M` : `−$${b.value.toFixed(0)}M`}
              </text>
              {/* x label */}
              <text
                x={b.x + barW / 2}
                y={H - 18}
                fontSize="10"
                fill="#cbd5e1"
                textAnchor="middle"
              >
                {wrapLabel(b.label, 16).map((line, idx) => (
                  <tspan key={idx} x={b.x + barW / 2} dy={idx === 0 ? 0 : 11}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function wrapLabel(text: string, max: number): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > max) {
      if (cur) lines.push(cur);
      cur = w;
    } else {
      cur = (cur + ' ' + w).trim();
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, 2);
}

// ---------------------------------------------------------------------------
// Term obligation calendar
// ---------------------------------------------------------------------------
function ObligationCalendar({ rows }: { rows: ObligationRow[] }) {
  const weeks = Array.from({ length: 8 }, (_, i) => i);

  const riskColor: Record<ObligationRow['weekly'][number]['risk'], string> = {
    'on-track': '#10b981',
    'at-risk': '#fbbf24',
    breach: '#ef4444',
  };

  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
        <span>Supplier nominations & customer lifts</span>
        <div className="flex items-center gap-3">
          {(['on-track', 'at-risk', 'breach'] as const).map((r) => (
            <span key={r} className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: riskColor[r] }} />
              <span>{r}</span>
            </span>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-separate text-[11px]" style={{ borderSpacing: 0 }}>
          <thead>
            <tr className="text-[10px] uppercase tracking-[0.14em] text-slate-500">
              <th className="sticky left-0 bg-ink-900/70 px-2 py-1 text-left">Counterparty</th>
              <th className="px-2 py-1 text-left">Side</th>
              <th className="px-2 py-1 text-left">Product</th>
              {weeks.map((w) => (
                <th key={w} className="px-1 py-1 text-center">W{w + 1}</th>
              ))}
              <th className="px-2 py-1 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const total = r.weekly.reduce((s, c) => s + c.volumeKbbl, 0);
              return (
                <tr key={r.id} className="border-t border-ink-800">
                  <td className="sticky left-0 bg-ink-900/70 px-2 py-1.5 text-slate-200">{r.party}</td>
                  <td className="px-2 py-1.5">
                    <span
                      className={`pill ${
                        r.side === 'supplier'
                          ? 'border border-accent-400/30 bg-accent-400/10 text-accent-400'
                          : 'border border-amber-400/30 bg-amber-400/10 text-amber-300'
                      }`}
                    >
                      {r.side}
                    </span>
                  </td>
                  <td className="px-2 py-1.5">
                    <span className="inline-flex items-center gap-1.5 text-slate-300">
                      <span className="h-2 w-2 rounded-sm" style={{ background: PRODUCT_COLOR[r.product] }} />
                      {PRODUCT_LABEL[r.product]}
                    </span>
                  </td>
                  {r.weekly.map((c) => (
                    <td key={c.week} className="px-1 py-1 text-center">
                      <div className="relative inline-flex flex-col items-center justify-center rounded border border-ink-700 bg-ink-800/60 px-1.5 py-1">
                        <span className="font-mono text-[10px] text-slate-200">
                          {c.volumeKbbl}
                        </span>
                        <span className="text-[8px] text-slate-500">kbbl</span>
                        <span
                          className="absolute -right-0.5 -top-0.5 h-1.5 w-1.5 rounded-full"
                          style={{ background: riskColor[c.risk] }}
                        />
                      </div>
                    </td>
                  ))}
                  <td className="px-2 py-1.5 text-right font-mono text-slate-300">
                    {total.toLocaleString()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Demand vs Supply forecast (stacked area)
// ---------------------------------------------------------------------------
function ForecastChart({ days }: { days: ForecastDay[] }) {
  const W = 800;
  const H = 280;
  const padL = 36;
  const padR = 8;
  const padT = 14;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const supplyTotals = days.map((d) => d.production + d.receipts);
  const demandTotals = days.map((d) => d.sales + d.commitments);
  const yMax = Math.max(...supplyTotals, ...demandTotals) * 1.08;
  const yMin = Math.min(...supplyTotals, ...demandTotals) * 0.85;

  const px = (i: number) => padL + (i / (days.length - 1)) * innerW;
  const py = (v: number) => padT + innerH - ((v - yMin) / (yMax - yMin)) * innerH;

  // Stacked supply (production base, receipts on top)
  const supplyBase: number[] = days.map((d) => d.production);
  const supplyTop: number[] = supplyTotals;
  // Demand stack (sales base, commitments on top)
  const demandBase: number[] = days.map((d) => d.sales);
  const demandTop: number[] = demandTotals;

  const stackArea = (base: number[], top: number[]): string => {
    const up = base.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`).join(' ');
    const down = top
      .slice()
      .reverse()
      .map((v, i) => {
        const idx = top.length - 1 - i;
        return `L${px(idx).toFixed(2)} ${py(v).toFixed(2)}`;
      })
      .join(' ');
    return `${up} ${down} Z`;
  };

  const baseToZeroArea = (vals: number[]): string => {
    const up = vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`).join(' ');
    const close = `L${px(vals.length - 1).toFixed(2)} ${py(yMin).toFixed(2)} L${px(0).toFixed(2)} ${py(yMin).toFixed(2)} Z`;
    return `${up} ${close}`;
  };

  // Identify gap days where demand > supply
  const gapDays: number[] = [];
  days.forEach((_, i) => {
    if (demandTop[i] > supplyTop[i]) gapDays.push(i);
  });

  return (
    <div className="panel p-3">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-400">
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: 'rgba(34,211,238,0.55)' }} />Production</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: 'rgba(34,211,238,0.25)' }} />Receipts</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: 'rgba(251,191,36,0.55)' }} />Sales</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm" style={{ background: 'rgba(251,191,36,0.25)' }} />Commitments</span>
        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-3 rounded-sm bg-rose-400/40" />Supply gap</span>
        <span className="ml-auto font-mono text-[10px] text-slate-500">30 days · kbbl/d</span>
      </div>

      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={padT + g * innerH}
            y2={padT + g * innerH}
            stroke="#1a2542"
            strokeDasharray="3 4"
          />
        ))}

        {/* gap highlight */}
        {gapDays.map((i) => (
          <rect
            key={i}
            x={px(i) - innerW / days.length / 2}
            y={padT}
            width={innerW / days.length}
            height={innerH}
            fill="rgba(248, 113, 113, 0.08)"
          />
        ))}

        {/* supply (cyan): production base then receipts band on top */}
        <path d={baseToZeroArea(supplyBase)} fill="rgba(34,211,238,0.45)" />
        <path d={stackArea(supplyBase, supplyTop)} fill="rgba(34,211,238,0.22)" />
        {/* demand (amber): sales base then commitments band on top */}
        <path d={baseToZeroArea(demandBase)} fill="rgba(251,191,36,0.42)" />
        <path d={stackArea(demandBase, demandTop)} fill="rgba(251,191,36,0.20)" />

        {/* total demand & supply outlines */}
        <path
          d={supplyTop.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`).join(' ')}
          fill="none"
          stroke="#22d3ee"
          strokeWidth="1.4"
        />
        <path
          d={demandTop.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`).join(' ')}
          fill="none"
          stroke="#fbbf24"
          strokeWidth="1.4"
        />

        {/* y labels */}
        {[yMin, (yMin + yMax) / 2, yMax].map((v, i) => (
          <text
            key={i}
            x={padL - 6}
            y={py(v) + 3}
            fontSize="9"
            fill="#64748b"
            textAnchor="end"
            fontFamily="ui-monospace, monospace"
          >
            {v.toFixed(0)}
          </text>
        ))}
        {/* x labels */}
        {[0, Math.floor(days.length / 2), days.length - 1].map((i) => (
          <text
            key={i}
            x={px(i)}
            y={H - 6}
            fontSize="9"
            fill="#64748b"
            textAnchor="middle"
            fontFamily="ui-monospace, monospace"
          >
            d+{i}
          </text>
        ))}
      </svg>
    </div>
  );
}
