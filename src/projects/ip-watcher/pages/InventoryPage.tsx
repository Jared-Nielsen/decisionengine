import { useState } from 'react';
import { ChevronDown, ChevronRight, TrendingUp } from 'lucide-react';
import { useIpWatcherStore } from '../stores/useIpWatcherStore';
import type { RiskCategory, RouterRole, ScoredIP } from '../types';

const CATEGORIES: Array<{ key: RiskCategory | 'all'; label: string }> = [
  { key: 'all',      label: 'All' },
  { key: 'critical', label: 'Critical' },
  { key: 'high',     label: 'High' },
  { key: 'medium',   label: 'Medium' },
  { key: 'low',      label: 'Low' },
];

const CATEGORY_PILL: Record<string, string> = {
  critical: 'border-danger/30 bg-danger/10 text-danger',
  high:     'border-warn/30 bg-warn/10 text-warn',
  medium:   'border-yellow-400/30 bg-yellow-400/10 text-yellow-400',
  low:      'border-ok/30 bg-ok/10 text-ok',
};

const SCORE_BAR: Record<string, string> = {
  critical: 'bg-danger',
  high:     'bg-warn',
  medium:   'bg-yellow-400',
  low:      'bg-ok',
};

const ROLE_PILL: Record<RouterRole, string> = {
  primary:   'border-accent/40 bg-accent/10 text-accent',
  secondary: 'border-ink-600 bg-ink-800 text-slate-400',
};

const DEVICE_LABEL: Record<string, string> = {
  'checkpoint-nat': 'Check Point NAT',
  'sdwan-edge':     'Cisco SD-WAN',
  'legacy-router':  'Legacy Router',
};

const PATCH_LABEL: Record<string, { label: string; cls: string }> = {
  'current':       { label: 'Current',       cls: 'text-ok' },
  'outdated':      { label: 'Outdated',       cls: 'text-warn' },
  'critical-vulns':{ label: 'Critical CVEs',  cls: 'text-danger' },
};

const FACTOR_WEIGHTS: Array<{ key: keyof ScoredIP['scores']; label: string; weight: number }> = [
  { key: 'deviceType',         label: 'Device Type',          weight: 0.25 },
  { key: 'servicesExposed',    label: 'Services Exposed',     weight: 0.30 },
  { key: 'locationCriticality',label: 'Location Criticality', weight: 0.25 },
  { key: 'vendorRisk',         label: 'Vendor Risk',          weight: 0.10 },
  { key: 'vulnStatus',         label: 'Vuln / Patch Status',  weight: 0.10 },
];

