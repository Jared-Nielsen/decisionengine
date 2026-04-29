import { Activity, Ship } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function DemurrageMc() {
  return (
    <LayerTwoPage
      title="Marine Demurrage Monte Carlo"
      subtitle="Dock-queue, weather, lighter availability, and laytime simulated to put a $/yr number on demurrage exposure."
      vizSlugPrefix="demurrage-mc"
      kpis={[
        { label: 'Expected demurrage',  value: '$3.2M', unit: '/yr', tone: 'warn' },
        { label: 'P95 demurrage',       value: '$6.8M', unit: '/yr', tone: 'danger' },
        { label: 'Vessels at risk',     value: '4',     tone: 'warn',  hint: 'next 30 days' },
        { label: 'Annual lift',         value: '$9.5M', unit: '/yr',   tone: 'ok' },
      ]}
      chart={{
        title: 'Laytime distribution',
        subtitle: 'Houston dock 4 · 20k Monte Carlo draws',
        icon: Ship,
        vizSlug: 'demurrage-mc:laytime',
        series: [
          { label: 'Laytime hours', values: makeSeries(0x121, 36, 6),  target: 36, color: '#fbbf24', unit: 'hr' },
          { label: 'Wait queue',    values: makeSeries(0x122, 12, 4),  color: '#22d3ee', unit: 'vessels' },
        ],
      }}
      table={{
        title: 'High-exposure cargoes',
        subtitle: 'Cargoes with > $200k expected demurrage',
        icon: Activity,
        vizSlug: 'demurrage-mc:cargoes',
        columns: ['Vessel', 'Dock', 'Expected demurrage', 'Mitigation'],
        rows: [
          { id: 'c1', cells: [
            { label: 'Vessel',     value: 'Stena Antarctica' },
            { label: 'Dock',       value: 'Houston dock 4' },
            { label: 'Exp demurrage', value: '$420k', tone: 'danger' },
            { label: 'Mitigation', value: 'Defer arrival 36h', tone: 'ok' },
          ]},
          { id: 'c2', cells: [
            { label: 'Vessel',     value: 'Maran Atlas' },
            { label: 'Dock',       value: 'St James dock 2' },
            { label: 'Exp demurrage', value: '$280k', tone: 'warn' },
            { label: 'Mitigation', value: 'Re-route to dock 1', tone: 'ok' },
          ]},
          { id: 'c3', cells: [
            { label: 'Vessel',     value: 'Cosmic Jewel' },
            { label: 'Dock',       value: 'Anacortes dock' },
            { label: 'Exp demurrage', value: '$190k', tone: 'warn' },
            { label: 'Mitigation', value: 'Lighter early', tone: 'warn' },
          ]},
        ],
      }}
    />
  );
}
