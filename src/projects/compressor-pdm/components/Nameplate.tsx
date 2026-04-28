import type { Compressor } from '../types';
import { COMPRESSOR_TEMPLATES, DRIVER_LABELS } from '../data/compressorTemplates';

const SERVICE_LABEL: Record<Compressor['service'], string> = {
  gathering: 'Gas gathering',
  booster: 'Field booster',
  'residue-export': 'Residue export',
  'pipeline-transmission': 'Pipeline transmission',
  'processing-feed': 'Processing feed',
};

export function Nameplate({ compressor }: { compressor: Compressor }) {
  const tpl = COMPRESSOR_TEMPLATES[compressor.frame];
  const isRecip = compressor.kind === 'reciprocating';
  return (
    <div className="panel p-4">
      <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 sm:grid-cols-4">
        <Field label="Manufacturer" value={compressor.manufacturer} />
        <Field label="Frame" value={compressor.frame} />
        <Field label="Driver" value={DRIVER_LABELS[compressor.driver]} />
        <Field label="Service" value={SERVICE_LABEL[compressor.service]} />
        <Field
          label={isRecip ? 'Throws' : 'Stages'}
          value={String(tpl.throwsOrStages)}
        />
        <Field label="Rated power" value={`${compressor.ratedPowerKw.toLocaleString()} kW`} />
        <Field label="Rated flow" value={`${compressor.ratedFlowMmcfd} mmcfd`} />
        <Field
          label="Speed range"
          value={`${compressor.rpmRange[0].toLocaleString()}–${compressor.rpmRange[1].toLocaleString()} rpm`}
        />
        <Field label="Tag" value={compressor.tag} mono />
        <Field label="Installed" value={String(compressor.installedYear)} />
      </div>
      {tpl.description && (
        <p className="mt-3 border-t border-ink-700/60 pt-2 text-xs text-slate-400">
          {tpl.description}
        </p>
      )}
    </div>
  );
}

function Field({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-slate-500">{label}</div>
      <div className={`text-sm text-slate-100 ${mono ? 'font-mono' : ''}`}>{value}</div>
    </div>
  );
}
