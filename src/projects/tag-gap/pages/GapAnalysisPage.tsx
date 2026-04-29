import { useState } from 'react';
import { CheckCircle2, AlertCircle, XCircle, Filter } from 'lucide-react';
import { useTagGapStore } from '../stores/useTagGapStore';
import type { MatchStatus, TagPriority, Recommendation } from '../types';

type PriorityFilter = 'all' | TagPriority;
type StatusFilter = 'all' | MatchStatus;

const priorityLabel: Record<TagPriority, string> = {
  must_have: 'Must Have',
  nice_to_have: 'Nice to Have',
  optional: 'Optional',
};

const priorityChip: Record<TagPriority, string> = {
  must_have: 'bg-danger/10 text-danger border-danger/20',
  nice_to_have: 'bg-warn/10 text-warn border-warn/20',
  optional: 'bg-ink-700 text-slate-400 border-ink-600',
};

const statusIcon: Record<MatchStatus, React.ReactNode> = {
  matched:     <CheckCircle2 className="h-4 w-4 text-ok" />,
  fuzzy_match: <AlertCircle  className="h-4 w-4 text-warn" />,
  missing:     <XCircle      className="h-4 w-4 text-danger" />,
};

const decisionChip: Record<Recommendation, string> = {
  instrumentation: 'bg-accent/10 text-accent border-accent/20',
  mcore:           'bg-warn/10 text-warn border-warn/20',
  skip:            'bg-ok/10 text-ok border-ok/20',
};

const decisionLabel: Record<Recommendation, string> = {
  instrumentation: 'Instrument',
  mcore:           'mcore',
  skip:            '—',
};

export function GapAnalysisPage() {
  const sites = useTagGapStore((s) => s.sites);
  const [selectedSiteId, setSelectedSiteId] = useState<string>(sites[0]?.id ?? '');
  const [selectedCompId, setSelectedCompId] = useState<string>(
    sites[0]?.compressors[0]?.id ?? '',
  );
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [search, setSearch] = useState('');

  const site = sites.find((s) => s.id === selectedSiteId);
  const compressor = site?.compressors.find((c) => c.id === selectedCompId);

  const results = compressor?.gapResults ?? [];

  const filtered = results.filter((r) => {
    if (priorityFilter !== 'all' && r.echoTag.priority !== priorityFilter) return false;
    if (statusFilter !== 'all' && r.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!r.echoTag.name.toLowerCase().includes(q) &&
          !r.echoTag.category.toLowerCase().includes(q) &&
          !(r.matchedSiteTagName ?? '').toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const counts = {
    matched: results.filter((r) => r.status === 'matched').length,
    fuzzy: results.filter((r) => r.status === 'fuzzy_match').length,
    missing: results.filter((r) => r.status === 'missing').length,
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-white">Gap Analysis</h1>
        <p className="mt-1 text-sm text-slate-400">
          Per-compressor ECHO tag coverage vs. DCS/SCADA tag list.
        </p>
      </div>

      {/* Selector */}
      <div className="flex gap-3 flex-wrap">
        <select
          className="input-field"
          value={selectedSiteId}
          onChange={(e) => {
            setSelectedSiteId(e.target.value);
            const s = sites.find((s) => s.id === e.target.value);
            setSelectedCompId(s?.compressors[0]?.id ?? '');
          }}
        >
          {sites.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select
          className="input-field"
          value={selectedCompId}
          onChange={(e) => setSelectedCompId(e.target.value)}
        >
          {site?.compressors.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {!compressor?.analysisComplete ? (
        <div className="rounded-lg border border-dashed border-ink-700 p-10 text-center text-slate-500">
          {compressor
            ? 'Upload a tag list and run analysis from the Sites page first.'
            : 'Select a site and compressor.'}
        </div>
      ) : (
        <>
          {/* Summary badges */}
          <div className="flex gap-3 flex-wrap text-sm">
            <StatusPill icon={statusIcon.matched}    label="Matched"    count={counts.matched} />
            <StatusPill icon={statusIcon.fuzzy_match} label="Fuzzy"    count={counts.fuzzy} />
            <StatusPill icon={statusIcon.missing}    label="Missing"    count={counts.missing} />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2">
            <Filter className="h-4 w-4 text-slate-500" />
            <input
              className="input-field w-48"
              placeholder="Search tags…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select className="input-field" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}>
              <option value="all">All priorities</option>
              <option value="must_have">Must Have</option>
              <option value="nice_to_have">Nice to Have</option>
              <option value="optional">Optional</option>
            </select>
            <select className="input-field" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}>
              <option value="all">All statuses</option>
              <option value="matched">Matched</option>
              <option value="fuzzy_match">Fuzzy match</option>
              <option value="missing">Missing</option>
            </select>
          </div>

          {/* Table */}
          <div className="overflow-x-auto rounded-lg border border-ink-700">
            <table className="w-full text-sm">
              <thead className="bg-ink-800 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-3 py-2 text-left">Status</th>
                  <th className="px-3 py-2 text-left">ECHO Tag</th>
                  <th className="px-3 py-2 text-left">Category</th>
                  <th className="px-3 py-2 text-left">Priority</th>
                  <th className="px-3 py-2 text-left">DCS Tag</th>
                  <th className="px-3 py-2 text-right">Conf.</th>
                  <th className="px-3 py-2 text-left">Decision</th>
                  <th className="px-3 py-2 text-right">Est. Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink-800">
                {filtered.map((r) => (
                  <tr key={r.echoTag.id} className="hover:bg-ink-800/30">
                    <td className="px-3 py-2">{statusIcon[r.status]}</td>
                    <td className="px-3 py-2">
                      <p className="text-white">{r.echoTag.name}</p>
                      {r.echoTag.safetyCritical && (
                        <span className="text-[10px] text-danger">SAFETY CRITICAL</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-slate-400">{r.echoTag.category}</td>
                    <td className="px-3 py-2">
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${priorityChip[r.echoTag.priority]}`}>
                        {priorityLabel[r.echoTag.priority]}
                      </span>
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-slate-300">
                      {r.matchedSiteTagName ?? <span className="text-slate-600">—</span>}
                    </td>
                    <td className="px-3 py-2 text-right text-slate-400">
                      {r.status !== 'missing' ? `${r.matchConfidence}%` : '—'}
                    </td>
                    <td className="px-3 py-2">
                      {r.status === 'missing' ? (
                        <span className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${decisionChip[r.finalDecision]}`}>
                          {decisionLabel[r.finalDecision]}
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">—</span>
                      )}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-xs">
                      {r.status === 'missing' && r.finalDecision !== 'skip'
                        ? <span className="text-white">${((r.instrumentationCost?.total ?? r.mcoreCost?.total ?? 0)).toLocaleString()}</span>
                        : <span className="text-slate-600">—</span>}
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">No results match the current filters.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-500">Showing {filtered.length} of {results.length} tags</p>
        </>
      )}
    </div>
  );
}

function StatusPill({
  icon, label, count,
}: { icon: React.ReactNode; label: string; count: number }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-ink-700 bg-ink-900 px-3 py-1">
      {icon}
      <span className="text-white font-semibold">{count}</span>
      <span className="text-slate-400">{label}</span>
    </div>
  );
}
