import { useMemo, useState, type ReactNode } from 'react';
import { Beaker, Droplets, BarChart3, Compass } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { DataSourceIcon, ExplainButton, FormulaIcon } from '../../reference';
import {
  buildAssays,
  buildKpis,
  buildTbpCurve,
  buildHeatmap,
  buildSpreads,
  buildOptionality,
  HEATMAP_ROWS,
  HEATMAP_MONTHS,
  RADAR_AXES,
  REGION_COLOR,
  radarValues,
  type CrudeAssay,
  type KpiTile,
  type SpreadSeries,
  type OptionalityGraph,
  type OptionalityNode,
} from './FeedstockIntelligence.data';

// ============================================================================
// VOICE TOUR STEPS
// ============================================================================

const FEEDSTOCK_INTELLIGENCE_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="feedstock-intelligence-kpi-strip"]',
    title: 'Feedstock KPI strip',
    narration:
      "Six headline tiles summarise the state of the crude basket: weighted basket cost, sour share, basket API, realized uplift versus the deck, contract length, and the largest origin shift. Each tile carries a sparkline of the recent path and a tone pip that shifts amber or red when the value drifts outside its planning band. Read this strip first to set context for the rest of the lens.",
  },
  {
    selector: '[data-voice-tour="feedstock-intelligence-assay-radar"]',
    title: 'Crude assay radar',
    narration:
      'The radar overlays each selected crude as an eight-pointed polygon spanning API, sulfur, TAN, vanadium, nickel, distillate cut, RVP, and viscosity. Each axis is range-normalised so the polygons are directly comparable. A wider polygon is a richer barrel; sharp lobes near sulfur or metals call out problem barrels. Click the chips on the right to add or drop a crude from the comparison.',
  },
  {
    selector: '[data-voice-tour="feedstock-intelligence-basket-scatter"]',
    title: 'Crude basket scatter',
    narration:
      "Each bubble is one crude in the available basket, plotted by delivered cost on the x-axis and realized margin uplift on the y-axis. Bubble area scales with available volume; colour codes the origin region. Above the dashed zero line, the barrel makes money against the deck; below, it destroys value. The upper-left envelope of the bubbles is the procurement Pareto frontier — that's the buy list.",
  },
  {
    selector: '[data-voice-tour="feedstock-intelligence-distillation-curves"]',
    title: 'Distillation TBP curves',
    narration:
      "Each curve is a true-boiling-point distribution for one crude — cumulative volume distilled as you walk up in temperature. Steep sections are fat cuts. The dashed verticals mark naphtha, kero/jet, diesel, and AGO cut points so you can read off direct cut yields. A curve that climbs fast through naphtha-diesel is a light easy crude; one that loiters until the AGO line is bottoms-heavy.",
  },
  {
    selector: '[data-voice-tour="feedstock-intelligence-source-heatmap"]',
    title: 'Source heatmap',
    narration:
      "Rows are origin basins and columns are months, with cell brightness scaling with inbound volume. The colour scale is diverging around the basket mean, so warm cells lead and cool cells lag. A wide warm row means a basin is dominating the slate; a sudden cold cell flags an interrupted lane. Read down a column for the regional split, across a row for the basin's trajectory.",
  },
  {
    selector: '[data-voice-tour="feedstock-intelligence-spread-monitor"]',
    title: 'Spread monitor',
    narration:
      "Each tile is one crude differential — the price gap between two grades. Feedstock economics live in the spread, not the absolute, so this is the procurement desk's primary watch. The tile shows a sparkline, the current value, the sixty-day mean, and the deviation. Tiles turn green when the spread breaks above its trailing band — favourable for the refiner — and red when it collapses.",
  },
  {
    selector: '[data-voice-tour="feedstock-intelligence-optionality-tree"]',
    title: 'Optionality tree',
    narration:
      "The tree walks every barrel from origin crude through carrier, terminal, and refinery. Line weight scales with barrels per day; line colour is amber for uplift-positive lanes and grey for marginal ones. The mid-line label is the realized dollar-per-barrel uplift on that hop. A few thick amber spines mean concentrated value that is fragile; many thinner spines mean a diversified, robust book.",
  },
];

