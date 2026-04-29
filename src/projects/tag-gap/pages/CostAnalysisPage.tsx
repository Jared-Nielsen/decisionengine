import { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { useTagGapStore } from '../stores/useTagGapStore';
import { MCORE_INFRA_DEFAULTS } from '../data/costModel';

function fmt(n: number): string {
  return n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : `$${n}`;
}

const BAR_MAX_W = 320;

export function CostAnalysisPage() {
  const sites = useTagGapStore((s) => s.sites);
  const allCompressors = sites.flatMap((site) =>
    site.compressors.map((c) => ({ site, compressor: c })),
  ).filter(({ compressor: c }) => c.analysisComplete);

  const totalRemediation = allCompressors.reduce(
    (sum, { compressor: c }) => sum + c.recommendedApproachCost, 0,
  );

  if (allCompressors.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-ink-700 p-10 text-center text-slate-500">
        No analysis results yet. Run analysis from the Sites page first.
      </div>
    );
  }

  const maxCost = Math.max(...allCompressors.map(({ compressor: c }) => c.totalInstrumentationCost));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-white">Cost Analysis</h1>
        <p className="mt-1 text-sm text-slate-400">
          Instrumentation vs. mcore remediation cost per compressor.
        </p>
      </div>

      {/* Fleet total */}
      <div className="grid grid-cols-3 gap-4">
        <CostCard label="Total Fleet Remediation (Recommended)" value={fmt(totalRemediation)} highlight />
        <CostCard label="All-Instrumentation Option" value={fmt(allCompressors.reduce((s, { compressor: c }) => s + c.totalInstrumentationCost, 0))} />
        <CostCard label="All-mcore (incl. infrastructure)" value={fmt(allCompressors.reduce((s, { compressor: c }) => s + c.totalMcoreApproachCost, 0))} />
      </div>

      {/* Per-compressor bars */}
      <div className="space-y-4">
        {allCompressors.map(({ site, compressor: c }) => {
          const instrW = maxCost > 0 ? Math.round((c.totalInstrumentationCost / maxCost) * BAR_MAX_W) : 0;
          const recW   = maxCost > 0 ? Math.round((c.recommendedApproachCost / maxCost) * BAR_MAX_W) : 0;

          return (
            <div key={c.id} className="rounded-lg border border-ink-700 bg-ink-900 p-4">
              <div className="flex items-baseline justify-between mb-3">
                <div>
                  <span className="font-medium text-white">{c.name}</span>
                  <span className="ml-2 text-xs text-slate-400">{site.name}</span>
                </div>
                <span className="text-xs text-slate-400 capitalize">{c.recommendedApproach}</span>
              </div>

              <div className="space-y-2 text-xs">
                <BarRow
                  label="All instrumentation"
                  value={c.totalInstrumentationCost}
                  width={instrW}
                  color="bg-accent/40"
                />
                <BarRow
                  label="Recommended (mixed)"
                  value={c.recommendedApproachCost}
                  width={recW}
                  color="bg-ok/40"
                />
              </div>

              {/* mcore groups with infra breakdown */}
              {c.mcoreGroups.length > 0 && (
                <div className="mt-3 space-y-2">
                  <p className="text-[10px] uppercase tracking-wider text-slate-500">mcore groups</p>
                  {c.mcoreGroups.map((g) => (
                    <McoreGroupRow key={g.id} group={g} infra={site.mcoreInfra} />
                  ))}
                </div>
              )}

              {/* Cost breakdown table */}
              <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-center">
                <CostCell label="Equipment" value={costBreakdown(c.gapResults, 'equipment')} />
                <CostCell label="Installation" value={costBreakdown(c.gapResults, 'installation')} />
                <CostCell label="Engineering" value={costBreakdown(c.gapResults, 'engineering')} />
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-500">
        * Costs are estimates based on industry-standard unit rates. Actual costs will vary by site accessibility,
        hazardous area classification, DCS I/O availability, and local labor rates.
        Safety-critical tags (lube oil pressure, speed, ESD) always require hardwired instrumentation.
      </p>
    </div>
  );
}

function McoreGroupRow({
  group: g,
  infra,
}: {
  group: import('../types').McoreGroup;
  infra?: import('../types').McoreInfrastructureCosts;
}) {
  const [open, setOpen] = useState(false);
  const resolvedInfra = infra ?? MCORE_INFRA_DEFAULTS;
  const unitHardware = g.mcoreCost.total - g.infraCost;

  return (
    <div className="rounded border border-ink-700 bg-ink-800/30 text-xs">
      <button
        className="w-full flex items-center justify-between px-3 py-1.5 hover:bg-ink-700/40"
        onClick={() => setOpen((v) => !v)}
      >
        <span className="flex items-center gap-1 text-slate-300">
          {open ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />}
          {g.area} ({g.tagIds.length} tags · {g.unitSize})
        </span>
        <span className="text-warn">
          {fmt(g.mcoreCost.total)}
          <span className="ml-2 text-ok">saves {fmt(g.savings)}</span>
        </span>
      </button>

      {open && (
        <div className="px-4 pb-2 pt-1 space-y-0.5 border-t border-ink-700">
          <InfraLine label="mcore unit hardware + install" value={unitHardware} />
          <InfraLine label="Network infrastructure" value={g.infraCost} bold />
          <InfraLine label="  Network run (fiber/copper)" value={resolvedInfra.networkRun} indent />
          <InfraLine label="  Power supply & conduit" value={resolvedInfra.powerSupply} indent />
          <InfraLine label="  Panel work" value={resolvedInfra.panelWork} indent />
          <InfraLine label="  Wireless gateway (prorated)" value={resolvedInfra.wirelessGateway} indent />
          <InfraLine label="  Network commissioning" value={resolvedInfra.networkCommissioning} indent />
          <div className="mt-1 pt-1 border-t border-ink-700 flex justify-between font-medium">
            <span className="text-slate-300">Total mcore group cost</span>
            <span className="text-white">{fmt(g.mcoreCost.total)}</span>
          </div>
        </div>
      )}
    </div>
  );
}

function InfraLine({
  label,
  value,
  bold = false,
  indent = false,
}: {
  label: string;
  value: number;
  bold?: boolean;
  indent?: boolean;
}) {
  return (
    <div className={`flex justify-between ${indent ? 'text-slate-500' : 'text-slate-400'} ${bold ? 'font-medium text-slate-300' : ''}`}>
      <span>{label}</span>
      <span className="font-mono">{fmt(value)}</span>
    </div>
  );
}

function CostCard({ label, value, highlight = false }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-lg border p-4 ${highlight ? 'border-accent/30 bg-accent/5' : 'border-ink-700 bg-ink-900'}`}>
      <p className="text-xs text-slate-400 mb-1">{label}</p>
      <p className={`text-xl font-bold ${highlight ? 'text-accent' : 'text-white'}`}>{value}</p>
    </div>
  );
}

function BarRow({ label, value, width, color }: { label: string; value: number; width: number; color: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-40 text-right text-slate-400">{label}</span>
      <div className="flex-1 flex items-center gap-2">
        <div className="h-4 rounded" style={{ width: `${width}px`, minWidth: 4 }}>
          <div className={`h-full rounded ${color}`} style={{ width: '100%' }} />
        </div>
        <span className="text-white font-mono">{fmt(value)}</span>
      </div>
    </div>
  );
}

function CostCell({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded border border-ink-700 bg-ink-800/40 py-2">
      <p className="text-slate-500">{label}</p>
      <p className="text-white font-medium">{fmt(value)}</p>
    </div>
  );
}

function costBreakdown(
  results: { finalDecision: string; instrumentationCost: { equipment: number; installation: number; engineering: number } | null; mcoreCost: { equipment: number; installation: number; engineering: number } | null }[],
  field: 'equipment' | 'installation' | 'engineering',
): number {
  return results.reduce((sum, r) => {
    const cost = r.finalDecision === 'mcore' ? r.mcoreCost : r.instrumentationCost;
    return sum + (cost?.[field] ?? 0);
  }, 0);
}
