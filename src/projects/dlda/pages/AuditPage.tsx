import { useDLDAStore } from '../stores/useDLDAStore';
import type { AuditAction } from '../types';
import { ClipboardList, Download } from 'lucide-react';

const ACTION_COLORS: Record<AuditAction, string> = {
  plan_accepted:     'bg-ok/20 text-ok',
  plan_rejected:     'bg-danger/20 text-danger',
  manual_assign:     'bg-warn/20 text-warn',
  manual_unassign:   'bg-warn/20 text-warn',
  override:          'bg-warn/20 text-warn',
  replan:            'bg-accent/20 text-accent',
  driver_duty_change: 'bg-ink-700 text-slate-300',
};

const ACTION_PRINT_COLORS: Record<AuditAction, string> = {
  plan_accepted:     '#d1fae5;color:#065f46',
  plan_rejected:     '#fee2e2;color:#991b1b',
  manual_assign:     '#fef3c7;color:#92400e',
  manual_unassign:   '#fef3c7;color:#92400e',
  override:          '#fef3c7;color:#92400e',
  replan:            '#e0f2fe;color:#075985',
  driver_duty_change: '#e5e7eb;color:#374151',
};

function fmt(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function AuditPage() {
  const auditLog = useDLDAStore((s) => s.auditLog);

  function handleExportPdf() {
    const rows = auditLog.map((entry) => {
      const [bg, color] = ACTION_PRINT_COLORS[entry.action].split(';');
      return `
        <tr>
          <td style="font-family:monospace;font-size:10px">${fmt(entry.timestamp)}</td>
          <td><span style="display:inline-block;border-radius:3px;padding:1px 6px;font-size:9px;font-weight:700;background:${bg};${color}">${entry.action}</span></td>
          <td style="font-family:monospace">${entry.orderId ?? '—'}</td>
          <td>${entry.driverId ?? '—'}</td>
          <td>${entry.userId}</td>
          <td style="max-width:200px">${entry.reason ?? '—'}</td>
        </tr>`;
    }).join('');

    const html = `
      <style>
        body { font-family: Arial, sans-serif; font-size: 11px; color: #1e1e2e; margin: 24px; }
        h1 { font-size: 16px; margin: 0 0 4px; }
        p.meta { font-size: 10px; color: #666; margin: 0 0 16px; }
        table { width: 100%; border-collapse: collapse; }
        th { background: #1e1e2e; color: #fff; text-align: left; padding: 6px 8px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; }
        td { padding: 5px 8px; border-bottom: 1px solid #e5e7eb; vertical-align: top; }
        tr:nth-child(even) td { background: #f9fafb; }
        @media print { body { margin: 0; } }
      </style>
      <h1>DLDA Audit Log</h1>
      <p class="meta">Generated ${new Date().toLocaleString()} · ${auditLog.length} entries</p>
      <table>
        <thead><tr>
          <th>Time</th><th>Action</th><th>Order</th><th>Driver</th><th>User</th><th>Reason</th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>`;

    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>DLDA Audit Log</title></head><body>${html}</body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
  }

  if (auditLog.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 bg-ink-950 text-white min-h-full p-6">
        <ClipboardList className="h-12 w-12 text-slate-600" />
        <p className="text-slate-400">No audit entries yet. Run an optimization or make manual changes to see the log.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 bg-ink-950 text-white p-6 min-h-full">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold">Audit Log</h1>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">{auditLog.length} entries</span>
          <button
            onClick={handleExportPdf}
            className="flex items-center gap-1 rounded-md border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-ink-700"
          >
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
        </div>
      </div>

      <div className="overflow-x-auto rounded border border-ink-700">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-700 bg-ink-900 text-left text-xs uppercase tracking-wider text-slate-400">
              <th className="px-3 py-2">Time</th>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Order</th>
              <th className="px-3 py-2">Driver</th>
              <th className="px-3 py-2">User</th>
              <th className="px-3 py-2">Reason</th>
            </tr>
          </thead>
          <tbody>
            {auditLog.map((entry) => (
              <tr key={entry.entryId} className="border-b border-ink-800 hover:bg-ink-900/40">
                <td className="px-3 py-2 font-mono text-xs text-slate-400">{fmt(entry.timestamp)}</td>
                <td className="px-3 py-2">
                  <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${ACTION_COLORS[entry.action]}`}>
                    {entry.action}
                  </span>
                </td>
                <td className="px-3 py-2 text-xs font-mono text-slate-300">{entry.orderId ?? '—'}</td>
                <td className="px-3 py-2 text-xs text-slate-300">{entry.driverId ?? '—'}</td>
                <td className="px-3 py-2 text-xs text-slate-400">{entry.userId}</td>
                <td className="px-3 py-2 text-xs text-slate-300 max-w-[200px] truncate">{entry.reason ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
