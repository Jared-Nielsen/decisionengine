import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { useIpWatcherStore } from '../stores/useIpWatcherStore';

export function IpWatcherLayout() {
  const initialize = useIpWatcherStore((s) => s.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <div className="mx-auto flex max-w-[1600px]">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center border-b border-ink-700 bg-ink-900/40 px-4 py-2">
          <span className="text-xs uppercase tracking-wider text-slate-400">IP Watcher</span>
          <span className="ml-auto text-xs text-slate-500">
            Marathon Petroleum · Exposure Risk Scoring Engine
          </span>
        </div>
        <div className="min-w-0 flex-1 p-4">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
