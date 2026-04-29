import { TrendingUp } from 'lucide-react';
import { useIpWatcherStore } from '../stores/useIpWatcherStore';
import type { RiskCategory, LocationTier } from '../types';

const CATEGORY_META: Record<RiskCategory, { label: string; bar: string; text: string }> = {
  critical: { label: 'Critical', bar: 'bg-danger',     text: 'text-danger' },
  high:     { label: 'High',     bar: 'bg-warn',       text: 'text-warn' },
  medium:   { label: 'Medium',   bar: 'bg-yellow-400', text: 'text-yellow-400' },
  low:      { label: 'Low',      bar: 'bg-ok',         text: 'text-ok' },
};

const TIER_LABEL: Record<LocationTier, string> = {
  refinery: 'Refinery',
  midstream: 'Midstream',
  retail: 'Retail / HQ',
};

export function DashboardPage() {
  const ips = useIpWatcherStore((s) => s.ips);

  const byCat = {
    critical: ips.filter((ip) => ip.category === 'critical'),
    high:     ips.filter((ip) => ip.category === 'high'),
    medium:   ips.filter((ip) => ip.category === 'medium'),
    low:      ips.filter((ip) => ip.category === 'low'),
  };
  const trendAlerts = ips.filter((ip) => ip.trendDelta > 20);

  const tiers: LocationTier[] = ['refinery', 'midstream', 'retail'];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-white">Exposure Risk Dashboard</h1>
        <p className="text-xs text-slate-400">
          Composite risk scores for {ips.length} public IPs · last scored 2026-04-28
        </p>
      </div>

      {/* KPI row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <KpiCard label="Total IPs" value={ips.length} />
        <KpiCard label="Critical" value={byCat.critical.length} textCls="text-danger" />
        <KpiCard label="High"     value={byCat.high.length}     textCls="text-warn" />
        <KpiCard label="Medium"   value={byCat.medium.length}   textCls="text-yellow-400" />
        <KpiCard label="Low"      value={byCat.low.length}      textCls="text-ok" />
      </div>

      {/* Trend alerts banner */}
      {trendAlerts.length > 0 && (
        <div className="panel border-warn/30 bg-warn/5 p-4">
          <div className="mb-2 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-warn" />
            <span className="text-sm font-medium text-warn">
              Trend Alerts — rapid score increase (&gt;20 pts in 7 days)
            </span>
          </div>
          <div className="flex flex-wrap gap-3">
            {trendAlerts.map((ip) => (
              <div key={ip.id} className="rounded-md border border-warn/30 bg-ink-800 px-3 py-2 text-sm">
                <span className="font-mono text-white">{ip.address}</span>
                <span className="ml-2 text-slate-400">{ip.location}</span>
                <span className="ml-2 font-medium text-warn">+{ip.trendDelta} pts</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Score Distribution */}
        <div className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">Score Distribution</h2>
          <div className="space-y-3">
            {(['critical', 'high', 'medium', 'low'] as RiskCategory[]).map((cat) => {
              const count = byCat[cat].length;
              const pct = ips.length ? Math.round((count / ips.length) * 100) : 0;
              const meta = CATEGORY_META[cat];
              return (
                <div key={cat}>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <span className={`font-medium ${meta.text}`}>{meta.label}</span>
                    <span className="text-slate-400">
                      {count} IP{count !== 1 ? 's' : ''} · {pct}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-ink-700">
                    <div
                      className={`h-full rounded-full ${meta.bar} transition-all`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* By Location Type */}
        <div className="panel p-4">
          <h2 className="mb-3 text-sm font-semibold text-white">By Location Type</h2>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-ink-700 text-left text-slate-400">
                <th className="pb-2 font-medium">Tier</th>
                <th className="pb-2 text-right font-medium">Total</th>
                <th className="pb-2 text-right font-medium text-danger">Crit</th>
                <th className="pb-2 text-right font-medium text-warn">High</th>
                <th className="pb-2 text-right font-medium text-yellow-400">Med</th>
                <th className="pb-2 text-right font-medium text-ok">Low</th>
              </tr>
            </thead>
            <tbody>
              {tiers.map((tier) => {
                const tiered = ips.filter((ip) => ip.locationTier === tier);
                return (
                  <tr key={tier} className="border-b border-ink-700/50">
                    <td className="py-2 font-medium text-slate-200">{TIER_LABEL[tier]}</td>
                    <td className="py-2 text-right text-slate-300">{tiered.length}</td>
                    <td className="py-2 text-right text-danger">
                      {tiered.filter((i) => i.category === 'critical').length || '–'}
                    </td>
                    <td className="py-2 text-right text-warn">
                      {tiered.filter((i) => i.category === 'high').length || '–'}
                    </td>
                    <td className="py-2 text-right text-yellow-400">
                      {tiered.filter((i) => i.category === 'medium').length || '–'}
                    </td>
                    <td className="py-2 text-right text-ok">
                      {tiered.filter((i) => i.category === 'low').length || '–'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top exposure IPs */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Top Exposure IPs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-ink-700 text-left text-slate-400">
                <th className="pb-2 font-medium">Address</th>
                <th className="pb-2 font-medium">Hostname</th>
                <th className="pb-2 font-medium">Location</th>
                <th className="pb-2 font-medium">Device</th>
                <th className="pb-2 text-right font-medium">Score</th>
                <th className="pb-2 font-medium">Category</th>
              </tr>
            </thead>
            <tbody>
              {ips.slice(0, 8).map((ip) => {
                const meta = CATEGORY_META[ip.category];
                return (
                  <tr key={ip.id} className="border-b border-ink-700/40 hover:bg-ink-800/40">
                    <td className="py-2 font-mono text-slate-200">{ip.address}</td>
                    <td className="py-2 text-slate-400">{ip.hostname}</td>
                    <td className="py-2 text-slate-300">
                      {ip.location}
                      {ip.trendDelta > 20 && (
                        <TrendingUp className="ml-1 inline h-3 w-3 text-warn" />
                      )}
                    </td>
                    <td className="py-2 text-slate-400">{DEVICE_LABEL[ip.deviceType]}</td>
                    <td className="py-2 text-right">
                      <div className="ml-auto flex w-24 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
                          <div
                            className={`h-full ${meta.bar}`}
                            style={{ width: `${ip.totalScore}%` }}
                          />
                        </div>
                        <span className={`w-6 text-right font-medium ${meta.text}`}>
                          {ip.totalScore}
                        </span>
                      </div>
                    </td>
                    <td className="py-2">
                      <span className={`pill border ${CATEGORY_PILL[ip.category]}`}>
                        {meta.label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  label,
  value,
  textCls = 'text-white',
}: {
  label: string;
  value: number;
  textCls?: string;
}) {
  return (
    <div className="panel p-4">
      <div className="text-xs text-slate-400">{label}</div>
      <div className={`mt-1 text-2xl font-bold ${textCls}`}>{value}</div>
    </div>
  );
}

const DEVICE_LABEL: Record<string, string> = {
  'checkpoint-nat': 'Check Point NAT',
  'sdwan-edge':     'Cisco SD-WAN',
  'legacy-router':  'Legacy Router',
};

const CATEGORY_PILL: Record<string, string> = {
  critical: 'border-danger/30 bg-danger/10 text-danger',
  high:     'border-warn/30 bg-warn/10 text-warn',
  medium:   'border-yellow-400/30 bg-yellow-400/10 text-yellow-400',
  low:      'border-ok/30 bg-ok/10 text-ok',
};
