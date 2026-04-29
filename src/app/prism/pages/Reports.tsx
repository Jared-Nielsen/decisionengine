import { Fragment, useMemo, useState, useCallback, type KeyboardEvent } from 'react';
import {
  FileText,
  Download,
  Calendar,
  Filter,
  Search,
  ShieldCheck,
  AlertTriangle,
  Clock,
  RefreshCw,
  Layers,
  FilePieChart,
  FileSpreadsheet,
  FileJson,
  FileImage,
  X,
  CheckCircle2,
  Play,
  CalendarClock,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageScaffold } from '../PageScaffold';
import { useQuarter } from '../quarter/QuarterContext';
import { VoiceTourButton, type VoiceTourStep } from '../voice-tour';
import {
  REPORTS,
  LENS_META,
  ALL_LENSES,
  LENS_COVERAGE,
  CATALOG_KPIS,
  RUN_HISTORY,
  SCHEDULE,
  SCHEDULE_DAYS,
  SCHEDULE_HOUR_BLOCKS,
  AUDIT_PACK_REPORT_IDS,
  LENS_CATEGORY_LABEL,
  LENS_CATEGORY_ORDER,
  relativeTimeFrom,
  type Cadence,
  type KpiTile,
  type LensCategoryId,
  type LensSlug,
  type Report,
  type ReportFormat,
  type ReportStatus,
} from './Reports.data';

// ---------------------------------------------------------------------------
// Voice tour steps
// ---------------------------------------------------------------------------
const REPORTS_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="reports-kpis"]',
    title: 'Catalog KPIs',
    narration:
      'Six headline KPIs summarize the report catalog: total reports, runs year-to-date, freshness percent, scheduled this week, on-demand share, and average page count. Each tile carries a sparkline showing the recent trend.',
  },
  {
    selector: '[data-voice-tour="reports-filters"]',
    title: 'Filter and search',
    narration:
      'Use the search box, lens chips color-coded by category, cadence chips, format chips, and status chips to narrow the catalog. The match counter updates live so you can confirm your filter is hitting what you expect.',
  },
  {
    selector: '[data-voice-tour="reports-audit-pack"]',
    title: 'Audit pack',
    narration:
      'The audit pack bundles the nine compliance and chain-of-custody reports an external auditor typically requests. Click Generate to produce a zipped pack with manifest.',
  },
  {
    selector: '[data-voice-tour="reports-failures"]',
    title: 'Failures and warnings',
    narration:
      'Reports that failed their last run or have gone stale surface here. Re-run sends them back through the queue, acknowledge clears the warning so it stops nagging the team.',
  },
  {
    selector: '[data-voice-tour="reports-grid"]',
    title: 'Catalog grid',
    narration:
      'Each card is a report. Click anywhere on the body to open a printable Marathon-branded copy in a new window. Run-now, schedule, and download buttons are at the foot of every card.',
  },
  {
    selector: '[data-voice-tour="reports-schedule"]',
    title: 'Run history and schedule',
    narration:
      'The run history bar chart shows the last seven days stacked by lens category. The donut tracks lens coverage across the catalog. The calendar grid lays out scheduled runs by day-of-week and four-hour block.',
  },
];

// ---------------------------------------------------------------------------
// Theme + helpers
// ---------------------------------------------------------------------------
const STATUS_TONE: Record<ReportStatus, { dot: string; label: string; ring: string; text: string }> = {
  fresh: {
    dot: 'bg-emerald-400',
    label: 'Fresh',
    ring: 'ring-emerald-400/30',
    text: 'text-emerald-300',
  },
  stale: {
    dot: 'bg-amber-400',
    label: 'Stale',
    ring: 'ring-amber-400/30',
    text: 'text-amber-300',
  },
  failed: {
    dot: 'bg-rose-500',
    label: 'Failed',
    ring: 'ring-rose-400/30',
    text: 'text-rose-300',
  },
  scheduled: {
    dot: 'bg-sky-400',
    label: 'Scheduled',
    ring: 'ring-sky-400/30',
    text: 'text-sky-300',
  },
};

