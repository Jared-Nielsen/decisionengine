import { PIDDiagram } from '../components/PIDDiagram';

export function DiagramPage() {
  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-semibold text-white">P&ID / Station Layout</h2>
        <p className="text-sm text-slate-400">
          Live sensor overlay on the simplified flow diagram. Drag nodes to reposition.
        </p>
      </header>
      <PIDDiagram />
    </div>
  );
}
