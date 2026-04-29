import { useMemo } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { projects, projectsById } from '@/projects/registry';
import type { ProjectManifest } from '@/projects/types';

/**
 * Reference left nav lists ONLY decision engines.
 * The reference sections (Data Sources / Formulas / Test Cases / etc.) are
 * reached via the top-right "Reference" dropdown so we don't duplicate them
 * on the page.
 */

const REF_TABS = [
  'data-sources',
  'formulas',
  'test-cases',
  'scoring',
  'cdf-map',
  'deployment',
  'glossary',
  'standards',
  'changelog',
  'health',
  'api',
  'shortcuts',
];

export function ReferenceLayout() {
  const location = useLocation();
  const m = location.pathname.match(/^\/p\/([^/]+)/);
  const projectId = m?.[1] ?? '';
  const project = projectsById[projectId];
  const enginesWithRef = useMemo(() => projects.filter((p) => p.reference), []);

  if (!project) {
    return <div className="p-6 text-slate-400">Unknown project.</div>;
  }

  // Preserve the active tab when switching engines.
  const activeTab = REF_TABS.find((t) => location.pathname.includes(`/ref/${t}`)) ?? 'data-sources';

  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-[1600px]">
      <aside className="flex w-60 shrink-0 flex-col gap-4 border-r border-ink-700 bg-ink-900/60 p-3">
        <NavLink
          to={`/p/${project.id}/${project.defaultChild}`}
          className="flex items-center gap-2 rounded-md border border-ink-700 bg-ink-850 px-3 py-2 text-xs text-slate-300 hover:bg-ink-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {project.name}
        </NavLink>

        <div>
          <div className="mb-1 px-1 text-[10px] uppercase tracking-wider text-slate-500">
            Decision engines
          </div>
          <ul className="space-y-0.5">
            {enginesWithRef.map((p) => (
              <EngineNavLink key={p.id} engine={p} active={p.id === project.id} tab={activeTab} />
            ))}
          </ul>
          <p className="mt-2 px-1 text-[10px] leading-snug text-slate-500">
            Switch engines to view their reference sections. Pick a section from
            the <span className="text-slate-300">Reference</span> menu in the
            top-right.
          </p>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4">
        <Outlet />
      </main>
    </div>
  );
}

function EngineNavLink({
  engine,
  active,
  tab,
}: {
  engine: ProjectManifest;
  active: boolean;
  tab: string;
}) {
  const Icon = engine.icon;
  return (
    <li>
      <NavLink
        to={`/p/${engine.id}/ref/${tab}`}
        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors ${
          active
            ? 'border border-accent-500/40 bg-accent-500/10 text-white'
            : 'text-slate-300 hover:bg-ink-800 hover:text-white'
        }`}
      >
        <Icon className="h-3.5 w-3.5 text-accent-400" />
        <span className="flex-1 truncate">{engine.name}</span>
      </NavLink>
    </li>
  );
}
