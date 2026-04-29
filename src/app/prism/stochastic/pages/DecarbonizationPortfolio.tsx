import { Activity, Zap } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function DecarbonizationPortfolio() {
  return (
    <LayerTwoPage
      title="Decarbonization Portfolio MILP"
      subtitle="CCS, blue H2, RD/SAF, electrification — picked under NPV, CI-target, and capex-rationing constraints."
      vizSlugPrefix="decarbonization-portfolio"
      kpis={[
        { label: 'CO₂e reduction', value: '−2.4 Mt', unit: '/yr', tone: 'ok' },
        { label: 'Portfolio NPV',  value: '$420M', tone: 'ok' },
        { label: 'Capex',          value: '$1.8B',  tone: 'warn', hint: 'across 14 projects' },
        { label: 'CI score',       value: '92', unit: 'g/MJ', tone: 'warn', hint: 'vs 2030 target 88' },
      ]}
      chart={{
        title: 'CI trajectory under selected portfolio',
        subtitle: 'Pathway to 2035 — selected vs base case',
        icon: Zap,
        vizSlug: 'decarbonization-portfolio:trajectory',
        series: [
          { label: 'Base case',  values: makeSeries(0x101, 100, 1.2, -0.18), target: 88, color: '#94a3b8', unit: 'g/MJ' },
          { label: 'Selected',   values: makeSeries(0x102, 100, 0.8, -0.65), target: 88, color: '#34d399', unit: 'g/MJ' },
          { label: 'Stretch',    values: makeSeries(0x103, 100, 0.5, -0.95), target: 88, color: '#fbbf24', unit: 'g/MJ' },
        ],
      }}
      table={{
        title: 'Selected projects',
        subtitle: '14 of 60 candidate projects in the optimal portfolio',
        icon: Activity,
        vizSlug: 'decarbonization-portfolio:selected',
        columns: ['Project', 'Site', 'NPV', 'Δ CO₂e'],
        rows: [
          { id: 'p1', cells: [
            { label: 'Project', value: 'CCS @ FCC flue' },
            { label: 'Site',    value: 'Galveston Bay' },
            { label: 'NPV',     value: '$94M', tone: 'ok' },
            { label: 'Δ CO₂e',  value: '−380 kt/yr', tone: 'ok' },
          ]},
          { id: 'p2', cells: [
            { label: 'Project', value: 'Blue H₂ + SMR retrofit' },
            { label: 'Site',    value: 'Garyville' },
            { label: 'NPV',     value: '$52M', tone: 'ok' },
            { label: 'Δ CO₂e',  value: '−220 kt/yr', tone: 'ok' },
          ]},
          { id: 'p3', cells: [
            { label: 'Project', value: 'Renewable diesel co-process' },
            { label: 'Site',    value: 'Martinez' },
            { label: 'NPV',     value: '$31M', tone: 'warn' },
            { label: 'Δ CO₂e',  value: '−140 kt/yr', tone: 'ok' },
          ]},
        ],
      }}
    />
  );
}
