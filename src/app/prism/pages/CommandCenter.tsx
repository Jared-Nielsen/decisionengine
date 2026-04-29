import { Link } from 'react-router-dom';
import { Maximize2 } from 'lucide-react';
import { PageScaffold } from '../PageScaffold';
import {
  DynamicSchedule,
  GeoCommandPost,
  LivePulse,
  MarginCapture,
  ScenarioCarousel,
} from '../widgets';

export function CommandCenter() {
  return (
    <PageScaffold
      title="Command Center"
      subtitle="Live enterprise pulse — KPIs, alerts, and active decisions across PRISM."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-end">
          <Link
            to="/prism/mission-control"
            className="inline-flex items-center gap-1.5 rounded-md border border-amber-400/40 bg-amber-400/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-amber-200 transition hover:bg-amber-400/15"
            title="Open Mission Control wall view"
          >
            <Maximize2 className="h-3.5 w-3.5" />
            Mission Control
          </Link>
        </div>

        <LivePulse />

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
          <div className="xl:col-span-2">
            <GeoCommandPost />
          </div>
          <MarginCapture />
        </div>

        <DynamicSchedule />

        <ScenarioCarousel />
      </div>
    </PageScaffold>
  );
}
