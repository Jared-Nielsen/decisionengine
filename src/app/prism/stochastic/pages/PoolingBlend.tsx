import { useMemo, useState } from 'react';
import {
  Activity,
  Beaker,
  CheckCircle2,
  FlaskConical,
  Network,
  TrendingDown,
  TrendingUp,
  XCircle,
} from 'lucide-react';
import { PageScaffold } from '../../PageScaffold';
import { VoiceTourButton, type VoiceTourStep } from '../../voice-tour';
import { StochasticPanel as Panel } from '../StochasticPanel';
import { StochasticRoiBanner } from '../StochasticRoiBanner';
import {
  buildIterations,
  buildRecipes,
  buildScorecard,
  edgeQualities,
  formatBbl,
  kpis,
  poolComposition,
  pools,
  poolToProduct,
  PRODUCT_COLORS,
  POOL_COLORS,
  products,
  sources,
  sourceToPool,
  SOURCE_COLORS,
  type IterationPoint,
  type KpiPoint,
  type PoolId,
  type ProductId,
  type SourceId,
  type SpecCellResult,
  type SpecKey,
} from './PoolingBlend.data';

// =============================================================================
// Voice tour steps
// =============================================================================
const POOLING_BLEND_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="pooling-blend-kpi-strip"]',
    title: 'Pooling KPI strip',
    narration:
      "Eight tiles summarise the converged pooling solve. The headline metrics are blending profit, total throughput, and quality give-away — barrels of premium quality wasted on products that did not need them. Each tile carries a sparkline tracking the value across recursion passes, and tone shifts to amber or red as a metric drifts off target. Use this strip as the executive view before drilling into the network and recipes below.",
  },
  {
    selector: '[data-voice-tour="pooling-blend-flow-network"]',
    title: 'Source · Pool · Product network',
    narration:
      "A Sankey of the whole blending system: six sources on the left, three quality pools in the middle, and four finished products on the right. Box height is proportional to barrels per day and edge thickness scales with flow on each arc. Hovering a node isolates everything that touches it, and hovering an edge shows the flow rate plus the source-quality contribution into the receiving pool. Use it to spot crowded pools and trace where any single source ends up.",
  },
  {
    selector: '[data-voice-tour="pooling-blend-quality-propagation"]',
    title: 'Quality propagation',
    narration:
      "One card per pool shows the source mix going in and how close the resulting blend sits to the most demanding downstream spec. The thin stacked bar at the top is the inflow composition by source. Below, four headroom bars cover octane, RVP, sulfur, and benzene, with an amber tick marking the hardest target across the products this pool feeds. Green fill means comfortable headroom, amber means tight, red means already off-spec.",
  },
  {
    selector: '[data-voice-tour="pooling-blend-recipe-stack"]',
    title: 'Recipe stack',
    narration:
      "Each product gets a horizontal bar that adds up to one hundred percent of its converged recipe, segmented by source component. The width of each coloured slice is the volume share contributed by that source. Daily product volume in barrels per day appears to the right of each bar so you can see scale alongside composition. Slice labels appear when a share is large enough to read; smaller contributions are still in the tooltip.",
  },
  {
    selector: '[data-voice-tour="pooling-blend-recursion-convergence"]',
    title: 'Recursion convergence',
    narration:
      "This chart traces the estimated octane of each pool — premium, mid, and regular — across successive LP passes. Dashed coloured lines mark the converged target each series should approach, and the green tinted band on the right edge is the tolerance window inside which the recursion stops. You should see lines wobble early then flatten into the band once pool qualities stop drifting. The summary tiles below show how far each series travelled from its first guess to its final value.",
  },
  {
    selector: '[data-voice-tour="pooling-blend-bilinear-residual"]',
    title: 'Bilinear residual',
    narration:
      "The diagnostic that tells you whether the recursive LP is actually converging. The amber line is the maximum bilinear constraint violation at each iteration, plotted on a log-ten scale so multi-decade decay is visible. The dashed green line is the convergence tolerance — the residual must drop below it for the solve to be accepted. A clean run cascades several decades down; a stalled run flattens above the line and is the signal to switch to a McCormick-relaxed formulation.",
  },
  {
    selector: '[data-voice-tour="pooling-blend-spec-compliance"]',
    title: 'Spec compliance scorecard',
    narration:
      "A grid where every row is a product and every column is a regulated quality — octane, RVP, sulfur, benzene, T50, T90. Each cell shows the achieved value and the headroom to its limit underneath. Green cells are comfortably inside spec, amber means tight, red means failing and forces the LP back into recursion. The pill counts top-right give the running pass and fail tally for a quick go or no-go check before signing off the recipe.",
  },
];

