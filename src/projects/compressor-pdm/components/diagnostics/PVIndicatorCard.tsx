import { useMemo } from 'react';
import { SEVERITY_COLOR, severityForStress } from '../../lib/diagnosticsScenarios';
import type { DiagnosticDescriptor, DiagnosticRenderProps, RecommendationContext } from './types';

/**
 * Reciprocating P–V indicator card.
 *
 * Plots cylinder pressure vs. cylinder volume across one revolution. A healthy
 * card is a clean rounded "shoebox" with sharp corners at TDC/BDC. As stress
 * increases we morph the curve to show classic distortions:
 *   - **Suction-valve leak** rounds the bottom-right corner (BDC) and lifts
 *     the suction line above suction pressure.
 *   - **Discharge-valve leak** rounds the top-left corner (TDC) and drops
 *     the discharge line below discharge pressure.
 *   - **Ring leakage** raises the entire compression line (lower volumetric
 *     efficiency) and pinches the loop area.
 *
 * Stress 0..1 controls how strongly each defect is overlaid; in `critical`
 * phase we layer all three so the loop is unmistakably distorted.
 */

const W = 720;
const H = 420;
const PAD_L = 56;
const PAD_R = 24;
const PAD_T = 28;
const PAD_B = 56;

interface CardParams {
  Vc: number;            // clearance volume fraction (0..1 of swept)
  PsuctionPsi: number;
  PdischargePsi: number;
  Pmax: number;
  /** 0..1 — distortion strengths */
  suctionLeak: number;
  dischargeLeak: number;
  ringLeak: number;
}

function buildLoop(p: CardParams, samples = 240): { v: number; pres: number }[] {
  const out: { v: number; pres: number }[] = [];
  for (let i = 0; i < samples; i++) {
    const a = (i / samples) * Math.PI * 2;
    // Crank-slider volume approximation
    const v = 0.5 - 0.5 * Math.cos(a);
    let pres: number;
    const inSuction = a < Math.PI; // expansion + intake on first half
    if (inSuction) {
      // Expansion from clearance, then suction at near-Psuction
      if (v < p.Vc) {
        // re-expansion
        pres = p.PdischargePsi * (p.Vc / Math.max(v, 0.02)) ** 1.25;
        pres = Math.min(pres, p.PdischargePsi);
      } else {
        // intake — healthy is flat at Psuction; suction-valve leak wobbles upward near BDC
        const bdcWeight = Math.max(0, (v - 0.5) / 0.5);
        pres = p.PsuctionPsi + p.suctionLeak * 14 * bdcWeight;
      }
    } else {
      // Compression + discharge
      if (v > p.Vc + 0.02) {
        // polytropic compression with optional ring-leak floor
        const v0 = 1; // BDC volume
        pres = p.PsuctionPsi * (v0 / Math.max(v, 0.05)) ** 1.28;
        pres += p.ringLeak * 60 * (1 - v);
        pres = Math.min(pres, p.PdischargePsi + p.dischargeLeak * 6);
      } else {
        // discharge — healthy flat at Pdischarge; discharge-valve leak sags toward TDC
        const tdcWeight = Math.max(0, (p.Vc + 0.05 - v) / 0.05);
        pres = p.PdischargePsi - p.dischargeLeak * 22 * tdcWeight;
      }
    }
    pres += (Math.random() - 0.5) * 1.5; // light noise
    out.push({ v, pres });
  }
  return out;
}

