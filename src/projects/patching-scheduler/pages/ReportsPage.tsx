import { FileBarChart2 } from 'lucide-react';

export function ReportsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">Reports</h1>
        <p className="mt-1 text-sm text-slate-400">
          Approval audit logs, monthly patch summaries, and certificate exports.
        </p>
      </div>

      <div className="panel p-10 text-center">
        <FileBarChart2 className="mx-auto h-12 w-12 text-ink-600" />
        <p className="mt-4 font-medium text-slate-300">No data yet</p>
        <p className="mt-1 text-sm text-slate-500">
          Reports will populate once patch windows have been created and approved.
        </p>
      </div>
    </div>
  );
}
