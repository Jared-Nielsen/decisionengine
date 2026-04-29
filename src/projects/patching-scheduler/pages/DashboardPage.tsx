import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock, Clock, CheckCircle2, AlertTriangle,
  BarChart3, ArrowRight, Zap, FlaskConical, Trash2, AlertOctagon, Users,
} from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import { useVendorFilter } from '../stores/useSessionStore';
import { useAdminStore } from '../stores/useAdminStore';
import type { PatchWindow, WindowStatus, PatchCycle } from '../types';
import { STATUS_LABELS, SYSTEM_TYPE_LABELS, PATCH_CYCLE_LABELS } from '../types';

// ── Gantt timeline ────────────────────────────────────────────────────────────

const GANTT_DAYS = 70; // 10 weeks

const BAR_COLORS: Partial<Record<WindowStatus, string>> = {
  draft:            'bg-ink-600',
  pending_approval: 'bg-warn-600',
  needs_reapproval: 'bg-danger-600',
  approved:         'bg-accent-600',
  scheduled:        'bg-ok-600',
  in_progress:      'bg-ok-500',
  completed:        'bg-slate-600',
  cancelled:        'bg-ink-700',
};

function GanttTimeline({ windows }: { windows: PatchWindow[] }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const endMs = today.getTime() + GANTT_DAYS * 86_400_000;

  const visible = windows.filter((w) => {
    const s = new Date(w.startDate).getTime();
    const e = new Date(w.endDate).getTime();
    return s <= endMs && e >= today.getTime();
  });

  if (visible.length === 0) return null;

  // Week header ticks (one per week)
  const ticks: Date[] = [];
  let tick = new Date(today);
  while (tick.getTime() <= endMs) {
    ticks.push(new Date(tick));
    tick.setDate(tick.getDate() + 7);
  }

  function pct(d: Date) {
    const clamped = Math.max(today.getTime(), Math.min(endMs, d.getTime()));
    return ((clamped - today.getTime()) / (endMs - today.getTime())) * 100;
  }

  const todayPct = pct(new Date());

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
        <p className="text-sm font-medium text-white">Schedule Timeline</p>
        <p className="text-xs text-slate-500">Next 10 weeks</p>
      </div>
      <div className="p-4">
        {/* Week tick header */}
        <div className="relative mb-2 ml-36 h-5 border-b border-ink-700">
          {ticks.map((t, i) => (
            <div
              key={i}
              className="absolute -translate-x-1/2 text-[10px] text-slate-500"
              style={{ left: `${pct(t)}%` }}
            >
              {t.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
            </div>
          ))}
        </div>

        {/* Rows */}
        <div className="relative space-y-1.5">
          {/* Today line */}
          <div
            className="pointer-events-none absolute inset-y-0 z-10 w-px bg-accent-400/50"
            style={{ left: `calc(${todayPct}% + 9rem)` }}
          />

          {visible
            .sort((a, b) => a.startDate.localeCompare(b.startDate))
            .map((w) => {
              const leftPct  = pct(new Date(w.startDate));
              const rightPct = pct(new Date(w.endDate));
              const widthPct = Math.max(rightPct - leftPct, 0);
              const color    = BAR_COLORS[w.status] ?? 'bg-ink-600';
              return (
                <div key={w.id} className="flex items-center gap-2">
                  <div className="w-36 shrink-0 text-right pr-2">
                    <Link
                      to={`../windows/${w.id}`}
                      className="block truncate text-xs text-slate-300 hover:text-white hover:underline"
                    >
                      {w.site}
                    </Link>
                  </div>
                  <div className="relative h-5 flex-1">
                    <Link
                      to={`../windows/${w.id}`}
                      className={`absolute flex h-5 items-center rounded px-1.5 text-[10px] font-medium text-white transition-opacity hover:opacity-80 ${color}`}
                      style={{ left: `${leftPct}%`, width: `${widthPct}%`, minWidth: '10px' }}
                      title={`${w.site} · ${STATUS_LABELS[w.status]}`}
                    >
                      <span className="truncate">{SYSTEM_TYPE_LABELS[w.systemType]}</span>
                    </Link>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Legend */}
        <div className="mt-4 flex flex-wrap gap-3 border-t border-ink-800 pt-3">
          {(Object.entries(BAR_COLORS) as [WindowStatus, string][]).map(([s, c]) => (
            <span key={s} className="flex items-center gap-1 text-[10px] text-slate-400">
              <span className={`inline-block h-2.5 w-2.5 rounded-sm ${c}`} />
              {STATUS_LABELS[s]}
            </span>
          ))}
          <span className="flex items-center gap-1 text-[10px] text-slate-400">
            <span className="inline-block h-2.5 w-0.5 bg-accent-400/60" />
            Today
          </span>
        </div>
      </div>
    </div>
  );
}

// ── Cycle donut chart ─────────────────────────────────────────────────────────

function Donut({ pct, color, size = 80 }: { pct: number; color: string; size?: number }) {
  const r = (size - 12) / 2;
  const circ = 2 * Math.PI * r;
  const dash = (pct / 100) * circ;
  return (
    <svg width={size} height={size} className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor"
        className="text-ink-700" strokeWidth={10} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor"
        className={color} strokeWidth={10}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 0.6s ease' }} />
    </svg>
  );
}

function CycleProgressPanel({ windows }: { windows: PatchWindow[] }) {
  const currentYear = new Date().getFullYear();
  const cycles: { cycle: PatchCycle; year: number }[] = [
    { cycle: 'spring', year: currentYear },
    { cycle: 'fall',   year: currentYear },
    { cycle: 'spring', year: currentYear + 1 },
  ];

  const siteSet = new Set(windows.map((w) => w.site));
  const totalSites = siteSet.size;
  if (totalSites === 0) return null;

  const cycleData = cycles.map(({ cycle, year }) => {
    const cycleWindows = windows.filter(
      (w) => w.patchCycle === cycle && w.cycleYear === year,
    );
    const patchedSites = new Set(
      cycleWindows
        .filter((w) => w.status === 'completed' || w.status === 'scheduled' || w.status === 'approved')
        .map((w) => w.site),
    );
    const remainingSites = totalSites - patchedSites.size;
    const pct = totalSites > 0 ? Math.round((patchedSites.size / totalSites) * 100) : 0;
    return { cycle, year, patched: patchedSites.size, remaining: remainingSites, pct, total: totalSites };
  });

  const hasCycleData = cycleData.some((d) => d.patched > 0);
  if (!hasCycleData) return null;

  const COLORS: Record<PatchCycle, string> = {
    spring: 'text-ok-400',
    fall:   'text-warn-400',
  };

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
        <p className="text-sm font-medium text-white">Patch Cycle Progress</p>
        <p className="text-xs text-slate-500">{totalSites} sites total</p>
      </div>
      <div className="grid grid-cols-3 divide-x divide-ink-800">
        {cycleData.map(({ cycle, year, patched, remaining, pct }) => (
          <div key={`${cycle}-${year}`} className="flex flex-col items-center gap-2 px-4 py-5">
            <div className="relative">
              <Donut pct={pct} color={COLORS[cycle]} size={88} />
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className={`text-lg font-bold leading-none ${COLORS[cycle]}`}>{pct}%</p>
              </div>
            </div>
            <p className="text-sm font-semibold text-white">
              {PATCH_CYCLE_LABELS[cycle]} {year}
            </p>
            <div className="text-center space-y-0.5">
              <p className="text-xs text-slate-400">
                <span className={`font-semibold ${COLORS[cycle]}`}>{patched}</span> patched
              </p>
              <p className="text-xs text-slate-500">{remaining} remaining</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export function DashboardPage() {
  const { windows: allWindows, initialize, loadDemoData, clearAllData } = usePatchingStore();
  const { filterWindows, vendorGroupId } = useVendorFilter();
  const { vendorGroups, initialize: initAdmin } = useAdminStore();
  useEffect(() => { void initialize(); void initAdmin(); }, [initialize, initAdmin]);

  const windows = filterWindows(allWindows);
  const activeVendorGroup = vendorGroups.find((g) => g.id === vendorGroupId);

  const now = new Date();
  const pending    = windows.filter((w) => w.status === 'pending_approval').length;
  const scheduled  = windows.filter((w) => w.status === 'approved' || w.status === 'scheduled').length;
  const reapproval = windows.filter((w) => w.status === 'needs_reapproval').length;
  const completed  = windows.filter((w) => w.status === 'completed').length;
  const overdue    = windows.filter((w) =>
    (w.status === 'pending_approval' || w.status === 'needs_reapproval') &&
    new Date(w.startDate) < now,
  ).length;

  const recent = [...windows]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      {activeVendorGroup && (
        <div className="flex items-center gap-2 rounded-lg border border-accent-700 bg-accent-950/30 px-3 py-2">
          <Users className="h-4 w-4 shrink-0 text-accent-400" />
          <p className="text-sm text-accent-300">
            <span className="font-semibold">{activeVendorGroup.name}</span>
            {' — '}showing {windows.length} window{windows.length !== 1 ? 's' : ''} for {activeVendorGroup.siteIds.length} assigned site{activeVendorGroup.siteIds.length !== 1 ? 's' : ''}
          </p>
        </div>
      )}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Patching Scheduler</h1>
          <p className="mt-1 text-sm text-slate-400">
            {activeVendorGroup
              ? `${activeVendorGroup.name} · ${activeVendorGroup.siteIds.length} assigned sites`
              : 'Fleet-wide OT patch window scheduling, approvals, and ServiceNow CHG automation.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {windows.length > 0 && (
            <button
              type="button"
              onClick={clearAllData}
              className="btn-ghost text-xs border border-ink-700 text-slate-500 hover:text-danger-400"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear data
            </button>
          )}
          <button
            type="button"
            onClick={loadDemoData}
            className="btn-ghost text-xs border border-accent-700 text-accent-400 hover:bg-accent-900/30"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            {windows.length === 0 ? 'Load demo data' : 'Reset demo data'}
          </button>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          { label: 'Pending Approval',     value: pending,    icon: Clock,         color: 'text-warn-400'    },
          { label: 'Approved / Scheduled', value: scheduled,  icon: CheckCircle2,  color: 'text-ok-400'      },
          { label: 'Needs Re-approval',    value: reapproval, icon: AlertTriangle,  color: 'text-danger-400'  },
          { label: 'Completed',            value: completed,  icon: BarChart3,      color: 'text-slate-400'   },
          { label: 'Overdue',              value: overdue,    icon: AlertOctagon,   color: overdue > 0 ? 'text-danger-400' : 'text-slate-500' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div
            key={label}
            className={`panel p-4 ${label === 'Overdue' && value > 0 ? 'border-danger-800/60' : ''}`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">{label}</p>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className={`mt-2 text-2xl font-bold ${label === 'Overdue' && value > 0 ? 'text-danger-400' : 'text-white'}`}>
              {value}
            </p>
          </div>
        ))}
      </div>

      <CycleProgressPanel windows={windows} />

      {windows.length === 0 ? (
        <div className="panel p-10 text-center">
          <CalendarClock className="mx-auto h-12 w-12 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">No patch windows yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Load demo data above, or go to{' '}
            <Link to="../schedule" className="text-accent-400 hover:underline">
              Schedule
            </Link>{' '}
            to create your first patch window.
          </p>
        </div>
      ) : (
        <>
          {/* Overdue alert */}
          {overdue > 0 && (
            <div className="rounded-lg border border-danger-700 bg-danger-950/40 px-4 py-3 flex items-center gap-3">
              <AlertOctagon className="h-5 w-5 shrink-0 text-danger-400" />
              <div className="flex-1">
                <p className="text-sm font-medium text-danger-300">
                  {overdue} window{overdue > 1 ? 's are' : ' is'} past the scheduled start date without full approval.
                </p>
                <p className="text-xs text-danger-500">
                  Escalation emails have been sent to pending approvers and their managers.
                </p>
              </div>
              <Link
                to="../approvals"
                className="shrink-0 text-xs text-danger-400 hover:underline"
              >
                View Approvals <ArrowRight className="inline h-3 w-3" />
              </Link>
            </div>
          )}

          {/* Gantt */}
          <GanttTimeline windows={windows} />

          {/* Recent activity */}
          <div className="panel">
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-3">
              <p className="text-sm font-medium text-white">Recent Activity</p>
              <Link
                to="../schedule"
                className="flex items-center gap-1 text-xs text-accent-400 hover:underline"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>
            <ul className="divide-y divide-ink-800">
              {recent.map((w) => {
                const isOverdue =
                  (w.status === 'pending_approval' || w.status === 'needs_reapproval') &&
                  new Date(w.startDate) < now;
                return (
                  <li key={w.id}>
                    <Link
                      to={`../windows/${w.id}`}
                      className="flex items-center justify-between px-4 py-3 hover:bg-ink-800/40 transition-colors"
                    >
                      <div>
                        <p className="text-sm font-medium text-white">{w.site}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(w.startDate).toLocaleDateString('en-US', {
                            month: 'short', day: 'numeric', year: 'numeric',
                          })}
                          {w.controllerFlash && (
                            <span className="ml-1.5 text-warn-400">
                              <Zap className="inline h-3 w-3" /> Flash
                            </span>
                          )}
                        </p>
                      </div>
                      <div className="flex items-center gap-3 text-right">
                        <p className="text-[10px] text-slate-500">{w.approvalPct}% approved</p>
                        <span
                          className={`pill text-[11px] ${
                            isOverdue
                              ? 'bg-danger-900/60 text-danger-300 border border-danger-700'
                              : w.status === 'pending_approval'
                                ? 'bg-warn-900/60 text-warn-300 border border-warn-700'
                                : w.status === 'approved' || w.status === 'scheduled'
                                  ? 'bg-ok-900/60 text-ok-300 border border-ok-700'
                                  : w.status === 'needs_reapproval'
                                    ? 'bg-danger-900/60 text-danger-300 border border-danger-700'
                                    : 'bg-ink-700 text-slate-400'
                          }`}
                        >
                          {isOverdue ? 'OVERDUE' : STATUS_LABELS[w.status]}
                        </span>
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}
