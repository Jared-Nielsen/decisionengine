import { Activity, PackageSearch } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function InventoryRl() {
  return (
    <LayerTwoPage
      title="Inventory RL Policy (Multi-Echelon)"
      subtitle="Multi-echelon (terminal → tank-farm → unit charge) policy that learns from realised demand + lead-time variance."
      vizSlugPrefix="inventory-rl"
      kpis={[
        { label: 'Working capital', value: '$284M', tone: 'warn', hint: 'down 11% vs prior policy' },
        { label: 'Stockout rate',   value: '0.9%',  tone: 'ok',   hint: '12-week trailing' },
        { label: 'Days of cover',   value: '6.4d',  tone: 'ok' },
        { label: 'Annual lift',     value: '$17.5M',unit: '/yr',  tone: 'ok' },
      ]}
      chart={{
        title: 'Tank levels vs RL policy band',
        subtitle: 'Three terminals · 32 hourly samples · learned reorder bands',
        icon: PackageSearch,
        vizSlug: 'inventory-rl:tank-bands',
        series: [
          { label: 'Galv jet tank',   values: makeSeries(0xf1, 72, 6),  target: 60, color: '#fbbf24', unit: 'kbbl' },
          { label: 'Garyville VGO',   values: makeSeries(0xf2, 88, 4),  target: 75, color: '#22d3ee', unit: 'kbbl' },
          { label: 'Robinson naphtha',values: makeSeries(0xf3, 54, 3),  target: 45, color: '#34d399', unit: 'kbbl' },
        ],
      }}
      table={{
        title: 'Active reorder triggers',
        subtitle: 'Lifts the policy is recommending in the next 24h',
        icon: Activity,
        vizSlug: 'inventory-rl:reorders',
        columns: ['Tank', 'Action', 'Source', 'Confidence'],
        rows: [
          { id: 'r1', cells: [
            { label: 'Tank',       value: 'Galv jet T-12' },
            { label: 'Action',     value: 'Lift 35 kbbl', tone: 'ok' },
            { label: 'Source',     value: 'Houston dock' },
            { label: 'Confidence', value: '82%', tone: 'ok' },
          ]},
          { id: 'r2', cells: [
            { label: 'Tank',       value: 'STJ VGO T-7' },
            { label: 'Action',     value: 'Hold', tone: 'ok' },
            { label: 'Source',     value: '—' },
            { label: 'Confidence', value: '74%', tone: 'ok' },
          ]},
          { id: 'r3', cells: [
            { label: 'Tank',       value: 'Robinson naphtha T-3' },
            { label: 'Action',     value: 'Defer 18h', tone: 'warn' },
            { label: 'Source',     value: 'Patoka pipe' },
            { label: 'Confidence', value: '61%', tone: 'warn' },
          ]},
        ],
      }}
    />
  );
}
