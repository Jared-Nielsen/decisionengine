import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Beaker,
  CheckCircle2,
  Droplets,
  FlaskConical,
  Gauge,
  Minus,
  Plus,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../../PageScaffold';
import { useQuarter } from '../../quarter/QuarterContext';
import {
  buildForecast,
  buildKpis,
  buildMovements,
  buildTanks,
  buildTrend,
  components,
  formatBbl,
  grades,
  lines,
  predict,
  recipe as baseRecipe,
  targetSpec,
  type KpiPoint,
  type Movement,
  type RecipeSlice,
  type Tank,
  type TankProduct,
} from './BlendingOffsites.data';

// Color tokens that align with the existing dark theme.
const PRODUCT_COLORS: Record<TankProduct, { fill: string; ring: string; label: string }> = {
  crude: { fill: '#7c2d12', ring: '#fb923c', label: 'Crude' },
  gasoline: { fill: '#854d0e', ring: '#facc15', label: 'Gasoline' },
  diesel: { fill: '#134e4a', ring: '#2dd4bf', label: 'Diesel' },
  jet: { fill: '#1e3a8a', ring: '#60a5fa', label: 'Jet A' },
  distillate: { fill: '#3b0764', ring: '#a78bfa', label: 'Distillate' },
  intermediate: { fill: '#0f172a', ring: '#94a3b8', label: 'Intermediate' },
};

const COMPONENT_COLORS: Record<string, string> = {
  reformate: '#fbbf24',
  fcc: '#22d3ee',
  alky: '#a78bfa',
  lsr: '#f472b6',
  butane: '#34d399',
  ethanol: '#facc15',
  isomerate: '#fb923c',
  hcn: '#60a5fa',
};

