import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Database,
  Gauge,
  Layers,
  Minus,
  Plus,
  ScrollText,
  ShieldAlert,
  Sigma,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wrench,
  Zap,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../PageScaffold';
import { useQuarter } from '../quarter/QuarterContext';
import { useRefinery } from '../refinery/RefineryContext';
import { useRefineryData } from '../refinery/RefineryDataContext';
import { VoiceTourButton, type VoiceTourStep } from '../voice-tour';
import { DataSourceIcon, ExplainButton, FormulaIcon } from '../reference';
import {
  buildAnalytics,
  classifyKpiTone,
  formatKpiValue,
  formatUsdPerDay,
  hashString,
  pctDelta30,
  synthesizeKpiSeries,
  KPI_GROUPS,
  SITES,
  STATUS_COLOR,
  type Kpi,
  type KpiGroup,
  type KpiGroupMeta,
  type SynthDirection,
  type SynthVolatility,
  type Tone,
} from './Analytics.data';

const BASE_SEED = 0xa11774;
const CUSTOM_KPI_STORAGE_KEY = 'prism.analytics.customKpis';

// =============================================================================
// VOICE TOUR
// =============================================================================
const ANALYTICS_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="analytics-hero"]',
    title: 'Hero KPI strip',
    narration:
      'Six bell-cow KPIs roll up the entire refining system: realized margin per barrel, Solomon energy intensity, Scope 1+2 emissions, mechanical availability, capture rate, and decision acceptance. Each card carries a target line, a 90-day spark, and a status pip.',
  },
  {
    selector: '[data-voice-tour="analytics-alerts"]',
    title: 'Alert ribbon',
    narration:
      'Anything currently breaching warn or danger thresholds shows up here as a pill. Clicking a pill scrolls the KPI library down to that KPI and pops its drill-down open.',
  },
  {
    selector: '[data-voice-tour="analytics-library"]',
    title: 'KPI library',
    narration:
      'A searchable, four-column responsive grid of every KPI grouped by section: margin, yield, energy, reliability, safety, accounting, inventory, and capture. Click any card to expand a 90-day chart, per-site bars, and the top three drivers.',
  },
  {
    selector: '[data-voice-tour="analytics-benchmark"]',
    title: 'Site benchmark heatmap',
    narration:
      'Thirteen MPC refineries by eight KPI groups. Cells are Z-score versus fleet, so emerald cells are leading sites and rose cells are laggards. The selected refinery row is highlighted in amber. Hover the cells to read the underlying score.',
  },
  {
    selector: '[data-voice-tour="analytics-pareto"]',
    title: 'Pareto frontier',
    narration:
      'Top twelve KPI gaps ranked by dollar-per-day uplift potential if closed. The amber bar is the size of the prize. Use this list to pick where to push first.',
  },
  {
    selector: '[data-voice-tour="analytics-explorer"]',
    title: 'Trend explorer',
    narration:
      'Three small-multiples panels you can pin to any KPI in the library, including custom ones. Defaults are realized margin, Solomon EII, and mechanical availability.',
  },
  {
    selector: '[data-voice-tour="analytics-builder"]',
    title: 'Custom KPI builder',
    narration:
      'Spin up a synthetic KPI on the fly. Pick a label, group, target, and a direction or volatility profile. The new KPI gets a deterministic 90-day series, drops into the library and the alert ribbon, and persists across reloads in local storage.',
  },
];

// =============================================================================
// CUSTOM KPI PERSISTENCE
// =============================================================================

interface PersistedCustomKpi {
  id: string;
  label: string;
  group: KpiGroup;
  unit: string;
  target?: number;
  higherBetter: boolean;
  direction: SynthDirection;
  volatility: SynthVolatility;
  seed: number;
}

function loadPersistedCustomKpis(): PersistedCustomKpi[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_KPI_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is PersistedCustomKpi =>
        p && typeof p === 'object' && typeof p.id === 'string' && typeof p.label === 'string',
    );
  } catch {
    return [];
  }
}

function savePersistedCustomKpis(rows: PersistedCustomKpi[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CUSTOM_KPI_STORAGE_KEY, JSON.stringify(rows));
  } catch {
    /* ignore */
  }
}

/** Hydrate a persisted custom-kpi spec into a fully-materialized Kpi. */
function hydrateCustomKpi(spec: PersistedCustomKpi): Kpi {
  const spark = synthesizeKpiSeries(spec.seed, {
    target: spec.target,
    higherBetter: spec.higherBetter,
    direction: spec.direction,
    volatility: spec.volatility,
    n: 90,
  });
  const decimals = spec.unit === '$/d' || spec.unit === '/d' ? 0 : 2;
  const value = +spark[spark.length - 1].toFixed(decimals);
  const tone = classifyKpiTone(value, spec.target, spec.higherBetter);
  const delta30 = +pctDelta30(spark, 30).toFixed(2);

  // Synthesize per-site spread by jittering the value.
  const siteRng = makeLocalRng(spec.seed ^ 0x9e3779b1);
  const spreadAbs = Math.max(Math.abs(value) * 0.06, 0.5);
  const sites = SITES.map((s) => ({
    id: s.id,
    label: s.short,
    value: +(value + (siteRng() - 0.5) * 2 * spreadAbs).toFixed(decimals),
  }));

  return {
    id: spec.id,
    label: spec.label,
    group: spec.group,
    value,
    unit: spec.unit,
    target: spec.target,
    higherBetter: spec.higherBetter,
    tone,
    spark,
    delta30,
    primaryDriver: `Custom KPI · ${spec.direction} bias, ${spec.volatility} volatility.`,
    crossLinks: [],
    sites,
    drivers: [
      { label: 'Trend bias', contribution: spec.direction === 'uptrend' ? +0.6 : spec.direction === 'downtrend' ? -0.6 : 0, unit: spec.unit },
      { label: 'Volatility', contribution: spec.volatility === 'high' ? +0.4 : spec.volatility === 'low' ? -0.2 : 0.1, unit: spec.unit },
      { label: 'Anchor offset', contribution: spec.target ? +(value - spec.target) * 0.5 : 0, unit: spec.unit },
    ],
    decimals,
  };
}

function makeLocalRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t = (t + 0x6d2b79f5) >>> 0;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

// =============================================================================
// MAIN COMPONENT
// =============================================================================

export function Analytics() {
  const { key, seedFor } = useQuarter();
  const seed = seedFor(BASE_SEED);
  // Fleet model — used only for the benchmark heatmap (cross-refinery Z-scores).
  const baseModel = useMemo(() => buildAnalytics(seed), [seed]);
  const { refinery } = useRefinery();
  // Pre-loaded per-refinery KPIs from RefineryDataContext (computed on mount).
  const { getKpis } = useRefineryData();
  const refineryBaseKpis = useMemo(() => getKpis(refinery.id), [getKpis, refinery.id]);

  // Custom KPI specs (persisted) + their hydrated Kpi rows.
  const [customSpecs, setCustomSpecs] = useState<PersistedCustomKpi[]>([]);
  useEffect(() => {
    setCustomSpecs(loadPersistedCustomKpis());
  }, []);

  const customKpis = useMemo(
    () => customSpecs.map(hydrateCustomKpi),
    [customSpecs],
  );

  // All KPIs for the selected refinery = pre-loaded refinery data + custom.
  const allKpis = useMemo(
    () => [...refineryBaseKpis, ...customKpis],
    [refineryBaseKpis, customKpis],
  );

  // Alerts and pareto derived from refinery-specific allKpis.
  const alerts = useMemo(
    () => allKpis.filter((k) => k.tone === 'warn' || k.tone === 'danger'),
    [allKpis],
  );
  const pareto = useMemo(
    () =>
      [...allKpis]
        .filter((k) => (k.upliftPerDay ?? 0) > 0)
        .sort((a, b) => (b.upliftPerDay ?? 0) - (a.upliftPerDay ?? 0))
        .slice(0, 12),
    [allKpis],
  );

  // Hero strip — bell-cow IDs.
  const heroIds = [
    'margin-realized',
    'energy-eii',
    'energy-scope12',
    'rel-mech-avail',
    'cap-rate',
    'cap-acceptance',
  ];
  const heroKpis = useMemo(
    () =>
      heroIds
        .map((id) => allKpis.find((k) => k.id === id))
        .filter((k): k is Kpi => Boolean(k)),
    [allKpis],
  );

  // Trend explorer pin selections.
  const [pinIds, setPinIds] = useState<string[]>([
    'margin-realized',
    'energy-eii',
    'rel-mech-avail',
  ]);
  // Drop pinned customs that were removed.
  useEffect(() => {
    setPinIds((prev) =>
      prev.map((id) => (allKpis.some((k) => k.id === id) ? id : allKpis[0]?.id ?? id)),
    );
  }, [allKpis]);

  // Drill-down expansion.
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // Refs for scroll-to behavior (alerts → drill-down, builder → newest).
  const cardRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());
  const setCardRef = (id: string, node: HTMLDivElement | null) => {
    cardRefs.current.set(id, node);
  };

  const focusKpi = useCallback((id: string) => {
    setExpandedId(id);
    requestAnimationFrame(() => {
      const node = cardRefs.current.get(id);
      if (node) {
        node.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }, []);

  // Glow pulse for a freshly-added custom KPI.
  const [glowId, setGlowId] = useState<string | null>(null);
  useEffect(() => {
    if (!glowId) return;
    const handle = window.setTimeout(() => setGlowId(null), 1800);
    return () => window.clearTimeout(handle);
  }, [glowId]);

  // Add custom KPI handler.
  const handleAddCustom = useCallback(
    (
      spec: Omit<PersistedCustomKpi, 'id' | 'seed'> & { existingLabels: Set<string> },
    ): BuilderResultOk | BuilderResultErr => {
      const trimmed = spec.label.trim();
      if (!trimmed) return { ok: false, error: 'Label is required.' };
      if (spec.existingLabels.has(trimmed.toLowerCase())) {
        return { ok: false, error: 'Label must be unique.' };
      }
      const labelHash = hashString(trimmed);
      const id = `custom-${(labelHash ^ Date.now()) >>> 0}`;
      const seedVal = (labelHash ^ Date.now()) >>> 0;
      const persisted: PersistedCustomKpi = {
        id,
        label: trimmed,
        group: spec.group,
        unit: spec.unit,
        target: spec.target,
        higherBetter: spec.higherBetter,
        direction: spec.direction,
        volatility: spec.volatility,
        seed: seedVal,
      };
      setCustomSpecs((prev) => {
        const next = [...prev, persisted];
        savePersistedCustomKpis(next);
        return next;
      });
      // Scroll into view + amber glow once it's rendered.
      requestAnimationFrame(() => {
        focusKpi(id);
        setGlowId(id);
      });
      return { ok: true, id };
    },
    [focusKpi],
  );

  const handleRemoveCustom = useCallback((id: string) => {
    setCustomSpecs((prev) => {
      const next = prev.filter((s) => s.id !== id);
      savePersistedCustomKpis(next);
      return next;
    });
    setExpandedId((cur) => (cur === id ? null : cur));
  }, []);

  return (
    <PageScaffold
      title="Analytics & KPIs"
      subtitle="Cross-platform metrics, drill-downs, and trend analysis."
      headerActions={<VoiceTourButton steps={ANALYTICS_TOUR_STEPS} />}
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
          {/* HERO STRIP */}
          <section data-voice-tour="analytics-hero">
            <SectionHeader
              icon={<Sparkles className="h-3.5 w-3.5 text-amber-300" />}
              title="Bell-cow KPIs"
              subtitle="The six headline metrics for the entire refining system."
              vizId="analytics:hero-strip"
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {heroKpis.map((k) => (
                <HeroKpiCard
                  key={k.id}
                  kpi={k}
                  onClick={() => focusKpi(k.id)}
                />
              ))}
            </div>
          </section>

          {/* ALERT RIBBON */}
          <section data-voice-tour="analytics-alerts">
            <AlertRibbon alerts={alerts} onClick={focusKpi} />
          </section>

          {/* KPI LIBRARY */}
          <section data-voice-tour="analytics-library">
            <SectionHeader
              icon={<BarChart3 className="h-3.5 w-3.5 text-amber-300" />}
              title="KPI library"
              subtitle="Click any card to drill into 90-day series, per-site, and drivers."
              vizId="analytics:kpi-library"
            />
            <KpiLibrary
              kpis={allKpis}
              expandedId={expandedId}
              onToggle={(id) =>
                setExpandedId((cur) => (cur === id ? null : id))
              }
              onCrossLink={focusKpi}
              cardRef={setCardRef}
              glowId={glowId}
            />
          </section>

          {/* SITE BENCHMARK + PARETO (side by side on wide screens) */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
            <section data-voice-tour="analytics-benchmark" className="xl:col-span-2">
              <SectionHeader
                icon={<Layers className="h-3.5 w-3.5 text-amber-300" />}
                title="Site benchmark heatmap"
                subtitle="Z-score per group across all 13 active MPC refineries."
                vizId="analytics:site-benchmark"
              />
              <BenchmarkHeatmap rows={baseModel.benchmark} selectedSiteId={refinery.id} />
            </section>

            <section data-voice-tour="analytics-pareto">
              <SectionHeader
                icon={<TrendingUp className="h-3.5 w-3.5 text-amber-300" />}
                title="Pareto frontier"
                subtitle="Top-12 gaps ranked by $/d uplift if closed."
                vizId="analytics:pareto"
              />
              <ParetoChart rows={pareto} onClick={focusKpi} />
            </section>
          </div>

          {/* TREND EXPLORER */}
          <section data-voice-tour="analytics-explorer">
            <SectionHeader
              icon={<Activity className="h-3.5 w-3.5 text-amber-300" />}
              title="Trend explorer"
              subtitle="Pin any three KPIs — defaults are margin, EII, mech availability."
              vizId="analytics:trend-explorer"
            />
            <TrendExplorer
              kpis={allKpis}
              pinIds={pinIds}
              onChange={(idx, id) =>
                setPinIds((prev) => prev.map((p, i) => (i === idx ? id : p)))
              }
            />
          </section>

          {/* CUSTOM KPI BUILDER */}
          <section data-voice-tour="analytics-builder">
            <SectionHeader
              icon={<Plus className="h-3.5 w-3.5 text-amber-300" />}
              title="Custom KPI builder"
              subtitle="Spin up a synthetic KPI — flows into library, alerts, and trend explorer."
              vizId="analytics:custom-builder"
            />
            <CustomKpiBuilder
              existing={allKpis}
              customSpecs={customSpecs}
              onAdd={handleAddCustom}
              onRemove={handleRemoveCustom}
            />
          </section>

          {/* FRESHNESS RAIL */}
          <section>
            <SectionHeader
              icon={<Database className="h-3.5 w-3.5 text-amber-300" />}
              title="Last-updated rail"
              subtitle="Source freshness across the upstream data fabric."
              vizId="analytics:freshness"
            />
            <FreshnessRail rows={baseModel.freshness} />
          </section>
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// =============================================================================
// SECTION HEADER (with FormulaIcon)
// =============================================================================

function SectionHeader({
  icon,
  title,
  subtitle,
  vizId,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  vizId: string;
}) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-ink-700 bg-ink-900/70">
          {icon}
        </span>
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            {title}
          </div>
          {subtitle && <div className="text-[11px] text-slate-500">{subtitle}</div>}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <ExplainButton vizId={vizId} />
        <DataSourceIcon vizId={vizId} />
        <FormulaIcon vizId={vizId} />
      </div>
    </div>
  );
}

// =============================================================================
// HERO KPI CARD
// =============================================================================

function StatusPip({ tone }: { tone: Tone }) {
  return (
    <span
      className="inline-block h-2 w-2 rounded-full"
      style={{ background: STATUS_COLOR[tone], boxShadow: `0 0 6px ${STATUS_COLOR[tone]}` }}
      aria-label={`status ${tone}`}
    />
  );
}

function TrendArrow({ delta, tone }: { delta: number; tone: Tone }) {
  const Arrow = delta > 0.5 ? TrendingUp : delta < -0.5 ? TrendingDown : Minus;
  const color =
    tone === 'ok'
      ? 'text-emerald-300'
      : tone === 'warn'
      ? 'text-amber-300'
      : tone === 'danger'
      ? 'text-rose-300'
      : 'text-slate-400';
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] ${color}`}>
      <Arrow className="h-3 w-3" />
      {delta > 0 ? '+' : ''}
      {delta.toFixed(1)}%
    </span>
  );
}

function Sparkline({
  series,
  tone,
  target,
  width = 100,
  height = 28,
}: {
  series: number[];
  tone: Tone;
  target?: number;
  width?: number;
  height?: number;
}) {
  if (series.length < 2) return null;
  const min = Math.min(...series, target ?? Infinity);
  const max = Math.max(...series, target ?? -Infinity);
  const span = Math.max(1e-6, max - min);
  const px = (i: number) => (i / (series.length - 1)) * width;
  const py = (v: number) => height - ((v - min) / span) * height;
  const path = series
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
    .join(' ');
  const stroke = STATUS_COLOR[tone];
  return (
    <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" className="h-7 w-full">
      {target !== undefined && (
        <line
          x1={0}
          x2={width}
          y1={py(target)}
          y2={py(target)}
          stroke="#f59e0b"
          strokeOpacity="0.6"
          strokeDasharray="3 3"
          strokeWidth="0.8"
        />
      )}
      <path d={path} fill="none" stroke={stroke} strokeWidth="1.4" opacity="0.95" />
    </svg>
  );
}

function HeroKpiCard({ kpi, onClick }: { kpi: Kpi; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="panel panel-hover group flex flex-col gap-1.5 p-3 text-left transition hover:border-amber-400/40"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-500">
          <StatusPip tone={kpi.tone} />
          {kpi.label}
        </div>
        <TrendArrow delta={kpi.delta30} tone={kpi.tone} />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="font-mono text-xl text-white">{formatKpiValue(kpi)}</span>
        {kpi.unit && <span className="text-[11px] text-slate-400">{kpi.unit}</span>}
      </div>
      {kpi.target !== undefined && (
        <div className="text-[10px] text-slate-500">
          target{' '}
          <span className="font-mono text-amber-300/80">
            {formatKpiValue({ value: kpi.target, unit: kpi.unit, decimals: kpi.decimals })}
          </span>
        </div>
      )}
      <Sparkline series={kpi.spark} tone={kpi.tone} target={kpi.target} />
    </button>
  );
}

// =============================================================================
// ALERT RIBBON
// =============================================================================

function AlertRibbon({
  alerts,
  onClick,
}: {
  alerts: Kpi[];
  onClick: (id: string) => void;
}) {
  if (alerts.length === 0) {
    return (
      <div className="panel flex items-center gap-2 p-3 text-[11px] text-emerald-300">
        <StatusPip tone="ok" />
        All KPIs within target tolerance — no breaches.
      </div>
    );
  }
  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wider text-slate-400">
        <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />
        {alerts.length} KPI{alerts.length === 1 ? '' : 's'} breaching limits
      </div>
      <div className="flex flex-wrap gap-1.5">
        {alerts.map((k) => (
          <button
            key={k.id}
            type="button"
            onClick={() => onClick(k.id)}
            className="inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[11px] transition hover:bg-ink-800"
            style={{
              borderColor: STATUS_COLOR[k.tone] + '66',
              color: STATUS_COLOR[k.tone],
            }}
          >
            <StatusPip tone={k.tone} />
            <span className="text-slate-200">{k.label}</span>
            <span className="font-mono text-slate-400">
              {formatKpiValue(k)} {k.unit}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// =============================================================================
// KPI LIBRARY (groups + drill-downs)
// =============================================================================

function groupIcon(meta: KpiGroupMeta): React.ReactNode {
  const cls = 'h-3.5 w-3.5 text-amber-300';
  switch (meta.iconKey) {
    case 'BarChart3':
      return <BarChart3 className={cls} />;
    case 'Layers':
      return <Layers className={cls} />;
    case 'Zap':
      return <Zap className={cls} />;
    case 'Wrench':
      return <Wrench className={cls} />;
    case 'ShieldAlert':
      return <ShieldAlert className={cls} />;
    case 'ScrollText':
      return <ScrollText className={cls} />;
    case 'Gauge':
      return <Gauge className={cls} />;
    case 'Activity':
    default:
      return <Activity className={cls} />;
  }
}

function KpiLibrary({
  kpis,
  expandedId,
  onToggle,
  onCrossLink,
  cardRef,
  glowId,
}: {
  kpis: Kpi[];
  expandedId: string | null;
  onToggle: (id: string) => void;
  onCrossLink: (id: string) => void;
  cardRef: (id: string, node: HTMLDivElement | null) => void;
  glowId: string | null;
}) {
  // Synthesize a virtual "Custom" group entry if any custom KPIs exist.
  const customExists = kpis.some((k) => k.id.startsWith('custom-'));
  const groups: KpiGroupMeta[] = customExists
    ? [
        ...KPI_GROUPS,
        // Custom KPIs use one of the existing group ids — the builder lets the
        // user pick — so we don't synthesize a fake group. They'll appear in
        // their selected group.
      ]
    : KPI_GROUPS;
  return (
    <div className="space-y-4">
      {groups.map((g) => {
        const items = kpis.filter((k) => k.group === g.id);
        if (items.length === 0) return null;
        return (
          <div key={g.id}>
            <div className="mb-1.5 flex items-center gap-1.5 text-[11px] uppercase tracking-[0.18em] text-slate-500">
              {groupIcon(g)}
              {g.label}
              <span className="text-slate-600">·</span>
              <span className="text-slate-600">{items.length} KPIs</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {items.map((k) => (
                <KpiCard
                  key={k.id}
                  kpi={k}
                  expanded={expandedId === k.id}
                  onToggle={() => onToggle(k.id)}
                  onCrossLink={onCrossLink}
                  cardRef={(node) => cardRef(k.id, node)}
                  glow={glowId === k.id}
                />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function KpiCard({
  kpi,
  expanded,
  onToggle,
  onCrossLink,
  cardRef,
  glow,
}: {
  kpi: Kpi;
  expanded: boolean;
  onToggle: () => void;
  onCrossLink: (id: string) => void;
  cardRef: (node: HTMLDivElement | null) => void;
  glow: boolean;
}) {
  return (
    <div
      ref={cardRef}
      className={[
        'panel transition',
        expanded ? 'border-amber-400/40' : '',
        glow ? 'animate-pulse ring-2 ring-amber-400/60' : '',
      ].join(' ')}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full flex-col gap-1.5 p-3 text-left transition hover:bg-ink-800/30"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 truncate text-[11px] text-slate-300">
            <StatusPip tone={kpi.tone} />
            <span className="truncate">{kpi.label}</span>
          </div>
          <TrendArrow delta={kpi.delta30} tone={kpi.tone} />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono text-lg text-white">{formatKpiValue(kpi)}</span>
          {kpi.unit && <span className="text-[10px] text-slate-400">{kpi.unit}</span>}
          {kpi.target !== undefined && (
            <span className="ml-auto text-[10px] text-slate-500">
              tgt{' '}
              <span className="font-mono text-amber-300/80">
                {formatKpiValue({
                  value: kpi.target,
                  unit: kpi.unit,
                  decimals: kpi.decimals,
                })}
              </span>
            </span>
          )}
        </div>
        <Sparkline series={kpi.spark} tone={kpi.tone} target={kpi.target} />
      </button>
      {expanded && <KpiDrilldown kpi={kpi} onCrossLink={onCrossLink} />}
    </div>
  );
}

function KpiDrilldown({
  kpi,
  onCrossLink,
}: {
  kpi: Kpi;
  onCrossLink: (id: string) => void;
}) {
  return (
    <div className="space-y-3 border-t border-ink-700/70 bg-ink-900/40 p-3">
      <NinetyDayChart kpi={kpi} />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <SiteBars kpi={kpi} />
        <DriverList kpi={kpi} />
      </div>
      {kpi.crossLinks.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Cross-links
          </span>
          {kpi.crossLinks.map((cl) => (
            <button
              key={cl}
              type="button"
              onClick={() => onCrossLink(kpi.id)}
              className="rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[11px] text-amber-200 hover:bg-amber-400/20"
            >
              {cl}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function NinetyDayChart({ kpi }: { kpi: Kpi }) {
  const W = 600;
  const H = 160;
  const padL = 36;
  const padR = 8;
  const padT = 12;
  const padB = 22;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const series = kpi.spark;
  const target = kpi.target;
  const min = Math.min(...series, target ?? Infinity);
  const max = Math.max(...series, target ?? -Infinity);
  const span = Math.max(1e-6, max - min);
  const x = (i: number) => padL + (i / (series.length - 1)) * innerW;
  const y = (v: number) => padT + (1 - (v - min) / span) * innerH;
  const path = series
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(2)} ${y(v).toFixed(2)}`)
    .join(' ');

  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <div className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
          90-day trend
        </div>
        <div className="font-mono text-[11px] text-slate-400">
          {kpi.primaryDriver}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-40 w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {[0, 0.25, 0.5, 0.75, 1].map((g) => (
          <g key={g}>
            <line
              x1={padL}
              x2={W - padR}
              y1={padT + g * innerH}
              y2={padT + g * innerH}
              stroke="#1a2542"
              strokeOpacity="0.6"
            />
            <text
              x={padL - 4}
              y={padT + g * innerH + 3}
              fill="#475569"
              fontSize="9"
              textAnchor="end"
              fontFamily="JetBrains Mono, monospace"
            >
              {(min + (1 - g) * span).toFixed(kpi.decimals ?? 1)}
            </text>
          </g>
        ))}
        {target !== undefined && (
          <line
            x1={padL}
            x2={W - padR}
            y1={y(target)}
            y2={y(target)}
            stroke="#f59e0b"
            strokeDasharray="5 4"
            strokeOpacity="0.85"
            strokeWidth="1.2"
          />
        )}
        <path d={path} fill="none" stroke={STATUS_COLOR[kpi.tone]} strokeWidth="1.6" />
        <circle cx={x(series.length - 1)} cy={y(series[series.length - 1])} r="3" fill={STATUS_COLOR[kpi.tone]} />
        {[0, 30, 60, 89].map((d) => (
          <text
            key={d}
            x={x(d)}
            y={H - 6}
            fill="#475569"
            fontSize="9"
            textAnchor="middle"
            fontFamily="JetBrains Mono, monospace"
          >
            d-{89 - d}
          </text>
        ))}
      </svg>
    </div>
  );
}

