import { useReferenceManifest } from './useReferenceManifest';

export function GlossaryPage() {
  const { manifest } = useReferenceManifest();
  const items = manifest.glossary ?? [];
  return (
    <div className="space-y-3">
      <header>
        <h2 className="text-xl font-semibold text-white">Glossary</h2>
        <p className="text-sm text-slate-400">
          Domain terms used by the {manifest.engineName} engine.
        </p>
      </header>
      <ul className="grid gap-2 md:grid-cols-2">
        {items.map((g) => (
          <li key={g.term} className="panel p-3">
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-white">{g.term}</span>
              {g.source && <span className="text-[10px] uppercase text-slate-500">{g.source}</span>}
            </div>
            <p className="mt-1 text-xs text-slate-300">{g.definition}</p>
          </li>
        ))}
        {items.length === 0 && (
          <li className="panel p-6 text-center text-sm text-slate-500">
            No glossary entries declared for this engine yet.
          </li>
        )}
      </ul>
    </div>
  );
}

export function StandardsPage() {
  const { manifest } = useReferenceManifest();
  const items = manifest.standards ?? [];
  return (
    <div className="space-y-3">
      <header>
        <h2 className="text-xl font-semibold text-white">Standards & Citations</h2>
        <p className="text-sm text-slate-400">
          Reference standards the {manifest.engineName} thresholds anchor to.
        </p>
      </header>
      <ul className="space-y-2">
        {items.map((s) => (
          <li key={s.code} className="panel p-3">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-accent-400">{s.code}</span>
              <span className="text-[11px] uppercase tracking-wider text-slate-500">standard</span>
            </div>
            <div className="mt-1 text-sm text-white">{s.title}</div>
            <div className="mt-0.5 text-xs text-slate-400">{s.relevance}</div>
          </li>
        ))}
        {items.length === 0 && (
          <li className="panel p-6 text-center text-sm text-slate-500">
            No standards declared for this engine yet.
          </li>
        )}
      </ul>
    </div>
  );
}

export function ChangelogPage() {
  const { manifest } = useReferenceManifest();
  return (
    <div className="space-y-3">
      <header>
        <h2 className="text-xl font-semibold text-white">Changelog</h2>
        <p className="text-sm text-slate-400">{manifest.engineName} version history.</p>
      </header>
      <div className="panel p-4 text-sm text-slate-300">
        <ol className="space-y-3">
          <li>
            <div className="font-mono text-accent-400">v0.2 · current</div>
            <div className="mt-0.5">
              Added Reference menu (Data Sources, Formulas, Test Cases, Scoring).
              MPLX-style fleet templates, ISA-style P&ID, engineer-grade 3D twins.
            </div>
          </li>
          <li>
            <div className="font-mono text-slate-400">v0.1</div>
            <div className="mt-0.5">Initial Compressor PdM scaffold + multi-project shell.</div>
          </li>
        </ol>
      </div>
    </div>
  );
}

export function HealthCheckPage() {
  const { manifest } = useReferenceManifest();
  const checks = [
    {
      name: 'IndexedDB available',
      pass: typeof indexedDB !== 'undefined',
      hint: 'Required for offline persistence (idb-keyval).',
    },
    {
      name: 'WebGL available',
      pass: (() => {
        try {
          const c = document.createElement('canvas');
          return !!c.getContext('webgl2') || !!c.getContext('webgl');
        } catch {
          return false;
        }
      })(),
      hint: '3D digital twin requires WebGL.',
    },
    {
      name: 'WebAssembly available',
      pass: typeof WebAssembly !== 'undefined',
      hint: 'HiGHS optimizer needs WASM (greedy fallback otherwise).',
    },
    {
      name: 'Web Speech TTS available',
      pass: typeof window !== 'undefined' && 'speechSynthesis' in window,
      hint: 'Voice alerts. ElevenLabs is optional via env vars.',
    },
    {
      name: 'Reference manifest declared',
      pass: Boolean(manifest && manifest.formulas?.length),
      hint: 'Formulas, test cases and validation should not be empty.',
    },
  ];
  return (
    <div className="space-y-3">
      <header>
        <h2 className="text-xl font-semibold text-white">Health Check</h2>
        <p className="text-sm text-slate-400">Browser capabilities and engine self-test.</p>
      </header>
      <ul className="space-y-2">
        {checks.map((c) => (
          <li key={c.name} className="panel flex items-start justify-between p-3">
            <div>
              <div className="text-sm font-medium text-white">{c.name}</div>
              <div className="text-xs text-slate-400">{c.hint}</div>
            </div>
            <span
              className={`pill border ${
                c.pass ? 'bg-ok/15 text-ok border-ok/30' : 'bg-danger/15 text-danger border-danger/30'
              }`}
            >
              {c.pass ? 'PASS' : 'FAIL'}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ApiPage() {
  const { manifest } = useReferenceManifest();
  return (
    <div className="space-y-3">
      <header>
        <h2 className="text-xl font-semibold text-white">API / Integrations</h2>
        <p className="text-sm text-slate-400">
          Future ingest paths for {manifest.engineName}. Phase 1 is client-only;
          this page documents the contracts that will replace the demo loader.
        </p>
      </header>
      <div className="panel p-4 space-y-3 text-sm text-slate-300">
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500">REST poll (planned)</div>
          <code className="block rounded bg-ink-850 p-2 font-mono text-xs text-accent-400">
            GET /api/v1/stations/&#123;id&#125;/readings?since=&lt;ts&gt;
          </code>
          <p className="mt-1 text-xs text-slate-400">
            Replace `loadDataset()` in `lib/persistence.ts` with a fetch + same shape.
          </p>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500">WebSocket stream (planned)</div>
          <code className="block rounded bg-ink-850 p-2 font-mono text-xs text-accent-400">
            ws://hub/v1/streams?compressor=&lt;id&gt;&kind=vibration_rms
          </code>
          <p className="mt-1 text-xs text-slate-400">
            Per-sensor JSON frames; `useCompressorStore.addReading` would consume them directly.
          </p>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wider text-slate-500">CSV / JSON import</div>
          <p className="text-xs text-slate-400">
            Already supported via the Monitoring page export buttons; symmetric importers live in
            `useCompressorStore.importJson`.
          </p>
        </div>
      </div>
    </div>
  );
}

export function ShortcutsPage() {
  const rows = [
    { keys: ['?'], hint: 'Open this shortcut sheet (planned)' },
    { keys: ['g', 'h'], hint: 'Go to portal home' },
    { keys: ['g', 'd'], hint: 'Go to Dashboard' },
    { keys: ['g', 'm'], hint: 'Go to Monitoring' },
    { keys: ['g', 't'], hint: 'Go to 3D Twin' },
    { keys: ['g', 'r'], hint: 'Open Reference menu' },
    { keys: ['Esc'], hint: 'Close any open dropdown' },
  ];
  return (
    <div className="space-y-3">
      <header>
        <h2 className="text-xl font-semibold text-white">Keyboard Shortcuts</h2>
        <p className="text-sm text-slate-400">
          A planned set; only Esc-to-close is wired today.
        </p>
      </header>
      <div className="panel p-2">
        <ul className="divide-y divide-ink-700">
          {rows.map((r, i) => (
            <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
              <span className="text-slate-300">{r.hint}</span>
              <span className="flex gap-1">
                {r.keys.map((k) => (
                  <span key={k} className="kbd">{k}</span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
