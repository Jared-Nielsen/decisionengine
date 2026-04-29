import { useEffect } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useRseStore } from '../stores/useRseStore';

export function RseLayout() {
  const initFromStorage = useRseStore((s) => s.initFromStorage);
  useEffect(() => { initFromStorage(); }, [initFromStorage]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Sub-nav */}
      <div className="flex shrink-0 items-center gap-1 border-b border-ink-800 bg-ink-950 px-4">
        <NavLink
          to="simulator"
          className={({ isActive }) =>
            `flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-medium transition-colors ${
              isActive
                ? 'border-danger text-danger'
                : 'border-transparent text-slate-400 hover:text-white'
            }`
          }
        >
          <Zap className="h-3.5 w-3.5" />
          Simulator
        </NavLink>
      </div>

      {/* Page content */}
      <div className="min-h-0 flex-1 overflow-y-auto p-5">
        <Outlet />
      </div>

      {/* Persistent disclaimer */}
      <div className="shrink-0 border-t border-ink-800 bg-ink-950 px-5 py-2 text-[10px] text-slate-500">
        <span className="font-semibold text-warn/70">Decision-Support Only:</span>{' '}
        This system is a decision-support tool only. All final operational decisions must be made by qualified Marathon Petroleum operations personnel. The RSE does not control any physical process equipment and does not replace mandatory operating procedures, safety protocols, or supervisory oversight.
      </div>
    </div>
  );
}
