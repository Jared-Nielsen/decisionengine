import { useState, useRef } from 'react';
import { Plus, Trash2, Upload, Play, ChevronDown, ChevronRight, Settings2 } from 'lucide-react';
import { useTagGapStore } from '../stores/useTagGapStore';
import type { DcsType, CompressorType, Compressor, McoreInfrastructureCosts, Site } from '../types';
import { tagUploadFromText } from '../lib/gapAnalyzer';
import { MCORE_INFRA_DEFAULTS } from '../data/costModel';

export function SitesPage() {
  const { sites, addSite, removeSite, addCompressor, removeCompressor, importTagList, runAnalysis, updateMcoreInfra } =
    useTagGapStore();
  const [expandedSites, setExpandedSites] = useState<Set<string>>(new Set(sites.map((s) => s.id)));
  const [showAddSite, setShowAddSite] = useState(false);
  const [siteName, setSiteName] = useState('');
  const [siteLocation, setSiteLocation] = useState('');
  const [siteDcs, setSiteDcs] = useState<DcsType>('emerson_deltav');
  const [addCompTarget, setAddCompTarget] = useState<string | null>(null);
  const [compName, setCompName] = useState('');
  const [compType, setCompType] = useState<CompressorType>('reciprocating');
  const [compStages, setCompStages] = useState(2);
  const [uploadStatus, setUploadStatus] = useState<Record<string, string>>({});

  function toggleSite(id: string) {
    setExpandedSites((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleAddSite() {
    if (!siteName.trim()) return;
    addSite({ name: siteName.trim(), location: siteLocation.trim(), dcsType: siteDcs });
    setSiteName(''); setSiteLocation(''); setShowAddSite(false);
  }

  function handleAddCompressor(siteId: string) {
    if (!compName.trim()) return;
    addCompressor(siteId, { name: compName.trim(), type: compType, stages: compStages });
    setCompName(''); setAddCompTarget(null);
  }

  function handleFileUpload(siteId: string, compId: string, file: File) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const tags = tagUploadFromText(text);
      importTagList(siteId, compId, tags);
      const key = `${siteId}-${compId}`;
      setUploadStatus((prev) => ({ ...prev, [key]: `${tags.length} tags loaded` }));
    };
    reader.readAsText(file);
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">Sites &amp; Tag Upload</h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure sites, add compressors, and upload DCS/SCADA tag export files.
          </p>
        </div>
        <button
          onClick={() => setShowAddSite(true)}
          className="flex items-center gap-2 rounded-md bg-accent-500 px-3 py-2 text-sm font-medium text-ink-950 hover:bg-accent-400"
        >
          <Plus className="h-4 w-4" /> Add Site
        </button>
      </div>

      {showAddSite && (
        <div className="rounded-lg border border-ink-700 bg-ink-900 p-4 space-y-3">
          <h3 className="font-medium text-white text-sm">New Site</h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              className="input-field"
              placeholder="Site name"
              value={siteName}
              onChange={(e) => setSiteName(e.target.value)}
            />
            <input
              className="input-field"
              placeholder="Location (e.g. Permian Basin, TX)"
              value={siteLocation}
              onChange={(e) => setSiteLocation(e.target.value)}
            />
          </div>
          <select
            className="input-field w-full"
            value={siteDcs}
            onChange={(e) => setSiteDcs(e.target.value as DcsType)}
          >
            <option value="emerson_deltav">Emerson DeltaV</option>
            <option value="aveva_system_platform">Aveva System Platform</option>
            <option value="other">Other DCS/SCADA</option>
          </select>
          <div className="flex gap-2">
            <button onClick={handleAddSite} className="btn-primary text-sm">Save Site</button>
            <button onClick={() => setShowAddSite(false)} className="btn-ghost text-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {sites.map((site) => (
          <div key={site.id} className="rounded-lg border border-ink-700 bg-ink-900 overflow-hidden">
            {/* Site header */}
            <div
              className="flex items-center justify-between px-4 py-3 cursor-pointer hover:bg-ink-800/40"
              onClick={() => toggleSite(site.id)}
            >
              <div className="flex items-center gap-2">
                {expandedSites.has(site.id)
                  ? <ChevronDown className="h-4 w-4 text-slate-400" />
                  : <ChevronRight className="h-4 w-4 text-slate-400" />}
                <span className="font-medium text-white">{site.name}</span>
                <span className="text-xs text-slate-400">{site.location} · {dcsLabel(site.dcsType)}</span>
                <span className="ml-2 rounded-full bg-ink-800 px-2 py-0.5 text-xs text-slate-300">
                  {site.compressors.length} compressor{site.compressors.length !== 1 ? 's' : ''}
                </span>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeSite(site.id); }}
                className="text-slate-500 hover:text-danger"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {expandedSites.has(site.id) && (
              <div className="border-t border-ink-700 px-4 py-3 space-y-3">
                {site.compressors.map((comp) => (
                  <CompressorCard
                    key={comp.id}
                    siteId={site.id}
                    compressor={comp}
                    uploadStatus={uploadStatus[`${site.id}-${comp.id}`]}
                    onUpload={(f) => handleFileUpload(site.id, comp.id, f)}
                    onRemove={() => removeCompressor(site.id, comp.id)}
                    onRunAnalysis={() => runAnalysis(site.id, comp.id)}
                  />
                ))}

                {addCompTarget === site.id ? (
                  <div className="rounded-md border border-ink-700 bg-ink-800/40 p-3 space-y-2">
                    <input
                      className="input-field w-full"
                      placeholder="Compressor tag / name (e.g. K-101)"
                      value={compName}
                      onChange={(e) => setCompName(e.target.value)}
                    />
                    <div className="flex gap-2">
                      <select
                        className="input-field flex-1"
                        value={compType}
                        onChange={(e) => setCompType(e.target.value as CompressorType)}
                      >
                        <option value="reciprocating">Reciprocating</option>
                        <option value="centrifugal">Centrifugal</option>
                        <option value="screw">Screw</option>
                      </select>
                      <select
                        className="input-field w-28"
                        value={compStages}
                        onChange={(e) => setCompStages(Number(e.target.value))}
                      >
                        {[1, 2, 3, 4].map((n) => (
                          <option key={n} value={n}>{n} stage{n > 1 ? 's' : ''}</option>
                        ))}
                      </select>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => handleAddCompressor(site.id)} className="btn-primary text-xs">Add</button>
                      <button onClick={() => setAddCompTarget(null)} className="btn-ghost text-xs">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setAddCompTarget(site.id)}
                    className="flex items-center gap-1 text-xs text-slate-400 hover:text-accent"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add compressor
                  </button>
                )}

                <InfraSection
                  site={site}
                  onSave={(infra) => updateMcoreInfra(site.id, infra)}
                />
              </div>
            )}
          </div>
        ))}
        {sites.length === 0 && (
          <p className="text-center text-sm text-slate-500 py-10">No sites yet — click Add Site above.</p>
        )}
      </div>

      <div className="rounded-md bg-ink-800/40 border border-ink-700 p-4 text-xs text-slate-400 space-y-1">
        <p className="font-semibold text-slate-300">CSV format for tag list upload</p>
        <p>First row may be a header. The importer auto-detects columns named <code>tag</code>, <code>name</code>, <code>description</code>, and <code>unit</code> (case-insensitive). Without a header, the first column is treated as tag name.</p>
        <p className="mt-1">Example: <code>K101_S1_SUCT_PT,Stage 1 Suction Pressure,psig</code></p>
        <p className="mt-1">For the full 344-tag ECHO library, use <strong>Settings → Import ECHO Library</strong> (xlsx import — coming in v2).</p>
      </div>
    </div>
  );
}

