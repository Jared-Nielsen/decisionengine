import { useEffect, useState } from 'react';
import {
  FileBarChart2, Download, CheckCircle2, AlertTriangle,
  Clock, CalendarRange, FileText, ShieldCheck, Trash2, Printer, Search,
} from 'lucide-react';
import { usePatchingStore } from '../stores/usePatchingStore';
import { useVendorFilter } from '../stores/useSessionStore';
import { useAuditStore } from '../stores/useAuditStore';
import type { PatchWindow, WindowStatus, AuditEventType, PatchCycle } from '../types';
import {
  APPROVER_ROLES, ROLE_LABELS, STATUS_LABELS,
  ASSET_TYPE_LABELS, SYSTEM_TYPE_LABELS, PATCH_CATEGORY_LABELS,
  PATCH_CYCLE_LABELS, AUDIT_EVENT_LABELS, AUDIT_RETENTION_YEARS,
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

// ── PDF summary report ────────────────────────────────────────────────────────

function printReport(windows: PatchWindow[], title: string) {
  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  const rows = windows.map((w) => `
    <tr>
      <td>${w.site}</td>
      <td>${ASSET_TYPE_LABELS[w.assetType]}</td>
      <td>${SYSTEM_TYPE_LABELS[w.systemType]}</td>
      <td>${PATCH_CATEGORY_LABELS[w.patchCategory]}</td>
      <td>${w.patchCycle ? `${PATCH_CYCLE_LABELS[w.patchCycle]} ${w.cycleYear ?? ''}` : '—'}</td>
      <td>${fmtDate(w.startDate)}</td>
      <td>${fmtDate(w.endDate)}</td>
      <td>${w.vendorEngineer || '—'}</td>
      <td style="font-weight:600;color:${w.approvalPct === 100 ? '#166534' : w.approvalPct > 0 ? '#854d0e' : '#555'}">${w.approvalPct}%</td>
      <td>${STATUS_LABELS[w.status]}</td>
      <td>${w.chgNumber || '—'}</td>
    </tr>`).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${title}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 12px; color: #111; padding: 32px 40px; }
    h1 { font-size: 18px; margin-bottom: 4px; }
    .meta { color: #666; font-size: 11px; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; font-size: 11px; }
    th { background: #f4f4f4; text-align: left; padding: 5px 8px; border: 1px solid #ddd;
         font-size: 10px; text-transform: uppercase; letter-spacing: 0.06em; color: #555; }
    td { padding: 5px 8px; border: 1px solid #ddd; vertical-align: top; }
    tr:nth-child(even) td { background: #fafafa; }
    .footer { margin-top: 24px; font-size: 10px; color: #aaa; border-top: 1px solid #eee; padding-top: 10px; }
    @media print { @page { margin: 0.5in; size: landscape; } }
  </style>
</head>
<body>
  <h1>${title}</h1>
  <p class="meta">Generated ${new Date().toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })} · ${windows.length} record${windows.length !== 1 ? 's' : ''}</p>
  <table>
    <thead>
      <tr>
        <th>Site</th><th>Asset Type</th><th>System</th><th>Category</th>
        <th>Cycle</th><th>Start</th><th>End</th><th>Vendor</th>
        <th>Approval</th><th>Status</th><th>CHG #</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
  <div class="footer">PatchDesk — OT Patch Scheduling & Approval Portal</div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=1100,height=750');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

// ── Approval certificate modal ────────────────────────────────────────────────

function printCertificate(w: PatchWindow) {
  const fmt = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  const fmtTs = (s?: string) =>
    s ? new Date(s).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }) : '—';

  const approvalRows = APPROVER_ROLES.map((role) => {
    const rec = w.approvals[role];
    const decision =
      rec.status === 'approved' ? '✓ Approved' :
      rec.status === 'rejected' ? '✗ Rejected' :
      '⋯ Pending';
    const decisionColor =
      rec.status === 'approved' ? '#166534' :
      rec.status === 'rejected' ? '#991b1b' : '#854d0e';
    return `<tr>
      <td>${ROLE_LABELS[role]}</td>
      <td>${rec.approverName || '—'}</td>
      <td style="color:${decisionColor};font-weight:600">${decision}</td>
      <td>${fmtTs(rec.decidedAt)}</td>
      ${rec.comment ? `<td style="font-style:italic;color:#555">${rec.comment}</td>` : '<td>—</td>'}
    </tr>`;
  }).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Approval Certificate — ${w.site}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, Helvetica, sans-serif; font-size: 13px; color: #111; padding: 40px 48px; max-width: 780px; margin: 0 auto; }
    .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: #888; font-weight: 700; }
    h1 { font-size: 22px; margin: 4px 0 2px; }
    .subtitle { color: #555; font-size: 13px; margin-bottom: 24px; }
    .section-title { font-size: 10px; text-transform: uppercase; letter-spacing: 0.12em; color: #888; font-weight: 700; border-bottom: 1px solid #ddd; padding-bottom: 4px; margin: 20px 0 10px; }
    .field-grid { display: grid; grid-template-columns: 160px 1fr; gap: 4px 12px; }
    .field-label { color: #666; }
    table { width: 100%; border-collapse: collapse; margin-top: 4px; }
    th { background: #f4f4f4; text-align: left; padding: 6px 8px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #555; border: 1px solid #ddd; }
    td { padding: 6px 8px; border: 1px solid #ddd; vertical-align: top; }
    tr:nth-child(even) td { background: #fafafa; }
    .stamp { margin-top: 24px; padding: 14px 16px; border: 2px solid #166534; border-radius: 6px; background: #f0fdf4; }
    .stamp p { color: #166534; font-size: 13px; line-height: 1.5; }
    .footer { margin-top: 32px; font-size: 11px; color: #aaa; border-top: 1px solid #eee; padding-top: 12px; }
    @media print { @page { margin: 0.5in; } }
  </style>
</head>
<body>
  <p class="label">OT Patch Scheduling &amp; Approval Portal — Approval Certificate</p>
  <h1>${w.site}</h1>
  <p class="subtitle">${ASSET_TYPE_LABELS[w.assetType]} · ${SYSTEM_TYPE_LABELS[w.systemType]} · ${PATCH_CATEGORY_LABELS[w.patchCategory]}</p>

  <p class="section-title">Patch Window Details</p>
  <div class="field-grid">
    <span class="field-label">Proposed Start</span><span>${fmt(w.startDate)}</span>
    <span class="field-label">Proposed End</span><span>${fmt(w.endDate)}</span>
    <span class="field-label">Arrival Time</span><span>${w.arrivalTime}</span>
    <span class="field-label">Controller Flash</span><span>${w.controllerFlash ? 'Yes — brief process interruption required' : 'No'}</span>
    <span class="field-label">Vendor Engineer</span><span>${w.vendorEngineer || '—'}</span>
    <span class="field-label">Contact Number</span><span>${w.contactNumber || '—'}</span>
    <span class="field-label">ServiceNow CHG</span><span>${w.chgNumber || 'Not yet assigned'}</span>
    <span class="field-label">Overall Status</span><span>${STATUS_LABELS[w.status]}</span>
  </div>

  <p class="section-title">Approval Record (${w.approvalPct}% complete)</p>
  <table>
    <thead><tr><th>Role</th><th>Approver</th><th>Decision</th><th>Date / Time</th><th>Comment</th></tr></thead>
    <tbody>${approvalRows}</tbody>
  </table>

  ${w.notes ? `<p class="section-title">Notes / Scope</p><p>${w.notes}</p>` : ''}

  ${w.approvalPct === 100 ? `
  <div class="stamp">
    <p><strong>✓ All Required Approvals Collected</strong><br/>
    This certificate serves as the official record of stakeholder approval and communication
    for the above OT patch window, in accordance with company change management policy.</p>
  </div>` : ''}

  <div class="footer">
    Generated by PatchDesk · ${new Date().toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
  </div>
</body>
</html>`;

  const win = window.open('', '_blank', 'width=860,height=700');
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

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
          <button
            type="button"
            onClick={() => printCertificate(w)}
            className="btn-primary text-sm"
          >
            <Printer className="h-4 w-4" /> Print / Save as PDF
          </button>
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

// ── Audit log tab ─────────────────────────────────────────────────────────────

const EVENT_COLORS: Record<AuditEventType, string> = {
  window_created:         'text-slate-400',
  submitted_for_approval: 'text-warn-400',
  role_approved:          'text-ok-400',
  role_rejected:          'text-danger-400',
  all_approved:           'text-ok-300',
  rescheduled:            'text-warn-300',
  chg_linked:             'text-accent-400',
  status_changed:         'text-slate-300',
  window_deleted:         'text-danger-300',
  reminder:               'text-warn-400',
  escalation:             'text-danger-400',
};

function exportAuditCSV(entries: ReturnType<typeof useAuditStore.getState>['entries']) {
  const header = ['Timestamp', 'Site', 'Event', 'Actor', 'Role', 'Detail', 'Window ID'];
  const rows = entries.map((e) => [
    new Date(e.timestamp).toLocaleString(),
    e.site,
    AUDIT_EVENT_LABELS[e.eventType],
    e.actor,
    e.role ?? '',
    e.detail ?? '',
    e.windowId,
  ]);
  const csv = [header, ...rows]
    .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), {
    href: url,
    download: `audit-log-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}

function AuditLogTab() {
  const { entries, initialize, purgeOld, clearAll } = useAuditStore();
  useEffect(() => { void initialize(); }, [initialize]);

  const [siteFilter, setSiteFilter]   = useState('');
  const [eventFilter, setEventFilter] = useState<AuditEventType | 'all'>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const sites = [...new Set(entries.map((e) => e.site))].sort();

  const filtered = entries
    .filter((e) => {
      if (siteFilter && e.site !== siteFilter) return false;
      if (eventFilter !== 'all' && e.eventType !== eventFilter) return false;
      return true;
    })
    .slice()
    .reverse(); // newest first

  const oldest = entries.length
    ? new Date(Math.min(...entries.map((e) => new Date(e.timestamp).getTime())))
        .toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : null;

  const retentionDate = (() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - AUDIT_RETENTION_YEARS);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  })();

  return (
    <div className="space-y-5">
      {/* Retention banner */}
      <div className="rounded-lg border border-ink-700 bg-ink-900/50 px-4 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-5 w-5 text-ok-400 shrink-0" />
          <div>
            <p className="text-sm font-medium text-white">
              {AUDIT_RETENTION_YEARS}-Year Audit Retention
            </p>
            <p className="text-xs text-slate-500">
              {entries.length} entries retained · oldest: {oldest ?? '—'} ·
              auto-purge entries before {retentionDate}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={purgeOld}
            className="btn-ghost text-xs border border-ink-600">
            Purge Old Entries
          </button>
          {entries.length > 0 && (
            confirmClear ? (
              <div className="flex items-center gap-1">
                <span className="text-xs text-danger-400">Confirm clear all?</span>
                <button type="button" onClick={() => { clearAll(); setConfirmClear(false); }}
                  className="btn bg-danger-700 text-white hover:bg-danger-600 text-xs">Yes</button>
                <button type="button" onClick={() => setConfirmClear(false)} className="btn-ghost text-xs">No</button>
              </div>
            ) : (
              <button type="button" onClick={() => setConfirmClear(true)}
                className="rounded p-1 text-slate-600 hover:bg-ink-700 hover:text-danger-400">
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>
      </div>

      {/* Filters + export */}
      <div className="flex flex-wrap items-center gap-2">
        <select className="input-field text-sm" value={siteFilter}
          onChange={(e) => setSiteFilter(e.target.value)}>
          <option value="">All sites</option>
          {sites.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input-field text-sm" value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value as AuditEventType | 'all')}>
          <option value="all">All events</option>
          {(Object.keys(AUDIT_EVENT_LABELS) as AuditEventType[]).map((ev) => (
            <option key={ev} value={ev}>{AUDIT_EVENT_LABELS[ev]}</option>
          ))}
        </select>
        <span className="text-xs text-slate-500 ml-1">{filtered.length} entries</span>
        {filtered.length > 0 && (
          <button type="button" onClick={() => exportAuditCSV(filtered)}
            className="btn-ghost border border-ink-600 text-xs ml-auto">
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div className="panel p-10 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-ink-600" />
          <p className="mt-4 font-medium text-slate-300">No audit entries yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Every approval action, schedule change, and status update is recorded here automatically.
          </p>
        </div>
      ) : (
        <div className="panel overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-ink-700 text-[11px] font-semibold uppercase tracking-widest text-ink-500">
                <th className="px-4 py-2.5">Timestamp</th>
                <th className="px-4 py-2.5">Site</th>
                <th className="px-4 py-2.5">Event</th>
                <th className="px-4 py-2.5">Actor</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Detail</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.id} className="border-t border-ink-800 hover:bg-ink-800/30 transition-colors">
                  <td className="px-4 py-2.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">
                    {new Date(e.timestamp).toLocaleString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                      hour: 'numeric', minute: '2-digit',
                    })}
                  </td>
                  <td className="px-4 py-2.5 text-sm text-slate-300">{e.site}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs font-medium ${EVENT_COLORS[e.eventType]}`}>
                      {AUDIT_EVENT_LABELS[e.eventType]}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-sm text-slate-300">{e.actor}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">
                    {e.role ? <span className="pill bg-ink-800 border border-ink-600 text-slate-400">{e.role}</span> : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-slate-400 max-w-xs truncate" title={e.detail}>
                    {e.detail ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Main page ────────────────────────────────────────────────────────────────

const STATUS_FILTER_OPTIONS: (WindowStatus | 'all')[] = [
  'all', 'draft', 'pending_approval', 'needs_reapproval',
  'approved', 'scheduled', 'in_progress', 'completed', 'cancelled',
];

type ReportTab = 'summary' | 'audit';

export function ReportsPage() {
  const { windows: allWindows, initialize } = usePatchingStore();
  const { filterWindows } = useVendorFilter();
  useEffect(() => { void initialize(); }, [initialize]);

  const windows = filterWindows(allWindows);

  const [activeTab, setActiveTab]       = useState<ReportTab>('summary');
  const [statusFilter, setStatusFilter] = useState<WindowStatus | 'all'>('all');
  const [cycleFilter, setCycleFilter]   = useState<`${PatchCycle}-${number}` | 'all'>('all');
  const [search, setSearch]             = useState('');
  const [certWindow, setCertWindow]     = useState<PatchWindow | null>(null);

  const cycleOptions = [...new Set(
    windows
      .filter((w) => w.patchCycle && w.cycleYear)
      .map((w) => `${w.patchCycle}-${w.cycleYear}` as `${PatchCycle}-${number}`),
  )].sort();

  const filtered = windows.filter((w) => {
    if (statusFilter !== 'all' && w.status !== statusFilter) return false;
    if (cycleFilter !== 'all' && `${w.patchCycle}-${w.cycleYear}` !== cycleFilter) return false;
    if (search && !w.site.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const rescheduled = windows.filter((w) => w.status === 'needs_reapproval').length;

  const fmtDate = (s: string) =>
    new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Reports</h1>
          <p className="mt-1 text-sm text-slate-400">
            Approval summaries, cycle time metrics, certificates, and compliance audit log.
          </p>
        </div>
        {activeTab === 'summary' && windows.length > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => exportCSV(filtered)}
              className="btn-ghost border border-ink-600 text-sm">
              <Download className="h-4 w-4" /> Export CSV
            </button>
            <button type="button"
              onClick={() => printReport(filtered, `Patch Windows Report — ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`)}
              className="btn-ghost border border-ink-600 text-sm">
              <Printer className="h-4 w-4" /> Print / PDF
            </button>
          </div>
        )}
      </div>

      {/* Inner tab bar */}
      <div className="flex gap-1 border-b border-ink-700">
        {([
          { id: 'summary' as ReportTab, label: 'Summary & Windows', icon: FileBarChart2 },
          { id: 'audit'   as ReportTab, label: 'Audit Log',         icon: ShieldCheck  },
        ]).map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" onClick={() => setActiveTab(id)}
            className={`flex items-center gap-1.5 rounded-t-md px-3 py-2 text-sm font-medium transition-colors -mb-px ${
              activeTab === id
                ? 'border border-b-ink-950 border-ink-700 bg-ink-950 text-white'
                : 'text-slate-400 hover:text-white'
            }`}>
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'audit' && <AuditLogTab />}

      {activeTab === 'summary' && (
        <>
          {/* Summary metrics */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: 'Total Windows',  value: windows.length,                                          icon: FileBarChart2, color: 'text-slate-400' },
              { label: 'Fully Approved', value: windows.filter((w) => w.approvalPct === 100).length,     icon: CheckCircle2,  color: 'text-ok-400'    },
              { label: 'Rescheduled',    value: rescheduled,                                             icon: CalendarRange, color: 'text-warn-400'  },
              { label: 'Avg Cycle Time', value: avgCycleTime(windows),                                   icon: Clock,         color: 'text-accent-400'},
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
              {/* Search + cycle filter */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 pointer-events-none" />
                  <input
                    className="input-field pl-8 w-48 text-sm"
                    placeholder="Search site…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                {cycleOptions.length > 0 && (
                  <select className="input-field text-sm" value={cycleFilter}
                    onChange={(e) => setCycleFilter(e.target.value as typeof cycleFilter)}>
                    <option value="all">All cycles</option>
                    {cycleOptions.map((opt) => {
                      const [cycle, year] = opt.split('-') as [PatchCycle, string];
                      return (
                        <option key={opt} value={opt}>
                          {PATCH_CYCLE_LABELS[cycle]} {year}
                        </option>
                      );
                    })}
                  </select>
                )}
                <span className="text-xs text-slate-500">{filtered.length} of {windows.length} windows</span>
              </div>

              {/* Status filter */}
              <div className="flex flex-wrap gap-1">
                {STATUS_FILTER_OPTIONS.map((s) => (
                  <button key={s} type="button" onClick={() => setStatusFilter(s)}
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                      statusFilter === s
                        ? 'bg-accent-500 text-ink-950'
                        : 'bg-ink-800 text-slate-400 hover:bg-ink-700 hover:text-white'
                    }`}>
                    {s === 'all'
                      ? `All (${windows.length})`
                      : `${STATUS_LABELS[s]} (${windows.filter((w) => w.status === s).length})`}
                  </button>
                ))}
              </div>

              {/* Windows table */}
              <div className="panel overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-ink-700 text-[11px] font-semibold uppercase tracking-widest text-ink-500">
                      <th className="px-4 py-3">Site</th>
                      <th className="px-4 py-3">System</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Cycle</th>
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
                        <td className="px-4 py-3 text-xs text-slate-400">
                          {w.patchCycle
                            ? <span className={w.patchCycle === 'spring' ? 'text-ok-400' : 'text-warn-400'}>
                                {PATCH_CYCLE_LABELS[w.patchCycle]} {w.cycleYear}
                              </span>
                            : <span className="text-slate-600">—</span>}
                        </td>
                        <td className="px-4 py-3 text-sm text-slate-300">{fmtDate(w.startDate)}</td>
                        <td className="px-4 py-3 text-sm text-slate-300">{fmtDate(w.endDate)}</td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-slate-300">{w.vendorEngineer || '—'}</p>
                          {w.contactNumber && <p className="text-xs text-slate-500">{w.contactNumber}</p>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-16 h-1.5 rounded-full bg-ink-700">
                              <div className={`h-1.5 rounded-full ${
                                w.approvalPct === 100 ? 'bg-ok-500' :
                                Object.values(w.approvals).some((a) => a.status === 'rejected')
                                  ? 'bg-danger-500' : 'bg-warn-500'
                              }`} style={{ width: `${w.approvalPct}%` }} />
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
                            : <span className="text-slate-600">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <button type="button" onClick={() => setCertWindow(w)}
                            title="View approval certificate"
                            className="rounded p-1 text-slate-500 hover:bg-ink-700 hover:text-accent-400">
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
        </>
      )}

      {certWindow && (
        <CertificateModal w={certWindow} onClose={() => setCertWindow(null)} />
      )}
    </div>
  );
}
