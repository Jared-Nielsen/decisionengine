import { useMemo, useRef, useEffect, useState } from 'react';
import { SEVERITY_COLOR, severityForStress } from '../../lib/diagnosticsScenarios';
import type { DiagnosticDescriptor, DiagnosticRenderProps, RecommendationContext } from './types';

/**
 * FFT spectrum + waterfall (spectrogram).
 *
 * Top strip: live spectrum bars with annotated 1×, 2×, 3× orders, plus a
 * sub-synchronous marker that appears when content emerges below 0.5×.
 *
 * Bottom panel: rolling waterfall — each row is one historical spectrum,
 * mapped to a heat color (cool→hot). New rows scroll in from the bottom.
 *
 * The defect content tracks the current diagnostic phase: 1× rises during
 * warn (imbalance), 2× rises in critical (misalignment), and a sub-sync
 * peak appears when stress > 0.6 (oil whirl / surge precursor depending on
 * machine kind).
 */

const N_BINS = 96;
const FMAX_HZ = 320;
const ROWS = 64;            // waterfall depth
const ROW_H = 4;
const SPECTRUM_H = 130;
const TOTAL_W = 760;

function generateSpectrum(stress: number, runningHz: number, t: number): number[] {
  const bins = new Array<number>(N_BINS).fill(0);
  for (let i = 0; i < N_BINS; i++) {
    const f = (i / N_BINS) * FMAX_HZ;
    let m = 0.04 + Math.random() * 0.03;
    // 1× imbalance peak — grows with stress
    m += peakAt(f, runningHz, 2.5, 0.18 + stress * 0.5);
    // 2× misalignment peak — grows after warn
    m += peakAt(f, runningHz * 2, 2.5, 0.05 + Math.max(0, stress - 0.25) * 0.55);
    // 3× looseness peak
    m += peakAt(f, runningHz * 3, 2.5, 0.03 + Math.max(0, stress - 0.4) * 0.35);
    // Sub-synchronous (oil whirl / surge precursor)
    m += peakAt(f, runningHz * 0.46, 2, Math.max(0, stress - 0.55) * 0.5);
    // Bearing fault families (random but stable for this row)
    m += peakAt(f, runningHz * 4.27, 1.5, Math.max(0, stress - 0.5) * 0.18);
    bins[i] = Math.max(0, m + Math.sin(t * 0.3 + i) * 0.005);
  }
  return bins;
}

function peakAt(f: number, fc: number, sigma: number, mag: number): number {
  if (mag <= 0 || fc <= 0 || fc > FMAX_HZ + 5) return 0;
  return mag * Math.exp(-((f - fc) ** 2) / (2 * sigma * sigma));
}

function heatColor(v: number, max: number): string {
  // Cool → hot: dark blue → cyan → green → yellow → red.
  const t = Math.max(0, Math.min(1, v / Math.max(max, 1e-6)));
  const r = Math.round(255 * Math.max(0, t - 0.5) * 2);
  const g = Math.round(255 * Math.min(1, t * 1.6) * (1 - 0.4 * Math.max(0, t - 0.65)));
  const b = Math.round(255 * Math.max(0, 1 - t * 1.7));
  return `rgb(${r}, ${g}, ${b})`;
}

