import { Link } from 'react-router-dom';
import {
  Database,
  Sigma,
  FlaskConical,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react';
import { useReferenceManifest } from './useReferenceManifest';

export function ReferenceIndexPage() {
  const { projectId, manifest } = useReferenceManifest();
  const cards = [
    {
      to: 'data-sources',
      icon: Database,
      label: 'Data Sources',
      hint: `${manifest.dataSources.nodes.length} nodes · ${manifest.dataSources.edges.length} edges`,
    },
    { to: 'formulas',   icon: Sigma,        label: 'Formulas',     hint: `${manifest.formulas.length} entries` },
    { to: 'test-cases', icon: FlaskConical, label: 'Test Cases',   hint: `${manifest.testCases.length} cases` },
    { to: 'scoring',    icon: ShieldCheck,  label: 'Scoring',      hint: `${manifest.validation.length} criteria` },
  ];
  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold text-white">{manifest.engineName} · Reference</h2>
        <p className="text-sm text-slate-400">
          Engineer-grade documentation for inputs, math, tests, and audits.
        </p>
      </header>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map(({ to, icon: Icon, label, hint }) => (
          <Link
            key={to}
            to={`/p/${projectId}/ref/${to}`}
            className="panel panel-hover group flex items-center gap-3 p-4"
          >
            <span className="grid h-10 w-10 place-items-center rounded-lg border border-ink-600 bg-ink-850 text-accent-400">
              <Icon className="h-5 w-5" />
            </span>
            <span className="flex-1">
              <div className="font-medium text-white">{label}</div>
              <div className="text-xs text-slate-400">{hint}</div>
            </span>
            <ArrowRight className="h-4 w-4 text-slate-500 group-hover:translate-x-0.5 group-hover:text-accent-400" />
          </Link>
        ))}
      </div>
    </div>
  );
}
