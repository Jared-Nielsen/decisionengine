import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { projects } from '@/projects/registry';

export function HomePage() {
  return (
    <div className="mx-auto max-w-[1600px] px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-white">Projects</h1>
        <p className="mt-1 text-sm text-slate-400">
          Pick a sub-project from the top menu, or jump in below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => {
          const Icon = p.icon;
          return (
            <Link
              key={p.id}
              to={`/p/${p.id}`}
              className="panel panel-hover group flex flex-col gap-3 p-5"
            >
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-lg border border-ink-600 bg-ink-850 text-accent-400">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="flex-1">
                  <div className="font-semibold text-white">{p.name}</div>
                  {p.codename && (
                    <div className="text-xs italic text-slate-400">{p.codename}</div>
                  )}
                </div>
                <ArrowRight className="h-4 w-4 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-accent-400" />
              </div>
              <p className="text-sm text-slate-300">{p.description}</p>
              <div className="mt-auto pt-2 text-[11px] uppercase tracking-wider text-slate-500">
                {p.status ?? 'active'}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