export function FftWaterfall({ phase, severity, compressor }: DiagnosticRenderProps) {
  const stress = phase.stress;
  const runningHz = useMemo(() => {
    // Use the rated speed midpoint (rpm/60). For recip ~16.6 Hz, for centrifugal ~150 Hz.
    const mid = (compressor.rpmRange[0] + compressor.rpmRange[1]) / 2;
    return Math.max(8, Math.min(FMAX_HZ * 0.55, mid / 60));
  }, [compressor.rpmRange]);

  const live = useMemo(
    () => generateSpectrum(stress, runningHz, phase.cycleProgress * Math.PI * 2),
    [stress, runningHz, phase.cycleProgress]
  );

  // Rolling waterfall — append a new row at every refresh tick (~10 fps).
  const rowsRef = useRef<number[][]>([]);
  const [rowsTick, setRowsTick] = useState(0);
  useEffect(() => {
    rowsRef.current.push(live);
    if (rowsRef.current.length > ROWS) rowsRef.current.shift();
    setRowsTick((v) => v + 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase.cycleProgress]);

  void rowsTick;

  const spectrumMax = Math.max(...live, 0.6);
  const peakIdx = live.reduce((acc, v, i) => (v > live[acc] ? i : acc), 0);

  const orders = [1, 2, 3].map((k) => ({ k, hz: runningHz * k }));
  const hasSubSync = stress > 0.55;

  const color = SEVERITY_COLOR[severity];

  const xF = (f: number) => (f / FMAX_HZ) * TOTAL_W;
  const xBin = (i: number) => (i / N_BINS) * TOTAL_W;
  const binW = TOTAL_W / N_BINS;

  return (
    <div className="panel p-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
        <span className="uppercase tracking-wider">FFT spectrum + waterfall · {compressor.frame}</span>
        <span className="font-mono">
          running {runningHz.toFixed(1)} Hz · {(runningHz * 60).toFixed(0)} rpm · peak {((peakIdx / N_BINS) * FMAX_HZ).toFixed(1)} Hz
        </span>
      </div>

      {/* Live spectrum */}
      <svg width="100%" viewBox={`0 0 ${TOTAL_W} ${SPECTRUM_H}`} preserveAspectRatio="none" height={SPECTRUM_H}>
        <rect width={TOTAL_W} height={SPECTRUM_H} fill="rgba(7,11,20,0.5)" />
        {/* Order markers */}
        {orders.map((o) => (
          <g key={o.k}>
            <line x1={xF(o.hz)} x2={xF(o.hz)} y1={4} y2={SPECTRUM_H} stroke="#22d3ee" strokeOpacity="0.45" strokeDasharray="3 3" />
            <text x={xF(o.hz) + 3} y="14" fontSize="10" fill="#22d3ee" fontFamily="monospace">{o.k}×</text>
          </g>
        ))}
        {hasSubSync && (
          <g>
            <line x1={xF(runningHz * 0.46)} x2={xF(runningHz * 0.46)} y1={4} y2={SPECTRUM_H} stroke="#ef4444" strokeOpacity="0.6" strokeDasharray="2 4" />
            <text x={xF(runningHz * 0.46) + 3} y="14" fontSize="10" fill="#ef4444" fontFamily="monospace">sub-sync</text>
          </g>
        )}
        {live.map((v, i) => {
          const h = (v / spectrumMax) * (SPECTRUM_H - 8);
          const isPeak = i === peakIdx;
          return (
            <rect
              key={i}
              x={xBin(i)}
              y={SPECTRUM_H - h}
              width={Math.max(1, binW - 0.4)}
              height={h}
              fill={isPeak ? color : '#22d3ee'}
              opacity={isPeak ? 0.95 : 0.7}
            />
          );
        })}
      </svg>

      {/* Waterfall */}
      <div className="mt-2">
        <div className="mb-1 flex items-baseline justify-between text-[10px] uppercase tracking-wider text-slate-500">
          <span>Waterfall — {ROWS} rows · ~{(ROWS * 0.4).toFixed(0)} s history</span>
          <span>cool → hot</span>
        </div>
        <svg width="100%" viewBox={`0 0 ${TOTAL_W} ${ROWS * ROW_H}`} preserveAspectRatio="none" height={ROWS * ROW_H}>
          <rect width={TOTAL_W} height={ROWS * ROW_H} fill="#070b14" />
          {rowsRef.current.map((row, ri) => (
            <g key={ri} transform={`translate(0, ${ri * ROW_H})`}>
              {row.map((v, i) => (
                <rect
                  key={i}
                  x={xBin(i)}
                  y={0}
                  width={Math.max(1, binW)}
                  height={ROW_H}
                  fill={heatColor(v, 0.9)}
                />
              ))}
            </g>
          ))}
          {/* Order overlay on waterfall */}
          {orders.map((o) => (
            <line key={o.k} x1={xF(o.hz)} x2={xF(o.hz)} y1={0} y2={ROWS * ROW_H} stroke="#0b1220" strokeOpacity="0.5" strokeDasharray="2 2" />
          ))}
        </svg>
      </div>
    </div>
  );
}

export const fftWaterfallDescriptor: DiagnosticDescriptor = {
  id: 'fft-waterfall',
  label: 'FFT Spectrum / Waterfall',
  subtitle: 'Order tracking and time-evolved spectra',
  applies: ['reciprocating', 'centrifugal'],
  render: (p) => <FftWaterfall {...p} />,
  recommend: (ctx: RecommendationContext) => {
    const stress = ctx.phase.stress;
    const sev = severityForStress(stress);
    if (stress < 0.15) {
      return {
        headline: 'Spectrum clean — orders within reference band.',
        findings: [
          '1× synchronous peak < 0.4 ips; 2× and 3× both subdued.',
          'No sub-synchronous content visible in the waterfall.',
        ],
        action: 'No action. Continue routine waterfall capture.',
        citation: 'ISO 20816-1 / API 670',
      };
    }
    if (stress < 0.4) {
      return {
        headline: '1× rising — early imbalance signature.',
        findings: [
          '1× peak crossing 0.4 ips; visible amber band on the waterfall.',
          'No yet-noticeable 2× / sub-synchronous content.',
        ],
        action: 'Schedule a field rotor balance at the next planned outage.',
        citation: 'API 670 — rotor imbalance alert',
      };
    }
    if (stress < 0.75) {
      return {
        headline: `1× and 2× concurrent — imbalance + misalignment (${sev}).`,
        findings: [
          '2× peak now at ~0.35 ips, indicating coupling/alignment issue.',
          '3× looseness markers becoming visible.',
        ],
        action: 'Pair rotor balance with alignment audit; verify hold-down torque.',
        citation: 'ISO 20816-1 zone C — corrective action required',
      };
    }
    return {
      headline: 'Critical: sub-synchronous content — oil whirl or surge precursor.',
      findings: [
        'Sub-synchronous peak at 0.46× emerging in the waterfall.',
        'Bearing fault family peaks above 4× appearing intermittently.',
        '1× peak > 0.8 ips — danger band for the rotor.',
      ],
      action: 'For centrifugal: open recycle valve and reduce setpoint speed; pull rotor for balance and bearing inspection. For recip: verify alignment and crosshead clearances immediately.',
      citation: 'API 670 — emergency vibration response',
    };
  },
};
