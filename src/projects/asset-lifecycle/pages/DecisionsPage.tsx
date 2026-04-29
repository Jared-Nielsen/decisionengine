import { ShieldAlert, AlertTriangle, Clock, Lock } from 'lucide-react';
import { useAssetLifecycleStore } from '../stores/useAssetLifecycleStore';
import type { ForecastedAsset } from '../types';

function fmt$(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

function buildRationale(a: ForecastedAsset): string {
  const parts: string[] = [];
  if (a.lifecycleStatus === 'eol') parts.push('vendor support ended');
  if (a.vulnerabilitySeverity === 'critical') parts.push('critical CVEs unpatched');
  else if (a.vulnerabilitySeverity === 'high') parts.push('high-severity vulnerabilities present');
  if (a.complianceRequired) parts.push('compliance-mandated asset');
  if (a.riskExposure === 'internet-facing') parts.push('internet-facing surface');
  if (a.riskExposure === 'ot-critical') parts.push('OT critical path');
  if (a.locationType === 'offshore') parts.push('offshore — long lead time for parts');
  if (a.nonRefreshable) parts.push('direct replacement not possible — spares/extended support required');
  return parts.length ? parts.join(' · ') : 'composite risk threshold exceeded';
}

function buildAction(a: ForecastedAsset): string {
  if (a.nonRefreshable) return 'Procure spare parts inventory; negotiate extended vendor support contract';
  if (a.lifecycleStatus === 'eol') return `Emergency replacement — budget ${fmt$(a.replacementCost)} in 2026 CAPEX`;
  if (a.lifecycleStatus === 'eol-imminent') return `Initiate procurement now — lead time may be 6–12 months`;
  return `Plan replacement in ${a.replacementYear} — add to ${a.replacementYear} budget cycle`;
}

export function DecisionsPage() {
  const forecasted = useAssetLifecycleStore((s) => s.forecasted);
  const forecast = useAssetLifecycleStore((s) => s.forecast);

  if (!forecast) return null;

  const overdue = [...forecast.assetsEol].filter((a) => !a.nonRefreshable);
  const nonRefreshableEol = forecast.assetsEol.filter((a) => a.nonRefreshable);
  const imminent = forecast.assetsAtRisk;
  const all = forecasted.filter(
    (a) => a.lifecycleStatus !== 'eol' && a.lifecycleStatus !== 'eol-imminent',
  );
  const totalEmergencyCapex = overdue.reduce((s, a) => s + a.replacementCost, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-white">Decision Queue</h1>
        <p className="text-xs text-slate-400">
          {overdue.length + imminent.length} open items requiring action ·{' '}
          {fmt$(totalEmergencyCapex)} immediate CAPEX needed
        </p>
      </div>

      {/* Emergency — past EoS, refreshable */}
      <Section
        icon={<ShieldAlert className="h-4 w-4 text-danger" />}
        title={`Emergency Replacement (${overdue.length})`}
        subtitle="Vendor support has ended — assets are unpatched and compliance-exposed"
        color="danger"
      >
        {overdue.length === 0 && <p className="text-xs text-slate-500">No overdue refreshable assets.</p>}
        {overdue.map((a) => (
          <DecisionCard key={a.id} asset={a} color="danger" />
        ))}
      </Section>

      {/* Non-refreshable EoL */}
      {nonRefreshableEol.length > 0 && (
        <Section
          icon={<Lock className="h-4 w-4 text-slate-400" />}
          title={`Non-Refreshable Past EoS (${nonRefreshableEol.length})`}
          subtitle="Cannot be replaced due to operational constraints — alternative mitigation required"
          color="neutral"
        >
          {nonRefreshableEol.map((a) => (
            <DecisionCard key={a.id} asset={a} color="neutral" />
          ))}
        </Section>
      )}

      {/* EoL imminent */}
      <Section
        icon={<AlertTriangle className="h-4 w-4 text-warn" />}
        title={`EoS Within 12 Months (${imminent.length})`}
        subtitle="Initiate procurement immediately — hardware lead times are 6–18 months"
        color="warn"
      >
        {imminent.length === 0 && <p className="text-xs text-slate-500">No assets approaching EoS within 12 months.</p>}
        {imminent.map((a) => (
          <DecisionCard key={a.id} asset={a} color="warn" />
        ))}
      </Section>

      {/* Planned */}
      <Section
        icon={<Clock className="h-4 w-4 text-slate-400" />}
        title={`Planned Replacements (${all.length})`}
        subtitle="Healthy or approaching — add to multi-year budget cycles"
        color="neutral"
      >
        <div className="space-y-1">
          {[...all]
            .sort((a, b) => a.replacementYear - b.replacementYear || b.riskScore - a.riskScore)
            .slice(0, 12)
            .map((a) => (
              <div key={a.id} className="flex items-center gap-3 rounded border border-ink-700 bg-ink-800/30 px-3 py-2 text-xs">
                <span className="shrink-0 font-mono text-slate-400">{a.replacementYear === 9999 ? '—' : a.replacementYear}</span>
                <span className="flex-1 font-medium text-slate-200">{a.name}</span>
                <span className="text-slate-500">{a.location}</span>
                <span className={`font-medium capitalize ${a.criticality === 'critical' ? 'text-danger' : a.criticality === 'high' ? 'text-warn' : a.criticality === 'medium' ? 'text-yellow-400' : 'text-ok'}`}>
                  {a.criticality}
                </span>
                <span className="font-semibold text-slate-300">{fmt$(a.replacementCost)}</span>
              </div>
            ))}
        </div>
      </Section>
    </div>
  );
}

function Section({
  icon, title, subtitle, color, children,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  color: 'danger' | 'warn' | 'neutral';
  children: React.ReactNode;
}) {
  const border = color === 'danger' ? 'border-danger/40' : color === 'warn' ? 'border-warn/40' : 'border-ink-700';
  return (
    <section>
      <div className={`mb-2 flex items-start gap-2 border-b pb-2 ${border}`}>
        <span className="mt-0.5">{icon}</span>
        <div>
          <p className="text-sm font-semibold text-white">{title}</p>
          <p className="text-xs text-slate-400">{subtitle}</p>
        </div>
      </div>
      <div className="space-y-2">{children}</div>
    </section>
  );
}

function DecisionCard({ asset: a, color }: { asset: ForecastedAsset; color: 'danger' | 'warn' | 'neutral' }) {
  const accentBorder = color === 'danger' ? 'border-danger/30' : color === 'warn' ? 'border-warn/30' : 'border-ink-700';
  const accentBg = color === 'danger' ? 'bg-danger/5' : color === 'warn' ? 'bg-warn/5' : '';
  const riskCls = a.riskScore >= 70 ? 'text-danger' : a.riskScore >= 50 ? 'text-warn' : 'text-yellow-400';

  return (
    <div className={`panel ${accentBorder} ${accentBg} p-4`}>
      <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-start">
        <div className="space-y-1 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-white">{a.name}</span>
            {a.nonRefreshable && (
              <span className="pill border border-slate-500/30 bg-slate-500/10 text-slate-400">
                Non-Refreshable
              </span>
            )}
            <span className={`font-mono text-base font-bold ${riskCls}`}>{a.riskScore}</span>
          </div>
          <div className="text-slate-400">
            <span className="text-slate-300">{a.vendor} {a.model}</span>
            {' · '}{a.location} ({a.locationType})
            {' · '}EoS <span className="font-mono">{a.eosDate.slice(0, 7)}</span>
            {' · '}Age {a.ageYears.toFixed(1)} yr
          </div>
          <div className="text-slate-500">{buildRationale(a)}</div>
          <div className={`font-medium ${color === 'danger' ? 'text-danger' : color === 'warn' ? 'text-warn' : 'text-slate-300'}`}>
            → {buildAction(a)}
          </div>
        </div>
        <div className="shrink-0 text-right text-xs">
          <div className="text-slate-400">Est. replacement</div>
          <div className="text-base font-bold text-white">{fmt$(a.replacementCost) || '—'}</div>
          <div className="mt-1 text-slate-500">
            {a.maintenanceContractCost ? `${fmt$(a.maintenanceContractCost)}/yr maint.` : ''}
          </div>
        </div>
      </div>
    </div>
  );
}
