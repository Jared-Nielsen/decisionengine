import { useMemo } from 'react';
import { SEVERITY_COLOR, severityForStress } from '../../lib/diagnosticsScenarios';
import type { DiagnosticDescriptor, DiagnosticRenderProps, RecommendationContext } from './types';

/**
 * Shaft orbit + centerline + waveform display.
 *
 * Recreates the canonical Bently Nevada-style proximity-probe view: two
 * orthogonal probes (X right, Y up) produce displacement waveforms and an
 * X-Y orbit. A keyphasor mark indicates 1× per revolution.
 *
 * Defect signatures we morph to:
 *   - Healthy: small near-circular orbit, clean 1× sinusoid.
 *   - Misalignment: figure-8 / banana orbit (2× content rises).
 *   - Oil whirl: sub-synchronous loop, orbit drifts as a precession.
 *   - Rub: flattened/inside loop spike.
 *
 * Centerline plot tracks shaft DC position over the last few seconds — drifts
 * upward/right as bearing wear progresses.
 */

const SIZE = 360;          // orbit square size
const PAD = 24;
const WAVE_W = 360;
const WAVE_H = 90;
const N = 220;             // samples around one orbit revolution

interface OrbitParams {
  radius: number;
  twoXMag: number;
  subSyncMag: number;
  rubSpike: number;
  /** DC offset of the centerline (mils). */
  dx: number;
  dy: number;
}

function orbitPoints(p: OrbitParams, phaseRev: number) {
  const pts: { x: number; y: number }[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + phaseRev * Math.PI * 2;
    let x = Math.cos(a) * p.radius;
    let y = Math.sin(a) * p.radius;
    // 2× misalignment lobes
    x += Math.cos(a * 2) * p.twoXMag * p.radius;
    y += Math.sin(a * 2) * p.twoXMag * 0.6 * p.radius;
    // sub-synchronous oil-whirl
    x += Math.cos(a * 0.46) * p.subSyncMag * p.radius;
    y += Math.sin(a * 0.46) * p.subSyncMag * p.radius;
    // rub spike — narrow inward dent at one rotor angle
    const localRubAngle = a - 1.2; // arbitrary fixed rub location
    const rub = Math.exp(-((localRubAngle - Math.round(localRubAngle / (Math.PI * 2)) * Math.PI * 2) ** 2) / 0.12);
    x -= rub * p.rubSpike * p.radius * 0.45;
    y -= rub * p.rubSpike * p.radius * 0.30;
    pts.push({ x: x + p.dx, y: y + p.dy });
  }
  return pts;
}

