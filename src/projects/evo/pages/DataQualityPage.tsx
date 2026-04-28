import { CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { useEVOStore } from '../stores/useEVOStore';
import type { DataQualityScore } from '../types';

const STATUS_STYLE: Record<DataQualityScore['status'], { icon: React.ReactNode; bar: string; text: string; bg: string }> = {
  Excellent: { icon: <CheckCircle2 className="h-4 w-4 text-ok" />, bar: 'bg-ok', text: 'text-ok', bg: 'bg-ok/10 border-ok/30' },
  Good:      { icon: <CheckCircle2 className="h-4 w-4 text-accent" />, bar: 'bg-accent', text: 'text-accent', bg: 'bg-accent/10 border-accent/30' },
  Degraded:  { icon: <AlertTriangle className="h-4 w-4 text-warn" />, bar: 'bg-warn', text: 'text-warn', bg: 'bg-warn/10 border-warn/30' },
  Poor:      { icon: <XCircle className="h-4 w-4 text-danger" />, bar: 'bg-danger', text: 'text-danger', bg: 'bg-danger/10 border-danger/30' },
};

function ScoreBar({ value, max, colorClass }: { value: number; max: number; colorClass: string }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-1.5 w-full rounded-full bg-ink-700">
      <div className={`h-1.5 rounded-full ${colorClass}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

function QualityCard({ score }: { score: DataQualityScore }) {
  const st = STATUS_STYLE[score.status];
  return (
    <div className={`panel border p-4 ${st.bg}`}>
      <div className="mb-2 flex items-center justify-between">
        <div>
          <div className="font-semibold text-white text-sm">{score.siteCode}</div>
          <div className="flex items-center gap-1.5 text-xs mt-0.5">
            {st.icon}
            <span className={st.text}>{score.status}</span>
          </div>
        </div>
        <div className={`text-3xl font-bold tabular-nums ${st.text}`}>{score.totalScore}</div>
      </div>

      <div className="space-y-1.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-slate-400">Freshness</span>
          <ScoreBar value={score.freshnessScore} max={30} colorClass={st.bar} />
          <span className="w-12 text-right font-mono text-slate-300">{score.freshnessScore.toFixed(1)}/30</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-slate-400">Completeness</span>
          <ScoreBar value={score.completenessScore} max={30} colorClass={st.bar} />
          <span className="w-12 text-right font-mono text-slate-300">{score.completenessScore.toFixed(1)}/30</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-slate-400">Accuracy</span>
          <ScoreBar value={score.accuracyScore} max={25} colorClass={st.bar} />
          <span className="w-12 text-right font-mono text-slate-300">{score.accuracyScore.toFixed(1)}/25</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-24 shrink-0 text-slate-400">Consistency</span>
          <ScoreBar value={score.consistencyScore} max={15} colorClass={st.bar} />
          <span className="w-12 text-right font-mono text-slate-300">{score.consistencyScore.toFixed(1)}/15</span>
        </div>
      </div>
    </div>
  );
}

export function DataQualityPage() {
  const scores = useEVOStore(s => s.dataQualityScores) ?? [];
  const pipelines = useEVOStore(s => s.integrationPipelines) ?? [];

  const excellent = scores.filter(s => s.status === 'Excellent').length;
  const good      = scores.filter(s => s.status === 'Good').length;
  const degraded  = scores.filter(s => s.status === 'Degraded').length;
  const poor      = scores.filter(s => s.status === 'Poor').length;

  const avgScore = scores.length > 0
    ? Math.round(scores.reduce((s, q) => s + q.totalScore, 0) / scores.length)
    : 0;

  const piPipeline = pipelines.find(p => p.name === 'pi_realtime_stream');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-white">Data Quality Dashboard</h1>
        <p className="text-xs text-slate-400">
          Per-site data quality scores (Algorithm 5) · computed from freshness, completeness, accuracy, and cross-source consistency
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <div className="panel p-3 sm:col-span-2">
          <div className="text-3xl font-bold text-white tabular-nums">{avgScore}<span className="text-base text-slate-400">/100</span></div>
          <div className="text-xs text-slate-400">Fleet avg quality score</div>
        </div>
        <KpiCard label="Excellent (90–100)" value={excellent} textCls="text-ok" />
        <KpiCard label="Good (70–89)" value={good} textCls="text-accent" />
        <KpiCard label="Degraded (50–69)" value={degraded} textCls="text-warn" />
        <KpiCard label="Poor (&lt;50)" value={poor} textCls="text-danger" />
      </div>

      {/* Score interpretation */}
      <div className="panel grid grid-cols-1 gap-2 p-4 sm:grid-cols-2 lg:grid-cols-4 text-xs">
        {([['90–100', 'Excellent', 'Optimization can run with full confidence.', 'text-ok'],
           ['70–89',  'Good',     'Minor data gaps; optimizer uses last-known values.', 'text-accent'],
           ['50–69',  'Degraded', 'Warn optimizer; use conservative scenario assumptions.', 'text-warn'],
           ['<50',    'Poor',     'Block optimization run; alert data engineering team.', 'text-danger'],
        ] as const).map(([range, label, desc, cls]) => (
          <div key={range}>
            <span className={`font-semibold ${cls}`}>{range} — {label}</span>
            <p className="mt-0.5 text-slate-400">{desc}</p>
          </div>
        ))}
      </div>

      {/* PI pipeline health banner */}
      {piPipeline && piPipeline.status !== 'OK' && (
        <div className="panel border border-warn/30 bg-warn/5 p-3 flex items-center gap-3 text-xs text-warn">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>
            <strong>PI Real-Time Stream is {piPipeline.status}</strong> — freshness scores are suppressed.
            Last run: {new Date(piPipeline.lastRun).toLocaleString()}.
          </span>
        </div>
      )}

      {/* Site score grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {scores
          .slice()
          .sort((a, b) => b.totalScore - a.totalScore)
          .map(s => (
            <QualityCard key={s.siteCode} score={s} />
          ))
        }
      </div>

      {/* Component weights */}
      <div className="panel p-4">
        <h2 className="mb-3 text-sm font-semibold text-white">Score Component Weights</h2>
        <div className="grid grid-cols-2 gap-4 text-xs sm:grid-cols-4">
          {[
            { label: 'Freshness', max: 30, desc: 'Age of data relative to SLA threshold per source' },
            { label: 'Completeness', max: 30, desc: 'Fraction of expected PI tags with Good reading in last 10 min' },
            { label: 'Accuracy', max: 25, desc: 'Inverse of bad-record rate (range-gate rejects)' },
            { label: 'Consistency', max: 15, desc: 'PI vs DRA throughput alignment and Seeq correlation' },
          ].map(c => (
            <div key={c.label}>
              <div className="font-medium text-white">{c.label} <span className="text-slate-400">/{c.max}</span></div>
              <p className="mt-0.5 text-slate-400">{c.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function KpiCard({ label, value, textCls = 'text-white' }: { label: string; value: number; textCls?: string }) {
  return (
    <div className="panel p-3">
      <div className={`text-xl font-bold tabular-nums ${textCls}`}>{value}</div>
      <div className="text-xs text-slate-400">{label}</div>
    </div>
  );
}