const CADENCE_LABEL: Record<Cadence, string> = {
  'on-demand': 'On-demand',
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  quarterly: 'Quarterly',
  annual: 'Annual',
  event: 'Event',
};

const FORMAT_ICON: Record<ReportFormat, typeof FileText> = {
  pdf: FileText,
  xlsx: FileSpreadsheet,
  csv: FileSpreadsheet,
  json: FileJson,
  parquet: FilePieChart,
  pptx: FileImage,
};

const FORMAT_LABEL: Record<ReportFormat, string> = {
  pdf: 'PDF',
  xlsx: 'Excel',
  csv: 'CSV',
  json: 'JSON',
  parquet: 'Parquet',
  pptx: 'PPTX',
};

const ALL_CADENCES: Cadence[] = ['on-demand', 'daily', 'weekly', 'monthly', 'quarterly', 'annual', 'event'];
const ALL_FORMATS: ReportFormat[] = ['pdf', 'xlsx', 'csv', 'parquet', 'json', 'pptx'];
const ALL_STATUSES: ReportStatus[] = ['fresh', 'stale', 'failed', 'scheduled'];

const CATEGORY_COLOR: Record<LensCategoryId, string> = {
  'supply-feedstock': '#38bdf8',
  'production-optimization': '#22d3ee',
  'asset-performance': '#f59e0b',
  'logistics-network': '#a78bfa',
  'sustainability-transition': '#10b981',
  'governance-trust': '#f472b6',
  apps: '#fbbf24',
};

