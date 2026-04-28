import { NavLink } from 'react-router-dom';
import { Database, GitBranch, BarChart2, Activity } from 'lucide-react';

const NAV = [
  { to: 'data-sources',       label: 'Data Sources',        icon: Database },
  { to: 'knowledge-graph',    label: 'Knowledge Graph',     icon: GitBranch },
  { to: 'data-quality',       label: 'Data Quality',        icon: BarChart2 },
  { to: 'integration-status', label: 'Integration Status',  icon: Activity },
];

export function Sidebar() {
  return (
    <nav className="flex w-56 shrink-0 flex-col gap-1 border-r border-ink-700 bg-ink-900/60 p-3">
      <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
        Silo 2
      </p>
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
              isActive
                ? 'bg-ink-800 text-accent shadow-glow'
                : 'text-slate-300 hover:bg-ink-800 hover:text-white'
            }`
          }
        >
          <Icon className="h-4 w-4" />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  );
}