export function PVIndicatorCard({ phase, severity, compressor }: DiagnosticRenderProps) {
  const params: CardParams = {
    Vc: 0.16,
    PsuctionPsi: 305,
    PdischargePsi: 985,
    Pmax: 1080,
    suctionLeak: clamp(phase.stress * 0.85 + Math.sin(phase.cycleProgress * Math.PI * 2) * 0.05, 0, 1),
    dischargeLeak: clamp(phase.stress * 0.6, 0, 1),
    ringLeak: clamp(Math.max(0, phase.stress - 0.35) * 1.2, 0, 1),
  };
  const loop = useMemo(() => buildLoop(params, 240), [
    params.Vc, params.PsuctionPsi, params.PdischargePsi, params.Pmax,
    params.suctionLeak, params.dischargeLeak, params.ringLeak,
  ]);
  const idealLoop = useMemo(
    () => buildLoop({ ...params, suctionLeak: 0, dischargeLeak: 0, ringLeak: 0 }, 240),
    [params.Vc, params.PsuctionPsi, params.PdischargePsi, params.Pmax]
  );

  const xV = (v: number) => PAD_L + v * (W - PAD_L - PAD_R);
  const yP = (p: number) =>
    H - PAD_B - (p / params.Pmax) * (H - PAD_T - PAD_B);

  const path = (pts: { v: number; pres: number }[]) =>
    pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${xV(pt.v).toFixed(2)} ${yP(pt.pres).toFixed(2)}`).join(' ') + ' Z';

  const color = SEVERITY_COLOR[severity];

  // Pointer dot at current crank angle
  const headIdx = Math.floor(phase.cycleProgress * loop.length) % loop.length;
  const head = loop[headIdx];
  const headXY = { x: xV(head.v), y: yP(head.pres) };

  // Loop area as a quick proxy for indicated power; ideal area for comparison
  const loopArea = polyArea(loop, xV, yP);
  const idealArea = polyArea(idealLoop, xV, yP);
  const indicatedPct = Math.max(20, Math.min(110, (loopArea / idealArea) * 100));

  return (
    <div className="panel p-3">
      <div className="mb-1 flex items-baseline justify-between text-xs text-slate-400">
        <span className="uppercase tracking-wider">P–V indicator card · {compressor.frame}</span>
        <span>
          Indicated power vs ideal:{' '}
          <span className="font-mono text-white">{indicatedPct.toFixed(0)}%</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMidYMid meet">
        <rect width={W} height={H} fill="rgba(7,11,20,0.5)" />

        {/* Axes */}
        <g stroke="#243155" strokeWidth="1">
          <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} />
          <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} />
        </g>

        {/* Pressure gridlines + labels */}
        {[0, 250, 500, 750, 1000].map((p) => (
          <g key={p}>
            <line x1={PAD_L} x2={W - PAD_R} y1={yP(p)} y2={yP(p)} stroke="#1a2542" strokeDasharray="2 4" />
            <text x={PAD_L - 8} y={yP(p) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="monospace">{p}</text>
          </g>
        ))}
        <text x={16} y={H / 2} fontSize="11" fill="#94a3b8" transform={`rotate(-90 16 ${H / 2})`} textAnchor="middle">
          Cylinder pressure (psi)
        </text>

        {/* Volume gridlines */}
        {[0, 0.25, 0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={xV(v)} x2={xV(v)} y1={PAD_T} y2={H - PAD_B} stroke="#1a2542" strokeDasharray="2 4" />
            <text x={xV(v)} y={H - PAD_B + 14} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="monospace">
              {v === 0 ? 'TDC' : v === 1 ? 'BDC' : v.toFixed(2)}
            </text>
          </g>
        ))}
        <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11" fill="#94a3b8">
          Swept volume (TDC → BDC)
        </text>

        {/* Suction / discharge reference lines */}
        <line x1={PAD_L} x2={W - PAD_R} y1={yP(params.PsuctionPsi)} y2={yP(params.PsuctionPsi)} stroke="#22d3ee" strokeDasharray="6 3" opacity="0.4" />
        <line x1={PAD_L} x2={W - PAD_R} y1={yP(params.PdischargePsi)} y2={yP(params.PdischargePsi)} stroke="#22d3ee" strokeDasharray="6 3" opacity="0.4" />
        <text x={W - PAD_R - 4} y={yP(params.PsuctionPsi) - 4} textAnchor="end" fontSize="10" fill="#22d3ee" fontFamily="monospace">
          Pₛ {params.PsuctionPsi}
        </text>
        <text x={W - PAD_R - 4} y={yP(params.PdischargePsi) - 4} textAnchor="end" fontSize="10" fill="#22d3ee" fontFamily="monospace">
          Pₐ {params.PdischargePsi}
        </text>

        {/* Ideal loop (ghost) */}
        <path d={path(idealLoop)} fill="rgba(34, 211, 238, 0.06)" stroke="#22d3ee" strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Live loop */}
        <path d={path(loop)} fill={`${color}1a`} stroke={color} strokeWidth="2" />

        {/* Crank position dot */}
        <circle cx={headXY.x} cy={headXY.y} r="4" fill={color} stroke="#0b1220" strokeWidth="1.2" />

        {/* Annotation tags when defects are visible */}
        {params.suctionLeak > 0.4 && (
          <Annotation x={xV(0.78)} y={yP(params.PsuctionPsi - 25)} dx={20} dy={-10} text="Suction-valve leak (BDC corner rounded)" />
        )}
        {params.dischargeLeak > 0.4 && (
          <Annotation x={xV(0.18)} y={yP(params.PdischargePsi + 25)} dx={-20} dy={-12} text="Discharge-valve leak (TDC sag)" />
        )}
        {params.ringLeak > 0.45 && (
          <Annotation x={xV(0.55)} y={yP(640)} dx={20} dy={10} text="Ring leakage (compression line raised)" />
        )}
      </svg>
    </div>
  );
}

function Annotation({ x, y, dx, dy, text }: { x: number; y: number; dx: number; dy: number; text: string }) {
  return (
    <g>
      <line x1={x} y1={y} x2={x + dx} y2={y + dy} stroke="#f59e0b" strokeWidth="1" strokeDasharray="3 2" />
      <rect x={x + dx - 3} y={y + dy - 12} width={text.length * 5.6 + 6} height={14} rx={3} fill="#0e1626" stroke="#f59e0b" strokeOpacity="0.6" />
      <text x={x + dx} y={y + dy - 2} fontSize="10" fill="#f59e0b" fontFamily="monospace">{text}</text>
    </g>
  );
}

function polyArea(pts: { v: number; pres: number }[], xV: (v: number) => number, yP: (p: number) => number): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % pts.length];
    a += xV(p1.v) * yP(p2.pres) - xV(p2.v) * yP(p1.pres);
  }
  return Math.abs(a) / 2;
}

function clamp(v: number, lo: number, hi: number) { return Math.min(hi, Math.max(lo, v)); }

export const pvIndicatorDescriptor: DiagnosticDescriptor = {
  id: 'pv-card',
  label: 'P–V Indicator Card',
  subtitle: 'Cylinder pressure vs. swept volume — valve & ring health',
  applies: ['reciprocating'],
  render: (p) => <PVIndicatorCard {...p} />,
  recommend: (ctx: RecommendationContext) => {
    const stress = ctx.phase.stress;
    const sevForS = severityForStress(stress);
    const findings: string[] = [];
    if (stress < 0.15) {
      return {
        headline: 'P–V card is within ideal envelope.',
        findings: [
          'Compression line within 1.5 % of polytropic ideal across the stroke.',
          'Suction and discharge plateaus tracking Pₛ / Pₐ with sharp corner transitions.',
        ],
        action: 'No action required. Continue 24-hour trending.',
        citation: 'API 618 §7 indicator-card guidance',
      };
    }
    if (stress < 0.4) {
      findings.push('Slight rounding visible at BDC corner — early suction-valve seat wear.');
      findings.push('Indicated-power proxy 5–8 % below ideal envelope.');
      return {
        headline: 'Early-stage suction-valve degradation forming.',
        findings,
        action: 'Trend valve ΔP every 4 hours; pull suction valve plates at next planned outage.',
        citation: 'API 618 — alert at +5 psi valve ΔP / +15 °F valve temperature delta',
      };
    }
    if (stress < 0.75) {
      findings.push('Pronounced BDC corner rounding and lift above suction line — confirmed suction-valve leakage.');
      findings.push('Discharge plateau sags into TDC — concurrent discharge-valve seat wear.');
      findings.push('Indicated power 12–18 % below ideal — measurable throughput loss.');
      return {
        headline: `Multi-valve degradation — severity ${sevForS}.`,
        findings,
        action: 'Schedule valve overhaul (replace plates and springs) within 14 days. Pair with load-step optimization to recover throughput.',
        citation: 'SRD §3.3.3 valve-degradation prescription',
      };
    }
    findings.push('Compression line lifted across the entire stroke — ring leakage / blow-by present.');
    findings.push('Both BDC and TDC corners severely rounded; loop area shrunk to <80 % of ideal.');
    findings.push('Discharge temperature rise expected; LDAR and packing temps should be checked.');
    return {
      headline: 'Critical: piston ring + bilateral valve failure.',
      findings,
      action: 'Pull cylinder for full piston changeout (rider bands + rings) and valve replacement within 7 days. Verify packing temp and rod-drop concurrently.',
      citation: 'Ariel rider-band / API 618 — piston changeout window',
    };
  },
};
