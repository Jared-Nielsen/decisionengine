import { Activity, TrendingUp } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function HedgingPortfolio() {
  return (
    <LayerTwoPage
      title="Hedging Portfolio CVaR"
      subtitle="Pick futures + options + swaps on cracks and crude differentials to clip CVaR while preserving expected margin."
      vizSlugPrefix="hedging-portfolio"
      kpis={[
        { label: '95% CVaR cut',     value: '−42%', tone: 'ok',     hint: 'vs unhedged baseline' },
        { label: 'Expected margin',  value: '−$0.18', unit: '$/bbl', tone: 'warn', hint: 'cost of carry' },
        { label: 'Open positions',   value: '14',     tone: 'neutral' },
        { label: 'Annual lift',      value: '$31M',   unit: '/yr', tone: 'ok' },
      ]}
      chart={{
        title: 'Hedged vs unhedged margin distribution',
        subtitle: 'Q3 horizon · 25-scenario CVaR optimisation',
        icon: TrendingUp,
        vizSlug: 'hedging-portfolio:distribution',
        series: [
          { label: 'Unhedged margin',  values: makeSeries(0xe1, 4.0, 1.4), color: '#ef4444' },
          { label: 'Hedged margin',    values: makeSeries(0xe2, 3.8, 0.5), color: '#34d399' },
          { label: 'Plan margin',      values: makeSeries(0xe3, 4.0, 0.0), target: 4, color: '#22d3ee' },
        ],
      }}
      table={{
        title: 'Active positions',
        subtitle: 'Instruments held to clip the left tail',
        icon: Activity,
        vizSlug: 'hedging-portfolio:positions',
        columns: ['Instrument', 'Direction', 'Notional', 'Δ to CVaR'],
        rows: [
          { id: 'rb',  cells: [
            { label: 'Instrument', value: 'RBOB Aug call $2.55' },
            { label: 'Direction',  value: 'Long', tone: 'ok' },
            { label: 'Notional',   value: '12 kbpd' },
            { label: 'Δ to CVaR',  value: '−$3.1M', tone: 'ok' },
          ]},
          { id: 'wti', cells: [
            { label: 'Instrument', value: 'WTI-Brent Q3 swap' },
            { label: 'Direction',  value: 'Pay-fixed', tone: 'warn' },
            { label: 'Notional',   value: '50 kbpd' },
            { label: 'Δ to CVaR',  value: '−$2.4M', tone: 'ok' },
          ]},
          { id: 'ho',  cells: [
            { label: 'Instrument', value: 'Heating-oil collar' },
            { label: 'Direction',  value: '−put / +call', tone: 'ok' },
            { label: 'Notional',   value: '8 kbpd' },
            { label: 'Δ to CVaR',  value: '−$1.7M', tone: 'ok' },
          ]},
        ],
      }}
    />
  );
}
