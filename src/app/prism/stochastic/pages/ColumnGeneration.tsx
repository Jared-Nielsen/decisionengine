import { Activity, LineChart } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function ColumnGeneration() {
  return (
    <LayerTwoPage
      title="Column-Generation Blending"
      subtitle="Master + pricing subproblems generate feasible blend recipes only as needed. Scales to thousands of components without losing optimality."
      vizSlugPrefix="column-generation"
      kpis={[
        { label: 'Recipes priced',   value: '1,840', tone: 'neutral' },
        { label: 'Recipes accepted', value: '186',   tone: 'ok',    hint: '10% acceptance' },
        { label: 'Master gap',       value: '0.42%', tone: 'ok',    hint: 'after 8 iterations' },
        { label: 'Annual lift',      value: '$11M',  unit: '/yr',   tone: 'ok' },
      ]}
      chart={{
        title: 'Master objective vs iteration',
        subtitle: 'Lower bound (master LP relaxation) and best feasible',
        icon: LineChart,
        vizSlug: 'column-generation:objective',
        series: [
          { label: 'Master LP',    values: makeSeries(0x111, 4.2, 0.05, 0.012), color: '#fbbf24' },
          { label: 'Best feasible',values: makeSeries(0x112, 4.0, 0.06, 0.015), color: '#22d3ee' },
        ],
      }}
      table={{
        title: 'Top accepted recipes',
        subtitle: 'Recipes added to the master in the last solve',
        icon: Activity,
        vizSlug: 'column-generation:recipes',
        columns: ['Recipe', 'Product', 'Reduced cost', 'Volume'],
        rows: [
          { id: 'r1', cells: [
            { label: 'Recipe',       value: 'r-2401' },
            { label: 'Product',      value: 'Premium gasoline' },
            { label: 'Reduced cost', value: '−$0.42/bbl', tone: 'ok' },
            { label: 'Volume',       value: '14 kbpd' },
          ]},
          { id: 'r2', cells: [
            { label: 'Recipe',       value: 'r-2406' },
            { label: 'Product',      value: 'ULSD' },
            { label: 'Reduced cost', value: '−$0.31/bbl', tone: 'ok' },
            { label: 'Volume',       value: '22 kbpd' },
          ]},
          { id: 'r3', cells: [
            { label: 'Recipe',       value: 'r-2410' },
            { label: 'Product',      value: 'Jet A' },
            { label: 'Reduced cost', value: '−$0.18/bbl', tone: 'warn' },
            { label: 'Volume',       value: '6 kbpd' },
          ]},
        ],
      }}
    />
  );
}