export function ShaftOrbit({ phase, severity, compressor }: DiagnosticRenderProps) {
  const stress = phase.stress;
  const params: OrbitParams = {
    radius: 28 + stress * 22,                            // mils — orbit grows with stress
    twoXMag: clamp(stress * 0.35, 0, 0.45),              // misalignment after warn
    subSyncMag: clamp(Math.max(0, stress - 0.55) * 0.7, 0, 0.45),
    rubSpike: clamp(Math.max(0, stress - 0.7) * 1.3, 0, 1),
    dx: stress * 18,        // bearing drifts right as wear progresses
    dy: -stress * 12,       // and slightly upward (load shifts)
  };

  const phaseRev = (phase.cycleProgress * 8) % 1; // 8 revs per cycle
  const orbit = useMemo(() => orbitPoints(params, phaseRev), [
    params.radius, params.twoXMag, params.subSyncMag, params.rubSpike, params.dx, params.dy, phaseRev,
  ]);
  // Probe waveforms for the lower strips (current rev only)
  const wave = useMemo(() => {
    const out: { i: number; x: number; y: number }[] = [];
    for (let i = 0; i < N; i++) {
      out.push({ i, x: orbit[i].x, y: orbit[i].y });
    }
    return out;
  }, [orbit]);

  const sxOrbit = (mils: number) => SIZE / 2 + mils * 1.4;
  const syOrbit = (mils: number) => SIZE / 2 - mils * 1.4;

  const color = SEVERITY_COLOR[severity];

  // Keyphasor index — 1× pulse mark
  const keyIdx = Math.floor(phaseRev * N) % N;

  // Centerline trail: store last 12 cycles worth of dx/dy (synthesized from current cycle only)
  const trail = useMemo(() => {
    const out: { x: number; y: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const f = i / 12;
      // Approximate where the centerline "was" earlier in this cycle
      const past = Math.max(0, phase.cycleProgress - f * 0.04);
      const s = Math.max(0, stress - f * 0.06);
      out.push({ x: s * 18, y: -s * 12 + Math.sin(past * Math.PI * 2) * 0.4 });
    }
    return out;
  }, [phase.cycleProgress, stress]);

  const orbitPath = orbit.map((p, i) => `${i === 0 ? 'M' : 'L'}${sxOrbit(p.x).toFixed(1)} ${syOrbit(p.y).toFixed(1)}`).join(' ');

  return (
    <div className="panel p-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
        <span className="uppercase tracking-wider">Shaft orbit · centerline · {compressor.frame}</span>
        <span className="font-mono">
          orbit pk-pk {(params.radius * 2).toFixed(0)} mils · DC ({params.dx.toFixed(1)}, {params.dy.toFixed(1)})
        </span>
      </div>

      <div className="grid gap-3 lg:grid-cols-[auto_1fr]">
        {/* Orbit + centerline overlay */}
        <svg width={SIZE + PAD * 2} height={SIZE + PAD * 2} className="rounded-md bg-ink-950">
          {/* Grid (50 µm/div equivalent) */}
          <g transform={`translate(${PAD}, ${PAD})`}>
            <rect x={0} y={0} width={SIZE} height={SIZE} fill="#070b14" stroke="#1a2542" />
            {[-3, -2, -1, 1, 2, 3].map((d) => (
              <g key={d}>
                <line x1={SIZE / 2 + d * (SIZE / 8)} x2={SIZE / 2 + d * (SIZE / 8)} y1={0} y2={SIZE} stroke="#1a2542" />
                <line y1={SIZE / 2 + d * (SIZE / 8)} y2={SIZE / 2 + d * (SIZE / 8)} x1={0} x2={SIZE} stroke="#1a2542" />
              </g>
            ))}
            <line x1={SIZE / 2} x2={SIZE / 2} y1={0} y2={SIZE} stroke="#243155" />
            <line y1={SIZE / 2} y2={SIZE / 2} x1={0} x2={SIZE} stroke="#243155" />
            <text x={SIZE - 6} y={SIZE / 2 - 4} textAnchor="end" fontSize="10" fill="#475569" fontFamily="monospace">+X (Right)</text>
            <text x={SIZE / 2 + 4} y={12} fontSize="10" fill="#475569" fontFamily="monospace">+Y (Up)</text>
            <text x={4} y={SIZE - 4} fontSize="9" fill="#475569" fontFamily="monospace">25 mils / div</text>

            {/* Centerline trail */}
            <g>
              {trail.map((c, i) => (
                <circle key={i} cx={sxOrbit(c.x)} cy={syOrbit(c.y)} r={2.2} fill="#94a3b8" opacity={1 - i / 12} />
              ))}
              <circle cx={sxOrbit(params.dx)} cy={syOrbit(params.dy)} r="4" fill="#facc15" stroke="#0b1220" strokeWidth="1" />
              <text x={sxOrbit(params.dx) + 8} y={syOrbit(params.dy) - 6} fontSize="10" fill="#facc15" fontFamily="monospace">centerline</text>
            </g>

            {/* Orbit */}
            <path d={orbitPath} fill="none" stroke={color} strokeWidth="1.6" />
            {/* 1× per-rev keyphasor mark */}
            <circle cx={sxOrbit(orbit[keyIdx].x)} cy={syOrbit(orbit[keyIdx].y)} r="4" fill="#22d3ee" />
            <text x={sxOrbit(orbit[keyIdx].x) + 6} y={syOrbit(orbit[keyIdx].y) - 4} fontSize="10" fill="#22d3ee" fontFamily="monospace">1×</text>
            {params.rubSpike > 0.4 && (
              <text x={SIZE - 6} y={SIZE - 8} textAnchor="end" fontSize="10" fill="#ef4444" fontFamily="monospace">RUB SUSPECTED</text>
            )}
          </g>
        </svg>

        {/* Waveforms */}
        <div className="space-y-2">
          <Waveform
            label="Probe X (right)"
            data={wave.map((w) => w.x)}
            color={color}
          />
          <Waveform
            label="Probe Y (up)"
            data={wave.map((w) => w.y)}
            color={color}
          />
          <div className="panel border-dashed p-2 text-[11px] text-slate-400">
            <span className="font-mono text-slate-200">1×</span> keyphasor pulses at the cyan dot on
            the orbit. Misalignment shows as 2× content on either probe; oil whirl appears as a
            sub-synchronous loop in the orbit.
          </div>
        </div>
      </div>
    </div>
  );
}