// ============================================================================
// TOP-LEVEL COMPONENT
// ============================================================================

export function FeedstockIntelligence() {
  const { key, seedFor } = useQuarter();
  const assays = useMemo(() => buildAssays(seedFor(11)), [seedFor]);
  const kpis = useMemo(() => buildKpis(assays, seedFor(23)), [assays, seedFor]);
  const heatmap = useMemo(() => buildHeatmap(seedFor(41)), [seedFor]);
  const spreads = useMemo(() => buildSpreads(seedFor(97)), [seedFor]);
  const optionality = useMemo(() => buildOptionality(seedFor(113)), [seedFor]);

  return (
    <PageScaffold
      title="Feedstock Intelligence"
      subtitle="Crude / feed evaluation, assay-driven economics, and supply optionality."
      headerActions={<VoiceTourButton steps={FEEDSTOCK_INTELLIGENCE_TOUR_STEPS} />}
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="space-y-4"
        >
          <section
            data-voice-tour="feedstock-intelligence-kpi-strip"
            className="panel p-4"
          >
            <SectionHeader
              title="Feedstock KPIs"
              subtitle="Headline crude-basket metrics — cost, composition, uplift."
              vizId="feedstock-intelligence:kpi-strip"
            />
            <KpiStrip kpis={kpis} />
          </section>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div data-voice-tour="feedstock-intelligence-assay-radar">
              <AssayRadar assays={assays} />
            </div>
            <div data-voice-tour="feedstock-intelligence-basket-scatter">
              <BasketScatter assays={assays} />
            </div>
          </div>
          <div data-voice-tour="feedstock-intelligence-distillation-curves">
            <DistillationCurves assays={assays} />
          </div>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <div data-voice-tour="feedstock-intelligence-source-heatmap">
              <SourceHeatmap cells={heatmap} />
            </div>
            <div data-voice-tour="feedstock-intelligence-spread-monitor">
              <SpreadMonitor spreads={spreads} />
            </div>
          </div>
          <div data-voice-tour="feedstock-intelligence-optionality-tree">
            <OptionalityTree graph={optionality} />
          </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ============================================================================
// 1. KPI STRIP
// ============================================================================

function KpiStrip({ kpis }: { kpis: KpiTile[] }) {
  const icons = [Droplets, Compass, Beaker, BarChart3, BarChart3, Compass];
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k, idx) => {
        const Icon = icons[idx % icons.length];
        const tone =
          k.status === 'ok' ? 'text-ok'
          : k.status === 'warn' ? 'text-warn'
          : k.status === 'danger' ? 'text-danger'
          : 'text-slate-300';
        return (
          <div key={k.key} className="panel panel-hover p-3">
            <div className="flex items-start justify-between">
              <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{k.label}</div>
              <Icon className={`h-3.5 w-3.5 ${tone}`} />
            </div>
            <div className="mt-1.5 flex items-baseline gap-1">
              <div className="font-mono text-2xl font-semibold text-white">{k.value}</div>
              {k.unit && <div className="text-[11px] text-slate-400">{k.unit}</div>}
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <Sparkline data={k.spark} stroke="#fbbf24" />
              {typeof k.delta === 'number' && (
                <span className={`font-mono text-[11px] ${k.delta >= 0 ? 'text-ok' : 'text-danger'}`}>
                  {k.delta >= 0 ? '+' : ''}{k.delta.toFixed(2)}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Sparkline({ data, stroke }: { data: number[]; stroke: string }) {
  if (!data.length) return null;
  const W = 110;
  const H = 24;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = Math.max(1e-6, max - min);
  const path = data
    .map((v, i) => {
      const x = (i / Math.max(1, data.length - 1)) * W;
      const y = H - ((v - min) / span) * H;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="opacity-90">
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" />
    </svg>
  );
}

// ============================================================================
// 2. CRUDE ASSAY RADAR
// ============================================================================

function AssayRadar({ assays }: { assays: CrudeAssay[] }) {
  // pre-select 4 representative crudes
  const defaultSel = ['WCS', 'Bakken', 'WTI', 'Maya'];
  const [selected, setSelected] = useState<Set<string>>(() => new Set(defaultSel));

  const toggle = (k: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  const W = 420;
  const H = 360;
  const cx = W / 2;
  const cy = H / 2 + 6;
  const radius = 130;
  const N = RADAR_AXES.length;

  const axisPoint = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i / N) * Math.PI * 2;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  };

  const rings = [0.25, 0.5, 0.75, 1];

  const polygon = (vals: number[]) =>
    vals
      .map((v, i) => {
        const p = axisPoint(i, v * radius);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="panel p-4">
      <SectionHeader
        title="Crude assay radar"
        subtitle="Side-by-side quality fingerprint across 8 dimensions."
        accent
        vizId="feedstock-intelligence:assay-radar"
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_180px]">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} className="select-none">
          {/* rings */}
          {rings.map((r) => (
            <polygon
              key={r}
              points={Array.from({ length: N }, (_, i) => {
                const p = axisPoint(i, r * radius);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              }).join(' ')}
              fill="none"
              stroke="#1a2542"
              strokeWidth="1"
            />
          ))}
          {/* axes */}
          {RADAR_AXES.map((ax, i) => {
            const tip = axisPoint(i, radius);
            const lab = axisPoint(i, radius + 18);
            return (
              <g key={ax.key}>
                <line x1={cx} y1={cy} x2={tip.x} y2={tip.y} stroke="#1a2542" strokeWidth="1" />
                <text
                  x={lab.x}
                  y={lab.y}
                  fontSize="10"
                  fill="#94a3b8"
                  textAnchor="middle"
                  dominantBaseline="middle"
                >
                  {ax.label}
                </text>
              </g>
            );
          })}
          {/* selected polygons */}
          {assays
            .filter((a) => selected.has(a.key))
            .map((a) => {
              const vals = radarValues(a);
              return (
                <g key={a.key}>
                  <polygon
                    points={polygon(vals)}
                    fill={a.color}
                    fillOpacity="0.10"
                    stroke={a.color}
                    strokeWidth="1.6"
                    strokeOpacity="0.9"
                  />
                  {vals.map((v, i) => {
                    const p = axisPoint(i, v * radius);
                    return <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={a.color} />;
                  })}
                </g>
              );
            })}
        </svg>
        <div className="flex flex-col gap-1.5">
          {assays.map((a) => {
            const on = selected.has(a.key);
            return (
              <button
                key={a.key}
                onClick={() => toggle(a.key)}
                className={`flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-left text-xs transition-colors ${
                  on
                    ? 'border-amber-400/40 bg-amber-400/5 text-white'
                    : 'border-ink-700 bg-ink-900/40 text-slate-400 hover:border-ink-600 hover:text-slate-200'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: a.color, opacity: on ? 1 : 0.4 }}
                  />
                  <span className="font-medium">{a.key}</span>
                </span>
                <span className="font-mono text-[10px] text-slate-500">
                  {a.apiGravity.toFixed(0)}° · {a.sulfurWtPct.toFixed(1)}S
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 3. CRUDE BASKET SCATTER
// ============================================================================

function BasketScatter({ assays }: { assays: CrudeAssay[] }) {
  const W = 540;
  const H = 360;
  const padL = 50;
  const padR = 18;
  const padT = 18;
  const padB = 38;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const xMin = 70;
  const xMax = 90;
  const yMin = -3;
  const yMax = 6;

  const px = (x: number) => padL + ((x - xMin) / (xMax - xMin)) * innerW;
  const py = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin)) * innerH;

  const xTicks = [70, 75, 80, 85, 90];
  const yTicks = [-3, -1, 1, 3, 5];

  const volMin = Math.min(...assays.map((a) => a.availableKbbl));
  const volMax = Math.max(...assays.map((a) => a.availableKbbl));
  const radius = (vol: number) => {
    const t = (vol - volMin) / Math.max(1, volMax - volMin);
    return 6 + t * 18;
  };

  // distinct regions for legend
  const regions = Array.from(new Set(assays.map((a) => a.region)));

  return (
    <div className="panel p-4">
      <SectionHeader
        title="Crude basket: cost vs uplift"
        subtitle="Bubble area = available volume · color = origin region."
        vizId="feedstock-intelligence:basket-scatter"
      />
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.4)" />
        {/* gridlines */}
        {xTicks.map((t) => (
          <line key={`xt${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#1a2542" />
        ))}
        {yTicks.map((t) => (
          <line key={`yt${t}`} x1={padL} x2={padL + innerW} y1={py(t)} y2={py(t)} stroke="#1a2542" />
        ))}
        {/* zero line */}
        <line x1={padL} x2={padL + innerW} y1={py(0)} y2={py(0)} stroke="#33416d" strokeDasharray="3 3" />
        {/* axes labels */}
        {xTicks.map((t) => (
          <text key={`xl${t}`} x={px(t)} y={padT + innerH + 14} fontSize="10" fill="#64748b" textAnchor="middle">
            ${t}
          </text>
        ))}
        {yTicks.map((t) => (
          <text key={`yl${t}`} x={padL - 8} y={py(t) + 3} fontSize="10" fill="#64748b" textAnchor="end">
            {t > 0 ? `+${t}` : t}
          </text>
        ))}
        <text x={padL + innerW / 2} y={H - 6} fontSize="10" fill="#94a3b8" textAnchor="middle">
          Delivered cost ($/bbl)
        </text>
        <text
          x={14}
          y={padT + innerH / 2}
          fontSize="10"
          fill="#94a3b8"
          textAnchor="middle"
          transform={`rotate(-90 14 ${padT + innerH / 2})`}
        >
          Margin uplift ($/bbl)
        </text>
        {/* bubbles */}
        {assays.map((a) => {
          const cx = px(a.pricePerBbl);
          const cy = py(a.marginUpliftPerBbl);
          const r = radius(a.availableKbbl);
          const fill = REGION_COLOR[a.region];
          return (
            <g key={a.key}>
              <circle cx={cx} cy={cy} r={r} fill={fill} fillOpacity="0.18" stroke={fill} strokeWidth="1.4" />
              <text x={cx} y={cy + 3} fontSize="10" fill="#e2e8f0" textAnchor="middle" fontWeight="600">
                {a.key}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-slate-400">
        {regions.map((r) => (
          <span key={r} className="inline-flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: REGION_COLOR[r] }} />
            {r}
          </span>
        ))}
      </div>
    </div>
  );
}

// ============================================================================
// 4. DISTILLATION TBP CURVES
// ============================================================================

function DistillationCurves({ assays }: { assays: CrudeAssay[] }) {
  // top 6: prefer the listed order
  const top6 = assays.slice(0, 6);
  const [enabled, setEnabled] = useState<Set<string>>(() => new Set(top6.map((a) => a.key)));

  const W = 1080;
  const H = 280;
  const padL = 46;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const tMin = 60;
  const tMax = 1300;
  const px = (t: number) => padL + ((t - tMin) / (tMax - tMin)) * innerW;
  const py = (cum: number) => padT + (1 - cum) * innerH;

  const tTicks = [100, 300, 500, 700, 900, 1100, 1300];
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  // boiling-point cuts overlay
  const cuts: { name: string; tF: number }[] = [
    { name: 'Naphtha', tF: 350 },
    { name: 'Kero/Jet', tF: 530 },
    { name: 'Diesel', tF: 700 },
    { name: 'AGO', tF: 1050 },
  ];

  const toggle = (k: string) => {
    setEnabled((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  return (
    <div className="panel p-4">
      <SectionHeader
        title="Distillation TBP curves"
        subtitle="Cumulative boiling-point distribution · click chips to toggle crudes."
        vizId="feedstock-intelligence:distillation-curves"
      />
      <div className="mb-2 flex flex-wrap gap-2">
        {top6.map((a) => {
          const on = enabled.has(a.key);
          return (
            <button
              key={a.key}
              onClick={() => toggle(a.key)}
              className={`inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-[11px] transition-colors ${
                on
                  ? 'border-ink-600 bg-ink-800/60 text-white'
                  : 'border-ink-700 bg-ink-900/40 text-slate-500 hover:text-slate-300'
              }`}
            >
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: a.color, opacity: on ? 1 : 0.35 }}
              />
              {a.label}
            </button>
          );
        })}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} preserveAspectRatio="none">
        <rect x={padL} y={padT} width={innerW} height={innerH} fill="rgba(7,11,20,0.4)" />
        {/* grid */}
        {tTicks.map((t) => (
          <line key={`gx${t}`} x1={px(t)} x2={px(t)} y1={padT} y2={padT + innerH} stroke="#1a2542" />
        ))}
        {yTicks.map((y) => (
          <line key={`gy${y}`} x1={padL} x2={padL + innerW} y1={py(y)} y2={py(y)} stroke="#1a2542" />
        ))}
        {/* cut bands */}
        {cuts.map((c) => (
          <g key={c.name}>
            <line
              x1={px(c.tF)}
              x2={px(c.tF)}
              y1={padT}
              y2={padT + innerH}
              stroke="#243155"
              strokeDasharray="3 4"
            />
            <text x={px(c.tF) + 4} y={padT + 12} fontSize="9" fill="#64748b">
              {c.name}
            </text>
          </g>
        ))}
        {/* curves */}
        {top6.filter((a) => enabled.has(a.key)).map((a) => {
          const pts = buildTbpCurve(a, 32);
          const path = pts
            .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(p.tF).toFixed(1)} ${py(p.cum).toFixed(1)}`)
            .join(' ');
          return (
            <g key={a.key}>
              <path d={path} fill="none" stroke={a.color} strokeWidth="1.8" strokeOpacity="0.9" />
            </g>
          );
        })}
        {/* axes */}
        {tTicks.map((t) => (
          <text key={`xl${t}`} x={px(t)} y={padT + innerH + 14} fontSize="10" fill="#64748b" textAnchor="middle">
            {t}°F
          </text>
        ))}
        {yTicks.map((y) => (
          <text key={`yl${y}`} x={padL - 6} y={py(y) + 3} fontSize="10" fill="#64748b" textAnchor="end">
            {(y * 100).toFixed(0)}%
          </text>
        ))}
      </svg>
    </div>
  );
}

// ============================================================================
// 5. SOURCE HEATMAP
// ============================================================================

function SourceHeatmap({ cells }: { cells: { rowIdx: number; colIdx: number; bpd: number }[] }) {
  const max = Math.max(...cells.map((c) => c.bpd));
  const min = Math.min(...cells.map((c) => c.bpd));

  const cellH = 36;
  const cellW = 56;
  const padL = 110;
  const padT = 28;
  const W = padL + HEATMAP_MONTHS.length * cellW + 8;
  const H = padT + HEATMAP_ROWS.length * cellH + 18;

  const color = (bpd: number) => {
    const t = (bpd - min) / Math.max(1, max - min);
    // amber->dark gradient
    const r = Math.round(11 + t * (251 - 11));
    const g = Math.round(18 + t * (191 - 18));
    const b = Math.round(32 + t * (36 - 32));
    return `rgb(${r}, ${g}, ${b})`;
  };

  return (
    <div className="panel p-4">
      <SectionHeader
        title="Source heatmap"
        subtitle="Monthly inbound volume (kbpd) by origin basin."
        accent
        vizId="feedstock-intelligence:source-heatmap"
      />
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="text-[10px]">
          {/* column headers */}
          {HEATMAP_MONTHS.map((m, i) => (
            <text
              key={m}
              x={padL + i * cellW + cellW / 2}
              y={padT - 8}
              fontSize="10"
              fill="#94a3b8"
              textAnchor="middle"
            >
              {m}
            </text>
          ))}
          {/* row headers */}
          {HEATMAP_ROWS.map((r, i) => (
            <text
              key={r}
              x={padL - 8}
              y={padT + i * cellH + cellH / 2 + 3}
              fontSize="11"
              fill="#cbd5e1"
              textAnchor="end"
            >
              {r}
            </text>
          ))}
          {/* cells */}
          {cells.map((c) => {
            const x = padL + c.colIdx * cellW + 2;
            const y = padT + c.rowIdx * cellH + 2;
            return (
              <g key={`${c.rowIdx}-${c.colIdx}`}>
                <rect
                  x={x}
                  y={y}
                  width={cellW - 4}
                  height={cellH - 4}
                  rx={3}
                  fill={color(c.bpd)}
                  stroke="#0b1220"
                  strokeWidth="1"
                />
                <text
                  x={x + (cellW - 4) / 2}
                  y={y + (cellH - 4) / 2 + 3}
                  fontSize="10"
                  fill="#0b1220"
                  fontWeight="600"
                  textAnchor="middle"
                >
                  {c.bpd}
                </text>
              </g>
            );
          })}
          {/* legend */}
          <g transform={`translate(${padL}, ${H - 12})`}>
            <text x="0" y="4" fontSize="9" fill="#64748b">low</text>
            {Array.from({ length: 20 }).map((_, i) => {
              const t = i / 19;
              const v = min + t * (max - min);
              return (
                <rect
                  key={i}
                  x={32 + i * 6}
                  y="-2"
                  width={6}
                  height={8}
                  fill={color(v)}
                />
              );
            })}
            <text x={160} y="4" fontSize="9" fill="#64748b">high</text>
          </g>
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// 6. SPREAD MONITOR
// ============================================================================

function SpreadMonitor({ spreads }: { spreads: SpreadSeries[] }) {
  return (
    <div className="panel p-4">
      <SectionHeader
        title="Spread monitor"
        subtitle="Key crude differentials · 60-day mean tile shows current vs average."
        vizId="feedstock-intelligence:spread-monitor"
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {spreads.map((s) => (
          <SpreadTile key={s.pair} spread={s} />
        ))}
      </div>
    </div>
  );
}

function SpreadTile({ spread }: { spread: SpreadSeries }) {
  const W = 200;
  const H = 56;
  const min = Math.min(...spread.series);
  const max = Math.max(...spread.series);
  const span = Math.max(1e-6, max - min);
  const px = (i: number) => (i / Math.max(1, spread.series.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / span) * H;

  const path = spread.series
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`)
    .join(' ');
  const areaPath = `${path} L${W} ${H} L0 ${H} Z`;

  const meanY = py(spread.mean60);
  const last = spread.series[spread.series.length - 1];
  const lastY = py(last);

  const diff = last - spread.mean60;
  const diffTone = diff >= 0 ? 'text-ok' : 'text-danger';

  const stroke = '#fbbf24'; // amber-400

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-900/60 p-3">
      <div className="flex items-baseline justify-between">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">{spread.pair}</div>
        <div className={`font-mono text-[11px] ${diffTone}`}>
          {diff >= 0 ? '+' : ''}{diff.toFixed(2)}
        </div>
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div>
          <div className="font-mono text-xl text-white">
            {last >= 0 ? '+' : ''}{last.toFixed(2)}
          </div>
          <div className="font-mono text-[10px] text-slate-500">
            μ60 {spread.mean60 >= 0 ? '+' : ''}{spread.mean60.toFixed(2)}
          </div>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} preserveAspectRatio="none">
          <defs>
            <linearGradient id={`sp-${spread.pair}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={stroke} stopOpacity="0.32" />
              <stop offset="100%" stopColor={stroke} stopOpacity="0" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="rgba(7,11,20,0.5)" />
          <line x1={0} x2={W} y1={meanY} y2={meanY} stroke="#33416d" strokeDasharray="3 3" />
          <path d={areaPath} fill={`url(#sp-${spread.pair})`} />
          <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" />
          <circle cx={W} cy={lastY} r="2.5" fill={stroke} />
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// 7. OPTIONALITY TREE
// ============================================================================

function OptionalityTree({ graph }: { graph: OptionalityGraph }) {
  const W = 1100;
  const H = 420;

  const colXs = [80, 380, 700, 1010];

  const byId = new Map<string, OptionalityNode>();
  graph.nodes.forEach((n) => byId.set(n.id, n));

  const maxBpd = Math.max(...graph.links.map((l) => l.bpd));
  const strokeWidth = (bpd: number) => 1.2 + (bpd / maxBpd) * 4.5;

  return (
    <div className="panel p-4">
      <SectionHeader
        title="Optionality tree"
        subtitle="Crude → carrier → terminal → refinery · line weight = bpd · labels show realized $/bbl uplift."
        accent
        vizId="feedstock-intelligence:optionality-tree"
      />
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H}>
          {/* column labels */}
          {['Crude', 'Carrier', 'Terminal', 'Refinery'].map((l, i) => (
            <text key={l} x={colXs[i]} y={14} fontSize="10" fill="#64748b" textAnchor="middle">
              {l}
            </text>
          ))}
          {/* links */}
          {graph.links.map((l, i) => {
            const a = byId.get(l.from);
            const b = byId.get(l.to);
            if (!a || !b) return null;
            const x1 = colXs[a.col] + 60;
            const x2 = colXs[b.col] - 60;
            const y1 = a.y;
            const y2 = b.y;
            const mx = (x1 + x2) / 2;
            const d = `M${x1} ${y1} C${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`;
            const upliftPositive = l.uplift >= 0;
            const stroke = upliftPositive ? '#fbbf24' : '#64748b';
            const opacity = 0.45 + (l.bpd / maxBpd) * 0.45;
            return (
              <g key={i}>
                <path
                  d={d}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={opacity}
                  strokeWidth={strokeWidth(l.bpd)}
                />
                <text
                  x={mx}
                  y={(y1 + y2) / 2 - 4}
                  fontSize="9"
                  fill={upliftPositive ? '#fcd34d' : '#94a3b8'}
                  textAnchor="middle"
                  opacity={opacity + 0.3}
                >
                  {l.uplift >= 0 ? '+' : ''}{l.uplift.toFixed(2)}
                </text>
              </g>
            );
          })}
          {/* nodes */}
          {graph.nodes.map((n) => {
            const x = colXs[n.col];
            const y = n.y;
            const w = 120;
            const h = 38;
            const isTerminal = n.col >= 2;
            return (
              <g key={n.id} transform={`translate(${x - w / 2}, ${y - h / 2})`}>
                <rect
                  x="0"
                  y="0"
                  width={w}
                  height={h}
                  rx="6"
                  fill="rgba(11, 18, 32, 0.95)"
                  stroke={isTerminal && typeof n.uplift === 'number' && n.uplift > 0 ? '#fbbf24' : '#243155'}
                  strokeWidth="1.2"
                />
                <text x={w / 2} y={15} fontSize="11" fill="#e2e8f0" textAnchor="middle" fontWeight="600">
                  {n.label}
                </text>
                <text x={w / 2} y={28} fontSize="9" fill="#64748b" textAnchor="middle">
                  {n.sub}
                </text>
                {typeof n.uplift === 'number' && (
                  <text
                    x={w / 2}
                    y={h + 12}
                    fontSize="10"
                    fill={n.uplift >= 0 ? '#fcd34d' : '#94a3b8'}
                    textAnchor="middle"
                    fontWeight="600"
                  >
                    {n.uplift >= 0 ? '+' : ''}{n.uplift.toFixed(2)} $/bbl
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// SHARED
// ============================================================================

function SectionHeader({
  title,
  subtitle,
  accent,
  vizId,
  right,
}: {
  title: string;
  subtitle?: string;
  accent?: boolean;
  vizId: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-2">
      <div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2 w-2 rounded-full ${accent ? 'bg-amber-400' : 'bg-accent-400'}`}
          />
          <h2 className="text-sm font-semibold tracking-wide text-white">{title}</h2>
        </div>
        {subtitle && <div className="mt-0.5 text-[11px] text-slate-500">{subtitle}</div>}
      </div>
      <div className="flex items-center gap-2">
        {right && <div className="text-[11px] text-slate-400">{right}</div>}
        <ExplainButton vizId={vizId} />
        <DataSourceIcon vizId={vizId} />
        <FormulaIcon vizId={vizId} />
      </div>
    </div>
  );
}
