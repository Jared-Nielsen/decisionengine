import { Activity, ShieldAlert } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function OutageMc() {
  return (
    <LayerTwoPage
      title="Outage Monte Carlo & Spare-Parts MDP"
      subtitle="Failure-distribution sampling + spare-parts (s,S) policies for critical-path equipment."
      vizSlugPrefix="outage-mc"
      kpis={[
        { label: 'P(any outage 30d)', value: '38%', tone: 'warn', hint: 'fleet-wide' },
        { label: 'Expected loss',     value: '$1.4M', unit: '/30d', tone: 'warn' },
        { label: 'Spare coverage',    value: '94%', tone: 'ok',   hint: 's,S policy hit-rate' },
        { label: 'Annual lift',       value: '$19M', unit: '/yr', tone: 'ok' },
      ]}
      chart={{
        title: 'Outage probability density',
        subtitle: 'Fitted Weibull on critical assets · 50k Monte Carlo draws',
        icon: ShieldAlert,
        vizSlug: 'outage-mc:density',
        series: [
          { label: 'Compressors', values: makeSeries(0xd1, 1.2, 0.4), color: '#fbbf24' },
          { label: 'Pumps',       values: makeSeries(0xd2, 0.8, 0.3), color: '#22d3ee' },
          { label: 'Heaters',     values: makeSeries(0xd3, 0.5, 0.2), color: '#34d399' },
        ],
      }}
      table={{
        title: 'High-exposure assets',
        subtitle: 'Top-5 critical-path items ranked by expected-loss',
        icon: Activity,
        vizSlug: 'outage-mc:exposure',
        columns: ['Asset', 'Site', 'P(fail 30d)', 'Spare on hand'],
        rows: [
          { id: 'k101', cells: [
            { label: 'Asset', value: 'K-101A wet-gas compressor' },
            { label: 'Site',  value: 'Galveston Bay' },
            { label: 'P(fail 30d)', value: '12%', tone: 'warn' },
            { label: 'Spare on hand', value: 'Yes', tone: 'ok' },
          ]},
          { id: 'h201', cells: [
            { label: 'Asset', value: 'H-201 charge heater' },
            { label: 'Site',  value: 'Garyville' },
            { label: 'P(fail 30d)', value: '8%', tone: 'warn' },
            { label: 'Spare on hand', value: 'No', tone: 'danger' },
          ]},
          { id: 'p440', cells: [
            { label: 'Asset', value: 'P-440 charge pump' },
            { label: 'Site',  value: 'Catlettsburg' },
            { label: 'P(fail 30d)', value: '21%', tone: 'danger' },
            { label: 'Spare on hand', value: 'Pool', tone: 'warn' },
          ]},
        ],
      }}
    />
  );
}