function Waveform({ label, data, color }: { label: string; data: number[]; color: string }) {
  const max = Math.max(...data.map(Math.abs), 1);
  const sx = (i: number) => (i / data.length) * WAVE_W;
  const sy = (v: number) => WAVE_H / 2 - (v / max) * (WAVE_H / 2 - 4);
  const d = data.map((v, i) => `${i === 0 ? 'M' : 'L'}${sx(i).toFixed(1)} ${sy(v).toFixed(1)}`).join(' ');
  return (
    <div className="rounded-md border border-ink-700 bg-ink-950 p-2">
      <div className="mb-1 flex items-baseline justify-between text-[10px] uppercase tracking-wider text-slate-500">
        <span>{label}</span>
        <span className="font-mono">pk-pk {(max * 2).toFixed(0)} mils</span>
      </div>
      <svg width="100%" viewBox={`0 0 ${WAVE_W} ${WAVE_H}`} preserveAspectRatio="none" height={WAVE_H}>
        <line x1="0" x2={WAVE_W} y1={WAVE_H / 2} y2={WAVE_H / 2} stroke="#243155" />
        <path d={d} fill="none" stroke={color} strokeWidth="1.4" />
      </svg>
    </div>
  );
}

function clamp(v: number, lo: number, hi: number) { return Math.min(hi, Math.max(lo, v)); }

export const shaftOrbitDescriptor: DiagnosticDescriptor = {
  id: 'shaft-orbit',
  label: 'Shaft Orbit · Centerline',
  subtitle: 'X-Y proximity probes — alignment, balance, rub, oil whirl',
  applies: ['centrifugal'],
  render: (p) => <ShaftOrbit {...p} />,
  recommend: (ctx: RecommendationContext) => {
    const stress = ctx.phase.stress;
    const sev = severityForStress(stress);
    if (stress < 0.15) {
      return {
        headline: 'Orbit clean — circular, low pk-pk, centerline stable.',
        findings: [
          'Orbit pk-pk under 60 mils, near-circular shape.',
          'Centerline DC drift < 2 mils over the cycle.',
        ],
        action: 'No action. Continue 24-hour orbit logging.',
        citation: 'API 670 §10 — orbit acceptance criteria',
      };
    }
    if (stress < 0.4) {
      return {
        headline: 'Mild 2× content — early misalignment indication.',
        findings: [
          'Orbit becoming oblong with secondary lobes — 2× synchronous content emerging.',
          'Centerline drifting in the load direction; probe-Y DC offset > 5 mils.',
        ],
        action: 'Verify cold/hot alignment, check coupling and grout. Schedule alignment audit at next outage.',
        citation: 'API 670 — alignment monitoring',
      };
    }
    if (stress < 0.75) {
      return {
        headline: `Misalignment + sub-synchronous loop (${sev}).`,
        findings: [
          'Pronounced banana / figure-8 orbit confirms misalignment.',
          'Sub-synchronous loop appearing — possible oil whirl from low bearing pre-load.',
          'Centerline has shifted 12+ mils — reduced bearing clearance.',
        ],
        action: 'Schedule rotor alignment + lift-off check. Sample lube oil; review bearing pre-load.',
        citation: 'API 670 / Bently Nevada machinery diagnostics',
      };
    }
    return {
      headline: 'Critical: rub event detected — inward orbit spike.',
      findings: [
        'Orbit shows a sharp inward dent — labyrinth or seal rub at one rotor angle.',
        'Centerline drift exceeds 18 mils; clearance loss imminent.',
        'Sub-synchronous and 2× content concurrent — high risk of seal damage.',
      ],
      action: 'Trip the unit on the next planned cycle window; pull rotor for inspection of seals and bearings.',
      citation: 'API 670 — emergency rub response',
    };
  },
};