const INFRA_FIELDS: { key: keyof McoreInfrastructureCosts; label: string; tooltip: string }[] = [
  { key: 'networkRun',          label: 'Network run (fiber/copper)',  tooltip: 'Cost of running fiber or copper cable from the mcore unit to the nearest network switch' },
  { key: 'powerSupply',         label: 'Power supply & conduit',      tooltip: '24 VDC power supply, conduit runs, and associated wiring to the mcore unit' },
  { key: 'panelWork',           label: 'Panel work',                  tooltip: 'Panel entry, cable glands, and terminal block installation' },
  { key: 'wirelessGateway',     label: 'Wireless gateway (prorated)', tooltip: 'Prorated share of site-level wireless gateway / access point cost' },
  { key: 'networkCommissioning',label: 'Network commissioning',       tooltip: 'IP address assignment, DCS tag wiring, and network configuration' },
];

function InfraSection({ site, onSave }: { site: Site; onSave: (infra: McoreInfrastructureCosts) => void }) {
  const [open, setOpen] = useState(false);
  const defaults = site.mcoreInfra ?? MCORE_INFRA_DEFAULTS;
  const [draft, setDraft] = useState<McoreInfrastructureCosts>(defaults);

  function handleOpen() {
    setDraft(site.mcoreInfra ?? MCORE_INFRA_DEFAULTS);
    setOpen(true);
  }

  function handleSave() {
    onSave(draft);
    setOpen(false);
  }

  function handleCancel() {
    setDraft(site.mcoreInfra ?? MCORE_INFRA_DEFAULTS);
    setOpen(false);
  }

  return (
    <div className="rounded-md border border-ink-700 bg-ink-800/20 text-xs">
      <button
        className="w-full flex items-center gap-2 px-3 py-2 hover:bg-ink-700/30 text-left"
        onClick={open ? handleCancel : handleOpen}
      >
        <Settings2 className="h-3.5 w-3.5 text-slate-400" />
        <span className="text-slate-300 font-medium">Infrastructure Cost Defaults</span>
        <span className="ml-1 text-slate-500">(mcore deployment)</span>
        <span className="ml-auto text-slate-500">
          {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open && (
        <div className="border-t border-ink-700 px-3 pb-3 pt-2 space-y-2">
          <p className="text-slate-500 text-[11px]">
            These values are added to every mcore group cost at this site. Overrides apply site-wide
            and trigger re-analysis for all compressors.
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {INFRA_FIELDS.map(({ key, label, tooltip }) => (
              <div key={key}>
                <label className="block text-slate-400 mb-0.5" title={tooltip}>
                  {label}
                  <span className="ml-1 text-slate-600 cursor-help" title={tooltip}>(?)</span>
                </label>
                <div className="relative">
                  <span className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-500">$</span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    className="input-field w-full pl-5"
                    value={draft[key]}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, [key]: Math.max(0, Number(e.target.value)) }))
                    }
                  />
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-slate-500">
              Total infrastructure: <span className="text-slate-300 font-medium">
                ${Object.values(draft).reduce((s, v) => s + v, 0).toLocaleString()}
              </span>
            </span>
            <div className="flex gap-2">
              <button onClick={handleCancel} className="btn-ghost text-xs">Cancel</button>
              <button onClick={handleSave} className="btn-primary text-xs">Save &amp; Re-run Analysis</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function dcsLabel(type: string): string {
  if (type === 'aveva_system_platform') return 'Aveva SP';
  if (type === 'emerson_deltav') return 'DeltaV';
  return 'Other';
}

function CompressorCard({
  siteId: _siteId,
  compressor: comp,
  uploadStatus,
  onUpload,
  onRemove,
  onRunAnalysis,
}: {
  siteId: string;
  compressor: Compressor;
  uploadStatus?: string;
  onUpload: (file: File) => void;
  onRemove: () => void;
  onRunAnalysis: () => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="rounded-md border border-ink-700 bg-ink-800/40 p-3">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-medium text-white text-sm">{comp.name}</p>
          <p className="text-xs text-slate-400 capitalize">{comp.type} · {comp.stages}-stage</p>
        </div>
        <button onClick={onRemove} className="text-slate-500 hover:text-danger">
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          type="file"
          accept=".csv,.txt"
          className="hidden"
          ref={fileRef}
          onChange={(e) => { const f = e.target.files?.[0]; if (f) onUpload(f); }}
        />
        <button
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-1 rounded bg-ink-700 px-2 py-1 text-xs text-slate-300 hover:bg-ink-600"
        >
          <Upload className="h-3 w-3" /> Upload CSV tag list
        </button>
        {comp.siteTagList.length > 0 && (
          <span className="text-xs text-slate-400">{comp.siteTagList.length} tags loaded</span>
        )}
        {uploadStatus && <span className="text-xs text-ok">✓ {uploadStatus}</span>}
        {comp.siteTagList.length > 0 && (
          <button
            onClick={onRunAnalysis}
            className="flex items-center gap-1 rounded bg-accent-500/20 px-2 py-1 text-xs text-accent hover:bg-accent-500/30"
          >
            <Play className="h-3 w-3" /> Run Analysis
          </button>
        )}
        {comp.analysisComplete && (
          <span className="text-xs text-ok">✓ Analyzed · {comp.mustHaveMissing} must-have gaps</span>
        )}
      </div>
    </div>
  );
}
