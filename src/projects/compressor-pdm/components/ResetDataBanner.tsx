import { useEffect, useState } from 'react';
import { useRouteError } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useCompressorStore } from '../stores/useCompressorStore';

/**
 * Route-level error boundary specifically for the Compressor PdM project.
 * Most boot-time errors after a schema change come from a stale dataset
 * persisted in IndexedDB; one click resets it.
 */
export function CompressorErrorElement() {
  const error = useRouteError() as Error;
  const reset = useCompressorStore((s) => s.reset);
  const [resetting, setResetting] = useState(false);
  // eslint-disable-next-line no-console
  useEffect(() => { console.error('Compressor PdM route error:', error); }, [error]);

  return (
    <div className="mx-auto max-w-2xl p-8">
      <div className="panel p-5">
        <div className="flex items-center gap-3">
          <AlertTriangle className="h-5 w-5 text-warn" />
          <h2 className="text-lg font-semibold text-white">Couldn't render this view</h2>
        </div>
        <p className="mt-2 text-sm text-slate-300">
          This is usually caused by a dataset persisted in IndexedDB from an
          earlier schema. Reset the demo data to recover.
        </p>
        <pre className="mt-3 max-h-40 overflow-auto rounded-md border border-ink-700 bg-ink-850 p-2 font-mono text-[11px] text-slate-400">
          {error?.message ?? String(error)}
        </pre>
        <div className="mt-3 flex gap-2">
          <button
            disabled={resetting}
            onClick={async () => {
              setResetting(true);
              await reset();
              window.location.reload();
            }}
            className="btn-primary disabled:opacity-50"
          >
            {resetting ? 'Resetting…' : 'Reset demo data'}
          </button>
          <button
            onClick={() => window.location.reload()}
            className="btn-ghost"
          >
            Reload page
          </button>
        </div>
      </div>
    </div>
  );
}