export function PoolingBlend() {
  return (
    <PageScaffold
      title="Pooling Problem — Recursive Blending"
      subtitle="Source-pool-product pooling solved with recursion on quality."
      headerActions={<VoiceTourButton steps={POOLING_BLEND_TOUR_STEPS} />}
    >
      <div className="mb-4">
        <StochasticRoiBanner />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div data-voice-tour="pooling-blend-kpi-strip" className="lg:col-span-12">
          <KpiStrip />
        </div>
        <div data-voice-tour="pooling-blend-flow-network" className="lg:col-span-12">
          <PoolingNetwork />
        </div>
        <div data-voice-tour="pooling-blend-quality-propagation" className="lg:col-span-7">
          <QualityPropagation />
        </div>
        <div data-voice-tour="pooling-blend-recipe-stack" className="lg:col-span-5">
          <RecipeStack />
        </div>
        <div data-voice-tour="pooling-blend-recursion-convergence" className="lg:col-span-7">
          <RecursionConvergence />
        </div>
        <div data-voice-tour="pooling-blend-bilinear-residual" className="lg:col-span-5">
          <BilinearResidual />
        </div>
        <div data-voice-tour="pooling-blend-spec-compliance" className="lg:col-span-12">
          <ComplianceScorecard />
        </div>
      </div>
    </PageScaffold>
  );
}

// ============================================================
// Section 1 — KPI strip
// ============================================================

function KpiStrip() {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
      {kpis.map((k) => (
        <KpiCard key={k.label} kpi={k} />
      ))}
    </div>
  );
}

