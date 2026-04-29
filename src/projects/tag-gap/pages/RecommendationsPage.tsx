import { useState } from 'react';
import { Download, Wrench, Cpu } from 'lucide-react';
import { useTagGapStore } from '../stores/useTagGapStore';
import { exportCompressorGapCsv, exportAllSitesCsv, downloadCsv } from '../lib/reportExporter';
import type { TagGapResult } from '../types';

export function RecommendationsPage() {
  const sites = useTagGapStore((s) => s.sites);
  const [selectedSiteId, setSelectedSiteId] = useState<string>(sites[0]?.id ?? '');
  const [selectedCompId, setSelectedCompId] = useState<string>(
    sites[0]?.compressors[0]?.id ?? '',
  );

  const site = sites.find((s) => s.id === selectedSiteId);
  const compressor = site?.compressors.find((c) => c.id === selectedCompId);

  const missingResults = compressor?.gapResults.filter(
    (r) => r.status === 'missing' && r.finalDecision !== 'skip',
  ) ?? [];

  const instrItems = missingResults.filter((r) => r.finalDecision === 'instrumentation');
  const mcoreItems = missingResults.filter((r) => r.finalDecision === 'mcore');

  function handleExportCompressor() {
    if (!site || !compressor) return;
    downloadCsv(
      `gap-analysis-${site.name}-${compressor.name}.csv`.replace(/\s+/g, '_'),
      exportCompressorGapCsv(site, compressor),
    );
  }

  function handleExportAll() {
    downloadCsv('echo-gap-all-sites.csv', exportAllSitesCsv(sites));
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Recommendations</h1>
          <p className="mt-1 text-sm text-slate-400">
            Final action plan for each compressor — instruments to procure and mcore units to deploy.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportCompressor}
            disabled={!compressor?.analysisComplete}
            className="flex items-center gap-1 rounded-md border border-ink-700 bg-ink-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-ink-700 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </button>
          <button
            onClick={handleExportAll}
            disabled={sites.length === 0}
            className="flex items-center gap-1 rounded-md bg-accent-500 px-3 py-1.5 text-xs font-medium text-ink-950 hover:bg-accent-400 disabled:opacity-40"
          >
            <Download className="h-3.5 w-3.5" /> Export All Sites
          </button>
        </div>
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
          Select an analyzed compressor to view its recommendations.
        </div>
      ) : missingResults.length === 0 ? (
        <div className="rounded-lg border border-ok/20 bg-ok/5 p-8 text-center">
          <p className="text-ok font-semibold">All must-have and nice-to-have tags are present.</p>
          <p className="text-sm text-slate-400 mt-1">No remediation required for {compressor.name}.</p>
        </div>
      ) : (
        <>
          {/* Summary */}
          <div className="grid grid-cols-3 gap-4 text-sm">
            <SummaryCard icon={<Wrench className="h-4 w-4" />} label="Instruments to install" count={instrItems.length} color="text-accent" />
            <SummaryCard icon={<Cpu className="h-4 w-4" />} label="mcore units recommended" count={compressor.mcoreGroups.length} color="text-warn" />
            <SummaryCard icon={<Download className="h-4 w-4" />} label="Total estimated cost" count={`$${compressor.recommendedApproachCost.toLocaleString()}`} color="text-white" />
          </div>

          {/* Instrumentation section */}
          {instrItems.length > 0 && (
            <Section title="Instrumentation Required" icon={<Wrench className="h-4 w-4 text-accent" />}>
              <RecommendationTable items={instrItems} />
            </Section>
          )}

          {/* mcore section */}
          {mcoreItems.length > 0 && (
            <Section title="mcore Wireless Acquisition" icon={<Cpu className="h-4 w-4 text-warn" />}>
              {compressor.mcoreGroups.map((g) => (
                <div key={g.id} className="mb-3 rounded border border-warn/20 bg-warn/5 p-3 text-sm">
                  <div className="flex items-baseline justify-between mb-2">
                    <p className="font-medium text-warn">
                      {g.area} — {g.unitSize === 'unit_8ch' ? '8-Channel mcore' : '16-Channel mcore'}
                    </p>
                    <p className="text-xs text-slate-400">
                      saves <span className="text-ok font-semibold">${g.savings.toLocaleString()}</span> vs individual instruments
                    </p>
                  </div>
                  <p className="text-xs text-slate-400 mb-2">
                    Total: <span className="text-white">${g.mcoreCost.total.toLocaleString()}</span>
                    {' '}(vs ${g.individualCost.toLocaleString()} individual)
                  </p>
                  <div className="grid grid-cols-2 gap-1">
                    {g.tagIds.map((tagId) => {
                      const r = compressor.gapResults.find((r) => r.echoTag.id === tagId);
                      return r ? (
                        <p key={tagId} className="text-xs text-slate-300">• {r.echoTag.name}</p>
                      ) : null;
                    })}
                  </div>
                </div>
              ))}
            </Section>
          )}

          {/* Fuzzy match review */}
          {compressor.gapResults.filter((r) => r.status === 'fuzzy_match').length > 0 && (
            <Section title="Fuzzy Matches — Review Required" icon={null}>
              <p className="text-xs text-slate-400 mb-2">
                These DCS tags partially match ECHO tags but have &lt;100% keyword confidence.
                Confirm with site engineer before treating as covered.
              </p>
              <div className="space-y-1">
                {compressor.gapResults
                  .filter((r) => r.status === 'fuzzy_match')
                  .map((r) => (
                    <div key={r.echoTag.id} className="flex items-center justify-between rounded border border-ink-700 bg-ink-800/40 px-3 py-1.5 text-xs">
                      <span className="text-white">{r.echoTag.name}</span>
                      <span className="font-mono text-slate-400">{r.matchedSiteTagName}</span>
                      <span className="text-warn">{r.matchConfidence}% match</span>
                    </div>
                  ))}
              </div>
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Section({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h2 className="flex items-center gap-2 font-semibold text-white text-sm">
        {icon}
        {title}
      </h2>
      {children}
    </div>
  );
}

function SummaryCard({ icon, label, count, color }: { icon: React.ReactNode; label: string; count: number | string; color: string }) {
  return (
    <div className="rounded-lg border border-ink-700 bg-ink-900 p-4 flex items-center gap-3">
      <div className="text-slate-400">{icon}</div>
      <div>
        <p className={`text-xl font-bold ${color}`}>{count}</p>
        <p className="text-xs text-slate-400">{label}</p>
      </div>
    </div>
  );
}

function RecommendationTable({ items }: { items: TagGapResult[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-ink-700">
      <table className="w-full text-xs">
        <thead className="bg-ink-800 text-[10px] uppercase tracking-wider text-slate-400">
          <tr>
            <th className="px-3 py-2 text-left">ECHO Tag</th>
            <th className="px-3 py-2 text-left">Category</th>
            <th className="px-3 py-2 text-left">Priority</th>
            <th className="px-3 py-2 text-left">Instrument Type</th>
            <th className="px-3 py-2 text-right">Equipment</th>
            <th className="px-3 py-2 text-right">Installation</th>
            <th className="px-3 py-2 text-right">Engineering</th>
            <th className="px-3 py-2 text-right">Total</th>
            <th className="px-3 py-2 text-left">Decision Reason</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-ink-800">
          {items.map((r) => (
            <tr key={r.echoTag.id} className="hover:bg-ink-800/30">
              <td className="px-3 py-2">
                <p className="text-white">{r.echoTag.name}</p>
                {r.echoTag.safetyCritical && <p className="text-[9px] text-danger">SAFETY CRITICAL</p>}
              </td>
              <td className="px-3 py-2 text-slate-400">{r.echoTag.category}</td>
              <td className="px-3 py-2 capitalize text-slate-400">{r.echoTag.priority.replace(/_/g, ' ')}</td>
              <td className="px-3 py-2 text-slate-300">{r.echoTag.instrumentType.replace(/_/g, ' ')}</td>
              <td className="px-3 py-2 text-right font-mono text-white">${r.instrumentationCost?.equipment.toLocaleString()}</td>
              <td className="px-3 py-2 text-right font-mono text-white">${r.instrumentationCost?.installation.toLocaleString()}</td>
              <td className="px-3 py-2 text-right font-mono text-white">${r.instrumentationCost?.engineering.toLocaleString()}</td>
              <td className="px-3 py-2 text-right font-mono font-semibold text-accent">${r.instrumentationCost?.total.toLocaleString()}</td>
              <td className="px-3 py-2 text-slate-400 max-w-xs">{r.decisionReason}</td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-ink-800">
          <tr>
            <td colSpan={4} className="px-3 py-2 text-slate-400">Total ({items.length} instruments)</td>
            <td className="px-3 py-2 text-right font-mono font-semibold text-white">
              ${items.reduce((s, r) => s + (r.instrumentationCost?.equipment ?? 0), 0).toLocaleString()}
            </td>
            <td className="px-3 py-2 text-right font-mono font-semibold text-white">
              ${items.reduce((s, r) => s + (r.instrumentationCost?.installation ?? 0), 0).toLocaleString()}
            </td>
            <td className="px-3 py-2 text-right font-mono font-semibold text-white">
              ${items.reduce((s, r) => s + (r.instrumentationCost?.engineering ?? 0), 0).toLocaleString()}
            </td>
            <td className="px-3 py-2 text-right font-mono font-bold text-accent">
              ${items.reduce((s, r) => s + (r.instrumentationCost?.total ?? 0), 0).toLocaleString()}
            </td>
            <td />
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
