import { ShieldOff, AlertTriangle, TrendingUp, CheckCircle2 } from 'lucide-react';
import { useIpWatcherStore } from '../stores/useIpWatcherStore';
import type { ScoredIP } from '../types';

export function DecisionsPage() {
  const ips = useIpWatcherStore((s) => s.ips);
  const quarantine = useIpWatcherStore((s) => s.quarantine);
  const markReviewed = useIpWatcherStore((s) => s.markReviewed);

  const critical = ips.filter((ip) => ip.category === 'critical');
  const high = ips.filter((ip) => ip.category === 'high');
  const trendAlerts = ips.filter((ip) => ip.trendDelta > 20);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-semibold text-white">Decision Queue</h1>
        <p className="text-xs text-slate-400">
          Automated and recommended actions based on risk scores · {critical.length + high.length} open items
        </p>
      </div>

      {/* Trend alerts */}
      {trendAlerts.length > 0 && (
        <section>
          <SectionHeader
            icon={<TrendingUp className="h-4 w-4 text-warn" />}
            title="Trend Alerts"
            subtitle="Score increased >20 points in the last 7 days"
            color="warn"
          />
          <div className="space-y-2">
            {trendAlerts.map((ip) => (
              <div
                key={ip.id}
                className="panel border-warn/20 bg-warn/5 flex items-center gap-4 p-3 text-xs"
              >
                <TrendingUp className="h-4 w-4 shrink-0 text-warn" />
                <div className="min-w-0 flex-1">
                  <span className="font-mono font-medium text-white">{ip.address}</span>
                  <span className="ml-2 text-slate-400">{ip.location}</span>
                </div>
                <span className="text-slate-400">Score</span>
                <span className="font-bold text-white">{ip.totalScore}</span>
                <span className="text-warn font-medium">+{ip.trendDelta} pts / 7d</span>
                <span className={`pill border ${CATEGORY_PILL[ip.category]}`}>
                  {ip.category.charAt(0).toUpperCase() + ip.category.slice(1)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Critical — auto-quarantine */}
      <section>
        <SectionHeader
          icon={<ShieldOff className="h-4 w-4 text-danger" />}
          title={`Critical (${critical.length}) — Auto-Quarantine`}
          subtitle="Score ≥ 70 at refinery, or raw score ≥ 90 · push block rule via Check Point API / SD-WAN policy"
          color="danger"
        />
        <div className="space-y-2">
          {critical.length === 0 && (
            <p className="text-xs text-slate-500">No critical IPs.</p>
          )}
          {critical.map((ip) => (
            <DecisionCard
              key={ip.id}
              ip={ip}
              accentCls="border-danger/30"
              scoreCls="text-danger"
              pillCls={CATEGORY_PILL.critical}
              pillLabel="Critical"
              reason={buildReason(ip)}
              action={
                ip.quarantined ? (
                  <div className="flex items-center gap-1.5 text-ok text-xs font-medium">
                    <CheckCircle2 className="h-4 w-4" />
                    Quarantined
                  </div>
                ) : (
                  <button
                    onClick={() => quarantine(ip.id)}
                    className="btn-primary text-xs"
                  >
                    <ShieldOff className="h-3.5 w-3.5" />
                    Quarantine Now
                  </button>
                )
              }
            />
          ))}
        </div>
      </section>

      {/* High — escalate */}
      <section>
        <SectionHeader
          icon={<AlertTriangle className="h-4 w-4 text-warn" />}
          title={`High (${high.length}) — Escalate within 48–72 h`}
          subtitle="Tighten ACLs or move to more restrictive NAT / SD-WAN policy · open ServiceNow ticket"
          color="warn"
        />
        <div className="space-y-2">
          {high.length === 0 && (
            <p className="text-xs text-slate-500">No high-risk IPs.</p>
          )}
          {high.map((ip) => (
            <DecisionCard
              key={ip.id}
              ip={ip}
              accentCls="border-warn/30"
              scoreCls="text-warn"
              pillCls={CATEGORY_PILL.high}
              pillLabel="High"
              reason={buildReason(ip)}
              action={
                ip.reviewedAt ? (
                  <div className="flex items-center gap-1.5 text-ok text-xs font-medium">
                    <CheckCircle2 className="h-4 w-4" />
                    Escalated
                  </div>
                ) : (
                  <button
                    onClick={() => markReviewed(ip.id)}
                    className="btn text-xs border border-warn/30 text-warn hover:bg-warn/10"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Mark Escalated
                  </button>
                )
              }
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  subtitle,
  color,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  color: 'danger' | 'warn';
}) {
  const border = color === 'danger' ? 'border-danger/40' : 'border-warn/40';
  return (
    <div className={`mb-2 flex items-start gap-2 border-b pb-2 ${border}`}>
      <span className="mt-0.5">{icon}</span>
      <div>
        <p className="text-sm font-semibold text-white">{title}</p>
        <p className="text-xs text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}

function DecisionCard({
  ip,
  accentCls,
  scoreCls,
  pillCls,
  pillLabel,
  reason,
  action,
}: {
  ip: ScoredIP;
  accentCls: string;
  scoreCls: string;
  pillCls: string;
  pillLabel: string;
  reason: string;
  action: React.ReactNode;
}) {
  return (
    <div className={`panel ${accentCls} grid grid-cols-1 gap-3 p-4 md:grid-cols-[1fr_auto] md:items-center`}>
      <div className="space-y-1 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono font-medium text-white">{ip.address}</span>
          <span className={`pill border ${pillCls}`}>{pillLabel}</span>
          <span className={`text-base font-bold ${scoreCls}`}>{ip.totalScore}</span>
          {ip.trendDelta > 20 && (
            <span className="flex items-center gap-1 text-warn">
              <TrendingUp className="h-3 w-3" />
              +{ip.trendDelta} pts / 7d
            </span>
          )}
        </div>
        <div className="text-slate-400">
          <span className="text-slate-300">{ip.hostname}</span>
          {' · '}
          {ip.location}, {ip.state}
          {' · '}
          {DEVICE_LABEL[ip.deviceType]}
          {' · '}
          {ip.vendor}
        </div>
        <div className="text-slate-500">{reason}</div>
      </div>
      <div className="shrink-0">{action}</div>
    </div>
  );
}

function buildReason(ip: ScoredIP): string {
  const parts: string[] = [];
  if (ip.locationTier === 'refinery') parts.push('refinery asset (BES-adjacent)');
  if (ip.patchStatus === 'critical-vulns') parts.push('known critical CVEs on device');
  if (ip.patchStatus === 'outdated') parts.push('firmware outdated');
  if (ip.scores.servicesExposed >= 95) parts.push('known-vulnerable ports exposed (SMB / MSSQL / Telnet)');
  else if (ip.scores.servicesExposed >= 80) parts.push('high-risk ports exposed (RDP / MySQL)');
  else if (ip.scores.servicesExposed >= 50) parts.push('management ports publicly accessible');
  if (ip.vendorRiskScore >= 60) parts.push(`high-risk circuit vendor (${ip.vendor})`);
  return parts.length > 0 ? parts.join(' · ') : 'composite score threshold exceeded';
}

const CATEGORY_PILL: Record<string, string> = {
  critical: 'border-danger/30 bg-danger/10 text-danger',
  high:     'border-warn/30 bg-warn/10 text-warn',
  medium:   'border-yellow-400/30 bg-yellow-400/10 text-yellow-400',
  low:      'border-ok/30 bg-ok/10 text-ok',
};

const DEVICE_LABEL: Record<string, string> = {
  'checkpoint-nat': 'Check Point NAT',
  'sdwan-edge':     'Cisco SD-WAN',
  'legacy-router':  'Legacy Router',
};
