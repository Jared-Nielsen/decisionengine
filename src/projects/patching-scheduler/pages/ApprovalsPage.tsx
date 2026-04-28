import { CheckSquare } from 'lucide-react';

const ROLES = ['IT', 'I&E', 'Planner/Scheduler', 'Operations', 'Field Support', 'Cyber Engineer'];

export function ApprovalsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-white">My Approvals</h1>
        <p className="mt-1 text-sm text-slate-400">
          Patch windows awaiting your sign-off. Six roles required before scheduling.
        </p>
      </div>

      <div className="panel p-4">
        <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-ink-500">
          Approval Roles
        </p>
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <span key={r} className="pill border border-ink-600 bg-ink-800 text-slate-300">
              {r}
            </span>
          ))}
        </div>
      </div>

      <div className="panel p-10 text-center">
        <CheckSquare className="mx-auto h-12 w-12 text-ink-600" />
        <p className="mt-4 font-medium text-slate-300">No pending approvals</p>
        <p className="mt-1 text-sm text-slate-500">
          When a patch window is submitted for approval, it will appear here.
        </p>
      </div>
    </div>
  );
}
