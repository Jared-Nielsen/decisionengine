import { Activity, Fuel } from 'lucide-react';
import { LayerTwoPage, makeSeries } from './_LayerTwoPanel';

export function FuelGasBalance() {
  return (
    <LayerTwoPage
      title="Fuel Gas Balance & Flare Avoidance"
      subtitle="Off-gas + purchased NG against heater demand. Minimise flaring + NG spend simultaneously."
      vizSlugPrefix="fuel-gas-balance"
      kpis={[
        { label: 'Flare avoided', value: '92 mscf', unit: '/d', tone: 'ok', hint: 'vs unoptimised baseline' },
        { label: 'NG import',     value: '12.4 mmscfd', tone: 'warn', hint: 'down 18% wk/wk' },
        { label: 'Off-gas swing', value: '±6.1%', tone: 'warn', hint: 'FCC slugging since T-3 d' },
        { label: 'Annual lift',   value: '$16.5M', unit: '/yr', tone: 'ok' },
      ]}
      chart={{
        title: 'Fuel gas supply vs demand',
        subtitle: 'Off-gas, NG import, and total heater load over the last 32 hours',
        icon: Fuel,
        vizSlug: 'fuel-gas-balance:supply-demand',
        series: [
          { label: 'Off-gas supply', values: makeSeries(0xb1, 22.0, 1.6), color: '#fbbf24', unit: 'mmscfd' },
          { label: 'NG import',      values: makeSeries(0xb2, 12.0, 0.9), color: '#22d3ee', unit: 'mmscfd' },
          { label: 'Heater demand',  values: makeSeries(0xb3, 33.5, 1.1), color: '#34d399', unit: 'mmscfd' },
        ],
      }}
      table={{
        title: 'Active flare-avoidance moves',
        subtitle: 'Heater bias and routing decisions optimiser is recommending now',
        icon: Activity,
        vizSlug: 'fuel-gas-balance:moves',
        columns: ['Move', 'Lever', 'Effect', 'Status'],
        rows: [
          { id: 'm1', cells: [
            { label: 'Move',   value: 'Push H-201 firing +3%' },
            { label: 'Lever',  value: 'Heater bias' },
            { label: 'Effect', value: '−7 mscf flare', tone: 'ok' },
            { label: 'Status', value: 'Accepted', tone: 'ok' },
          ]},
          { id: 'm2', cells: [
            { label: 'Move',   value: 'Open FG knock-out KOL-8' },
            { label: 'Lever',  value: 'Routing' },
            { label: 'Effect', value: '−12 mscf flare', tone: 'ok' },
            { label: 'Status', value: 'Pending', tone: 'warn' },
          ]},
          { id: 'm3', cells: [
            { label: 'Move',   value: 'Trim NG import 1.2 mmscfd' },
            { label: 'Lever',  value: 'NG valve' },
            { label: 'Effect', value: '−$3.4k/d', tone: 'ok' },
            { label: 'Status', value: 'Accepted', tone: 'ok' },
          ]},
        ],
      }}
    />
  );
}
