import { ArrowLeft, ExternalLink, Sigma } from 'lucide-react';
import { useReference } from '../ReferenceContext';
import { findVizFormulas } from '../formulas';
import type { FormulaDef } from '../types';

interface FormulaVizViewProps {
  vizId: string;
}

export function FormulaVizView({ vizId }: FormulaVizViewProps) {
  const { openFormulasIndex } = useReference();
  const vizSet = findVizFormulas(vizId);

  if (!vizSet) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={openFormulasIndex}
          className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200"
        >
          <ArrowLeft className="h-3 w-3" />
          Back to index
        </button>
        <div className="rounded-lg border border-dashed border-ink-700 bg-ink-900/50 p-6 text-xs text-slate-400">
          <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-amber-300">
            {vizId}
          </div>
          No formulas have been registered for this visualization yet.
          <div className="mt-3 text-[11px] text-slate-500">
            Try the index for a list of vizes that do have formulas registered.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={openFormulasIndex}
        className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-amber-200"
      >
        <ArrowLeft className="h-3 w-3" />
        Back to index
      </button>

      <header className="space-y-1">
        <div className="text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
          {vizSet.appLabel}
        </div>
        <div className="text-base font-semibold text-slate-100">{vizSet.label}</div>
        <div className="font-mono text-[10px] text-amber-300/80">{vizSet.vizId}</div>
      </header>

      <div className="space-y-4">
        {vizSet.formulas.map((f) => (
          <FormulaCard key={f.id} formula={f} />
        ))}
      </div>
    </div>
  );
}

function FormulaCard({ formula }: { formula: FormulaDef }) {
  const expression = formula.latex ?? formula.plain;
  return (
    <article className="space-y-3 rounded-xl border border-ink-700 bg-ink-950/40 p-3">
      <header className="flex items-start gap-2">
        <div className="mt-0.5 rounded-md border border-amber-400/20 bg-amber-400/10 p-1 text-amber-300">
          <Sigma className="h-3.5 w-3.5" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-100">{formula.label}</div>
          <div className="font-mono text-[10px] text-slate-500">{formula.id}</div>
        </div>
      </header>

      <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-amber-400/20 bg-amber-400/5 px-3 py-2 font-mono text-[12px] leading-relaxed text-amber-200">
        {expression}
      </pre>
      {formula.latex && formula.plain && formula.plain !== formula.latex && (
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-md border border-ink-700 bg-ink-900/60 px-3 py-2 font-mono text-[11px] leading-relaxed text-slate-400">
          {formula.plain}
        </pre>
      )}

      {formula.inputs.length > 0 && (
        <div className="overflow-hidden rounded-md border border-ink-700">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-ink-800/60 text-[9px] uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-2 py-1.5">Symbol</th>
                <th className="px-2 py-1.5">Label</th>
                <th className="px-2 py-1.5">Unit</th>
                <th className="px-2 py-1.5">Source</th>
              </tr>
            </thead>
            <tbody>
              {formula.inputs.map((inp) => (
                <tr key={inp.symbol} className="border-t border-ink-800 text-slate-300">
                  <td className="px-2 py-1.5 font-mono text-amber-200/90">{inp.symbol}</td>
                  <td className="px-2 py-1.5 text-slate-200">{inp.label}</td>
                  <td className="px-2 py-1.5 font-mono text-slate-500">{inp.unit ?? '—'}</td>
                  <td className="px-2 py-1.5 text-[10px] text-slate-500">{inp.source ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="rounded-md border border-accent-400/30 bg-accent-400/5 px-3 py-2 text-[11px]">
        <span className="font-mono text-accent-400">{formula.output.symbol}</span>
        <span className="text-slate-500"> = </span>
        <span className="text-slate-200">{formula.output.label}</span>
        {formula.output.unit && (
          <span className="ml-1 font-mono text-[10px] text-slate-500">({formula.output.unit})</span>
        )}
      </div>

      {formula.notes && (
        <blockquote className="border-l-2 border-amber-400/40 bg-ink-900/40 px-3 py-2 text-[11px] text-slate-300">
          {formula.notes}
        </blockquote>
      )}

      {formula.references && formula.references.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {formula.references.map((ref) => {
            const isLink = /^https?:\/\//i.test(ref);
            const className =
              'inline-flex items-center gap-1 rounded-full border border-ink-700 bg-ink-900/60 px-2 py-0.5 text-[10px] text-slate-400 hover:border-amber-400/40 hover:text-amber-200';
            if (isLink) {
              return (
                <a
                  key={ref}
                  href={ref}
                  target="_blank"
                  rel="noreferrer"
                  className={className}
                >
                  <ExternalLink className="h-2.5 w-2.5" />
                  {ref.replace(/^https?:\/\//i, '').slice(0, 40)}
                </a>
              );
            }
            return (
              <span key={ref} className={className}>
                {ref}
              </span>
            );
          })}
        </div>
      )}
    </article>
  );
}
