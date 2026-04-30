import { PageScaffold } from '../PageScaffold';
import { SatelliteMap } from '../satellite/SatelliteMap';
import { DataSourceIcon, ExplainButton, FormulaIcon } from '../reference';
import { VoiceTourButton, type VoiceTourStep } from '../voice-tour';

const SATELLITE_TOUR_STEPS: VoiceTourStep[] = [
  {
    selector: '[data-voice-tour="satellite-map"]',
    title: 'Geospatial command post',
    narration:
      "The satellite view stitches every refinery, plant, terminal, dock, and pipeline in the footprint onto a single Leaflet map. Facility markers are colour-coded by asset class and sized roughly by throughput. Hovering any node reveals capacity and region; clicking opens its detail card.",
  },
  {
    selector: '[data-voice-tour="satellite-map"]',
    title: 'Pipeline overlays',
    narration:
      "Pipelines are drawn as Polylines coloured by product — amber for crude, cyan for gas, violet for NGLs, green for refined products. Bidirectional segments render with a subtle taper. Volume labels along each segment show nominal throughput in barrels or MMcf per day at the midpoint.",
  },
  {
    selector: '[data-voice-tour="satellite-map"]',
    title: 'Curtailment what-if',
    narration:
      "Selecting a facility runs an outage what-if. The optimiser ranks up to three diversion paths through neighbouring assets, classifies each by recovery factor and dollar-per-day recapture, and overlays the routes as solid green, dashed amber, and dotted slate lines. The summary card at the side reports gross loss, net exposure, and cumulative dollars over the downtime window.",
  },
  {
    selector: '[data-voice-tour="satellite-map"]',
    title: 'Region presets and layer toggles',
    narration:
      "Region presets pan and zoom the map to a specific operating region — Midwest, Gulf Coast, Mid-Continent, West Coast, or Northeast. Layer toggles turn facility classes on and off so you can isolate refineries, terminals, or specific pipeline products without losing geographic context.",
  },
];

export function SatelliteView() {
  return (
    <PageScaffold
      title="Satellite View Analyzer"
      subtitle="Enterprise geospatial command post — sites, assets, and flows on one map."
      headerActions={
        <>
          <VoiceTourButton steps={SATELLITE_TOUR_STEPS} />
          <ExplainButton vizId="satellite-view:map" />
          <DataSourceIcon vizId="satellite-view:map" />
          <FormulaIcon vizId="satellite-view:map" />
        </>
      }
    >
      <div data-voice-tour="satellite-map" className="-m-6 h-[calc(100vh-13rem)] min-h-[480px]">
        <SatelliteMap />
      </div>
    </PageScaffold>
  );
}
