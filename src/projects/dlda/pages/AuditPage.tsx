import { useDLDAStore } from '../stores/useDLDAStore';
import type { AuditAction } from '../types';
import { ClipboardList } from 'lucide-react';

const ACTION_COLORS: Record<AuditAction, string> = {
  plan_accepted:     'bg-ok/20 text-ok',
  plan_rejected:     'bg-danger/20 text-danger',
  manual_assign:     'bg-warn/20 text-warn',
  manual_unassign:   'bg-warn/20 text-warn',
  override:          'bg-warn/20 text-warn',
  replan:            'bg-accent/20 text-accent',
  driver_duty_change: 'bg-ink-700 text-slate-300',
};

function fmt(iso: string): string {
  const d = new Date(iso);
  return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function AuditPage() {
  const auditLog = useDLDAStore((s) => s.auditLog);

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
        <h1 className="text-lg font-semibold">Audit Log</h1>
        <span className="text-xs text-slate-400">{auditLog.length} entries</span>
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