function openReportPopup(id: string) {
  window.open(`/report/${id}`, '_blank', 'noopener,noreferrer,width=1100,height=1300');
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------
export function Reports() {
  const { key } = useQuarter();

  return (
    <PageScaffold
      title="Reports & Exports"
      subtitle="Curated reports, scheduled exports, and audit packages."
    >
      <AnimatePresence mode="wait">
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="space-y-5"
        >
          <div className="flex items-center justify-end">
            <VoiceTourButton steps={REPORTS_TOUR_STEPS} />
          </div>

          <div data-voice-tour="reports-kpis">
            <KpiStrip kpis={CATALOG_KPIS} />
          </div>

          <div data-voice-tour="reports-audit-pack">
            <AuditPackCard />
          </div>

          <FailuresWarningsStrip />

          <div data-voice-tour="reports-filters">
            <ReportsCatalog />
          </div>

          <div data-voice-tour="reports-schedule" className="grid grid-cols-1 gap-5 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <RunHistoryChart />
            </div>
            <LensCoverageDonut />
          </div>

          <ScheduleCalendar />
        </motion.div>
      </AnimatePresence>
    </PageScaffold>
  );
}

// ===========================================================================
// 1. KPI strip
// ===========================================================================
function KpiStrip({ kpis }: { kpis: KpiTile[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      {kpis.map((k) => (
        <KpiTileView key={k.id} kpi={k} />
      ))}
    </div>
  );
}

function KpiTileView({ kpi }: { kpi: KpiTile }) {
  const tone =
    kpi.tone === 'ok'
      ? 'text-emerald-300'
      : kpi.tone === 'warn'
        ? 'text-amber-300'
        : kpi.tone === 'danger'
          ? 'text-rose-300'
          : 'text-slate-300';
  const Trend = kpi.delta > 0.05 ? ArrowUpRight : kpi.delta < -0.05 ? ArrowDownRight : Minus;

  // Sparkline path
  const W = 100;
  const H = 28;
  const min = Math.min(...kpi.spark);
  const max = Math.max(...kpi.spark);
  const px = (i: number) => (i / Math.max(1, kpi.spark.length - 1)) * W;
  const py = (v: number) => H - ((v - min) / Math.max(1e-6, max - min)) * H;
  const path = kpi.spark
    .map((v, i) => `${i === 0 ? 'M' : 'L'}${px(i).toFixed(2)} ${py(v).toFixed(2)}`)
    .join(' ');

  const stroke =
    kpi.tone === 'ok'
      ? '#34d399'
      : kpi.tone === 'warn'
        ? '#fbbf24'
        : kpi.tone === 'danger'
          ? '#fb7185'
          : '#94a3b8';

  return (
    <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-3 transition hover:border-amber-400/30">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] font-medium uppercase tracking-[0.2em] text-slate-500">
          {kpi.label}
        </div>
        <div className={`flex items-center gap-0.5 text-[10px] font-semibold ${tone}`}>
          <Trend className="h-3 w-3" />
          {Math.abs(kpi.delta).toFixed(1)}%
        </div>
      </div>
      <div className="mt-1 flex items-baseline gap-1">
        <div className="text-2xl font-semibold tabular-nums text-white">{kpi.value}</div>
        {kpi.unit && <div className="text-xs text-slate-500">{kpi.unit}</div>}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-1 h-7 w-full">
        <path d={path} fill="none" stroke={stroke} strokeWidth={1.4} strokeLinecap="round" />
      </svg>
    </div>
  );
}

// ===========================================================================
// 2. Audit Pack card
// ===========================================================================
function AuditPackCard() {
  const reports = useMemo(
    () =>
      AUDIT_PACK_REPORT_IDS.map((id) => REPORTS.find((r) => r.id === id)).filter(
        (r): r is Report => Boolean(r),
      ),
    [],
  );
  const totalPages = reports.reduce((a, r) => a + r.pageCount, 0);
  const lensSet = new Set<LensSlug>();
  reports.forEach((r) => r.lenses.forEach((l) => lensSet.add(l)));

  return (
    <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-br from-amber-400/10 via-ink-900/60 to-ink-900/60 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 max-w-3xl">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-amber-300" />
            <span className="text-[10px] font-semibold uppercase tracking-[0.3em] text-amber-300">
              Featured · Audit Pack
            </span>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-white">
            Auditor-grade compliance bundle
          </h2>
          <p className="mt-1 text-sm text-slate-400">
            {reports.length} curated reports covering Scope 1+2 inventory, Tier-1 PSE log,
            mechanical-integrity inspections, custody-transfer reconciliation, model
            chain-of-custody, closed-loop move audit, RIN reconciliation, internal controls,
            and product CoA.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1">
              <FileText className="h-3.5 w-3.5 text-amber-300" />
              {totalPages.toLocaleString()} pages
            </span>
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5 text-accent-400" />
              {lensSet.size} lenses
            </span>
            <span className="inline-flex items-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
              Manifest signed (SHA-256)
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
          }}
          className="inline-flex items-center gap-2 rounded-md border border-amber-400/60 bg-amber-400/20 px-4 py-2 text-sm font-semibold text-amber-100 transition hover:bg-amber-400/30"
        >
          <Download className="h-4 w-4" />
          Generate Audit Pack (zip + manifest)
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {reports.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => openReportPopup(r.id)}
            className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-ink-900/50 px-2.5 py-1 text-[11px] text-amber-100 transition hover:border-amber-400/60"
          >
            <FileText className="h-3 w-3" />
            {r.title}
          </button>
        ))}
      </div>
    </div>
  );
}

