import { Link, useLocation } from 'react-router-dom';
import { Activity } from 'lucide-react';
import { ProjectDropdown } from './ProjectDropdown';
import { ReferenceDropdown } from './ReferenceDropdown';
import { projectsById } from '@/projects/registry';

export function TopBar() {
  const location = useLocation();
  const match = location.pathname.match(/^\/p\/([^/]+)/);
  const activeProjectId = match?.[1];
  const activeProject = activeProjectId ? projectsById[activeProjectId] : undefined;

  return (
    <header className="sticky top-0 z-30 border-b border-ink-700 bg-ink-950/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1600px] items-center gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 text-slate-100 hover:text-white">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-accent-500 text-ink-950 shadow-glow">
            <Activity className="h-4 w-4" strokeWidth={2.5} />
          </span>
          <span className="font-semibold tracking-tight">Midstream Portal</span>
        </Link>

        <span className="text-ink-500">/</span>

        <ProjectDropdown activeProject={activeProject} />

        <div className="ml-auto flex items-center gap-3">
          <ReferenceDropdown />
          <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
            <span>v0.1.0</span>
            <span>·</span>
            <span>Client-only</span>
          </div>
        </div>
      </div>
    </header>
  );
}
