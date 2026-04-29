import { useMemo, useState } from 'react';
import { Check, AlertTriangle, XCircle, Info, Copy, CheckCheck } from 'lucide-react';
import { BLUEPRINTS, SECTOR_LABELS, type BlueprintSector } from '../data/blueprints';
import { runDecisionEngine } from '../lib/decisionEngine';
import { generateCode } from '../lib/codeGenerator';
import type { GeneratorInputs, EnvStage, ScaleOption, DataSovereignty, DecisionStatus } from '../types';

// ── Helpers ──────────────────────────────────────────────────────────────────

const STATUS_STYLE: Record<DecisionStatus, string> = {
  pass: 'text-ok border-ok/30 bg-ok/10',
  fail: 'text-danger border-danger/30 bg-danger/10',
  warn: 'text-warn border-warn/30 bg-warn/10',
  applied: 'text-accent-400 border-accent-400/30 bg-accent-400/10',
};

const STATUS_ICON: Record<DecisionStatus, typeof Check> = {
  pass: Check,
  fail: XCircle,
  warn: AlertTriangle,
  applied: Info,
};

type SegOption<T extends string> = { value: T; label: string };

function SegmentedButtons<T extends string>({
  options,
  value,
  onChange,
}: {
  options: SegOption<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
            value === o.value
              ? 'bg-accent-500 text-ink-950'
              : 'border border-ink-600 bg-ink-800 text-slate-300 hover:bg-ink-700 hover:text-white'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const SECTOR_ORDER: BlueprintSector[] = ['midstream', 'downstream', 'common'];

const ENV_OPTIONS: SegOption<EnvStage>[] = [
  { value: 'development', label: 'Development' },
  { value: 'staging', label: 'Staging (UAT)' },
  { value: 'production', label: 'Production' },
];

const SCALE_OPTIONS: SegOption<ScaleOption>[] = [
  { value: 'small', label: 'Small · Single Zone' },
  { value: 'medium', label: 'Medium · Multi-AZ' },
  { value: 'large', label: 'Large · Cross-Region DR' },
];

const SOVEREIGNTY_OPTIONS: SegOption<DataSovereignty>[] = [
  { value: 'north-sea', label: 'North Sea (UK)' },
  { value: 'middle-east', label: 'Middle East (UAE)' },
  { value: 'americas', label: 'Americas (US)' },
  { value: 'global', label: 'Global Non-Restricted' },
];

type OutputTab = 'terraform' | 'security' | 'guide';

// ── Main page ─────────────────────────────────────────────────────────────────

export function GeneratorPage() {
  const [inputs, setInputs] = useState<GeneratorInputs>({
    blueprintId: null,
    envStage: 'development',
    scale: 'medium',
    sovereignty: 'americas',
    costCenter: '',
    projectId: '',
    latencyDistanceKm: 0,
    latencyBandwidthMbps: 0,
    latencyJitterMs: 0,
  });
  const [tab, setTab] = useState<OutputTab>('terraform');
  const [copied, setCopied] = useState(false);

  const result = useMemo(() => runDecisionEngine(inputs), [inputs]);

  const output = useMemo(() => {
    if (!result.valid || !inputs.blueprintId) return null;
    return generateCode(inputs.blueprintId, result.parameters);
  }, [result, inputs.blueprintId]);

  function patch<K extends keyof GeneratorInputs>(key: K, value: GeneratorInputs[K]) {
    setInputs((prev) => ({ ...prev, [key]: value }));
  }

  function handleCopy() {
    if (!output) return;
    void navigator.clipboard.writeText(output.terraform).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  }

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold text-white">
          Midstream / Downstream Enterprise IaC Generator
        </h2>
        <p className="text-sm text-slate-400">
          Select a blueprint and configure your deployment. The policy engine validates governance
          rules before generating Azure Terraform modules.
        </p>
      </header>

      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        {/* ── LEFT: Form ─────────────────────────────────────────────────── */}
        <div className="space-y-4">

          {/* 1. Blueprint */}
          <div className="panel">
            <div className="border-b border-ink-700 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                1 · Deployment Type
              </span>
              <p className="mt-0.5 text-xs text-slate-500">Select the architectural blueprint to deploy.</p>
            </div>
            <div className="p-3 space-y-3">
              {SECTOR_ORDER.map((sector) => {
                const bps = BLUEPRINTS.filter((b) => b.sector === sector);
                return (
                  <div key={sector}>
                    <div className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                      {SECTOR_LABELS[sector]}
                    </div>
                    <div className="grid gap-1.5 grid-cols-1 sm:grid-cols-3">
                      {bps.map((bp) => {
                        const active = inputs.blueprintId === bp.id;
                        return (
                          <button
                            key={bp.id}
                            type="button"
                            onClick={() => patch('blueprintId', bp.id as GeneratorInputs['blueprintId'])}
                            className={`rounded-lg border p-2.5 text-left transition-colors ${
                              active
                                ? 'border-accent-500 bg-accent-500/10 shadow-glow'
                                : 'border-ink-600 bg-ink-850 hover:border-ink-500 hover:bg-ink-800'
                            }`}
                          >
                            <div className="flex items-start gap-1.5">
                              <span className="mt-0.5 shrink-0 font-mono text-[10px] text-slate-500">
                                BP{bp.num}
                              </span>
                              <span className={`text-xs font-medium leading-snug ${active ? 'text-accent-400' : 'text-slate-200'}`}>
                                {bp.name}
                              </span>
                            </div>
                            <p className="mt-1 text-[10px] leading-snug text-slate-500 line-clamp-2">
                              {bp.services.join(' · ')}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Environment Stage */}
          <div className="panel">
            <div className="border-b border-ink-700 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                2 · Environment Stage
              </span>
            </div>
            <div className="px-4 py-3">
              <SegmentedButtons options={ENV_OPTIONS} value={inputs.envStage} onChange={(v) => patch('envStage', v)} />
              <p className="mt-2 text-[11px] text-slate-500">
                {inputs.envStage === 'development' && 'Low-tier SKUs · Auto-shutdown enforced (Decision Engine 8)'}
                {inputs.envStage === 'staging' && 'Mid-tier SKUs · UAT workloads'}
                {inputs.envStage === 'production' && 'High-tier SKUs · Black-box logging · Multi-AZ mandatory (Decision Engine 5)'}
              </p>
            </div>
          </div>

          {/* 3. Scale & Redundancy */}
          <div className="panel">
            <div className="border-b border-ink-700 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                3 · Scale &amp; Redundancy
              </span>
            </div>
            <div className="px-4 py-3">
              <SegmentedButtons options={SCALE_OPTIONS} value={inputs.scale} onChange={(v) => patch('scale', v)} />
              <p className="mt-2 text-[11px] text-slate-500">
                {inputs.scale === 'small' && 'instance_count = 1, single availability zone'}
                {inputs.scale === 'medium' && 'availability_zones = true · App Gateway / Load Balancer configured'}
                {inputs.scale === 'large' && 'Cross-region Disaster Recovery module deployed in parallel'}
              </p>
            </div>
          </div>

          {/* 4. Data Sovereignty */}
          <div className="panel">
            <div className="border-b border-ink-700 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                4 · Data Sovereignty
              </span>
            </div>
            <div className="px-4 py-3">
              <SegmentedButtons options={SOVEREIGNTY_OPTIONS} value={inputs.sovereignty} onChange={(v) => patch('sovereignty', v)} />
              <p className="mt-2 text-[11px] text-slate-500">
                {inputs.sovereignty === 'north-sea' && 'location = uksouth · Secondary region ukwest (same UK jurisdiction, Decision Engine 2)'}
                {inputs.sovereignty === 'middle-east' && 'location = uaenorth · UAE regulatory compliance checklist activated (Decision Engine 2)'}
                {inputs.sovereignty === 'americas' && 'location = eastus2'}
                {inputs.sovereignty === 'global' && 'System selects nearest low-cost region (West Europe)'}
              </p>
            </div>
          </div>

          {/* 5. Cost Center & Project ID */}
          <div className="panel">
            <div className="border-b border-ink-700 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                5 · Cost Center &amp; Project ID
              </span>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Required. Applied as resource tags on all generated resources. Failure blocks generation (Decision Engine 4).
              </p>
            </div>
            <div className="grid gap-3 p-4 sm:grid-cols-2">
              <TagInput
                label="Cost Center"
                placeholder="CC-MID001"
                value={inputs.costCenter}
                onChange={(v) => patch('costCenter', v)}
                pattern={/^CC-[A-Z0-9]{0,8}$/i}
                hint="Format: CC-XXXXXX"
              />
              <TagInput
                label="Project ID"
                placeholder="PRJ-GATE01"
                value={inputs.projectId}
                onChange={(v) => patch('projectId', v)}
                pattern={/^PRJ-[A-Z0-9]{0,8}$/i}
                hint="Format: PRJ-XXXXXX"
              />
            </div>
          </div>

          {/* 6. Latency Analysis — only for BP1 / BP3 */}
          {(inputs.blueprintId === 'pipeline-leak-detect' || inputs.blueprintId === 'pipeline-scada') && (
            <div className="panel">
              <div className="border-b border-ink-700 px-4 py-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  6 · Latency Analysis (Lₛ)
                </span>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Optional. If Lₛ = FieldDistance / Bandwidth + Jitter exceeds 100, Azure IoT Edge is injected
                  for on-device processing (Decision Engine 6).
                </p>
              </div>
              <div className="grid gap-3 p-4 sm:grid-cols-3">
                <NumberInput
                  label="Field Distance (km)"
                  value={inputs.latencyDistanceKm}
                  onChange={(v) => patch('latencyDistanceKm', v)}
                  min={0}
                  placeholder="e.g. 200"
                />
                <NumberInput
                  label="Bandwidth (Mbps)"
                  value={inputs.latencyBandwidthMbps}
                  onChange={(v) => patch('latencyBandwidthMbps', v)}
                  min={0}
                  placeholder="e.g. 2"
                />
                <NumberInput
                  label="Processing Jitter (ms)"
                  value={inputs.latencyJitterMs}
                  onChange={(v) => patch('latencyJitterMs', v)}
                  min={0}
                  placeholder="e.g. 30"
                />
              </div>
              {result.metrics.latencySensitivityScore !== null && (
                <div className="border-t border-ink-700 px-4 py-2.5 flex items-center gap-3">
                  <span className="font-mono text-xs text-slate-500">Lₛ =</span>
                  <span className={`font-mono text-sm font-semibold ${result.metrics.latencySensitivityScore > 100 ? 'text-warn' : 'text-ok'}`}>
                    {result.metrics.latencySensitivityScore}
                  </span>
                  <span className="text-xs text-slate-500">
                    (threshold 100) —{' '}
                    {result.metrics.latencySensitivityScore > 100
                      ? 'IoT Edge injected'
                      : 'cloud-only path sufficient'}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ── RIGHT: Decision Engine + Output ────────────────────────────── */}
        <div className="space-y-4">

          {/* Decision Engine Panel */}
          <div className="panel">
            <div className="border-b border-ink-700 px-4 py-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Policy Decision Engine
              </span>
            </div>

            {/* Errors & Warnings */}
            {(result.errors.length > 0 || result.warnings.length > 0) && (
              <div className="border-b border-ink-700 p-3 space-y-1.5">
                {result.errors.map((e, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-md bg-danger/10 px-3 py-2">
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-danger" />
                    <span className="text-xs text-danger">{e}</span>
                  </div>
                ))}
                {result.warnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2 rounded-md bg-warn/10 px-3 py-2">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" />
                    <span className="text-xs text-warn">{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Decision entries */}
            {result.decisions.length > 0 ? (
              <ul>
                {result.decisions.map((d, i) => {
                  const Icon = STATUS_ICON[d.status];
                  return (
                    <li
                      key={i}
                      className="flex items-start gap-3 border-b border-ink-700/60 px-4 py-2.5 last:border-b-0"
                    >
                      <span
                        className={`mt-0.5 inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-[10px] ${STATUS_STYLE[d.status]}`}
                      >
                        <Icon className="h-2.5 w-2.5" />
                        DE-{d.engine}
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="text-xs font-medium text-slate-300">{d.label}</span>
                        <p className="text-[11px] text-slate-500">{d.outcome}</p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-4 py-6 text-center text-xs text-slate-500">
                Fill in the form to see policy evaluation results.
              </div>
            )}

            {/* Generated Parameters Summary */}
            {result.valid && (
              <div className="border-t border-ink-700 p-3 space-y-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  Resolved Parameters
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 font-mono text-[11px] text-slate-400">
                  <span className="text-slate-500">module</span>
                  <span className="text-accent-400 truncate">{result.parameters.module}</span>
                  <span className="text-slate-500">location</span>
                  <span>{result.parameters.location}{result.parameters.secondaryLocation ? ` + ${result.parameters.secondaryLocation}` : ''}</span>
                  <span className="text-slate-500">tier</span>
                  <span>{result.parameters.instanceTier}</span>
                  <span className="text-slate-500">availability_zones</span>
                  <span>{result.parameters.availabilityZones ? 'true' : 'false'}</span>
                  <span className="text-slate-500">auto_shutdown</span>
                  <span>{result.parameters.autoShutdown ? 'true' : 'false'}</span>
                  <span className="text-slate-500">black_box_logging</span>
                  <span>{result.parameters.blackBoxLogging ? 'true' : 'false'}</span>
                  <span className="text-slate-500">dr_enabled</span>
                  <span>{result.parameters.drEnabled ? 'true' : 'false'}</span>
                  <span className="text-slate-500">iot_edge_injected</span>
                  <span className={result.parameters.iotEdgeInjected ? 'text-warn' : ''}>{result.parameters.iotEdgeInjected ? 'true' : 'false'}</span>
                </div>

                {/* Rₘ / Lₛ formula metrics */}
                <div className="rounded-md border border-ink-600 bg-ink-850 p-2.5">
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Formula Metrics
                  </p>
                  <div className="space-y-1 font-mono text-[11px]">
                    <div className="flex items-baseline gap-2">
                      <span className="text-slate-500">Rₘ</span>
                      <span className="text-white font-semibold">{result.metrics.redundancyMultiplier}</span>
                      <span className="text-slate-600 text-[10px]">
                        = (E{result.metrics.envFactor} × S{result.metrics.scaleFactor}) · Φ{result.metrics.haConstant}
                      </span>
                    </div>
                    {result.metrics.latencySensitivityScore !== null && (
                      <div className="flex items-baseline gap-2">
                        <span className="text-slate-500">Lₛ</span>
                        <span className={`font-semibold ${result.metrics.latencySensitivityScore > 100 ? 'text-warn' : 'text-ok'}`}>
                          {result.metrics.latencySensitivityScore}
                        </span>
                        <span className="text-slate-600 text-[10px]">
                          (threshold 100{result.metrics.latencySensitivityScore > 100 ? ' — Edge injected' : ' — cloud-only'})
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Output Panel */}
          <div className="panel">
            <div className="flex items-center justify-between border-b border-ink-700 px-4 py-2">
              <div className="flex gap-1">
                {(['terraform', 'security', 'guide'] as OutputTab[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                      tab === t
                        ? 'bg-ink-700 text-white'
                        : 'text-slate-400 hover:bg-ink-800 hover:text-slate-200'
                    }`}
                  >
                    {t === 'terraform' && 'Terraform HCL'}
                    {t === 'security' && 'Security Notes'}
                    {t === 'guide' && 'Deploy Guide'}
                  </button>
                ))}
              </div>
              {tab === 'terraform' && output && (
                <button
                  type="button"
                  onClick={handleCopy}
                  className="btn-ghost gap-1.5 py-1 text-xs"
                >
                  {copied ? <CheckCheck className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copied' : 'Copy'}
                </button>
              )}
            </div>

            <div className="min-h-[320px]">
              {!result.valid && (
                <div className="flex h-64 items-center justify-center">
                  <p className="text-sm text-slate-500">
                    {!inputs.blueprintId
                      ? 'Select a blueprint to preview generated code.'
                      : 'Fix validation errors to generate code.'}
                  </p>
                </div>
              )}

              {result.valid && output && tab === 'terraform' && (
                <pre className="overflow-x-auto p-4 font-mono text-[11px] leading-relaxed text-slate-300 whitespace-pre">
                  {output.terraform}
                </pre>
              )}

              {result.valid && output && tab === 'security' && (
                <div className="p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Security &amp; Compliance Notes
                  </p>
                  <ul className="space-y-2">
                    {output.securityNotes.map((note, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
                        <span className="text-sm text-slate-300">{note}</span>
                      </li>
                    ))}
                  </ul>
                  {inputs.blueprintId && (
                    <div className="mt-4 rounded-lg border border-ink-600 bg-ink-850 p-3">
                      <p className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Architecture Summary
                      </p>
                      <p className="text-xs text-slate-400">
                        {BLUEPRINTS.find((b) => b.id === inputs.blueprintId)?.description}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {result.valid && output && tab === 'guide' && (
                <div className="p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Deployment Steps
                  </p>
                  <ol className="space-y-2">
                    {output.deploymentSteps.map((step, i) => (
                      <li key={i} className="flex items-start gap-3">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-ink-600 bg-ink-800 font-mono text-[10px] text-slate-400">
                          {i + 1}
                        </span>
                        <code className="text-xs text-slate-300 break-all">{step}</code>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── NumberInput ───────────────────────────────────────────────────────────────

function NumberInput({
  label,
  value,
  onChange,
  min,
  placeholder,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  placeholder: string;
}) {
  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-300">{label}</label>
      <input
        type="number"
        min={min}
        placeholder={placeholder}
        value={value === 0 ? '' : value}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        className="w-full rounded-md border border-ink-600 bg-ink-850 px-3 py-2 font-mono text-sm text-white placeholder:text-slate-600 outline-none transition-colors focus:border-accent-500 focus:ring-1 focus:ring-accent-500/30"
      />
    </div>
  );
}

// ── TagInput ──────────────────────────────────────────────────────────────────

function TagInput({
  label,
  placeholder,
  value,
  onChange,
  pattern,
  hint,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
  pattern: RegExp;
  hint: string;
}) {
  const normalized = value.trim().toUpperCase();
  const filled = normalized.length > 0;
  const valid = pattern.test(normalized) && normalized.length >= 7;

  return (
    <div>
      <label className="mb-1 block text-xs font-medium text-slate-300">{label}</label>
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-md border bg-ink-850 px-3 py-2 font-mono text-sm uppercase text-white placeholder:normal-case placeholder:text-slate-600 outline-none transition-colors focus:ring-1 ${
          filled && !valid
            ? 'border-danger/60 focus:border-danger focus:ring-danger/30'
            : filled && valid
            ? 'border-ok/60 focus:border-ok focus:ring-ok/30'
            : 'border-ink-600 focus:border-accent-500 focus:ring-accent-500/30'
        }`}
      />
      <p className="mt-1 text-[10px] text-slate-500">{hint}</p>
    </div>
  );
}
