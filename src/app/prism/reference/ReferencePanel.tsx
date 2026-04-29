import { X } from 'lucide-react';
import { useEffect } from 'react';
import { useReference, type ReferenceView } from './ReferenceContext';
import { FormulaIndexView } from './views/FormulaIndexView';
import { FormulaVizView } from './views/FormulaVizView';
import { VizIndexView } from './views/VizIndexView';
import { DataSourcesListView } from './views/DataSourcesListView';
import { DiagramView } from './views/DiagramView';
import { LiveStreamView } from './views/LiveStreamView';
import { DeploymentPage } from '@/app/reference/DeploymentPage';

/**
 * Reference container. Renders the standard 640px right-side slide-out for
 * formulas, source lists, and live streams — but full-screen for the diagram
 * view so the data-flow graph has room to breathe and supports drag.
 */
export function ReferencePanel() {
  const { view, isOpen, close } = useReference();

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, close]);

  if (!isOpen) return null;

  // Full-screen Deployment browser (assets list + click-through diagram).
  if (view.kind === 'deployment') {
    return (
      <div className="fixed inset-0 z-[1100] flex flex-col bg-ink-950/95 backdrop-blur-sm">
        <header className="flex items-center justify-between gap-2 border-b border-ink-800 bg-ink-900/80 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold uppercase tracking-[0.22em] text-amber-200">
              Deployment
            </span>
            <span className="text-[11px] text-slate-500">
              Targets · assets · Terraform-recipe diagram
            </span>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="rounded p-1.5 text-slate-400 hover:bg-ink-800 hover:text-amber-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 overflow-auto px-6 py-4">
          <DeploymentPage />
        </div>
      </div>
    );
  }

  // Full-screen diagram when in data-sources/diagram mode.
  if (view.kind === 'data-sources' && view.mode === 'diagram') {
    return (
      <div className="fixed inset-0 z-[1100] flex flex-col bg-ink-950/95 backdrop-blur-sm">
        <header className="flex items-center justify-between gap-2 border-b border-ink-800 bg-ink-900/80 px-5 py-3">
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold uppercase tracking-[0.22em] text-amber-200">
              Data Flow Diagram
            </span>
            <span className="text-[11px] text-slate-500">
              Drag nodes to reposition · click any node or connector for details
            </span>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="rounded p-1.5 text-slate-400 hover:bg-ink-800 hover:text-amber-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 overflow-hidden">
          <DiagramView
            selectedNodeId={view.selectedNodeId}
            selectedConnectorId={view.selectedConnectorId}
            fullscreen
          />
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[1100] flex">
      <button
        type="button"
        aria-label="Close reference"
        className="flex-1 bg-ink-950/60 backdrop-blur-sm"
        onClick={close}
      />
      <aside className="flex h-full w-full max-w-[640px] flex-col border-l border-ink-800 bg-ink-900/95 shadow-[-12px_0_40px_rgba(0,0,0,0.55)]">
        <header className="flex items-center justify-between gap-2 border-b border-ink-800 px-4 py-3">
          <div className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">
            Reference
          </div>
          <button
            type="button"
            onClick={close}
            aria-label="Close"
            className="rounded p-1 text-slate-400 hover:bg-ink-800 hover:text-amber-200"
          >
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 overflow-auto px-4 py-4 text-sm text-slate-200">
          <PanelBody view={view} />
        </div>
      </aside>
    </div>
  );
}

function PanelBody({ view }: { view: ReferenceView }) {
  switch (view.kind) {
    case 'closed':
      return null;
    case 'formulas-index':
      return <FormulaIndexView />;
    case 'formulas-viz':
      return <FormulaVizView vizId={view.vizId} />;
    case 'viz-index':
      return <VizIndexView />;
    case 'data-sources':
      if (view.mode === 'list') return <DataSourcesListView />;
      // Diagram mode is rendered fullscreen above; this branch is unreachable
      // but the exhaustive-check requires it.
      return null;
    case 'live-stream':
      return <LiveStreamView targetKind={view.targetKind} targetId={view.targetId} />;
    case 'deployment':
      // Deployment is rendered fullscreen above; this branch is unreachable
      // but the exhaustive-check requires it.
      return null;
    default: {
      // Exhaustive check.
      const _exhaustive: never = view;
      return _exhaustive;
    }
  }
}
