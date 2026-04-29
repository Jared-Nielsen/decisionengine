import { Activity, Wind } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function SteamBalance() {
  return (
    <LayerTwoPage
      title="Steam & Utility Balance LP"
      subtitle="HP/MP/LP header balance, letdown valves, turbine extraction, and cogen dispatch."
      vizSlugPrefix="steam-balance"
      kpis={[
        { label: 'Steam spend', value: '$148k', unit: '/d', tone: 'neutral', hint: 'Σ NG + boiler MMBtu' },
        { label: 'Cogen export', value: '38 MW', tone: 'ok', hint: 'sold into grid at $52/MWh' },
        { label: 'Letdown loss', value: '4.2%', tone: 'warn', hint: 'HP→LP letdown vs extraction' },
        { label: 'Optimizer uplift', value: '$22M', unit: '/yr', tone: 'ok' },
      ]}
      chart={{
        title: 'Header pressure & extraction split',
        subtitle: 'HP / MP / LP demand vs supply over the last 32 hours',
        icon: Wind,
        vizSlug: 'steam-balance:headers',
        series: [
          { label: 'HP supply',     values: makeSeries(0xa1, 480, 12), color: '#fbbf24', unit: 'klbph' },
          { label: 'MP demand',     values: makeSeries(0xa2, 320,  8), color: '#22d3ee', unit: 'klbph' },
          { label: 'LP demand',     values: makeSeries(0xa3, 220,  6), color: '#34d399', unit: 'klbph' },
        ],
      }}
      table={{
        title: 'Dispatch decisions',
        subtitle: 'Turbines, letdowns, and boiler load over the next operating hour',
        icon: Activity,
        vizSlug: 'steam-balance:dispatch',
        columns: ['Asset', 'Mode', 'Load', 'Notes'],
        rows: [
          { id: 't1', cells: [
            { label: 'Asset',  value: 'Turbine T-101' },
            { label: 'Mode',   value: 'Extraction', tone: 'ok' },
            { label: 'Load',   value: '24 MW' },
            { label: 'Notes',  value: 'pulled to MP', tone: 'ok' },
          ]},
          { id: 't2', cells: [
            { label: 'Asset',  value: 'Turbine T-104' },
            { label: 'Mode',   value: 'Condensing', tone: 'warn' },
            { label: 'Load',   value: '18 MW' },
            { label: 'Notes',  value: 'cogen export', tone: 'ok' },
          ]},
          { id: 'b1', cells: [
            { label: 'Asset',  value: 'Boiler B-301' },
            { label: 'Mode',   value: 'Auto', tone: 'ok' },
            { label: 'Load',   value: '92%' },
            { label: 'Notes',  value: 'NG hedge active', tone: 'warn' },
          ]},
          { id: 'l1', cells: [
            { label: 'Asset',  value: 'Letdown LDV-12' },
            { label: 'Mode',   value: 'Bypass', tone: 'danger' },
            { label: 'Load',   value: '40 klbph' },
            { label: 'Notes',  value: 'recover via T-101', tone: 'warn' },
          ]},
        ],
      }}
    />
  );
}
