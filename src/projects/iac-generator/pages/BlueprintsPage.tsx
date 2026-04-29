import { Layers, Shield, Factory, Droplets } from 'lucide-react';
import { BLUEPRINTS, SECTOR_LABELS, type BlueprintSector } from '../data/blueprints';

const SECTOR_ICON: Record<BlueprintSector, typeof Layers> = {
  midstream: Droplets,
  downstream: Factory,
  common: Shield,
};

const SECTOR_ORDER: BlueprintSector[] = ['midstream', 'downstream', 'common'];

const SECTOR_DESC: Record<BlueprintSector, string> = {
  midstream: 'Transport & Storage — pipeline operations, tank terminals, SCADA systems.',
  downstream: 'Refining & Chemicals — predictive maintenance, digital twins, operator interfaces.',
  common: 'Shared governance blueprints applicable across all sectors.',
};

export function BlueprintsPage() {
  return (
    <div className="space-y-6">
      <header>
        <h2 className="text-xl font-semibold text-white">Architecture Blueprints</h2>
        <p className="text-sm text-slate-400">
          Nine pre-built architectural blueprints for Midstream and Downstream Azure deployments.
          Each blueprint maps to a versioned corporate Terraform module.
        </p>
      </header>

      {SECTOR_ORDER.map((sector) => {
        const Icon = SECTOR_ICON[sector];
        const bps = BLUEPRINTS.filter((b) => b.sector === sector);

        return (
          <section key={sector}>
            <div className="mb-3 flex items-center gap-2">
              <Icon className="h-4 w-4 text-accent-400" />
              <h3 className="text-sm font-semibold text-white">{SECTOR_LABELS[sector]}</h3>
              <span className="text-xs text-slate-500">— {SECTOR_DESC[sector]}</span>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              {bps.map((bp) => (
                <div key={bp.id} className="panel panel-hover">
                  <div className="border-b border-ink-700 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[10px] text-slate-500">BP{bp.num}</span>
                        <h4 className="text-sm font-semibold text-white leading-snug">{bp.name}</h4>
                      </div>
                      <span className="pill border border-ink-600 bg-ink-800 text-[10px] text-slate-400 shrink-0">
                        v{bp.moduleVersion}
                      </span>
                    </div>
                    <code className="mt-1 block text-[10px] text-accent-400">{bp.module}</code>
                  </div>

                  <div className="p-4 space-y-3">
                    <p className="text-xs leading-relaxed text-slate-400">{bp.description}</p>

                    <div>
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Azure Services
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {bp.services.map((svc) => (
                          <span
                            key={svc}
                            className="pill border border-ink-600 bg-ink-800 text-[10px] text-slate-300"
                          >
                            {svc}
                          </span>
                        ))}
                      </div>
                    </div>

                    {bp.securityNotes.length > 0 && (
                      <div>
                        <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Security Controls
                        </p>
                        <ul className="space-y-1">
                          {bp.securityNotes.map((note, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="mt-0.5 text-[10px] text-ok">✓</span>
                              <span className="text-[11px] leading-snug text-slate-400">{note}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })}

      <div className="panel p-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
          Module Registry
        </p>
        <p className="text-xs text-slate-400 mb-3">
          All modules are sourced from the corporate Terraform private registry at{' '}
          <code className="text-accent-400">app.terraform.io/company</code>. Each module enforces
          company-standard security baselines, resource tagging, diagnostic logging, and SKU
          constraints — operators cannot override these defaults.
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-[11px]">
            <thead>
              <tr className="border-b border-ink-700 text-left">
                <th className="pb-1.5 pr-4 font-medium text-slate-500">#</th>
                <th className="pb-1.5 pr-4 font-medium text-slate-500">Module</th>
                <th className="pb-1.5 pr-4 font-medium text-slate-500">Version</th>
                <th className="pb-1.5 font-medium text-slate-500">Sector</th>
              </tr>
            </thead>
            <tbody>
              {BLUEPRINTS.map((bp) => (
                <tr key={bp.id} className="border-b border-ink-700/40 last:border-0">
                  <td className="py-1.5 pr-4 font-mono text-slate-500">BP{bp.num}</td>
                  <td className="py-1.5 pr-4 font-mono text-accent-400">{bp.module}</td>
                  <td className="py-1.5 pr-4 font-mono text-slate-300">~&gt; {bp.moduleVersion}</td>
                  <td className="py-1.5 text-slate-400">{SECTOR_LABELS[bp.sector]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
