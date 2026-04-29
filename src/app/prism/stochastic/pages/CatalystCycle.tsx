import { Activity, Layers } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function CatalystCycle() {
  return (
    <LayerTwoPage
      title="Catalyst Renewal MDP"
      subtitle="When to swap FCC E-cat, hydrocracker bed, reformer cat. Activity decay vs replacement capex on a Markov decision process."
      vizSlugPrefix="catalyst-cycle"
      kpis={[
        { label: 'Days to swap', value: '64', unit: 'd', tone: 'warn', hint: 'expected swap window' },
        { label: 'Activity', value: '0.71', tone: 'warn', hint: 'normalised vs fresh' },
        { label: 'Margin loss', value: '$0.42', unit: '$/bbl', tone: 'warn', hint: 'vs fresh-cat baseline' },
        { label: 'Annual lift', value: '$14M', unit: '/yr', tone: 'ok' },
      ]}
      chart={{
        title: 'Activity decay & expected-value-of-swap (EVS)',
        subtitle: 'Decay curve fit to lab activity tests; EVS curve picks the renewal point',
        icon: Layers,
        vizSlug: 'catalyst-cycle:decay',
        series: [
          { label: 'Activity', values: makeSeries(0xc1, 0.85, 0.025, -0.006), target: 0.6, color: '#fbbf24' },
          { label: 'EVS ($/d)', values: makeSeries(0xc2, 0.55, 0.05, 0.018), target: 1.0, color: '#22d3ee' },
        ],
      }}
      table={{
        title: 'Renewal candidates per unit',
        subtitle: 'Three units in the top-decile decision band',
        icon: Activity,
        vizSlug: 'catalyst-cycle:candidates',
        columns: ['Unit', 'Activity', 'Action', 'Window'],
        rows: [
          { id: 'fcc', cells: [
            { label: 'Unit', value: 'FCC R-101 (Galveston)' },
            { label: 'Activity', value: '0.66', tone: 'warn' },
            { label: 'Action', value: 'Skim 4 t E-cat', tone: 'ok' },
            { label: 'Window', value: 'within 14 d' },
          ]},
          { id: 'hcr', cells: [
            { label: 'Unit', value: 'HCR Bed-2 (Garyville)' },
            { label: 'Activity', value: '0.58', tone: 'danger' },
            { label: 'Action', value: 'Full swap', tone: 'warn' },
            { label: 'Window', value: 'next T&I (Q3)' },
          ]},
          { id: 'ref', cells: [
            { label: 'Unit', value: 'Reformer (Catlettsburg)' },
            { label: 'Activity', value: '0.74', tone: 'warn' },
            { label: 'Action', value: 'Stretch + monitor', tone: 'ok' },
            { label: 'Window', value: '~60 d' },
          ]},
        ],
      }}
    />
  );
}
