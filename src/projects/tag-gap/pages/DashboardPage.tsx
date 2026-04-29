import { useTagGapStore } from '../stores/useTagGapStore';
import { mustHaveCoveragePercent } from '../lib/gapAnalyzer';
import { Building2, AlertTriangle, DollarSign, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

function coverageColor(pct: number): string {
  if (pct >= 90) return 'text-ok';
  if (pct >= 65) return 'text-warn';
  return 'text-danger';
}

function coverageBg(pct: number): string {
  if (pct >= 90) return 'bg-ok/10 border-ok/20';
  if (pct >= 65) return 'bg-warn/10 border-warn/20';
  return 'bg-danger/10 border-danger/20';
}

export function DashboardPage() {
  const sites = useTagGapStore((s) => s.sites);
  const navigate = useNavigate();

  const allCompressors = sites.flatMap((s) => s.compressors);
  const analyzed = allCompressors.filter((c) => c.analysisComplete);
  const totalMissingMustHave = analyzed.reduce((n, c) => n + c.mustHaveMissing, 0);
  const totalRecommendedCost = analyzed.reduce((n, c) => n + c.recommendedApproachCost, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">ECHO Tag Gap Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          Fleet-wide coverage of ECHO Data Points Library across all sites and compressors.
        </p>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <KpiCard icon={Building2} label="Sites" value={sites.length} />
        <KpiCard icon={Building2} label="Compressors" value={allCompressors.length} />
        <KpiCard
          icon={AlertTriangle}
          label="Must-Have Gaps"
          value={totalMissingMustHave}
          valueClass={totalMissingMustHave > 0 ? 'text-danger' : 'text-ok'}
        />
        <KpiCard
          icon={DollarSign}
          label="Total Remediation Est."
          value={`$${(totalRecommendedCost / 1000).toFixed(0)}k`}
          valueClass="text-accent"
        />
      </div>

      {/* Per-site cards */}
      <div className="grid gap-4 lg:grid-cols-2">
        {sites.map((site) => (
          <div
            key={site.id}
            className="rounded-lg border border-ink-700 bg-ink-900 p-5 space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="font-semibold text-white">{site.name}</h2>
                <p className="text-xs text-slate-400">{site.location} · {dcsLabel(site.dcsType)}</p>
              </div>
              <button
                onClick={() => navigate('../gap-analysis')}
                className="text-xs text-accent hover:underline"
              >
                View gaps →
              </button>
            </div>

            <div className="space-y-2">
              {site.compressors.map((comp) => {
                const pct = comp.analysisComplete ? mustHaveCoveragePercent(comp) : null;
                return (
                  <div
                    key={comp.id}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                      pct !== null ? coverageBg(pct) : 'border-ink-700 bg-ink-800/40'
                    }`}
                  >
                    <div>
                      <span className="font-medium text-white">{comp.name}</span>
                      <span className="ml-2 text-xs text-slate-400">
                        {comp.type} · {comp.stages}-stage
                      </span>
                    </div>
                    {pct !== null ? (
                      <div className="text-right">
                        <span className={`font-semibold ${coverageColor(pct)}`}>{pct}%</span>
                        <p className="text-[10px] text-slate-400">must-have coverage</p>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-500">No tags uploaded</span>
                    )}
                  </div>
                );
              })}
              {site.compressors.length === 0 && (
                <p className="text-xs text-slate-500 italic">No compressors configured</p>
              )}
            </div>
          </div>
        ))}
        {sites.length === 0 && (
          <div className="col-span-2 rounded-lg border border-dashed border-ink-700 p-10 text-center text-slate-500">
            No sites configured yet. Go to <strong className="text-slate-300">Sites &amp; Upload</strong> to add your first site.
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1"><CheckCircle2 className="h-3 w-3 text-ok" /> ≥90% must-have covered</span>
        <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-warn" /> 65–89% covered</span>
        <span className="flex items-center gap-1"><AlertTriangle className="h-3 w-3 text-danger" /> &lt;65% covered</span>
      </div>
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
  valueClass = 'text-white',
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  valueClass?: string;
}) {
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-900 p-4">
      <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className={`text-2xl font-bold ${valueClass}`}>{value}</p>
    </div>
  );
}

function dcsLabel(type: string): string {
  if (type === 'aveva_system_platform') return 'Aveva System Platform';
  if (type === 'emerson_deltav') return 'Emerson DeltaV';
  return 'Other DCS';
}