function KpiCard({ kpi }: { kpi: KpiPoint }) {
  const toneText =
    kpi.tone === 'ok'
      ? 'text-ok'
      : kpi.tone === 'warn'
        ? 'text-warn'
        : kpi.tone === 'danger'
          ? 'text-danger'
          : 'text-amber-300';
  const toneStroke =
    kpi.tone === 'ok'
      ? '#10b981'
      : kpi.tone === 'warn'
        ? '#f59e0b'
        : kpi.tone === 'danger'
          ? '#ef4444'
          : '#fbbf24';
  const W = 120;
  const H = 30;
  const min = Math.min(...kpi.trend);
  const max = Math.max(...kpi.trend);
  const path = kpi.trend
    .map((v, i) => {
      const x = (i / Math.max(1, kpi.trend.length - 1)) * W;
      const y = H - ((v - min) / Math.max(1e-6, max - min)) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const TrendIcon = kpi.delta < 0 ? TrendingDown : TrendingUp;
  const showDelta = Math.abs(kpi.delta) > 0.05;

  return (
    <div
      className="rounded-xl border border-ink-700 bg-ink-900/60 p-3 transition hover:border-ink-600"
      title={kpi.hint}
    >
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{kpi.label}</div>
      <div className="mt-1 flex items-end justify-between gap-1">
        <div className={`font-mono text-2xl leading-none ${toneText}`}>{kpi.value}</div>
        {showDelta && (
          <div className={`flex items-center gap-0.5 text-[10px] ${toneText}`}>
            <TrendIcon className="h-3 w-3" />
            {Math.abs(kpi.delta).toFixed(1)}%
          </div>
        )}
      </div>
      <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">{kpi.unit}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-1 h-7 w-full">
        <path d={path} fill="none" stroke={toneStroke} strokeWidth={1.4} strokeLinecap="round" />
      </svg>
    </div>
  );
}

// ============================================================
// Section 2 — Source → Pool → Product network
// ============================================================

interface NetworkNode {
  kind: 'source' | 'pool' | 'product';
  id: string;
  label: string;
  short: string;
  cx: number;
  cy: number;
  height: number;
  flow: number;
  meta?: string[];
}

interface NetworkEdge {
  id: string;
  from: string;
  to: string;
  flow: number;
  kind: 'sp' | 'pp';
}

function PoolingNetwork() {
  const [hovered, setHovered] = useState<NetworkEdge | null>(null);
  const [hoverNode, setHoverNode] = useState<string | null>(null);

  const layout = useMemo(() => {
    const W = 1100;
    const H = 460;
    const colX = { source: 110, pool: W / 2, product: W - 110 };

    // Sources column
    const sourceTotal = sources.reduce(
      (a, s) => a + sourceToPool.filter((f) => f.source === s.id).reduce((aa, b) => aa + b.flow, 0),
      0,
    );
    const sourcePadY = 40;
    const sourceUsableH = H - sourcePadY * 2;
    const minBoxH = 36;

    // Compute box heights proportional to flow.
    const sourceFlows = sources.map((s) =>
      sourceToPool.filter((f) => f.source === s.id).reduce((aa, b) => aa + b.flow, 0),
    );
    const totalUsable = sourceUsableH - sources.length * 8; // gaps
    const sourceHeights = sourceFlows.map((f) =>
      Math.max(minBoxH, (f / sourceTotal) * totalUsable),
    );
    let cursor = sourcePadY;
    const sourceNodes: NetworkNode[] = sources.map((s, i) => {
      const h = sourceHeights[i];
      const cy = cursor + h / 2;
      cursor += h + 8;
      return {
        kind: 'source',
        id: s.id,
        label: s.name,
        short: s.short,
        cx: colX.source,
        cy,
        height: h,
        flow: sourceFlows[i],
        meta: [
          `Oct ${s.octane.toFixed(1)}`,
          `RVP ${s.rvp.toFixed(1)}`,
          `S ${s.sulfur}p`,
          `Bz ${s.benzene.toFixed(2)}`,
        ],
      };
    });

    // Pool column
    const poolFlows = pools.map((p) => p.totalFlow);
    const poolTotal = poolFlows.reduce((a, b) => a + b, 0);
    const poolUsable = H - sourcePadY * 2 - (pools.length - 1) * 24;
    const poolHeights = poolFlows.map((f) => Math.max(60, (f / poolTotal) * poolUsable));
    let pcursor = sourcePadY;
    const poolNodes: NetworkNode[] = pools.map((p, i) => {
      const h = poolHeights[i];
      const cy = pcursor + h / 2;
      pcursor += h + 24;
      return {
        kind: 'pool',
        id: p.id,
        label: p.name,
        short: p.short,
        cx: colX.pool,
        cy,
        height: h,
        flow: p.totalFlow,
        meta: [
          `Oct ${p.octane.toFixed(2)}`,
          `RVP ${p.rvp.toFixed(2)}`,
          `S ${p.sulfur.toFixed(1)}p`,
          `Bz ${p.benzene.toFixed(2)}`,
        ],
      };
    });

    // Product column
    const productFlows = products.map((p) => p.flow);
    const productTotal = productFlows.reduce((a, b) => a + b, 0);
    const productUsable = H - sourcePadY * 2 - (products.length - 1) * 14;
    const productHeights = productFlows.map((f) =>
      Math.max(50, (f / productTotal) * productUsable),
    );
    let prcursor = sourcePadY;
    const productNodes: NetworkNode[] = products.map((p, i) => {
      const h = productHeights[i];
      const cy = prcursor + h / 2;
      prcursor += h + 14;
      return {
        kind: 'product',
        id: p.id,
        label: p.name,
        short: p.short,
        cx: colX.product,
        cy,
        height: h,
        flow: p.flow,
        meta: [
          `Oct ${p.octane.toFixed(2)} / ≥ ${p.octaneMin}`,
          `RVP ${p.rvp.toFixed(2)} / ≤ ${p.rvpMax}`,
          `S ${p.sulfur.toFixed(1)}p / ≤ ${p.sulfurMax}`,
        ],
      };
    });

    const nodes = [...sourceNodes, ...poolNodes, ...productNodes];
    const nodeMap = new Map(nodes.map((n) => [`${n.kind}:${n.id}`, n]));

    const edges: NetworkEdge[] = [];
    sourceToPool.forEach((f) => {
      edges.push({ id: `${f.source}->${f.pool}`, from: `source:${f.source}`, to: `pool:${f.pool}`, flow: f.flow, kind: 'sp' });
    });
    poolToProduct.forEach((f) => {
      edges.push({ id: `${f.pool}->${f.product}`, from: `pool:${f.pool}`, to: `product:${f.product}`, flow: f.flow, kind: 'pp' });
    });

    return { W, H, nodes, nodeMap, edges };
  }, []);

  const maxFlow = Math.max(...layout.edges.map((e) => e.flow));

  const isHighlighted = (e: NetworkEdge) => {
    if (hovered) return e.id === hovered.id;
    if (!hoverNode) return false;
    return e.from === hoverNode || e.to === hoverNode;
  };

  return (
    <Panel
      vizId="pooling-blend:flow-network"
      title="Source · Pool · Product Network"
      subtitle="6 sources → 3 quality pools → 4 products"
      icon={<Network className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-400">
          <Legend swatch="#fbbf24" label="source" />
          <Legend swatch="#fb923c" label="pool" />
          <Legend swatch="#a3e635" label="product" />
          <span className="text-slate-500">edge thickness ∝ bbl/d</span>
        </div>
      }
    >
      <div className="relative overflow-hidden rounded border border-ink-700 bg-ink-950">
        <svg viewBox={`0 0 ${layout.W} ${layout.H}`} className="w-full" preserveAspectRatio="xMidYMid meet">
          {/* Column captions */}
          <text x={110} y={18} fontSize={10} fill="#64748b" textAnchor="middle">
            SOURCES
          </text>
          <text x={layout.W / 2} y={18} fontSize={10} fill="#64748b" textAnchor="middle">
            QUALITY POOLS
          </text>
          <text x={layout.W - 110} y={18} fontSize={10} fill="#64748b" textAnchor="middle">
            PRODUCTS
          </text>

          {/* Edges (drawn first so nodes overlay them) */}
          {layout.edges.map((e) => {
            const from = layout.nodeMap.get(e.from);
            const to = layout.nodeMap.get(e.to);
            if (!from || !to) return null;
            const x1 = from.cx + 60;
            const x2 = to.cx - 60;
            const y1 = from.cy;
            const y2 = to.cy;
            const cx1 = x1 + (x2 - x1) * 0.5;
            const cx2 = x1 + (x2 - x1) * 0.5;
            const path = `M${x1} ${y1} C${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`;
            const sw = 1.2 + (e.flow / maxFlow) * 13;
            const baseColor = e.kind === 'sp' ? SOURCE_COLORS[e.from.split(':')[1] as SourceId] : POOL_COLORS[e.from.split(':')[1] as PoolId].ring;
            const high = isHighlighted(e);
            const dim = (hovered || hoverNode) && !high;
            return (
              <path
                key={e.id}
                d={path}
                fill="none"
                stroke={baseColor}
                strokeOpacity={dim ? 0.08 : high ? 0.85 : 0.32}
                strokeWidth={sw}
                strokeLinecap="round"
                onMouseEnter={() => setHovered(e)}
                onMouseLeave={() => setHovered(null)}
                style={{ cursor: 'pointer', transition: 'stroke-opacity 120ms' }}
              />
            );
          })}

          {/* Nodes */}
          {layout.nodes.map((n) => {
            const w = 120;
            const x = n.cx - w / 2;
            const y = n.cy - n.height / 2;
            const fill =
              n.kind === 'source'
                ? SOURCE_COLORS[n.id as SourceId]
                : n.kind === 'pool'
                  ? POOL_COLORS[n.id as PoolId].ring
                  : PRODUCT_COLORS[n.id as ProductId];
            const dim = hoverNode && hoverNode !== `${n.kind}:${n.id}`;
            return (
              <g
                key={`${n.kind}-${n.id}`}
                onMouseEnter={() => setHoverNode(`${n.kind}:${n.id}`)}
                onMouseLeave={() => setHoverNode(null)}
                style={{ cursor: 'pointer', opacity: dim ? 0.45 : 1, transition: 'opacity 120ms' }}
              >
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={n.height}
                  rx={6}
                  fill="#0b1224"
                  stroke={fill}
                  strokeWidth={1.6}
                />
                <rect x={x} y={y} width={5} height={n.height} rx={2} fill={fill} />
                <text
                  x={n.cx}
                  y={n.cy - 6}
                  fontSize={11}
                  fill="#e2e8f0"
                  textAnchor="middle"
                  fontWeight={600}
                >
                  {n.short}
                </text>
                <text x={n.cx} y={n.cy + 7} fontSize={9} fill="#94a3b8" textAnchor="middle">
                  {formatBbl(n.flow)} bbl/d
                </text>
                {n.height > 60 && n.meta && (
                  <text x={n.cx} y={n.cy + 22} fontSize={8} fill="#64748b" textAnchor="middle">
                    {n.meta[0]}
                  </text>
                )}
                {n.height > 78 && n.meta && n.meta[1] && (
                  <text x={n.cx} y={n.cy + 32} fontSize={8} fill="#64748b" textAnchor="middle">
                    {n.meta[1]}
                  </text>
                )}
              </g>
            );
          })}

          {/* Hover label for edges */}
          {hovered && (() => {
            const from = layout.nodeMap.get(hovered.from);
            const to = layout.nodeMap.get(hovered.to);
            if (!from || !to) return null;
            const mx = (from.cx + to.cx) / 2;
            const my = (from.cy + to.cy) / 2;
            const eq = hovered.kind === 'sp'
              ? edgeQualities(hovered.from.split(':')[1] as SourceId, hovered.to.split(':')[1] as PoolId)
              : null;
            return (
              <g pointerEvents="none">
                <rect x={mx - 78} y={my - 28} width={156} height={56} rx={4} fill="#0b1224" stroke="#475569" strokeWidth={1} />
                <text x={mx} y={my - 14} fontSize={10} fill="#fbbf24" textAnchor="middle" fontWeight={600}>
                  {formatBbl(hovered.flow)} bbl/d
                </text>
                {eq && (
                  <>
                    <text x={mx} y={my + 1} fontSize={9} fill="#cbd5e1" textAnchor="middle">
                      Oct {eq.octane.toFixed(1)} · RVP {eq.rvp.toFixed(1)} · S {eq.sulfur}p
                    </text>
                    <text x={mx} y={my + 14} fontSize={8} fill="#64748b" textAnchor="middle">
                      pool: Oct {eq.poolOctane.toFixed(2)} · RVP {eq.poolRvp.toFixed(2)}
                    </text>
                  </>
                )}
                {!eq && (
                  <text x={mx} y={my + 4} fontSize={9} fill="#cbd5e1" textAnchor="middle">
                    pool → product
                  </text>
                )}
              </g>
            );
          })()}
        </svg>
      </div>
    </Panel>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-slate-400">
      <span
        className="h-2 w-3 rounded-sm"
        style={{ backgroundColor: swatch, opacity: 0.7, border: `1px solid ${swatch}` }}
      />
      {label}
    </span>
  );
}

// ============================================================
// Section 3 — Quality propagation
// ============================================================

function QualityPropagation() {
  return (
    <Panel
      vizId="pooling-blend:quality-propagation"
      title="Quality Propagation"
      subtitle="Mass-weighted source → pool → product"
      icon={<Beaker className="h-4 w-4" />}
      right={<span className="font-mono text-[10px] text-slate-500">qualities · headroom to spec</span>}
    >
      <div className="space-y-3">
        {pools.map((pool) => (
          <PoolQualityCard key={pool.id} poolId={pool.id} />
        ))}
      </div>
    </Panel>
  );
}

function PoolQualityCard({ poolId }: { poolId: PoolId }) {
  const pool = pools.find((p) => p.id === poolId)!;
  const composition = poolComposition(poolId);
  const downstream = poolToProduct.filter((f) => f.pool === poolId);
  const palette = POOL_COLORS[poolId];

  // Compute pool headroom (worst-case across qualities) — used to colour the
  // bar; positive numbers mean we're inside the most demanding product spec
  // that pulls from this pool.
  const downstreamProducts = downstream.map((d) => products.find((p) => p.id === d.product)!);
  const hardestOctane = Math.max(...downstreamProducts.map((p) => p.octaneMin));
  const hardestRvp = Math.min(...downstreamProducts.map((p) => p.rvpMax));
  const hardestS = Math.min(...downstreamProducts.map((p) => p.sulfurMax));
  const hardestBz = Math.min(...downstreamProducts.map((p) => p.benzeneMax));

  return (
    <div className="rounded-lg border border-ink-700 bg-ink-950/40 p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: palette.ring }} />
          <span className="text-sm font-semibold text-slate-200">{pool.name}</span>
          <span className="font-mono text-[10px] text-slate-500">{formatBbl(pool.totalFlow)} bbl/d</span>
        </div>
        <div className="font-mono text-[10px] text-slate-400">
          → {downstream.map((d) => products.find((p) => p.id === d.product)?.short).join(' · ')}
        </div>
      </div>

      {/* Composition stack */}
      <div className="mt-2 flex h-2.5 w-full overflow-hidden rounded-sm border border-ink-700">
        {composition.map((c) => (
          <div
            key={c.source}
            title={`${sources.find((s) => s.id === c.source)?.name}: ${(c.pct * 100).toFixed(1)}%`}
            style={{ width: `${c.pct * 100}%`, backgroundColor: SOURCE_COLORS[c.source] }}
          />
        ))}
      </div>

      <div className="mt-2.5 grid grid-cols-2 gap-x-4 gap-y-1 md:grid-cols-4">
        <HeadroomBar
          label="Octane"
          value={pool.octane}
          target={hardestOctane}
          min={87}
          max={94}
          kind="min"
          unit=""
        />
        <HeadroomBar
          label="RVP"
          value={pool.rvp}
          target={hardestRvp}
          min={6}
          max={14}
          kind="max"
          unit=" psi"
        />
        <HeadroomBar
          label="Sulfur"
          value={pool.sulfur}
          target={hardestS}
          min={0}
          max={30}
          kind="max"
          unit=" ppm"
        />
        <HeadroomBar
          label="Benzene"
          value={pool.benzene}
          target={hardestBz}
          min={0}
          max={1.4}
          kind="max"
          unit="%"
        />
      </div>
    </div>
  );
}

function HeadroomBar({
  label,
  value,
  target,
  min,
  max,
  kind,
  unit,
}: {
  label: string;
  value: number;
  target: number;
  min: number;
  max: number;
  kind: 'min' | 'max';
  unit: string;
}) {
  const range = max - min;
  const valuePct = ((value - min) / range) * 100;
  const targetPct = ((target - min) / range) * 100;
  const headroom = kind === 'min' ? value - target : target - value;
  const tone = headroom < 0 ? '#ef4444' : headroom < range * 0.04 ? '#f59e0b' : '#10b981';

  return (
    <div>
      <div className="flex items-baseline justify-between font-mono text-[10px]">
        <span className="text-slate-500">{label}</span>
        <span className="text-slate-300">
          {value.toFixed(label === 'Sulfur' ? 1 : 2)}
          {unit}
          <span className="ml-1 text-slate-600">/</span>
          <span className="ml-1" style={{ color: tone }}>
            {kind === 'min' ? '≥' : '≤'} {target.toFixed(label === 'Sulfur' ? 0 : 1)}
          </span>
        </span>
      </div>
      <div className="relative mt-1 h-2 w-full rounded bg-ink-800">
        <div
          className="absolute inset-y-0 left-0 rounded"
          style={{ width: `${Math.max(0, Math.min(100, valuePct))}%`, backgroundColor: tone, opacity: 0.7 }}
        />
        <div
          className="absolute inset-y-[-2px] w-0.5 rounded bg-amber-400"
          style={{ left: `${Math.max(0, Math.min(100, targetPct))}%` }}
        />
      </div>
    </div>
  );
}

// ============================================================
// Section 4 — Recipe stack (100% per product)
// ============================================================

function RecipeStack() {
  const recipes = useMemo(() => buildRecipes(), []);
  const orderedSources = sources.map((s) => s.id);

  return (
    <Panel
      vizId="pooling-blend:recipe-stack"
      title="Recipe Stack"
      subtitle="Source share per product"
      icon={<FlaskConical className="h-4 w-4" />}
      right={<span className="font-mono text-[10px] text-slate-500">vol % at converged solve</span>}
    >
      <div className="space-y-3">
        {products.map((p) => {
          const slices = recipes
            .filter((r) => r.product === p.id)
            .sort((a, b) => orderedSources.indexOf(a.source) - orderedSources.indexOf(b.source));
          return (
            <div key={p.id}>
              <div className="mb-1 flex items-baseline justify-between">
                <div className="flex items-center gap-2">
                  <span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: PRODUCT_COLORS[p.id] }} />
                  <span className="text-xs font-semibold text-slate-200">{p.name}</span>
                </div>
                <span className="font-mono text-[10px] text-slate-500">{formatBbl(p.flow)} bbl/d</span>
              </div>
              <div className="flex h-7 w-full overflow-hidden rounded-md border border-ink-700">
                {slices.map((s) => (
                  <div
                    key={s.source}
                    title={`${sources.find((x) => x.id === s.source)?.name}: ${(s.pct * 100).toFixed(1)}%`}
                    className="relative flex items-center justify-center text-[9px] font-semibold text-ink-900"
                    style={{ width: `${s.pct * 100}%`, backgroundColor: SOURCE_COLORS[s.source] }}
                  >
                    {s.pct >= 0.08 && sources.find((x) => x.id === s.source)?.short}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-slate-400">
        {sources.map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-sm" style={{ backgroundColor: SOURCE_COLORS[s.id] }} />
            {s.short}
          </span>
        ))}
      </div>
    </Panel>
  );
}

// ============================================================
// Section 5 — Recursion convergence
// ============================================================

function RecursionConvergence() {
  const iters = useMemo(() => buildIterations(101, 9), []);
  const W = 600;
  const H = 220;
  const padL = 38;
  const padR = 18;
  const padT = 16;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allOctanes: number[] = [];
  iters.forEach((p) => allOctanes.push(p.premOctane, p.midOctane, p.regOctane));
  const yMin = Math.floor(Math.min(...allOctanes) * 10) / 10 - 0.2;
  const yMax = Math.ceil(Math.max(...allOctanes) * 10) / 10 + 0.2;
  const xMax = iters.length;

  const px = (i: number) => padL + ((i + 0.5) / xMax) * innerW;
  const py = (v: number) => padT + innerH - ((v - yMin) / Math.max(1e-6, yMax - yMin)) * innerH;

  const linePath = (sel: (p: IterationPoint) => number) =>
    iters.map((p, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(sel(p)).toFixed(1)}`).join(' ');

  const series: { id: string; label: string; sel: (p: IterationPoint) => number; color: string; target: number }[] = [
    { id: 'prem', label: 'PREM octane', sel: (p) => p.premOctane, color: '#fb923c', target: pools[0].octane },
    { id: 'mid', label: 'MID octane', sel: (p) => p.midOctane, color: '#facc15', target: pools[1].octane },
    { id: 'reg', label: 'REG octane', sel: (p) => p.regOctane, color: '#94a3b8', target: pools[2].octane },
  ];

  return (
    <Panel
      vizId="pooling-blend:recursion-convergence"
      title="Recursion Convergence"
      subtitle="Pool octane estimate per LP pass"
      icon={<Activity className="h-4 w-4" />}
      right={
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1 text-slate-400">
              <span className="inline-block h-2 w-3 rounded-sm" style={{ backgroundColor: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      }
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.45)" />
        {/* horizontal gridlines and y labels */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const y = padT + innerH * g;
          const v = yMax - g * (yMax - yMin);
          return (
            <g key={g}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#1a2542" strokeWidth={1} />
              <text x={padL - 6} y={y + 3} fontSize={9} fill="#64748b" textAnchor="end">
                {v.toFixed(1)}
              </text>
            </g>
          );
        })}
        {/* iteration ticks */}
        {iters.map((it, i) => (
          <g key={it.iter}>
            <line x1={px(i)} x2={px(i)} y1={padT} y2={padT + innerH} stroke="#121b2e" strokeWidth={1} />
            {(i === 0 || (i + 1) % 2 === 0) && (
              <text x={px(i)} y={H - 8} fontSize={9} fill="#64748b" textAnchor="middle">
                k={it.iter}
              </text>
            )}
          </g>
        ))}
        {/* target lines */}
        {series.map((s) => (
          <line
            key={`target-${s.id}`}
            x1={padL}
            x2={W - padR}
            y1={py(s.target)}
            y2={py(s.target)}
            stroke={s.color}
            strokeOpacity={0.45}
            strokeDasharray="3 4"
            strokeWidth={1}
          />
        ))}
        {/* tolerance band around final solution */}
        <rect
          x={px(iters.length - 1) - 14}
          y={padT}
          width={28}
          height={innerH}
          fill="#10b981"
          fillOpacity={0.05}
          stroke="#10b981"
          strokeOpacity={0.4}
          strokeDasharray="2 3"
        />
        <text
          x={px(iters.length - 1)}
          y={padT + 10}
          fontSize={9}
          fill="#10b981"
          textAnchor="middle"
        >
          tol &lt; 1e-3
        </text>
        {/* series lines and dots */}
        {series.map((s) => (
          <g key={s.id}>
            <path d={linePath(s.sel)} fill="none" stroke={s.color} strokeWidth={1.8} />
            {iters.map((p, i) => (
              <circle
                key={`${s.id}-${i}`}
                cx={px(i)}
                cy={py(s.sel(p))}
                r={2.6}
                fill={s.color}
                stroke="#0b1224"
                strokeWidth={1}
              >
                <title>
                  {s.label} @ k={p.iter}: {s.sel(p).toFixed(3)}
                </title>
              </circle>
            ))}
          </g>
        ))}
      </svg>
      <div className="mt-1 grid grid-cols-3 gap-2 font-mono text-[10px] text-slate-400">
        {series.map((s) => {
          const last = iters[iters.length - 1];
          const first = iters[0];
          const drift = Math.abs(s.sel(last) - s.sel(first));
          return (
            <div key={s.id} className="flex items-center justify-between rounded bg-ink-900/40 px-2 py-1">
              <span style={{ color: s.color }}>{s.label}</span>
              <span className="text-slate-300">
                Δ {drift.toFixed(2)} → {s.sel(last).toFixed(2)}
              </span>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// ============================================================
// Section 6 — Bilinear residual
// ============================================================

function BilinearResidual() {
  const iters = useMemo(() => buildIterations(101, 9), []);
  const W = 420;
  const H = 220;
  const padL = 44;
  const padR = 16;
  const padT = 16;
  const padB = 26;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const tol = 1e-3;
  const minLog = Math.log10(Math.min(...iters.map((p) => p.residual), tol)) - 0.2;
  const maxLog = Math.log10(Math.max(...iters.map((p) => p.residual))) + 0.2;

  const px = (i: number) => padL + ((i + 0.5) / iters.length) * innerW;
  const py = (v: number) => {
    const lv = Math.log10(Math.max(1e-7, v));
    return padT + innerH - ((lv - minLog) / Math.max(1e-6, maxLog - minLog)) * innerH;
  };

  const path = iters
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(p.residual).toFixed(1)}`)
    .join(' ');

  return (
    <Panel
      vizId="pooling-blend:bilinear-residual"
      title="Bilinear Residual"
      subtitle="||q · f − Q · F|| per iteration"
      icon={<Activity className="h-4 w-4" />}
      right={<span className="font-mono text-[10px] text-slate-500">log₁₀ scale</span>}
    >
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.45)" />
        {/* y axis decade ticks */}
        {Array.from({ length: Math.ceil(maxLog) - Math.floor(minLog) + 1 }, (_, i) => Math.floor(minLog) + i).map(
          (decade) => {
            const y = py(Math.pow(10, decade));
            if (y < padT - 1 || y > padT + innerH + 1) return null;
            return (
              <g key={decade}>
                <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#1a2542" strokeWidth={1} />
                <text x={padL - 6} y={y + 3} fontSize={9} fill="#64748b" textAnchor="end">
                  1e{decade}
                </text>
              </g>
            );
          },
        )}
        {/* tolerance line */}
        <line
          x1={padL}
          x2={W - padR}
          y1={py(tol)}
          y2={py(tol)}
          stroke="#10b981"
          strokeOpacity={0.6}
          strokeDasharray="3 3"
          strokeWidth={1}
        />
        <text x={W - padR - 4} y={py(tol) - 3} fontSize={9} fill="#10b981" textAnchor="end">
          tolerance 1e-3
        </text>
        {/* iteration labels */}
        {iters.map((it, i) => (
          <text
            key={it.iter}
            x={px(i)}
            y={H - 8}
            fontSize={9}
            fill="#64748b"
            textAnchor="middle"
          >
            {(i === 0 || (i + 1) % 2 === 0) ? `k=${it.iter}` : ''}
          </text>
        ))}
        {/* residual area */}
        <path
          d={`${path} L${px(iters.length - 1)} ${padT + innerH} L${px(0)} ${padT + innerH} Z`}
          fill="rgba(251,146,60,0.12)"
        />
        {/* residual line */}
        <path d={path} fill="none" stroke="#fb923c" strokeWidth={1.8} />
        {iters.map((p, i) => (
          <circle key={p.iter} cx={px(i)} cy={py(p.residual)} r={2.8} fill="#fb923c" stroke="#0b1224" strokeWidth={1}>
            <title>
              k={p.iter}: residual {p.residual.toExponential(2)}
            </title>
          </circle>
        ))}
      </svg>
      <div className="mt-2 rounded border border-ink-700 bg-ink-950/60 px-3 py-2 text-[10px] text-slate-400">
        Bilinear constraint{' '}
        <span className="font-mono text-amber-300">qᵢ · fᵢ = Qₚ · Fₚ</span> couples pool quality{' '}
        <span className="font-mono">Qₚ</span> to inflow shares — the source of pooling
        non-convexity. Recursion fixes <span className="font-mono">Qₚ</span> from the prior pass,
        re-solves the LP, and iterates until the residual sinks below tolerance.
      </div>
    </Panel>
  );
}

// ============================================================
// Section 7 — Spec compliance scorecard
// ============================================================

const SPEC_COLUMNS: { key: SpecKey; label: string; unit?: string }[] = [
  { key: 'octane', label: 'Octane', unit: '(R+M)/2' },
  { key: 'rvp', label: 'RVP', unit: 'psi' },
  { key: 'sulfur', label: 'Sulfur', unit: 'ppm' },
  { key: 'benzene', label: 'Benzene', unit: 'vol%' },
  { key: 't50', label: 'T50', unit: '°C' },
  { key: 't90', label: 'T90', unit: '°C' },
];

function ComplianceScorecard() {
  const cells = useMemo(() => buildScorecard(), []);
  const passes = cells.filter((c) => c.pass).length;
  const fails = cells.length - passes;

  return (
    <Panel
      vizId="pooling-blend:spec-compliance"
      title="Spec Compliance Scorecard"
      subtitle="Products × specifications · headroom in spec units"
      icon={<CheckCircle2 className="h-4 w-4" />}
      right={
        <div className="flex items-center gap-2 text-[10px]">
          <span className="inline-flex items-center gap-1 rounded-full border border-ok/40 bg-ok/10 px-2 py-0.5 text-ok">
            <CheckCircle2 className="h-3 w-3" /> {passes} pass
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 ${
              fails > 0 ? 'border-danger/40 bg-danger/10 text-danger' : 'border-ink-700 bg-ink-900 text-slate-500'
            }`}
          >
            <XCircle className="h-3 w-3" /> {fails} fail
          </span>
        </div>
      }
    >
      <div className="overflow-hidden rounded border border-ink-700">
        <div
          className="grid"
          style={{ gridTemplateColumns: `160px repeat(${SPEC_COLUMNS.length}, minmax(0, 1fr))` }}
        >
          <div className="bg-ink-900 p-2 text-[10px] uppercase tracking-wider text-slate-500" />
          {SPEC_COLUMNS.map((col) => (
            <div
              key={col.key}
              className="bg-ink-900 p-2 text-center text-[10px] uppercase tracking-wider text-slate-500"
            >
              {col.label}
              {col.unit && <span className="ml-1 text-slate-600">({col.unit})</span>}
            </div>
          ))}
          {products.map((p) => (
            <ScoreRow key={p.id} productId={p.id} cells={cells} />
          ))}
        </div>
      </div>

      <div className="mt-2 text-[10px] text-slate-500">
        Margin shows distance to limit at the converged solution. Octane uses (Min)
        headroom; RVP, sulfur, benzene, T50, T90 use (Max) headroom. Negative values
        flag the residual bilinear violation that kicks the LP back into recursion.
      </div>
    </Panel>
  );
}

function ScoreRow({ productId, cells }: { productId: ProductId; cells: SpecCellResult[] }) {
  const product = products.find((p) => p.id === productId)!;
  const rowCells = SPEC_COLUMNS.map((col) =>
    cells.find((c) => c.product === productId && c.spec === col.key)!,
  );
  return (
    <>
      <div className="flex items-center gap-2 bg-ink-900/50 px-3 py-2 text-[11px] text-slate-300">
        <span className="inline-block h-2 w-2 rounded-sm" style={{ backgroundColor: PRODUCT_COLORS[productId] }} />
        <span className="font-semibold">{product.name}</span>
      </div>
      {rowCells.map((c) => (
        <ScoreCell key={`${productId}-${c.spec}`} cell={c} />
      ))}
    </>
  );
}

function ScoreCell({ cell }: { cell: SpecCellResult }) {
  // Tone scales with how comfortable the headroom is.
  const ratio = cell.kind === 'min'
    ? cell.value / Math.max(1e-6, cell.limit)
    : cell.limit / Math.max(1e-6, cell.value);
  let bg = '#10b981';
  if (!cell.pass) bg = '#ef4444';
  else if (cell.kind === 'min' && ratio < 1.005) bg = '#f59e0b';
  else if (cell.kind === 'max' && ratio < 1.05) bg = '#f59e0b';

  const opacity = cell.pass ? 0.78 : 0.92;

  const fmtValue = (v: number) => {
    if (cell.spec === 'sulfur' || cell.spec === 't50' || cell.spec === 't90') return v.toFixed(0);
    return v.toFixed(2);
  };
  const fmtMargin = (v: number) => {
    if (cell.spec === 'sulfur' || cell.spec === 't50' || cell.spec === 't90') {
      return (v >= 0 ? '+' : '') + v.toFixed(1);
    }
    return (v >= 0 ? '+' : '') + v.toFixed(2);
  };

  return (
    <div
      className="flex flex-col items-center justify-center px-2 py-2 text-[10px] text-ink-950"
      style={{ backgroundColor: bg, opacity }}
      title={`${cell.spec} value ${fmtValue(cell.value)} · limit ${cell.kind === 'min' ? '≥' : '≤'} ${fmtValue(cell.limit)} · margin ${fmtMargin(cell.margin)}`}
    >
      <div className="font-mono text-[11px] font-semibold">{fmtValue(cell.value)}</div>
      <div className="font-mono text-[9px] opacity-80">{fmtMargin(cell.margin)}</div>
    </div>
  );
}
