import { PageScaffold } from '../PageScaffold';
import { SatelliteMap } from '../satellite/SatelliteMap';

export function SatelliteView() {
  return (
    <PageScaffold
      title="Satellite View Analyzer"
      subtitle="Enterprise geospatial command post — sites, assets, and flows on one map."
    >
      <div className="-m-6 h-[calc(100vh-13rem)] min-h-[480px]">
        <SatelliteMap />
      </div>
    </PageScaffold>
  );
}