export function InventoryPage() {
  const ips = useIpWatcherStore((s) => s.ips);
  const [filter, setFilter] = useState<RiskCategory | 'all'>('all');
  const [expanded, setExpanded] = useState<string | null>(null);

  const visible = filter === 'all' ? ips : ips.filter((ip) => ip.category === filter);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-white">IP Inventory</h1>
        <p className="text-xs text-slate-400">{visible.length} records · sorted by risk score</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2">
        {CATEGORIES.map(({ key, label }) => {
          const count = key === 'all' ? ips.length : ips.filter((i) => i.category === key).length;
          return (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                filter === key
                  ? 'bg-ink-700 text-white'
                  : 'text-slate-400 hover:bg-ink-800 hover:text-white'
              }`}
            >
              {label}
              <span className="ml-1.5 text-slate-500">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="panel overflow-hidden">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-ink-700 text-left text-slate-400">
              <th className="w-6 p-3" />
              <th className="p-3 font-medium">Address</th>
              <th className="p-3 font-medium">Hostname</th>
              <th className="p-3 font-medium">Role</th>
              <th className="p-3 font-medium">Location</th>
              <th className="p-3 font-medium">Device</th>
              <th className="p-3 font-medium">Patch</th>
              <th className="p-3 font-medium">Vendor</th>
              <th className="p-3 text-right font-medium">Score</th>
              <th className="p-3 font-medium">Category</th>
            </tr>
          </thead>
          <tbody>
            {visible.map((ip) => {
              const isOpen = expanded === ip.id;
              const catCls = CATEGORY_PILL[ip.category];
              const barCls = SCORE_BAR[ip.category];
              const patch = PATCH_LABEL[ip.patchStatus];
              return (
                <>
                  <tr
                    key={ip.id}
                    onClick={() => setExpanded(isOpen ? null : ip.id)}
                    className="cursor-pointer border-b border-ink-700/40 hover:bg-ink-800/40"
                  >
                    <td className="p-3 text-slate-500">
                      {isOpen
                        ? <ChevronDown className="h-3.5 w-3.5" />
                        : <ChevronRight className="h-3.5 w-3.5" />}
                    </td>
                    <td className="p-3 font-mono text-slate-200">{ip.address}</td>
                    <td className="p-3 text-slate-400">{ip.hostname}</td>
                    <td className="p-3">
                      <span className={`pill border ${ROLE_PILL[ip.role]}`}>
                        {ip.role === 'primary' ? 'Primary' : 'Secondary'}
                      </span>
                    </td>
                    <td className="p-3 text-slate-300">
                      <span>{ip.location}</span>
                      {ip.trendDelta > 20 && (
                        <TrendingUp className="ml-1 inline h-3 w-3 text-warn" />
                      )}
                    </td>
                    <td className="p-3 text-slate-400">{DEVICE_LABEL[ip.deviceType]}</td>
                    <td className={`p-3 ${patch.cls}`}>{patch.label}</td>
                    <td className="p-3 text-slate-400">{ip.vendor}</td>
                    <td className="p-3 text-right">
                      <div className="ml-auto flex w-20 items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-700">
                          <div
                            className={`h-full ${barCls}`}
                            style={{ width: `${ip.totalScore}%` }}
                          />
                        </div>
                        <span className="w-6 text-right font-bold text-white">{ip.totalScore}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <span className={`pill border ${catCls}`}>
                        {ip.category.charAt(0).toUpperCase() + ip.category.slice(1)}
                      </span>
                    </td>
                  </tr>

                  {isOpen && (
                    <tr key={`${ip.id}-expand`} className="border-b border-ink-700/40 bg-ink-900/60">
                      <td />
                      <td colSpan={8} className="px-4 pb-4 pt-2">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          {/* Score breakdown */}
                          <div>
                            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                              Score Breakdown
                            </p>
                            <div className="space-y-2">
                              {FACTOR_WEIGHTS.map(({ key, label, weight }) => {
                                const raw = ip.scores[key];
                                const contrib = +(raw * weight).toFixed(1);
                                return (
                                  <div key={key}>
                                    <div className="mb-0.5 flex justify-between text-[11px] text-slate-400">
                                      <span>{label} <span className="text-slate-500">×{(weight * 100).toFixed(0)}%</span></span>
                                      <span>
                                        <span className="text-slate-300">{raw}</span>
                                        <span className="text-slate-500"> → </span>
                                        <span className="font-medium text-white">{contrib}</span>
                                      </span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700">
                                      <div
                                        className={`h-full ${barCls} opacity-70`}
                                        style={{ width: `${raw}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* Details */}
                          <div className="space-y-1 text-[11px]">
                            <p className="mb-2 font-semibold uppercase tracking-wider text-slate-400">
                              Details
                            </p>
                            <Detail label="Open Ports">
                              {ip.openPorts.length > 0
                                ? ip.openPorts.map((p) => (
                                    <span key={p} className="pill border border-ink-600 bg-ink-800 text-slate-300">
                                      {p}
                                    </span>
                                  ))
                                : <span className="text-ok">None exposed</span>}
                            </Detail>
                            <Detail label="Circuits">{ip.circuitCount}</Detail>
                            <Detail label="State">{ip.state}</Detail>
                            <Detail label="Last Updated">
                              {new Date(ip.lastUpdated).toLocaleDateString()}
                            </Detail>
                            {ip.trendDelta > 0 && (
                              <Detail label="7-day Trend">
                                <span className={ip.trendDelta > 20 ? 'text-warn' : 'text-slate-300'}>
                                  +{ip.trendDelta} pts
                                </span>
                              </Detail>
                            )}
                            <Detail label="Decision">{ACTION_LABEL[ip.action]}</Detail>
                            {ip.quarantined && (
                              <Detail label="Status">
                                <span className="text-ok">Quarantined</span>
                              </Detail>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Detail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2">
      <span className="w-28 shrink-0 text-slate-500">{label}</span>
      <span className="flex flex-wrap gap-1 text-slate-300">{children}</span>
    </div>
  );
}

const ACTION_LABEL: Record<string, string> = {
  'auto-quarantine':  'Auto-quarantine (Critical)',
  'escalate-48h':     'Escalate within 48–72 h',
  'scheduled-review': 'Scheduled quarterly review',
  'log-only':         'Log only',
};