export function BlendingOffsites() {
  const { key } = useQuarter();
  return (
    <PageScaffold
      title="Blending & Offsites Optimization"
      subtitle="Recipe optimization, giveaway control, and offsites movement planning."
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="grid grid-cols-1 gap-4 lg:grid-cols-12"
        >
          <div className="lg:col-span-12">
            <KpiStrip />
          </div>
          <div className="lg:col-span-8">
            <RecipeOptimizer />
          </div>
          <div className="lg:col-span-4">
            <PropertyRadar />
          </div>
          <div className="lg:col-span-7">
            <TankFarm />
          </div>
          <div className="lg:col-span-5">
            <WhatIfPanel />
          </div>
          <div className="lg:col-span-12">
            <MovementGantt />
          </div>
          <div className="lg:col-span-7">
            <GiveawayTrend />
          </div>
          <div className="lg:col-span-5">
            <SpecForecast />
          </div>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ============================================================
// Section 1 — KPI strip
// ============================================================

function KpiStrip() {
  const { seedFor } = useQuarter();
  const kpis = useMemo(() => buildKpis(seedFor(0)), [seedFor]);
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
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
          : 'text-accent-400';
  const toneStroke =
    kpi.tone === 'ok'
      ? '#10b981'
      : kpi.tone === 'warn'
        ? '#f59e0b'
        : kpi.tone === 'danger'
          ? '#ef4444'
          : '#22d3ee';
  const W = 120;
  const H = 32;
  const min = Math.min(...kpi.trend);
  const max = Math.max(...kpi.trend);
  const path = kpi.trend
    .map((v, i) => {
      const x = (i / (kpi.trend.length - 1)) * W;
      const y = H - ((v - min) / Math.max(1e-6, max - min)) * (H - 4) - 2;
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join(' ');
  const TrendIcon = kpi.delta < 0 ? TrendingDown : TrendingUp;

  return (
    <div
      className="rounded-xl border border-ink-700 bg-ink-900/60 p-3 transition hover:border-ink-600"
      title={kpi.hint}
    >
      <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">{kpi.label}</div>
      <div className="mt-1 flex items-end justify-between gap-1">
        <div className={`font-mono text-2xl leading-none ${toneText}`}>{kpi.value}</div>
        <div className={`flex items-center gap-0.5 text-[10px] ${toneText}`}>
          <TrendIcon className="h-3 w-3" />
          {Math.abs(kpi.delta).toFixed(1)}%
        </div>
      </div>
      <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">{kpi.unit}</div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-1 h-7 w-full">
        <path d={path} fill="none" stroke={toneStroke} strokeWidth={1.4} strokeLinecap="round" />
      </svg>
    </div>
  );
}

// ============================================================
// Section 2 — Recipe optimizer (split panel)
// ============================================================

function RecipeOptimizer() {
  const [hovered, setHovered] = useState<string | null>(null);
  const recipeWithComponents = useMemo(
    () =>
      baseRecipe
        .filter((s) => s.pct > 0)
        .map((s) => ({ slice: s, comp: components.find((c) => c.id === s.componentId)! })),
    [],
  );
  const predicted = useMemo(() => predict(baseRecipe), []);

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
            Blend Recipe Optimizer
          </div>
          <div className="mt-1 text-base font-semibold text-white">
            <FlaskConical className="mr-1.5 -mt-0.5 inline h-4 w-4 text-amber-400" />
            Target: {targetSpec.product}
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <span className="inline-flex items-center gap-1 rounded-full border border-ok/40 bg-ok/10 px-2 py-0.5 text-ok">
            <CheckCircle2 className="h-3 w-3" /> Solved 18 s
          </span>
          <span className="text-slate-500">
            ${predicted.cost.toFixed(2)}/bbl · {predicted.density.toFixed(0)} kg/m³
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-5">
        {/* Components list */}
        <div className="md:col-span-2">
          <div className="mb-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Available Components
          </div>
          <div className="space-y-1.5">
            {components.map((c) => {
              const slice = baseRecipe.find((s) => s.componentId === c.id);
              const inBlend = (slice?.pct ?? 0) > 0;
              return (
                <div
                  key={c.id}
                  onMouseEnter={() => setHovered(c.id)}
                  onMouseLeave={() => setHovered(null)}
                  className={`group rounded-lg border px-2.5 py-2 transition ${
                    inBlend
                      ? 'border-ink-600 bg-ink-850'
                      : 'border-ink-800 bg-ink-900/40 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-block h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: COMPONENT_COLORS[c.id] }}
                      />
                      <span className="text-xs font-medium text-slate-200">{c.name}</span>
                      <span className="font-mono text-[10px] text-slate-500">{c.short}</span>
                    </div>
                    <span className="font-mono text-[11px] text-amber-300">
                      {inBlend ? `${(slice!.pct * 100).toFixed(0)}%` : '—'}
                    </span>
                  </div>
                  <div className="mt-1.5 grid grid-cols-5 gap-1 font-mono text-[10px] text-slate-400">
                    <PropChip label="RON" value={c.ron.toFixed(1)} />
                    <PropChip label="MON" value={c.mon.toFixed(1)} />
                    <PropChip label="RVP" value={c.rvp.toFixed(1)} />
                    <PropChip label="S" value={`${c.sulfur}p`} />
                    <PropChip label="$" value={`$${c.cost.toFixed(0)}`} />
                  </div>
                  {hovered === c.id && (
                    <div className="mt-1.5 grid grid-cols-3 gap-1 font-mono text-[10px] text-slate-500">
                      <span>Bz {c.benzene}%</span>
                      <span>Ar {c.aromatic}%</span>
                      <span>Ol {c.olefin}%</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Stacked composition bar + property predictions */}
        <div className="md:col-span-3">
          <div className="mb-2 flex items-baseline justify-between">
            <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
              Optimized Composition (vol%)
            </div>
            <div className="font-mono text-[10px] text-slate-500">
              total {(recipeWithComponents.reduce((a, b) => a + b.slice.pct, 0) * 100).toFixed(1)}%
            </div>
          </div>
          <div className="flex h-9 w-full overflow-hidden rounded-md border border-ink-700">
            {recipeWithComponents.map(({ slice, comp }) => (
              <div
                key={slice.componentId}
                title={`${comp.name} — ${(slice.pct * 100).toFixed(1)}%`}
                className="relative flex items-center justify-center text-[10px] font-semibold text-ink-900"
                style={{
                  width: `${slice.pct * 100}%`,
                  backgroundColor: COMPONENT_COLORS[slice.componentId],
                }}
              >
                {slice.pct >= 0.08 && comp.short}
              </div>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 font-mono text-[10px] text-slate-400">
            {recipeWithComponents.map(({ slice, comp }) => (
              <span key={slice.componentId} className="inline-flex items-center gap-1">
                <span
                  className="h-2 w-2 rounded-sm"
                  style={{ backgroundColor: COMPONENT_COLORS[slice.componentId] }}
                />
                {comp.short} {(slice.pct * 100).toFixed(1)}%
              </span>
            ))}
          </div>

          {/* Property prediction with headroom bars */}
          <div className="mt-4 space-y-2">
            <PropertyRow
              label="(R+M)/2 Octane"
              value={predicted.octane}
              spec={targetSpec.octaneMin}
              kind="min"
              unit=""
              precision={2}
            />
            <PropertyRow
              label="RVP"
              value={predicted.rvp}
              spec={targetSpec.rvpMax}
              kind="max"
              unit=" psi"
              precision={2}
            />
            <PropertyRow
              label="Sulfur"
              value={predicted.sulfur}
              spec={targetSpec.sulfurMax}
              kind="max"
              unit=" ppm"
              precision={1}
            />
            <PropertyRow
              label="Benzene"
              value={predicted.benzene}
              spec={targetSpec.benzeneMax}
              kind="max"
              unit=" vol%"
              precision={2}
            />
            <PropertyRow
              label="Aromatics"
              value={predicted.aromatic}
              spec={targetSpec.aromaticMax}
              kind="max"
              unit=" vol%"
              precision={1}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function PropChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-start rounded bg-ink-900/60 px-1.5 py-0.5">
      <span className="text-[8px] uppercase tracking-wider text-slate-500">{label}</span>
      <span className="text-[10px] text-slate-200">{value}</span>
    </div>
  );
}

function PropertyRow({
  label,
  value,
  spec,
  kind,
  unit,
  precision = 2,
}: {
  label: string;
  value: number;
  spec: number;
  kind: 'min' | 'max';
  unit: string;
  precision?: number;
}) {
  // Headroom: positive = good, negative = violation
  const headroom = kind === 'min' ? value - spec : spec - value;
  const range = kind === 'min' ? Math.max(spec * 0.1, 1) : Math.max(spec * 0.4, 1);
  const pct = Math.max(0, Math.min(1, headroom / range));
  const tone = headroom < 0 ? 'danger' : headroom < range * 0.15 ? 'warn' : 'ok';
  const toneClass =
    tone === 'danger' ? 'text-danger' : tone === 'warn' ? 'text-warn' : 'text-ok';
  const barColor =
    tone === 'danger' ? '#ef4444' : tone === 'warn' ? '#f59e0b' : '#10b981';

  return (
    <div>
      <div className="flex items-baseline justify-between font-mono text-[11px]">
        <span className="text-slate-400">{label}</span>
        <span>
          <span className="text-slate-200">
            {value.toFixed(precision)}
            {unit}
          </span>
          <span className="ml-2 text-slate-500">
            spec {kind === 'min' ? '≥' : '≤'} {spec}
            {unit}
          </span>
          <span className={`ml-2 ${toneClass}`}>
            {headroom >= 0 ? '+' : ''}
            {headroom.toFixed(precision)}
          </span>
        </span>
      </div>
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded bg-ink-800">
        <div
          className="h-full rounded transition-all"
          style={{ width: `${pct * 100}%`, backgroundColor: barColor }}
        />
      </div>
    </div>
  );
}

// ============================================================
// Section 3 — Property radar
// ============================================================

function PropertyRadar() {
  const predicted = useMemo(() => predict(baseRecipe), []);

  // Each axis has a max scale used to normalize the polygon.
  // Spec polygon = the limit/target for each axis.
  const axes = useMemo(
    () => [
      { key: 'RON', value: predicted.ron, spec: targetSpec.ronMin, scale: 105, kind: 'min' as const, invert: false },
      { key: 'MON', value: predicted.mon, spec: targetSpec.monMin, scale: 95, kind: 'min' as const, invert: false },
      { key: 'RVP', value: predicted.rvp, spec: targetSpec.rvpMax, scale: 14, kind: 'max' as const, invert: true },
      { key: 'Sulfur', value: predicted.sulfur, spec: targetSpec.sulfurMax, scale: 30, kind: 'max' as const, invert: true },
      { key: 'Benzene', value: predicted.benzene, spec: targetSpec.benzeneMax, scale: 1.4, kind: 'max' as const, invert: true },
      { key: 'Aromatic', value: predicted.aromatic, spec: targetSpec.aromaticMax, scale: 50, kind: 'max' as const, invert: true },
      { key: 'Olefin', value: predicted.olefin, spec: targetSpec.olefinMax, scale: 25, kind: 'max' as const, invert: true },
      { key: 'T50', value: 105, spec: 110, scale: 130, kind: 'max' as const, invert: true },
    ],
    [predicted],
  );

  const W = 320;
  const H = 320;
  const cx = W / 2;
  const cy = H / 2;
  const radius = 110;
  const n = axes.length;

  const point = (i: number, frac: number) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    const r = radius * Math.max(0, Math.min(1.05, frac));
    return [cx + Math.cos(angle) * r, cy + Math.sin(angle) * r] as const;
  };

  // Convert to a 0..1 value where 1 = best.
  const norm = (a: (typeof axes)[number]) => {
    if (a.invert) return Math.max(0, Math.min(1, 1 - a.value / a.scale));
    return Math.max(0, Math.min(1, a.value / a.scale));
  };
  const specNorm = (a: (typeof axes)[number]) => {
    if (a.invert) return Math.max(0, Math.min(1, 1 - a.spec / a.scale));
    return Math.max(0, Math.min(1, a.spec / a.scale));
  };

  const blendPath =
    axes
      .map((a, i) => {
        const [x, y] = point(i, norm(a));
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ') + ' Z';

  const specPath =
    axes
      .map((a, i) => {
        const [x, y] = point(i, specNorm(a));
        return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ') + ' Z';

  return (
    <div className="flex h-full flex-col rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
            Property Prediction
          </div>
          <div className="mt-1 text-sm font-semibold text-white">
            <Target className="mr-1.5 -mt-0.5 inline h-4 w-4 text-accent-400" />
            Blend vs Spec Envelope
          </div>
        </div>
        <div className="space-y-0.5 text-right text-[10px]">
          <div className="text-amber-300">— blend</div>
          <div className="text-accent-400">— spec</div>
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-full w-full max-w-xs">
          {/* Concentric grid */}
          {[0.25, 0.5, 0.75, 1].map((f) => (
            <polygon
              key={f}
              points={axes.map((_, i) => point(i, f).join(',')).join(' ')}
              fill="none"
              stroke="#1a2542"
              strokeWidth={1}
            />
          ))}
          {/* Axis lines */}
          {axes.map((_, i) => {
            const [x, y] = point(i, 1);
            return (
              <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="#1a2542" strokeWidth={1} />
            );
          })}
          {/* Spec polygon */}
          <path
            d={specPath}
            fill="rgba(34,211,238,0.10)"
            stroke="#22d3ee"
            strokeWidth={1.4}
            strokeDasharray="4 3"
          />
          {/* Blend polygon */}
          <path
            d={blendPath}
            fill="rgba(245,158,11,0.18)"
            stroke="#f59e0b"
            strokeWidth={1.6}
          />
          {/* Vertices */}
          {axes.map((a, i) => {
            const [x, y] = point(i, norm(a));
            return (
              <g key={a.key}>
                <circle cx={x} cy={y} r={3} fill="#fbbf24">
                  <title>
                    {a.key}: {a.value.toFixed(2)} (spec {a.kind === 'min' ? '≥' : '≤'} {a.spec})
                  </title>
                </circle>
              </g>
            );
          })}
          {/* Axis labels */}
          {axes.map((a, i) => {
            const [x, y] = point(i, 1.18);
            return (
              <text
                key={a.key}
                x={x}
                y={y}
                fontSize={10}
                fill="#94a3b8"
                textAnchor="middle"
                dominantBaseline="middle"
              >
                {a.key}
              </text>
            );
          })}
        </svg>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 font-mono text-[10px] text-slate-400">
        {axes.slice(0, 6).map((a) => (
          <div key={a.key} className="flex justify-between">
            <span className="text-slate-500">{a.key}</span>
            <span>
              <span className="text-amber-300">{a.value.toFixed(2)}</span>
              <span className="mx-1 text-slate-600">/</span>
              <span className="text-accent-400">{a.spec}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// Section 4 — Tank farm schematic
// ============================================================

function TankFarm() {
  const { seedFor } = useQuarter();
  const [hovered, setHovered] = useState<Tank | null>(null);
  const tanks = useMemo(() => buildTanks(seedFor(7)), [seedFor]);

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Tank Farm</div>
          <div className="mt-1 text-base font-semibold text-white">
            <Droplets className="mr-1.5 -mt-0.5 inline h-4 w-4 text-amber-400" />
            16 tanks · {tanks.filter((t) => t.flowIn > 0 || t.flowOut > 0).length} active
          </div>
        </div>
        <div className="flex flex-wrap gap-x-2 gap-y-1 text-[10px]">
          {(Object.keys(PRODUCT_COLORS) as TankProduct[]).map((p) => (
            <span key={p} className="inline-flex items-center gap-1 text-slate-400">
              <span
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: PRODUCT_COLORS[p].ring }}
              />
              {PRODUCT_COLORS[p].label}
            </span>
          ))}
        </div>
      </div>

      <div className="relative">
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {tanks.map((tank) => (
            <TankCell
              key={tank.id}
              tank={tank}
              onEnter={() => setHovered(tank)}
              onLeave={() => setHovered(null)}
              active={hovered?.id === tank.id}
            />
          ))}
        </div>
        {hovered && (
          <div className="pointer-events-none absolute right-0 top-0 w-56 rounded-md border border-ink-600 bg-ink-950/95 p-2 text-[11px] text-slate-200 shadow-glow">
            <div className="flex items-center justify-between">
              <span className="font-mono text-amber-300">{hovered.id}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-500">
                {PRODUCT_COLORS[hovered.product].label}
              </span>
            </div>
            <div className="mt-1 font-mono text-[10px] text-slate-400">
              <div>
                Level{' '}
                <span className="text-slate-100">
                  {(hovered.level * hovered.capacity).toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                  })}
                </span>{' '}
                / {hovered.capacity.toLocaleString()} bbl
              </div>
              <div>Fill {(hovered.level * 100).toFixed(0)}%</div>
              {hovered.flowIn > 0 && (
                <div className="text-ok">+ in {hovered.flowIn.toLocaleString()} bbl/h</div>
              )}
              {hovered.flowOut > 0 && (
                <div className="text-amber-300">− out {hovered.flowOut.toLocaleString()} bbl/h</div>
              )}
              <div className="mt-1">
                {hovered.certReady ? (
                  <span className="inline-flex items-center gap-1 rounded bg-ok/15 px-1.5 py-0.5 text-ok">
                    <CheckCircle2 className="h-3 w-3" /> Cert ready
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded bg-warn/15 px-1.5 py-0.5 text-warn">
                    <Beaker className="h-3 w-3" /> Lab pending
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function TankCell({
  tank,
  onEnter,
  onLeave,
  active,
}: {
  tank: Tank;
  onEnter: () => void;
  onLeave: () => void;
  active: boolean;
}) {
  const palette = PRODUCT_COLORS[tank.product];
  const fillPct = tank.level * 100;
  return (
    <div
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      className={`group relative rounded-md border p-2 transition ${
        active ? 'border-amber-400/60 bg-ink-850' : 'border-ink-700 bg-ink-900/50'
      }`}
    >
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-[10px] text-slate-300">{tank.id}</span>
        <span className="font-mono text-[9px] text-slate-500">{formatBbl(tank.capacity)}</span>
      </div>

      {/* Tank silhouette with fill bar */}
      <div className="relative mt-1 h-14 overflow-hidden rounded-sm border border-ink-700 bg-ink-950">
        <div
          className="absolute inset-x-0 bottom-0 transition-all"
          style={{
            height: `${fillPct}%`,
            background: `linear-gradient(180deg, ${palette.ring}55, ${palette.fill})`,
          }}
        />
        {/* level ticks */}
        {[25, 50, 75].map((p) => (
          <div
            key={p}
            className="absolute left-0 right-0 border-t border-ink-700/70"
            style={{ bottom: `${p}%` }}
          />
        ))}
        <div
          className="absolute inset-x-1 bottom-0.5 text-center font-mono text-[9px]"
          style={{ color: palette.ring }}
        >
          {fillPct.toFixed(0)}%
        </div>
      </div>

      {/* In/Out arrows */}
      <div className="mt-1 flex items-center justify-between text-[9px]">
        <span
          className={`inline-flex items-center gap-0.5 ${
            tank.flowIn > 0 ? 'text-ok' : 'text-slate-700'
          }`}
        >
          <ArrowDownToLine className="h-2.5 w-2.5" />
          {tank.flowIn > 0 ? formatBbl(tank.flowIn) : '—'}
        </span>
        <span
          className={`inline-flex items-center gap-0.5 ${
            tank.flowOut > 0 ? 'text-amber-300' : 'text-slate-700'
          }`}
        >
          <ArrowUpFromLine className="h-2.5 w-2.5" />
          {tank.flowOut > 0 ? formatBbl(tank.flowOut) : '—'}
        </span>
      </div>
    </div>
  );
}

// ============================================================
// Section 5 — Movement Gantt
// ============================================================

function MovementGantt() {
  const { seedFor } = useQuarter();
  const [hovered, setHovered] = useState<Movement | null>(null);
  const movements = useMemo(() => buildMovements(seedFor(31)), [seedFor]);
  const W = 1000;
  const rowH = 28;
  const headerH = 22;
  const H = headerH + lines.length * rowH + 4;
  const px = (h: number) => (h / 24) * W;

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Movement Schedule</div>
          <div className="mt-1 text-base font-semibold text-white">
            <Activity className="mr-1.5 -mt-0.5 inline h-4 w-4 text-amber-400" />
            Next 24 h · {movements.length} movements
          </div>
        </div>
        <div className="flex items-center gap-2 text-[10px]">
          <Legend swatch="#10b981" label="active" />
          <Legend swatch="#22d3ee" label="scheduled" />
          <Legend swatch="#a78bfa" label="queued" />
        </div>
      </div>

      <div className="relative overflow-hidden rounded border border-ink-700 bg-ink-950">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H + 8}>
          {/* hour gridlines */}
          {Array.from({ length: 25 }, (_, h) => h).map((h) => (
            <g key={h}>
              <line
                x1={px(h)}
                x2={px(h)}
                y1={headerH}
                y2={H}
                stroke={h % 6 === 0 ? '#243155' : '#121b2e'}
                strokeWidth={1}
              />
              {h % 3 === 0 && (
                <text x={px(h) + 2} y={14} fontSize={10} fill="#64748b" textAnchor="start">
                  +{h}h
                </text>
              )}
            </g>
          ))}

          {/* row lines */}
          {lines.map((line, i) => (
            <g key={line}>
              <line
                x1={0}
                x2={W}
                y1={headerH + i * rowH}
                y2={headerH + i * rowH}
                stroke="#1a2542"
                strokeWidth={0.5}
              />
              <text x={6} y={headerH + i * rowH + rowH / 2 + 3} fontSize={10} fill="#94a3b8">
                {line}
              </text>
            </g>
          ))}

          {/* Now line */}
          <line
            x1={px(0.4)}
            x2={px(0.4)}
            y1={headerH}
            y2={H}
            stroke="#f59e0b"
            strokeWidth={1.4}
            strokeDasharray="3 3"
          />

          {/* Movement bars */}
          {movements.map((m) => {
            const rowIdx = lines.indexOf(m.line);
            if (rowIdx < 0) return null;
            const x = px(m.start);
            const w = Math.max(4, px(m.end) - px(m.start));
            const y = headerH + rowIdx * rowH + 5;
            const color =
              m.status === 'active' ? '#10b981' : m.status === 'queued' ? '#a78bfa' : '#22d3ee';
            return (
              <g
                key={m.id}
                onMouseEnter={() => setHovered(m)}
                onMouseLeave={() => setHovered(null)}
                className="cursor-pointer"
              >
                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={rowH - 10}
                  rx={3}
                  fill={color}
                  fillOpacity={0.22}
                  stroke={color}
                  strokeWidth={1.2}
                />
                {w > 60 && (
                  <text x={x + 6} y={y + 12} fontSize={10} fill="#e2e8f0" pointerEvents="none">
                    {m.product} · {m.rate.toLocaleString()} bph
                  </text>
                )}
                <title>
                  {m.id} · {m.product} · {m.source} → {m.destination} · {m.rate.toLocaleString()} bbl/h
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      {hovered && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 rounded border border-ink-700 bg-ink-900/70 px-3 py-2 font-mono text-[11px]">
          <span className="text-amber-300">{hovered.id}</span>
          <span className="text-slate-300">{hovered.product}</span>
          <span className="text-slate-400">
            {hovered.source} → {hovered.destination}
          </span>
          <span className="text-slate-400">{hovered.rate.toLocaleString()} bbl/h</span>
          <span className="text-slate-500">
            +{hovered.start.toFixed(1)}h → +{hovered.end.toFixed(1)}h
          </span>
          <span
            className={
              hovered.status === 'active'
                ? 'text-ok'
                : hovered.status === 'queued'
                  ? 'text-purple-300'
                  : 'text-accent-400'
            }
          >
            {hovered.status}
          </span>
        </div>
      )}
    </div>
  );
}

function Legend({ swatch, label }: { swatch: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1 text-slate-400">
      <span
        className="h-2 w-3 rounded-sm"
        style={{ backgroundColor: swatch, opacity: 0.4, border: `1px solid ${swatch}` }}
      />
      {label}
    </span>
  );
}

// ============================================================
// Section 6 — Giveaway trend
// ============================================================

function GiveawayTrend() {
  const { seedFor } = useQuarter();
  const series = useMemo(() => buildTrend(seedFor(51), 30), [seedFor]);

  const W = 600;
  const H = 200;
  const padL = 30;
  const padR = 14;
  const padT = 14;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  // Each metric needs its own scale
  const all = [...series.octane, ...series.rvp, ...series.sulfur.map((v) => v / 12)];
  const min = Math.min(...all, 0);
  const max = Math.max(...all, 0.9);

  const px = (i: number) => padL + (i / (series.octane.length - 1)) * innerW;
  const py = (v: number) =>
    padT + innerH - ((v - min) / Math.max(1e-6, max - min)) * innerH;

  const linePath = (vals: number[]) =>
    vals.map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(1)} ${py(v).toFixed(1)}`).join(' ');

  const targets = [
    { value: 0.3, label: 'Octane target ≤ 0.3', color: '#f59e0b' },
    { value: 0.2, label: 'RVP target ≤ 0.2', color: '#22d3ee' },
  ];

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Giveaway Trend</div>
          <div className="mt-1 text-base font-semibold text-white">
            <Gauge className="mr-1.5 -mt-0.5 inline h-4 w-4 text-amber-400" />
            Past 30 days
          </div>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px]">
          <span className="inline-flex items-center gap-1 text-amber-300">
            <span className="inline-block h-2 w-3 rounded-sm bg-amber-400" /> Octane
          </span>
          <span className="inline-flex items-center gap-1 text-accent-400">
            <span className="inline-block h-2 w-3 rounded-sm bg-accent-400" /> RVP
          </span>
          <span className="inline-flex items-center gap-1 text-fuchsia-300">
            <span className="inline-block h-2 w-3 rounded-sm bg-fuchsia-400" /> Sulfur (÷12)
          </span>
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" width="100%" height={H}>
        <rect width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* gridlines */}
        {[0.25, 0.5, 0.75].map((g) => (
          <line
            key={g}
            x1={padL}
            x2={W - padR}
            y1={padT + innerH * g}
            y2={padT + innerH * g}
            stroke="#1a2542"
            strokeWidth={1}
          />
        ))}
        {/* target lines */}
        {targets.map((t) => (
          <g key={t.label}>
            <line
              x1={padL}
              x2={W - padR}
              y1={py(t.value)}
              y2={py(t.value)}
              stroke={t.color}
              strokeOpacity={0.55}
              strokeDasharray="3 4"
              strokeWidth={1}
            />
            <text x={W - padR - 4} y={py(t.value) - 3} fontSize={9} fill={t.color} textAnchor="end">
              {t.label}
            </text>
          </g>
        ))}
        {/* series */}
        <path d={linePath(series.octane)} fill="none" stroke="#fbbf24" strokeWidth={1.7} />
        <path d={linePath(series.rvp)} fill="none" stroke="#22d3ee" strokeWidth={1.5} />
        <path
          d={linePath(series.sulfur.map((v) => v / 12))}
          fill="none"
          stroke="#e879f9"
          strokeWidth={1.3}
          strokeDasharray="2 3"
        />
        {/* x-axis labels */}
        {[0, 7, 14, 21, 29].map((d) => (
          <g key={d}>
            <text x={px(d)} y={H - 6} fontSize={9} fill="#64748b" textAnchor="middle">
              D-{29 - d}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-1 font-mono text-[10px] text-slate-500">
        padding aside: outer height {padB}-bottom keeps tick labels inside the frame.
      </div>
    </div>
  );
}

// ============================================================
// Section 7 — Spec violation forecast (heatmap)
// ============================================================

function SpecForecast() {
  const { seedFor } = useQuarter();
  const cells = useMemo(() => buildForecast(seedFor(73)), [seedFor]);
  const dayLabels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  const colorFor = (margin: number) => {
    if (margin >= 0.45) return '#10b981';
    if (margin >= 0.25) return '#65a30d';
    if (margin >= 0.1) return '#f59e0b';
    if (margin >= 0) return '#fb923c';
    return '#ef4444';
  };
  const opacityFor = (margin: number) => {
    const d = Math.abs(margin);
    return Math.max(0.35, Math.min(1, 0.4 + d * 1.4));
  };

  return (
    <div className="rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
            Spec Violation Forecast
          </div>
          <div className="mt-1 text-base font-semibold text-white">
            <AlertTriangle className="mr-1.5 -mt-0.5 inline h-4 w-4 text-amber-400" />
            Next 7 days · margin to spec
          </div>
        </div>
        <div className="flex items-center gap-1 text-[10px]">
          <span className="text-danger">violation</span>
          <span className="inline-block h-2 w-12 rounded bg-gradient-to-r from-red-500 via-amber-400 to-emerald-500" />
          <span className="text-ok">healthy</span>
        </div>
      </div>

      <div className="overflow-hidden rounded border border-ink-700">
        <div
          className="grid"
          style={{ gridTemplateColumns: '110px repeat(7, minmax(0, 1fr))' }}
        >
          <div className="bg-ink-900 p-1.5 text-[10px] uppercase tracking-wider text-slate-500" />
          {dayLabels.map((d) => (
            <div
              key={d}
              className="bg-ink-900 p-1.5 text-center text-[10px] uppercase tracking-wider text-slate-500"
            >
              {d}
            </div>
          ))}
          {grades.map((g) => (
            <ForecastRow
              key={g}
              grade={g}
              cells={cells}
              colorFor={colorFor}
              opacityFor={opacityFor}
            />
          ))}
        </div>
      </div>

      <div className="mt-2 text-[10px] text-slate-500">
        Margin units are spec-normalized (1.0 ≈ full headroom). Negative values flag predicted
        violations and trigger re-blend planning.
      </div>
    </div>
  );
}

function ForecastRow({
  grade,
  cells,
  colorFor,
  opacityFor,
}: {
  grade: string;
  cells: ReturnType<typeof buildForecast>;
  colorFor: (m: number) => string;
  opacityFor: (m: number) => number;
}) {
  const rowCells = cells.filter((c) => c.grade === grade);
  return (
    <>
      <div className="flex items-center bg-ink-900/60 px-2 py-2 text-[11px] text-slate-300">
        {grade}
      </div>
      {rowCells.map((c) => {
        const bg = colorFor(c.margin);
        return (
          <div
            key={`${grade}-${c.day}`}
            title={`${grade} · day +${c.day + 1} · margin ${c.margin >= 0 ? '+' : ''}${c.margin.toFixed(2)}`}
            className="flex items-center justify-center px-1 py-2 font-mono text-[10px] text-ink-950"
            style={{ backgroundColor: bg, opacity: opacityFor(c.margin) }}
          >
            {c.margin >= 0 ? '+' : ''}
            {c.margin.toFixed(2)}
          </div>
        );
      })}
    </>
  );
}

// ============================================================
// Section 8 — What-if optimizer
// ============================================================

function WhatIfPanel() {
  const [ethanol, setEthanol] = useState(10);
  const [butane, setButane] = useState(4);
  const [octaneTarget, setOctaneTarget] = useState(87.0);

  const { recipe, predicted, baseline, deltaCost } = useMemo(() => {
    const eth = ethanol / 100;
    const but = butane / 100;
    const fixed = eth + but;
    const remaining = Math.max(0, 1 - fixed);
    const others = baseRecipe.filter(
      (s) => s.componentId !== 'ethanol' && s.componentId !== 'butane',
    );
    const otherTotal = others.reduce((a, b) => a + b.pct, 0) || 1;
    const octaneBias = (octaneTarget - 87) * 0.04;
    const tweaked: RecipeSlice[] = others.map((s) => {
      let p = (s.pct / otherTotal) * remaining;
      if (s.componentId === 'alky' || s.componentId === 'reformate') p *= 1 + octaneBias;
      if (s.componentId === 'fcc') p *= 1 - octaneBias * 0.7;
      return { componentId: s.componentId, pct: Math.max(0, p) };
    });
    const tweakTotal = tweaked.reduce((a, b) => a + b.pct, 0) || 1;
    const renorm = tweaked.map((s) => ({
      componentId: s.componentId,
      pct: (s.pct / tweakTotal) * remaining,
    }));
    const recipe: RecipeSlice[] = [
      ...renorm,
      { componentId: 'ethanol', pct: eth },
      { componentId: 'butane', pct: but },
    ];
    const predicted = predict(recipe);
    const baseline = predict(baseRecipe);
    const deltaCost = (baseline.cost - predicted.cost); // positive = savings
    return { recipe, predicted, baseline, deltaCost };
  }, [ethanol, butane, octaneTarget]);

  return (
    <div className="flex h-full flex-col rounded-xl border border-ink-700 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <div>
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">What-If Optimizer</div>
          <div className="mt-1 text-base font-semibold text-white">
            <Sparkles className="mr-1.5 -mt-0.5 inline h-4 w-4 text-amber-400" />
            Tune blend on the fly
          </div>
        </div>
        <div className="font-mono text-[10px] text-slate-500">linear blend, indicative</div>
      </div>

      <div className="space-y-3">
        <Slider
          label="Ethanol"
          unit="%"
          value={ethanol}
          min={0}
          max={15}
          step={1}
          onChange={setEthanol}
          color="#facc15"
        />
        <Slider
          label="n-Butane"
          unit="%"
          value={butane}
          min={0}
          max={10}
          step={0.5}
          onChange={setButane}
          color="#34d399"
        />
        <Slider
          label="Octane target"
          unit=""
          value={octaneTarget}
          min={86}
          max={94}
          step={0.1}
          onChange={setOctaneTarget}
          color="#fbbf24"
        />
      </div>

      <div className="mt-4 rounded-md border border-ink-700 bg-ink-950/60 p-3">
        <div className="mb-2 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          Predicted properties
        </div>
        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <PredictRow label="(R+M)/2" base={baseline.octane} now={predicted.octane} fmt={(v) => v.toFixed(2)} />
          <PredictRow label="RVP" base={baseline.rvp} now={predicted.rvp} fmt={(v) => `${v.toFixed(2)} psi`} invert />
          <PredictRow label="Sulfur" base={baseline.sulfur} now={predicted.sulfur} fmt={(v) => `${v.toFixed(1)} ppm`} invert />
          <PredictRow label="Benzene" base={baseline.benzene} now={predicted.benzene} fmt={(v) => `${v.toFixed(2)}%`} invert />
          <PredictRow label="Aromatics" base={baseline.aromatic} now={predicted.aromatic} fmt={(v) => `${v.toFixed(1)}%`} invert />
          <PredictRow label="Cost" base={baseline.cost} now={predicted.cost} fmt={(v) => `$${v.toFixed(2)}`} invert />
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-md border border-ink-700 bg-ink-950/60 p-2">
          <div className="text-[10px] uppercase tracking-wider text-slate-500">Composition</div>
          <div className="mt-1 flex h-3 w-full overflow-hidden rounded">
            {recipe
              .filter((s) => s.pct > 0.001)
              .map((s) => (
                <div
                  key={s.componentId}
                  title={`${s.componentId} ${(s.pct * 100).toFixed(1)}%`}
                  style={{
                    width: `${s.pct * 100}%`,
                    backgroundColor: COMPONENT_COLORS[s.componentId] ?? '#94a3b8',
                  }}
                />
              ))}
          </div>
        </div>
        <div
          className={`rounded-md border p-2 ${
            deltaCost >= 0 ? 'border-ok/40 bg-ok/5' : 'border-danger/40 bg-danger/5'
          }`}
        >
          <div className="text-[10px] uppercase tracking-wider text-slate-500">$/bbl impact</div>
          <div className={`mt-1 font-mono text-lg ${deltaCost >= 0 ? 'text-ok' : 'text-danger'}`}>
            {deltaCost >= 0 ? '+' : ''}
            {deltaCost.toFixed(2)}
          </div>
          <div className="text-[10px] text-slate-500">
            vs. baseline ${baseline.cost.toFixed(2)}/bbl
          </div>
        </div>
      </div>
    </div>
  );
}

function Slider({
  label,
  unit,
  value,
  min,
  max,
  step,
  onChange,
  color,
}: {
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  color: string;
}) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-slate-300">{label}</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(Math.max(min, +(value - step).toFixed(2)))}
            className="rounded border border-ink-700 bg-ink-900 px-1 text-slate-400 hover:border-amber-400/60 hover:text-amber-300"
            aria-label={`decrease ${label}`}
          >
            <Minus className="h-3 w-3" />
          </button>
          <span className="w-14 text-right font-mono text-xs text-amber-300">
            {value.toFixed(step < 1 ? 1 : 0)}
            {unit}
          </span>
          <button
            type="button"
            onClick={() => onChange(Math.min(max, +(value + step).toFixed(2)))}
            className="rounded border border-ink-700 bg-ink-900 px-1 text-slate-400 hover:border-amber-400/60 hover:text-amber-300"
            aria-label={`increase ${label}`}
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>
      </div>
      <div className="relative mt-1.5 h-2 w-full rounded-full bg-ink-800">
        <div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: `${pct}%`, backgroundColor: color, opacity: 0.55 }}
        />
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        />
        <div
          className="absolute -top-0.5 h-3 w-3 -translate-x-1/2 rounded-full border border-ink-900"
          style={{ left: `${pct}%`, backgroundColor: color }}
        />
      </div>
      <div className="mt-0.5 flex justify-between font-mono text-[9px] text-slate-600">
        <span>
          {min}
          {unit}
        </span>
        <span>
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

function PredictRow({
  label,
  base,
  now,
  fmt,
  invert,
}: {
  label: string;
  base: number;
  now: number;
  fmt: (v: number) => string;
  invert?: boolean;
}) {
  const delta = now - base;
  const better = invert ? delta < 0 : delta > 0;
  return (
    <div className="flex items-baseline justify-between rounded bg-ink-900/40 px-2 py-1">
      <span className="text-slate-500">{label}</span>
      <span className="text-slate-200">
        {fmt(now)}
        <span className={`ml-2 text-[10px] ${better ? 'text-ok' : 'text-warn'}`}>
          {delta >= 0 ? '+' : ''}
          {delta.toFixed(2)}
        </span>
      </span>
    </div>
  );
}
