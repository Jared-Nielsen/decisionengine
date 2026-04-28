import { Plus, CalendarClock } from 'lucide-react';

export function SchedulePage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-white">Patch Windows</h1>
          <p className="mt-1 text-sm text-slate-400">
            Create and manage DeltaV / Wonderware patching windows for all sites.
          </p>
        </div>
        <button type="button" className="btn-primary" disabled>
          <Plus className="h-4 w-4" />
          New Patch Window
        </button>
      </div>

      <div className="panel p-10 text-center">
        <CalendarClock className="mx-auto h-12 w-12 text-ink-600" />
        <p className="mt-4 font-medium text-slate-300">No patch windows scheduled</p>
        <p className="mt-1 text-sm text-slate-500">
          Create a new patch window to begin the multi-role approval workflow.
        </p>
      </div>
    </div>
  );
}