// ===========================================================================
// 3. Failures & warnings strip
// ===========================================================================
function FailuresWarningsStrip() {
  const items = useMemo(
    () => REPORTS.filter((r) => r.status === 'failed' || r.status === 'stale'),
    [],
  );
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-rose-400/30 bg-rose-500/5 p-4">
      <div className="flex items-center gap-2">
        <AlertTriangle className="h-4 w-4 text-rose-300" />
        <h3 className="text-sm font-semibold uppercase tracking-wider text-rose-200">
          Failures &amp; warnings
        </h3>
        <span className="text-xs text-slate-400">{items.length} report(s) need attention</span>
      </div>
      <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
        {items.map((r) => {
          const tone = STATUS_TONE[r.status];
          return (
            <div
              key={r.id}
              className={`flex items-center justify-between gap-3 rounded-lg border border-ink-800 bg-ink-900/60 px-3 py-2 ring-1 ${tone.ring}`}
            >
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => openReportPopup(r.id)}
                  className="block w-full truncate text-left text-sm font-medium text-white hover:text-amber-200"
                >
                  {r.title}
                </button>
                <div className="mt-0.5 flex items-center gap-2 text-[11px] text-slate-500">
                  <span className={`inline-flex items-center gap-1 ${tone.text}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
                    {tone.label}
                  </span>
                  <span>·</span>
                  <span>{relativeTimeFrom(r.lastRunIso)}</span>
                  <span>·</span>
                  <span className="truncate">{r.owner}</span>
                </div>
              </div>
              <div className="flex flex-shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:border-amber-400/40 hover:text-amber-200"
                  title="Re-run"
                >
                  <RefreshCw className="h-3 w-3" />
                  Re-run
                </button>
                <button
                  type="button"
                  onClick={(e) => e.stopPropagation()}
                  className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-900/60 px-2 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-400/40 hover:text-emerald-200"
                  title="Acknowledge"
                >
                  <CheckCircle2 className="h-3 w-3" />
                  Ack
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================================================
// 4. Reports catalog (filter bar + grid)
// ===========================================================================
type SortMode = 'recent' | 'lens';

function ReportsCatalog() {
  const [query, setQuery] = useState('');
  const [activeLenses, setActiveLenses] = useState<Set<LensSlug>>(new Set());
  const [activeCadences, setActiveCadences] = useState<Set<Cadence>>(new Set());
  const [activeFormats, setActiveFormats] = useState<Set<ReportFormat>>(new Set());
  const [activeStatuses, setActiveStatuses] = useState<Set<ReportStatus>>(new Set());
  const [sort, setSort] = useState<SortMode>('recent');

  const toggle = useCallback(<T,>(set: Set<T>, value: T): Set<T> => {
    const next = new Set(set);
    if (next.has(value)) next.delete(value);
    else next.add(value);
    return next;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let rows = REPORTS.filter((r) => {
      if (q) {
        const hay = `${r.title} ${r.description} ${r.owner} ${r.audience} ${r.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (activeLenses.size > 0 && !r.lenses.some((l) => activeLenses.has(l))) return false;
      if (activeCadences.size > 0 && !activeCadences.has(r.cadence)) return false;
      if (activeFormats.size > 0 && !r.formats.some((f) => activeFormats.has(f))) return false;
      if (activeStatuses.size > 0 && !activeStatuses.has(r.status)) return false;
      return true;
    });
    if (sort === 'recent') {
      rows = [...rows].sort((a, b) => Date.parse(b.lastRunIso) - Date.parse(a.lastRunIso));
    } else {
      rows = [...rows].sort((a, b) => {
        const al = a.lenses[0] ?? 'zzz';
        const bl = b.lenses[0] ?? 'zzz';
        return al.localeCompare(bl);
      });
    }
    return rows;
  }, [query, activeLenses, activeCadences, activeFormats, activeStatuses, sort]);

  const clearAll = () => {
    setQuery('');
    setActiveLenses(new Set());
    setActiveCadences(new Set());
    setActiveFormats(new Set());
    setActiveStatuses(new Set());
  };

  const anyActive =
    query.length > 0 ||
    activeLenses.size > 0 ||
    activeCadences.size > 0 ||
    activeFormats.size > 0 ||
    activeStatuses.size > 0;

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[260px] flex-1">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, owner, tag…"
              className="w-full rounded-md border border-ink-700 bg-ink-950/60 py-1.5 pl-8 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-400/50 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Filter className="h-3.5 w-3.5" />
            <span>
              <span className="font-semibold text-amber-300">{filtered.length}</span> /{' '}
              {REPORTS.length} reports
            </span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="inline-flex items-center rounded-md border border-ink-700 bg-ink-950/60 p-0.5 text-[11px]">
              <button
                type="button"
                onClick={() => setSort('recent')}
                className={`rounded px-2 py-1 transition ${
                  sort === 'recent'
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Most recent
              </button>
              <button
                type="button"
                onClick={() => setSort('lens')}
                className={`rounded px-2 py-1 transition ${
                  sort === 'lens'
                    ? 'bg-amber-400/20 text-amber-200'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                By lens
              </button>
            </div>
            {anyActive && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-950/60 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-rose-400/40 hover:text-rose-200"
              >
                <X className="h-3 w-3" />
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Lens chips, grouped by category */}
        <div className="mt-4 space-y-2">
          {LENS_CATEGORY_ORDER.map((cat) => {
            const lenses = ALL_LENSES.filter((l) => LENS_META[l].category === cat);
            if (lenses.length === 0) return null;
            return (
              <div key={cat} className="flex flex-wrap items-center gap-1.5">
                <span
                  className="text-[10px] font-semibold uppercase tracking-[0.2em]"
                  style={{ color: CATEGORY_COLOR[cat] }}
                >
                  {LENS_CATEGORY_LABEL[cat]}
                </span>
                {lenses.map((slug) => {
                  const meta = LENS_META[slug];
                  const active = activeLenses.has(slug);
                  return (
                    <button
                      key={slug}
                      type="button"
                      onClick={() => setActiveLenses((s) => toggle(s, slug))}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] transition ${
                        active
                          ? 'text-white shadow'
                          : 'text-slate-300 hover:text-white'
                      }`}
                      style={{
                        borderColor: active ? meta.color : `${meta.color}55`,
                        backgroundColor: active ? `${meta.color}33` : 'transparent',
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: meta.color }}
                      />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* Cadence / Format / Status chip rows */}
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <ChipRow
            label="Cadence"
            items={ALL_CADENCES}
            active={activeCadences}
            onToggle={(v) => setActiveCadences((s) => toggle(s, v))}
            renderLabel={(c) => CADENCE_LABEL[c]}
          />
          <ChipRow
            label="Format"
            items={ALL_FORMATS}
            active={activeFormats}
            onToggle={(v) => setActiveFormats((s) => toggle(s, v))}
            renderLabel={(f) => FORMAT_LABEL[f]}
          />
          <ChipRow
            label="Status"
            items={ALL_STATUSES}
            active={activeStatuses}
            onToggle={(v) => setActiveStatuses((s) => toggle(s, v))}
            renderLabel={(s) => STATUS_TONE[s].label}
          />
        </div>
      </div>

      {/* Catalog grid */}
      <div data-voice-tour="reports-grid" className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((r) => (
          <ReportCard key={r.id} report={r} />
        ))}
        {filtered.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-ink-700 bg-ink-900/40 p-8 text-center text-sm text-slate-500">
            No reports match these filters.
          </div>
        )}
      </div>
    </div>
  );
}

interface ChipRowProps<T> {
  label: string;
  items: T[];
  active: Set<T>;
  onToggle: (value: T) => void;
  renderLabel: (value: T) => string;
}

function ChipRow<T extends string>({ label, items, active, onToggle, renderLabel }: ChipRowProps<T>) {
  return (
    <div>
      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-500">
        {label}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const isActive = active.has(it);
          return (
            <button
              key={it}
              type="button"
              onClick={() => onToggle(it)}
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] transition ${
                isActive
                  ? 'border-accent-400/60 bg-accent-400/15 text-accent-200'
                  : 'border-ink-700 bg-ink-950/60 text-slate-400 hover:border-accent-400/30 hover:text-slate-200'
              }`}
            >
              {renderLabel(it)}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ===========================================================================
// 5. Report card
// ===========================================================================
function ReportCard({ report }: { report: Report }) {
  const tone = STATUS_TONE[report.status];

  const handleOpen = () => openReportPopup(report.id);
  const handleKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleOpen();
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={handleOpen}
      onKeyDown={handleKey}
      className={`group flex h-full cursor-pointer flex-col rounded-xl border border-ink-800 bg-ink-900/60 p-4 transition hover:border-amber-400/40 hover:bg-ink-900/80 focus-visible:border-amber-400/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/40 ring-1 ${tone.ring}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-semibold text-white group-hover:text-amber-100">
            {report.title}
          </h3>
          <p className="mt-1 line-clamp-2 text-xs text-slate-400">{report.description}</p>
        </div>
        <span
          className={`inline-flex flex-shrink-0 items-center gap-1 rounded-full bg-ink-950/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${tone.text}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${tone.dot}`} />
          {tone.label}
        </span>
      </div>

      {/* Lens chips */}
      <div className="mt-3 flex flex-wrap gap-1">
        {report.lenses.map((slug) => {
          const meta = LENS_META[slug];
          return (
            <span
              key={slug}
              className="inline-flex items-center gap-1 rounded-full border px-1.5 py-0.5 text-[10px]"
              style={{
                borderColor: `${meta.color}55`,
                backgroundColor: `${meta.color}1a`,
                color: meta.color,
              }}
            >
              <span
                className="h-1 w-1 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              {meta.label}
            </span>
          );
        })}
      </div>

      {/* Audience + cadence + format */}
      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
        <span className="inline-flex items-center rounded-full border border-ink-700 bg-ink-950/60 px-2 py-0.5">
          {report.audience}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full border border-accent-400/30 bg-accent-400/10 px-2 py-0.5 text-accent-200">
          <CalendarClock className="h-3 w-3" />
          {CADENCE_LABEL[report.cadence]}
        </span>
        <div className="flex items-center gap-0.5">
          {report.formats.map((f) => {
            const Icon = FORMAT_ICON[f];
            return (
              <span
                key={f}
                title={FORMAT_LABEL[f]}
                className="inline-flex items-center justify-center rounded border border-ink-700 bg-ink-950/60 p-1 text-slate-400"
              >
                <Icon className="h-3 w-3" />
              </span>
            );
          })}
        </div>
      </div>

      {/* Meta strip */}
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          {relativeTimeFrom(report.lastRunIso)}
        </span>
        <span>·</span>
        <span>{report.runCount.toLocaleString()} runs</span>
        <span>·</span>
        <span>{report.pageCount.toLocaleString()} pages</span>
      </div>
      <div className="mt-1 text-[11px] text-slate-500">Owner: {report.owner}</div>

      {/* Actions */}
      <div className="mt-3 flex items-center gap-1.5 border-t border-ink-800 pt-3">
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-1 text-[11px] font-semibold text-amber-200 transition hover:bg-amber-400/20"
        >
          <Play className="h-3 w-3" />
          Run now
        </button>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-950/60 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-accent-400/40 hover:text-accent-200"
        >
          <Calendar className="h-3 w-3" />
          Schedule
        </button>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center gap-1 rounded-md border border-ink-700 bg-ink-950/60 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-400/40 hover:text-emerald-200"
        >
          <Download className="h-3 w-3" />
          Download
        </button>
      </div>
    </div>
  );
}

// ===========================================================================
// 6. Run history chart (7-day stacked bars by lens category)
// ===========================================================================
function RunHistoryChart() {
  const max = Math.max(1, ...RUN_HISTORY.map((d) => d.total));
  const W = 560;
  const H = 200;
  const padX = 32;
  const padY = 24;
  const barW = (W - padX * 2) / RUN_HISTORY.length - 8;

  return (
    <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Run history · last 7 days</h3>
          <p className="text-[11px] text-slate-500">Stacked by lens category</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {LENS_CATEGORY_ORDER.map((cat) => (
            <span key={cat} className="inline-flex items-center gap-1 text-[10px] text-slate-400">
              <span
                className="h-2 w-2 rounded-sm"
                style={{ backgroundColor: CATEGORY_COLOR[cat] }}
              />
              {LENS_CATEGORY_LABEL[cat]}
            </span>
          ))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-52 w-full" preserveAspectRatio="none">
        {/* gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((g) => {
          const y = padY + (H - padY * 2) * (1 - g);
          return (
            <line
              key={g}
              x1={padX}
              x2={W - padX}
              y1={y}
              y2={y}
              stroke="#1f2937"
              strokeDasharray="2 3"
              strokeWidth={0.5}
            />
          );
        })}
        {RUN_HISTORY.map((d, i) => {
          const x = padX + i * ((W - padX * 2) / RUN_HISTORY.length) + 4;
          let yCursor = H - padY;
          return (
            <g key={d.isoDate}>
              {LENS_CATEGORY_ORDER.map((cat) => {
                const v = d.byCategory[cat];
                const h = (v / max) * (H - padY * 2);
                const y = yCursor - h;
                yCursor -= h;
                return (
                  <rect
                    key={cat}
                    x={x}
                    y={y}
                    width={barW}
                    height={h}
                    fill={CATEGORY_COLOR[cat]}
                    opacity={0.85}
                  />
                );
              })}
              <text
                x={x + barW / 2}
                y={H - padY + 14}
                textAnchor="middle"
                fontSize={10}
                fill="#94a3b8"
              >
                {d.dayLabel}
              </text>
              <text
                x={x + barW / 2}
                y={padY - 6}
                textAnchor="middle"
                fontSize={10}
                fill="#cbd5e1"
              >
                {d.total}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ===========================================================================
// 7. Lens coverage donut
// ===========================================================================
function LensCoverageDonut() {
  const W = 220;
  const cx = W / 2;
  const cy = W / 2;
  const r = 80;
  const inner = 50;

  const total = LENS_COVERAGE.reduce((a, x) => a + x.count, 0);
  let acc = 0;
  const arcs = LENS_COVERAGE.map((row) => {
    const start = (acc / total) * Math.PI * 2 - Math.PI / 2;
    acc += row.count;
    const end = (acc / total) * Math.PI * 2 - Math.PI / 2;
    return { row, start, end };
  });

  function arcPath(start: number, end: number) {
    const x1 = cx + r * Math.cos(start);
    const y1 = cy + r * Math.sin(start);
    const x2 = cx + r * Math.cos(end);
    const y2 = cy + r * Math.sin(end);
    const xi2 = cx + inner * Math.cos(end);
    const yi2 = cy + inner * Math.sin(end);
    const xi1 = cx + inner * Math.cos(start);
    const yi1 = cy + inner * Math.sin(start);
    const large = end - start > Math.PI ? 1 : 0;
    return [
      `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
      `A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      `L ${xi2.toFixed(2)} ${yi2.toFixed(2)}`,
      `A ${inner} ${inner} 0 ${large} 0 ${xi1.toFixed(2)} ${yi1.toFixed(2)}`,
      'Z',
    ].join(' ');
  }

  return (
    <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4">
      <div className="mb-3">
        <h3 className="text-sm font-semibold text-white">Lens coverage</h3>
        <p className="text-[11px] text-slate-500">% of reports per lens</p>
      </div>
      <div className="flex items-start gap-4">
        <svg viewBox={`0 0 ${W} ${W}`} className="h-44 w-44 flex-shrink-0">
          {arcs.map((a) => (
            <path
              key={a.row.slug}
              d={arcPath(a.start, a.end)}
              fill={a.row.color}
              opacity={0.85}
              stroke="#0b1220"
              strokeWidth={0.5}
            />
          ))}
          <text
            x={cx}
            y={cy - 4}
            textAnchor="middle"
            fontSize={20}
            fontWeight={600}
            fill="#fff"
          >
            {REPORTS.length}
          </text>
          <text x={cx} y={cy + 12} textAnchor="middle" fontSize={9} fill="#94a3b8">
            reports
          </text>
        </svg>
        <div className="flex-1 space-y-1 overflow-hidden text-[11px]">
          {LENS_COVERAGE.slice(0, 10).map((row) => (
            <div key={row.slug} className="flex items-center gap-2">
              <span
                className="h-2 w-2 flex-shrink-0 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              <span className="truncate text-slate-300">{row.label}</span>
              <span className="ml-auto tabular-nums text-slate-500">
                {Math.round(row.pct * 100)}%
              </span>
            </div>
          ))}
          {LENS_COVERAGE.length > 10 && (
            <div className="pt-1 text-[10px] text-slate-500">
              +{LENS_COVERAGE.length - 10} more lenses
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ===========================================================================
// 8. Schedule calendar (Mon-Sun × 4-hour blocks)
// ===========================================================================
function ScheduleCalendar() {
  // group slots by day,hour
  const grid = useMemo(() => {
    const g = new Map<string, typeof SCHEDULE>();
    SCHEDULE.forEach((slot) => {
      const k = `${slot.day}:${slot.hour}`;
      const arr = g.get(k) ?? [];
      arr.push(slot);
      g.set(k, arr);
    });
    return g;
  }, []);

  return (
    <div className="rounded-xl border border-ink-800 bg-ink-900/60 p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Schedule calendar</h3>
          <p className="text-[11px] text-slate-500">
            Mon–Sun × 4-hour blocks · {SCHEDULE.length} scheduled runs
          </p>
        </div>
      </div>
      <div className="overflow-x-auto">
        <div className="min-w-[720px]">
          <div className="grid grid-cols-[64px_repeat(7,1fr)] gap-1">
            <div />
            {SCHEDULE_DAYS.map((d) => (
              <div
                key={d}
                className="rounded-md bg-ink-950/40 px-2 py-1 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-slate-400"
              >
                {d}
              </div>
            ))}

            {SCHEDULE_HOUR_BLOCKS.map((h) => (
              <Fragment key={`row-${h}`}>
                <div
                  className="flex items-center justify-end pr-2 text-[10px] tabular-nums text-slate-500"
                >
                  {`${String(h).padStart(2, '0')}:00`}
                </div>
                {SCHEDULE_DAYS.map((_, dIdx) => {
                  const slots = grid.get(`${dIdx}:${h}`) ?? [];
                  return (
                    <div
                      key={`cell-${dIdx}-${h}`}
                      className="min-h-[68px] rounded-md border border-ink-800 bg-ink-950/30 p-1"
                    >
                      <div className="space-y-1">
                        {slots.slice(0, 3).map((s) => {
                          const meta = s.lenses[0] ? LENS_META[s.lenses[0]] : null;
                          const color = meta?.color ?? '#64748b';
                          return (
                            <button
                              key={`${s.reportId}-${dIdx}-${h}`}
                              type="button"
                              onClick={() => openReportPopup(s.reportId)}
                              title={`${s.reportTitle} · ${CADENCE_LABEL[s.cadence]}`}
                              className="block w-full truncate rounded px-1 py-0.5 text-left text-[10px] text-slate-200 transition hover:brightness-125"
                              style={{
                                backgroundColor: `${color}22`,
                                borderLeft: `2px solid ${color}`,
                              }}
                            >
                              {s.reportTitle}
                            </button>
                          );
                        })}
                        {slots.length > 3 && (
                          <div className="px-1 text-[9px] text-slate-500">
                            +{slots.length - 3} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
