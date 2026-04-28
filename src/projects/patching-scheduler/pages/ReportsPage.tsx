import { useEffect, useState } from 'react';
import {
  FileBarChart2, Download, CheckCircle2, AlertTriangle,
  Clock, CalendarRange, FileText,
} from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import type { PatchWindow, WindowStatus } from '../types';
import {
  APPROVER_ROLES, ROLE_LABELS, STATUS_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS, PATCH_CATEGORY_LABELS,
} from '../types';

// ── CSV export ────────────────────────────────────────────────────────────────

function exportCSV(windows: PatchWindow[]) {
  const header = [
    'Site', 'Asset Type', 'System Type', 'Patch Category',
    'Start Date', 'End Date', 'Arrival', 'Controller Flash',
    'Vendor Engineer', 'Contact', 'Status', 'Approval %', 'CHG #',
    ...APPROVER_ROLES.map((r) => `${ROLE_LABELS[r]} Approver`),
    ...APPROVER_ROLES.map((r) => `${ROLE_LABELS[r]} Status`),
    ...APPROVER_ROLES.map((r) => `${ROLE_LABELS[r]} Date`),
    'Notes',
  ];
  const rows = windows.map((w) => [
    w.site,
    ASSET_TYPE_LABELS[w.assetType],
    SYSTEM_TYPE_LABELS[w.systemType],
    PATCH_CATEGORY_LABELS[w.patchCategory],
    w.startDate,
    w.endDate,
    w.arrivalTime,
    w.controllerFlash ? 'Yes' : 'No',
    w.vendorEngineer,
    w.contactNumber,
    STATUS_LABELS[w.status],
    `${w.approvalPct}%`,
    w.chgNumber ?? '',
    ...APPROVER_ROLES.map((r) => w.approvals[r].approverName),
    ...APPROVER_ROLES.map((r) => w.approvals[r].status),
    ...APPROVER_ROLES.map((r) => w.approvals[r].decidedAt
      ? new Date(w.approvals[r].decidedAt!).toLocaleDateString() : ''),
    w.notes,
  ]);

  const csv = [header, ...rows]
    .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');

  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), {
    href: url,
    download: `patch-windows-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}

// ── Approval certificate modal ────────────────────────────────────────────────

function CertificateModal({ w, onClose }: { w: PatchWindow; onClose: () => void }) {
  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-US', {
      weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
    });
  const fmtTs = (s?: string) =>
    s ? new Date(s).toLocaleString('en-US', {
      month: 'short', day: 'numeric', year: 'numeric',
      hour: 'numeric', minute: '2-digit',
    }) : '—';

  const approvedAll = w.approvalPct === 100;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="w-full max-w-xl rounded-xl border border-ink-700 bg-ink-950 shadow-2xl overflow-y-auto max-h-[90vh]">
        {/* Certificate header */}
        <div className={`px-6 py-5 border-b border-ink-700 ${approvedAll ? 'bg-ok-950/40' : 'bg-ink-900/60'}`}>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
                Approval Certificate
              </p>
              <h2 className="mt-1 text-lg font-bold text-white">{w.site}</h2>
              <p className="text-sm text-slate-400">
                {ASSET_TYPE_LABELS[w.assetType]} · {SYSTEM_TYPE_LABELS[w.systemType]}
              </p>
            </div>
            {approvedAll && (
              <CheckCircle2 className="h-8 w-8 text-ok-400 shrink-0" />
            )}
          </div>
        </div>

        <div className="px-6 py-4 space-y-5">
          {/* Window details */}
          <section className="space-y-1.5">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Patch Window Details
            </p>
            {[
              ['Patch Category',    PATCH_CATEGORY_LABELS[w.patchCategory]],
              ['Proposed Start',    fmtDate(w.startDate)],
              ['Proposed End',      fmtDate(w.endDate)],
              ['Arrival Time',      w.arrivalTime],
              ['Controller Flash',  w.controllerFlash ? 'Yes — brief process interruption required' : 'No'],
              ['Vendor Engineer',   w.vendorEngineer || '—'],
              ['Contact Number',    w.contactNumber  || '—'],
              ['ServiceNow CHG',    w.chgNumber      || 'Not yet assigned'],
              ['Overall Status',    STATUS_LABELS[w.status]],
            ].map(([label, value]) => (
              <div key={label} className="flex gap-3 text-sm">
                <span className="w-36 shrink-0 text-slate-500">{label}</span>
                <span className="text-slate-200">{value}</span>
              </div>
            ))}
          </section>

          {/* Approvals table */}
          <section>
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-widest text-ink-500">
              Approval Record ({w.approvalPct}% complete)
            </p>
            <div className="rounded-lg border border-ink-700 overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-ink-700 bg-ink-900">
                    <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-500">Role</th>
                    <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-500">Approver</th>
                    <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-500">Decision</th>
                    <th className="px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-500">Date / Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-800">
                  {APPROVER_ROLES.map((role) => {
                    const rec = w.approvals[role];
                    return (
                      <tr key={role} className="hover:bg-ink-800/30">
                        <td className="px-3 py-2 text-slate-300">{ROLE_LABELS[role]}</td>
                        <td className="px-3 py-2 text-slate-400">{rec.approverName || '—'}</td>
                        <td className="px-3 py-2">
                          {rec.status === 'approved' && (
                            <span className="flex items-center gap-1 text-ok-400">
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approved
                            </span>
                          )}
                          {rec.status === 'rejected' && (
                            <span className="flex items-center gap-1 text-danger-400">
                              <AlertTriangle className="h-3.5 w-3.5" /> Rejected
                            </span>
                          )}
                          {rec.status === 'pending' && (
                            <span className="flex items-center gap-1 text-slate-500">
                              <Clock className="h-3.5 w-3.5" /> Pending
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-slate-500 text-xs">{fmtTs(rec.decidedAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {/* Comments */}
            {APPROVER_ROLES.some((r) => w.approvals[r].comment) && (
              <div className="mt-2 space-y-1">
                {APPROVER_ROLES.filter((r) => w.approvals[r].comment).map((r) => (
                  <p key={r} className="text-xs text-slate-400">
                    <span className="font-medium text-slate-300">{ROLE_LABELS[r]}: </span>
                    {w.approvals[r].comment}
                  </p>
                ))}
              </div>
            )}
          </section>

          {w.notes && (
            <section>
              <p className="mb-1 text-[10px] font-semibold uppercase tracking-widest text-ink-500">Notes</p>
              <p className="text-sm text-slate-400">{w.notes}</p>
            </section>
          )}

          {approvedAll && (
            <div className="rounded-lg border border-ok-700 bg-ok-950/30 px-4 py-3 text-sm text-ok-300">
              All required approvals have been collected. This certificate serves as the official
              record of stakeholder communication and approval for the above patch window.
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-ink-700 px-6 py-4">
          <button type="button" onClick={onClose} className="btn-ghost">Close</button>
        </div>
      </div>
    </div>
  );
}

// ── Summary metrics ───────────────────────────────────────────────────────────

function avgCycleTime(windows: PatchWindow[]): string {
  const approved = windows.filter(
    (w) => w.status === 'approved' || w.status === 'scheduled' || w.status === 'completed',
  );
  if (!approved.length) return '—';
  const totalMs = approved.reduce((sum, w) => {
    const created  = new Date(w.createdAt).getTime();
    const decided  = Math.max(
      ...APPROVER_ROLES.map((r) =>
        w.approvals[r].decidedAt ? new Date(w.approvals[r].decidedAt!).getTime() : 0,
      ),
    );
    return sum + (decided > created ? decided - created : 0);
  }, 0);
  const avgHours = totalMs / approved.length / 3_600_000;
  if (avgHours < 24)  return `${Math.round(avgHours)}h`;
  return `${(avgHours / 24).toFixed(1)}d`;
}

// ── Main page ────────────────────────────────────────────────────────────────

const STATUS_FILTER_OPTIONS: (WindowStatus | 'all')[] = [
  'all', 'draft', 'pending_approval', 'needs_reapproval',
  'approved', 'scheduled', 'in_progress', 'completed', 'cancelled',
];

export function ReportsPage() {
  const { windows, initialize } = usePatchingStore();
  useEffect(() => { void initialize(); }, [initialize]);

  const [statusFilter, setStatusFilter] = useState<WindowStatus | 'all'>('all');
  const [certWindow, setCertWindow]     = useState<PatchWindow | null>(null);

  const filtered = statusFilter === 'all'
    ? windows
    : windows.filter((w) => w.status === statusFilter);

  const rescheduled = windows.filter((w) => w.status === 'needs_reapproval').length;

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Reports</h1>
          <p className="mt-1 text-sm text-slate-400">
            Approval audit, cycle time metrics, and per-window approval certificates.
          </p>
        </div>
        {windows.length > 0 && (
          <button
            type="button"
            onClick={() => exportCSV(filtered)}
            className="btn-ghost border border-ink-600"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        )}
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Windows',    value: windows.length,                          icon: FileBarChart2,  color: 'text-slate-400' },
          { label: 'Fully Approved',   value: windows.filter((w) => w.approvalPct === 100).length, icon: CheckCircle2, color: 'text-ok-400' },
          { label: 'Rescheduled',      value: rescheduled,                             icon: CalendarRange,  color: 'text-warn-400' },
          { label: 'Avg Cycle Time',   value: avgCycleTime(windows),                   icon: Clock,          color: 'text-accent-400' },
        ].map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-slate-400">{label}</p>
              <Icon className={`h-4 w-4 ${color}`} />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{value}</p>
          </div>
        ))}
      </div>

      {windows.length === 0 ? (
        <div className="panel p-10 text-center">
          <FileBarChart2 className="mx-auto h-12 w-12 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">No data yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Reports populate once patch windows have been created.
          </p>
        </div>
      ) : (
        <>
          {/* Status filter */}
          <div className="flex flex-wrap gap-1">
            {STATUS_FILTER_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                  statusFilter === s
                    ? 'bg-accent-500 text-ink-950'
                    : 'bg-ink-800 text-slate-400 hover:bg-ink-700 hover:text-white'
                }`}
              >
                {s === 'all' ? `All (${windows.length})` : `${STATUS_LABELS[s]} (${windows.filter((w) => w.status === s).length})`}
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="panel overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-ink-700 text-[11px] font-semibold uppercase tracking-widest text-ink-500">
                  <th className="px-4 py-3">Site</th>
                  <th className="px-4 py-3">System</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Start</th>
                  <th className="px-4 py-3">End</th>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Approval</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">CHG #</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((w) => (
                  <tr key={w.id} className="border-t border-ink-800 hover:bg-ink-800/40 transition-colors">
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-white">{w.site}</p>
                      <p className="text-xs text-slate-500">{ASSET_TYPE_LABELS[w.assetType]}</p>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-300">{SYSTEM_TYPE_LABELS[w.systemType]}</td>
                    <td className="px-4 py-3 text-sm text-slate-300">{PATCH_CATEGORY_LABELS[w.patchCategory]}</td>
                    <td className="px-4 py-3 text-sm text-slate-300">{fmtDate(w.startDate)}</td>
                    <td className="px-4 py-3 text-sm text-slate-300">{fmtDate(w.endDate)}</td>
                    <td className="px-4 py-3">
                      <p className="text-sm text-slate-300">{w.vendorEngineer || '—'}</p>
                      {w.contactNumber && <p className="text-xs text-slate-500">{w.contactNumber}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 rounded-full bg-ink-700">
                          <div
                            className={`h-1.5 rounded-full ${
                              w.approvalPct === 100 ? 'bg-ok-500' :
                              w.approvals && Object.values(w.approvals).some((a) => a.status === 'rejected')
                                ? 'bg-danger-500' : 'bg-warn-500'
                            }`}
                            style={{ width: `${w.approvalPct}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-400 tabular-nums">{w.approvalPct}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`pill text-[11px] ${
                        w.status === 'approved' || w.status === 'scheduled'
                          ? 'bg-ok-900/60 text-ok-300 border border-ok-700'
                          : w.status === 'needs_reapproval'
                          ? 'bg-danger-900/60 text-danger-300 border border-danger-700'
                          : w.status === 'pending_approval'
                          ? 'bg-warn-900/60 text-warn-300 border border-warn-700'
                          : 'bg-ink-700 text-slate-400'
                      }`}>
                        {STATUS_LABELS[w.status]}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      {w.chgNumber
                        ? <span className="text-ok-400">{w.chgNumber}</span>
                        : <span className="text-slate-600">—</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => setCertWindow(w)}
                        title="View approval certificate"
                        className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-accent-400"
                      >
                        <FileText className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {certWindow && (
        <CertificateModal w={certWindow} onClose={() => setCertWindow(null)} />
      )}
    </div>
  );
}
