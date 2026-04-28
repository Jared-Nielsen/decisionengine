import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useEVOStore } from '../stores/useEVOStore';

export function EVOLayout() {
  const initialize = useEVOStore((s) => s.initialize);
  const reset = useEVOStore((s) => s.reset);
  const loaded = useEVOStore((s) => s.loaded);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return (
    <div className="mx-auto flex max-w-[1600px]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center gap-3 border-b border-ink-700 bg-ink-900/40 px-4 py-2">
          <span className="text-xs uppercase tracking-wider text-slate-400">
            EVO · Silo 2 — Data Foundation &amp; Integration
          </span>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={() => void reset()} className="btn-ghost text-xs">
              Reload demo data
            </button>
          </div>
        </div>
        <div className="min-w-0 flex-1 p-4">
          {loaded ? <Outlet /> : <div className="text-slate-400">Loading EVO dataset…</div>}
        </div>
      </div>
    </div>
  );
}