function SiteBars({ kpi }: { kpi: Kpi }) {
  const max = Math.max(...kpi.sites.map((s) => Math.abs(s.value)), 1e-6);
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Per-site breakdown
      </div>
      <div className="space-y-1">
        {kpi.sites.map((s) => {
          const pct = (Math.abs(s.value) / max) * 100;
          return (
            <div
              key={s.id}
              className="grid grid-cols-12 items-center gap-2 rounded bg-ink-800/40 px-2 py-1 text-[11px]"
            >
              <span className="col-span-2 text-slate-400">{s.label}</span>
              <div className="col-span-7 h-1.5 rounded-sm bg-ink-700">
                <div
                  className="h-1.5 rounded-sm"
                  style={{
                    width: `${pct}%`,
                    background: STATUS_COLOR[kpi.tone],
                    opacity: 0.7,
                  }}
                />
              </div>
              <span className="col-span-3 text-right font-mono text-slate-200">
                {formatKpiValue({ value: s.value, unit: kpi.unit, decimals: kpi.decimals })}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function DriverList({ kpi }: { kpi: Kpi }) {
  const top = [...kpi.drivers]
    .sort((a, b) => Math.abs(b.contribution) - Math.abs(a.contribution))
    .slice(0, 3);
  const max = Math.max(...top.map((d) => Math.abs(d.contribution)), 1e-6);
  return (
    <div>
      <div className="mb-1 text-[10px] uppercase tracking-[0.18em] text-slate-500">
        Top 3 drivers
      </div>
      <div className="space-y-1">
        {top.map((d, i) => {
          const pct = (Math.abs(d.contribution) / max) * 100;
          const positive = d.contribution > 0;
          return (
            <div
              key={`${d.label}-${i}`}
              className="grid grid-cols-12 items-center gap-2 rounded bg-ink-800/40 px-2 py-1 text-[11px]"
            >
              <span className="col-span-5 truncate text-slate-300">{d.label}</span>
              <div className="col-span-4 h-1.5 rounded-sm bg-ink-700">
                <div
                  className="h-1.5 rounded-sm"
                  style={{
                    width: `${pct}%`,
                    background: positive ? '#fbbf24' : '#22d3ee',
                  }}
                />
              </div>
              <span
                className="col-span-3 text-right font-mono"
                style={{ color: positive ? '#fbbf24' : '#22d3ee' }}
              >
                {positive ? '+' : ''}
                {d.contribution.toFixed(2)} {d.unit}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// BENCHMARK HEATMAP
// =============================================================================

function BenchmarkHeatmap({
  rows,
  selectedSiteId,
}: {
  rows: ReturnType<typeof buildAnalytics>['benchmark'];
  selectedSiteId?: string;
}) {
  const cols = KPI_GROUPS;
  const cellW = 72;
  const cellH = 38;
  const padL = 110;
  const padT = 36;
  const padR = 8;
  const padB = 8;
  const W = padL + cols.length * cellW + padR;
  const H = padT + rows.length * cellH + padB;

  const colorFor = (z: number): string => {
    const clamp = Math.max(-3, Math.min(3, z));
    if (clamp >= 0) {
      const t = clamp / 3; // 0..1
      // slate (#33416d) -> emerald (#10b981)
      const lerp = (a: number, b: number) => Math.round(a + (b - a) * t);
      return `rgb(${lerp(0x33, 0x10)},${lerp(0x41, 0xb9)},${lerp(0x6d, 0x81)})`;
    }
    const t = -clamp / 3;
    if (t < 0.5) {
      const tt = t / 0.5;
      const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
      return `rgb(${lerp(0x33, 0xf5)},${lerp(0x41, 0x9e)},${lerp(0x6d, 0x0b)})`;
    }
    const tt = (t - 0.5) / 0.5;
    const lerp = (a: number, b: number) => Math.round(a + (b - a) * tt);
    return `rgb(${lerp(0xf5, 0xef)},${lerp(0x9e, 0x44)},${lerp(0x0b, 0x44)})`;
  };

  return (
    <div className="panel p-3">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMinYMid meet" className="w-full">
        <rect x={0} y={0} width={W} height={H} fill="rgba(7,11,20,0.4)" />
        {/* Column headers */}
        {cols.map((c, i) => (
          <text
            key={c.id}
            x={padL + i * cellW + cellW / 2}
            y={padT - 12}
            fill="#94a3b8"
            fontSize="10"
            textAnchor="middle"
          >
            {c.short}
          </text>
        ))}
        {/* Rows */}
        {rows.map((r, ri) => {
          const isSelected = r.siteId === selectedSiteId;
          return (
          <g key={r.siteId}>
            {isSelected && (
              <rect
                x={0}
                y={padT + ri * cellH}
                width={W}
                height={cellH}
                fill="rgba(251,191,36,0.07)"
                stroke="rgba(251,191,36,0.35)"
                strokeWidth={1}
                rx={2}
              />
            )}
            <text
              x={padL - 8}
              y={padT + ri * cellH + cellH / 2 + 4}
              fill={isSelected ? '#fbbf24' : '#cbd5e1'}
              fontSize="11"
              fontWeight={isSelected ? 'bold' : 'normal'}
              textAnchor="end"
            >
              {r.siteFull}
            </text>
            {r.cells.map((cell, ci) => (
              <g key={cell.group}>
                <rect
                  x={padL + ci * cellW + 1}
                  y={padT + ri * cellH + 1}
                  width={cellW - 2}
                  height={cellH - 2}
                  fill={colorFor(cell.z)}
                  rx={3}
                >
                  <title>{`${r.siteFull} · ${cols[ci].label}: z = ${cell.z.toFixed(2)}`}</title>
                </rect>
                <text
                  x={padL + ci * cellW + cellW / 2}
                  y={padT + ri * cellH + cellH / 2 + 4}
                  fill="rgba(7,11,20,0.85)"
                  fontSize="10"
                  textAnchor="middle"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {cell.z > 0 ? '+' : ''}
                  {cell.z.toFixed(2)}
                </text>
              </g>
            ))}
          </g>
          );
        })}
      </svg>
      <div className="mt-2 flex items-center gap-2 text-[10px] text-slate-500">
        <span>laggard</span>
        <span className="inline-block h-3 w-4 rounded" style={{ background: '#ef4444' }} />
        <span className="inline-block h-3 w-4" style={{ background: '#f59e0b' }} />
        <span className="inline-block h-3 w-4" style={{ background: '#33416d' }} />
        <span className="inline-block h-3 w-4 rounded" style={{ background: '#10b981' }} />
        <span>leader</span>
      </div>
    </div>
  );
}

// =============================================================================
// PARETO CHART
// =============================================================================

function ParetoChart({
  rows,
  onClick,
}: {
  rows: Kpi[];
  onClick: (id: string) => void;
}) {
  const max = Math.max(...rows.map((r) => r.upliftPerDay ?? 0), 1);
  const total = rows.reduce((s, r) => s + (r.upliftPerDay ?? 0), 0);
  return (
    <div className="panel p-3">
      <div className="mb-2 flex items-baseline justify-between">
        <div className="text-[11px] text-slate-500">
          combined uplift{' '}
          <span className="font-mono text-amber-300">{formatUsdPerDay(total)}</span>
        </div>
        <div className="font-mono text-[11px] text-slate-400">{rows.length} candidates</div>
      </div>
      <div className="space-y-1">
        {rows.map((r) => {
          const v = r.upliftPerDay ?? 0;
          const pct = (v / max) * 100;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onClick(r.id)}
              className="grid w-full grid-cols-12 items-center gap-2 rounded bg-ink-800/40 px-2 py-1.5 text-[11px] transition hover:bg-ink-800"
            >
              <span className="col-span-5 flex items-center gap-1.5 truncate text-slate-200">
                <StatusPip tone={r.tone} />
                <span className="truncate text-left">{r.label}</span>
              </span>
              <div className="col-span-5 h-2 rounded-sm bg-ink-700">
                <div
                  className="h-2 rounded-sm bg-amber-400"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="col-span-2 text-right font-mono text-amber-200">
                {formatUsdPerDay(v)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// =============================================================================
// TREND EXPLORER
// =============================================================================

function TrendExplorer({
  kpis,
  pinIds,
  onChange,
}: {
  kpis: Kpi[];
  pinIds: string[];
  onChange: (idx: number, id: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      {pinIds.map((pinId, idx) => {
        const k = kpis.find((x) => x.id === pinId) ?? kpis[0];
        return (
          <div key={`${idx}-${pinId}`} className="panel p-3">
            <div className="mb-2 flex items-center gap-2">
              <select
                value={k.id}
                onChange={(e) => onChange(idx, e.target.value)}
                className="flex-1 rounded-md border border-ink-700 bg-ink-900/70 px-2 py-1 text-[11px] text-slate-100 focus:border-amber-400/50 focus:outline-none"
              >
                {KPI_GROUPS.map((g) => {
                  const items = kpis.filter((kk) => kk.group === g.id);
                  if (items.length === 0) return null;
                  return (
                    <optgroup key={g.id} label={g.label}>
                      {items.map((kk) => (
                        <option key={kk.id} value={kk.id}>
                          {kk.label}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
              <StatusPip tone={k.tone} />
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-mono text-lg text-white">{formatKpiValue(k)}</span>
              {k.unit && <span className="text-[11px] text-slate-400">{k.unit}</span>}
              <span className="ml-auto">
                <TrendArrow delta={k.delta30} tone={k.tone} />
              </span>
            </div>
            <div className="mt-1">
              <Sparkline series={k.spark} tone={k.tone} target={k.target} height={64} />
            </div>
            {k.target !== undefined && (
              <div className="mt-1 text-[10px] text-slate-500">
                target{' '}
                <span className="font-mono text-amber-300/80">
                  {formatKpiValue({
                    value: k.target,
                    unit: k.unit,
                    decimals: k.decimals,
                  })}
                </span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// =============================================================================
// CUSTOM KPI BUILDER
// =============================================================================

interface BuilderResultOk {
  ok: true;
  id: string;
}
interface BuilderResultErr {
  ok: false;
  error: string;
}

function CustomKpiBuilder({
  existing,
  customSpecs,
  onAdd,
  onRemove,
}: {
  existing: Kpi[];
  customSpecs: PersistedCustomKpi[];
  onAdd: (
    spec: Omit<PersistedCustomKpi, 'id' | 'seed'> & { existingLabels: Set<string> },
  ) => BuilderResultOk | BuilderResultErr;
  onRemove: (id: string) => void;
}) {
  const [label, setLabel] = useState('');
  const [unit, setUnit] = useState('%');
  const [group, setGroup] = useState<KpiGroup>('margin');
  const [target, setTarget] = useState('');
  const [higherBetter, setHigherBetter] = useState(true);
  const [direction, setDirection] = useState<SynthDirection>('flat');
  const [volatility, setVolatility] = useState<SynthVolatility>('medium');
  const [error, setError] = useState<string | null>(null);

  const existingLabels = useMemo(
    () => new Set(existing.map((k) => k.label.toLowerCase())),
    [existing],
  );

  // Layout effect for amber glow timing — make sure the form clears.
  useLayoutEffect(() => {
    if (!error) return;
    const t = window.setTimeout(() => setError(null), 4000);
    return () => window.clearTimeout(t);
  }, [error]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetNum = target.trim() === '' ? undefined : Number(target);
    if (target.trim() !== '' && Number.isNaN(targetNum)) {
      setError('Target must be a number.');
      return;
    }
    const result = onAdd({
      label,
      unit: unit.trim(),
      group,
      target: targetNum,
      higherBetter,
      direction,
      volatility,
      existingLabels,
    });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setLabel('');
    setTarget('');
  };

  const labelClasses =
    'text-[10px] uppercase tracking-[0.18em] text-slate-500';
  const inputClasses =
    'mt-1 w-full rounded-md border border-ink-700 bg-ink-900/70 px-2 py-1.5 text-[12px] text-slate-100 focus:border-amber-400/50 focus:outline-none';

  return (
    <div className="panel p-3">
      <form onSubmit={submit} className="grid grid-cols-1 gap-3 md:grid-cols-7">
        <div className="md:col-span-2">
          <label className={labelClasses} htmlFor="custom-label">
            Label *
          </label>
          <input
            id="custom-label"
            type="text"
            required
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="e.g. Crude scheduling churn"
            className={inputClasses}
          />
        </div>
        <div>
          <label className={labelClasses} htmlFor="custom-unit">
            Unit
          </label>
          <input
            id="custom-unit"
            type="text"
            value={unit}
            onChange={(e) => setUnit(e.target.value)}
            placeholder="%"
            className={inputClasses}
          />
        </div>
        <div>
          <label className={labelClasses} htmlFor="custom-group">
            Group
          </label>
          <select
            id="custom-group"
            value={group}
            onChange={(e) => setGroup(e.target.value as KpiGroup)}
            className={inputClasses}
          >
            {KPI_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClasses} htmlFor="custom-target">
            Target
          </label>
          <input
            id="custom-target"
            type="number"
            step="any"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
            placeholder="optional"
            className={inputClasses}
          />
        </div>
        <div>
          <label className={labelClasses} htmlFor="custom-direction">
            Direction
          </label>
          <select
            id="custom-direction"
            value={direction}
            onChange={(e) => setDirection(e.target.value as SynthDirection)}
            className={inputClasses}
          >
            <option value="uptrend">Uptrend</option>
            <option value="flat">Flat</option>
            <option value="downtrend">Downtrend</option>
            <option value="volatile">Volatile</option>
          </select>
        </div>
        <div>
          <label className={labelClasses} htmlFor="custom-volatility">
            Volatility
          </label>
          <select
            id="custom-volatility"
            value={volatility}
            onChange={(e) => setVolatility(e.target.value as SynthVolatility)}
            className={inputClasses}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <div className="flex items-end gap-3 md:col-span-7">
          <label className="flex items-center gap-2 text-[12px] text-slate-300">
            <input
              type="checkbox"
              checked={higherBetter}
              onChange={(e) => setHigherBetter(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-ink-600 bg-ink-900 accent-amber-400"
            />
            Higher is better
          </label>
          <button
            type="submit"
            className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-[12px] font-medium text-amber-200 transition hover:bg-amber-400/20"
          >
            <Plus className="h-3.5 w-3.5" />
            Add KPI
          </button>
        </div>
      </form>
      {error && (
        <div className="mt-2 flex items-center gap-1.5 rounded border border-rose-400/30 bg-rose-400/10 px-2 py-1 text-[11px] text-rose-200">
          <AlertTriangle className="h-3 w-3" />
          {error}
        </div>
      )}

      {customSpecs.length > 0 && (
        <div className="mt-3 border-t border-ink-700/70 pt-3">
          <div className="mb-1.5 text-[10px] uppercase tracking-[0.18em] text-slate-500">
            Custom KPIs ({customSpecs.length}) · persisted to localStorage
          </div>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
            {customSpecs.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between gap-2 rounded bg-ink-800/40 px-2 py-1.5 text-[11px]"
              >
                <div className="min-w-0">
                  <div className="truncate text-slate-100">{s.label}</div>
                  <div className="truncate text-[10px] text-slate-500">
                    {s.group} · {s.direction} · {s.volatility}
                    {s.target !== undefined ? ` · tgt ${s.target}` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemove(s.id)}
                  className="inline-flex items-center gap-1 rounded border border-ink-600 bg-ink-900/70 px-1.5 py-0.5 text-[10px] text-rose-300 hover:bg-rose-400/10"
                  title="Remove custom KPI"
                >
                  <Trash2 className="h-3 w-3" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// =============================================================================
// FRESHNESS RAIL
// =============================================================================

function FreshnessRail({
  rows,
}: {
  rows: ReturnType<typeof buildAnalytics>['freshness'];
}) {
  return (
    <div className="panel p-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-7">
        {rows.map((r) => (
          <div
            key={r.source}
            className="flex flex-col gap-0.5 rounded bg-ink-800/40 px-2 py-1.5"
          >
            <div className="flex items-center gap-1.5">
              <StatusPip tone={r.tone} />
              <span className="truncate text-[11px] font-medium text-slate-100">
                {r.source}
              </span>
            </div>
            <div className="truncate text-[10px] text-slate-500">{r.detail}</div>
            <div className="font-mono text-[10px]" style={{ color: STATUS_COLOR[r.tone] }}>
              {r.ago}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Suppress an unused-Sigma import warning by keeping it referenced as a fallback
// icon for any future viz that wants the same glyph.
const _unused = Sigma;
void _unused;
