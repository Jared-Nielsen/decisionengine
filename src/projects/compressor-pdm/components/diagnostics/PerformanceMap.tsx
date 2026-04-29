import { useMemo } from 'react';
import { SEVERITY_COLOR, severityForStress } from '../../lib/diagnosticsScenarios';
import type { DiagnosticDescriptor, DiagnosticRenderProps, RecommendationContext } from './types';

/**
 * Centrifugal head/flow performance map with surge & stonewall envelopes.
 * Mirrors the Solar-style chart in the SRD docs.
 *
 * The operating-point dot orbits the design point on a small ellipse to
 * show normal load variation, then drifts left toward the surge line during
 * `warn` and crosses the surge line during `critical` (where we trigger the
 * surge animation — pressure pulsation rings and a recycle-valve callout).
 */

const W = 760;
const H = 460;
const PAD_L = 64;
const PAD_R = 24;
const PAD_T = 28;
const PAD_B = 56;

const FLOW_MIN = 0;
const FLOW_MAX = 200; // mmcfd
const PR_MIN = 1;
const PR_MAX = 3.0;

const SPEEDS = [0.8, 0.9, 1.0, 1.1, 1.2]; // fraction of design

function speedCurve(speed: number) {
  // Each constant-speed line is a downward parabola peaking near a surge flow that scales with speed.
  const surgeFlow = 40 + speed * 60;        // mmcfd
  const peakPR = 1.2 + speed * speed * 1.4;  // pressure ratio at surge
  const choke = 110 + speed * 90;            // mmcfd
  const pts: { flow: number; pr: number }[] = [];
  for (let f = surgeFlow; f <= choke; f += (choke - surgeFlow) / 32) {
    const t = (f - surgeFlow) / (choke - surgeFlow);
    const pr = peakPR - (peakPR - 1.05) * (t * t * 0.95 + 0.05);
    pts.push({ flow: f, pr });
  }
  return { surgeFlow, peakPR, choke, pts };
}

function surgeLinePts() {
  // Connects the leftmost (surge) point of each speed curve.
  return SPEEDS.map((s) => {
    const c = speedCurve(s);
    return { flow: c.surgeFlow, pr: c.peakPR };
  });
}

function stonewallPts() {
  return SPEEDS.map((s) => {
    const c = speedCurve(s);
    return { flow: c.choke, pr: 1.05 };
  });
}

export function PerformanceMap({ phase, severity, compressor }: DiagnosticRenderProps) {
  const speedFrac = 1.0 + 0.05 * Math.sin(phase.cycleProgress * Math.PI * 2);
  // Operating point: normally near 130 mmcfd / PR 2.1; drifts left as stress rises.
  const opFlow = 130 - phase.stress * 95 + Math.sin(phase.cycleProgress * Math.PI * 6) * 4;
  const opPR = 2.1 + phase.stress * 0.45 + Math.cos(phase.cycleProgress * Math.PI * 6) * 0.05;

  const xF = (f: number) => PAD_L + (f - FLOW_MIN) / (FLOW_MAX - FLOW_MIN) * (W - PAD_L - PAD_R);
  const yPR = (p: number) => H - PAD_B - (p - PR_MIN) / (PR_MAX - PR_MIN) * (H - PAD_T - PAD_B);

  const speedPaths = useMemo(
    () =>
      SPEEDS.map((s) => {
        const pts = speedCurve(s).pts;
        return {
          speed: s,
          d: pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${xF(p.flow).toFixed(1)} ${yPR(p.pr).toFixed(1)}`).join(' '),
        };
      }),
    []
  );

  const surge = useMemo(() => surgeLinePts(), []);
  const stone = useMemo(() => stonewallPts(), []);

  const surgePath = `M ${xF(surge[0].flow)} ${yPR(surge[0].pr)} ${surge.slice(1).map((p) => `L ${xF(p.flow)} ${yPR(p.pr)}`).join(' ')}`;
  const stonePath = `M ${xF(stone[0].flow)} ${yPR(stone[0].pr)} ${stone.slice(1).map((p) => `L ${xF(p.flow)} ${yPR(p.pr)}`).join(' ')}`;

  // Margin = horizontal distance from current op point to the surge curve at this PR
  const surgeFlowAtPR = interpolateAtY(surge, opPR);
  const surgeMarginPct = ((opFlow - surgeFlowAtPR) / Math.max(1, surgeFlowAtPR)) * 100;
  const stoneFlowAtPR = interpolateAtY(stone, Math.max(1.05, opPR));
  const choking = opFlow > stoneFlowAtPR - 5;
  const surging = surgeMarginPct < 5;

  const color = SEVERITY_COLOR[severity];

  return (
    <div className="panel p-3">
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-xs text-slate-400">
        <span className="uppercase tracking-wider">Performance map · {compressor.frame}</span>
        <span>
          surge margin{' '}
          <span className="font-mono text-white">{surgeMarginPct.toFixed(1)}%</span>
          {' · '}speed{' '}
          <span className="font-mono text-white">{(speedFrac * 100).toFixed(0)}%</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" preserveAspectRatio="xMidYMid meet">
        <rect width={W} height={H} fill="rgba(7,11,20,0.5)" />

        {/* Surge / stonewall fills */}
        <path d={`${surgePath} L ${PAD_L} ${yPR(PR_MAX)} L ${PAD_L} ${yPR(PR_MIN)} L ${xF(surge[0].flow)} ${yPR(surge[0].pr)} Z`}
          fill="rgba(239,68,68,0.10)" />
        <path d={`${stonePath} L ${W - PAD_R} ${yPR(PR_MIN)} L ${W - PAD_R} ${yPR(PR_MAX)} Z`}
          fill="rgba(34,211,238,0.06)" />

        {/* Constant-speed curves */}
        {speedPaths.map(({ speed, d }) => (
          <g key={speed}>
            <path d={d} fill="none" stroke="#475569" strokeWidth="1.4" />
            <text
              x={xF(speedCurve(speed).pts[Math.floor(speedCurve(speed).pts.length * 0.55)].flow) + 4}
              y={yPR(speedCurve(speed).pts[Math.floor(speedCurve(speed).pts.length * 0.55)].pr) - 4}
              fontSize="10"
              fill="#64748b"
              fontFamily="monospace"
            >
              N {speed.toFixed(2)}
            </text>
          </g>
        ))}

        {/* Surge line */}
        <path d={surgePath} fill="none" stroke="#ef4444" strokeWidth="2" />
        {/* Stonewall line */}
        <path d={stonePath} fill="none" stroke="#22d3ee" strokeWidth="2" strokeDasharray="6 4" />

        {/* Axes */}
        <g stroke="#243155">
          <line x1={PAD_L} y1={PAD_T} x2={PAD_L} y2={H - PAD_B} />
          <line x1={PAD_L} y1={H - PAD_B} x2={W - PAD_R} y2={H - PAD_B} />
        </g>
        {[1, 1.5, 2, 2.5, 3].map((p) => (
          <g key={p}>
            <line x1={PAD_L - 4} x2={PAD_L} y1={yPR(p)} y2={yPR(p)} stroke="#475569" />
            <text x={PAD_L - 8} y={yPR(p) + 3} textAnchor="end" fontSize="10" fill="#64748b" fontFamily="monospace">{p.toFixed(1)}</text>
          </g>
        ))}
        {[0, 50, 100, 150, 200].map((f) => (
          <g key={f}>
            <line x1={xF(f)} x2={xF(f)} y1={H - PAD_B} y2={H - PAD_B + 4} stroke="#475569" />
            <text x={xF(f)} y={H - PAD_B + 14} textAnchor="middle" fontSize="10" fill="#64748b" fontFamily="monospace">{f}</text>
          </g>
        ))}
        <text x={20} y={H / 2} fontSize="11" fill="#94a3b8" transform={`rotate(-90 20 ${H / 2})`} textAnchor="middle">
          Pressure ratio P_d / P_s
        </text>
        <text x={W / 2} y={H - 10} textAnchor="middle" fontSize="11" fill="#94a3b8">
          Inlet flow (mmcfd)
        </text>

        {/* Region labels */}
        <text x={PAD_L + 14} y={yPR(2.7)} fontSize="11" fill="#fca5a5" fontFamily="monospace">SURGE</text>
        <text x={W - PAD_R - 50} y={yPR(2.7)} fontSize="11" fill="#67e8f9" fontFamily="monospace">CHOKE</text>

        {/* Operating point trail (last few moments) */}
        {Array.from({ length: 8 }).map((_, i) => {
          const back = i / 8;
          const f = opFlow + Math.sin((phase.cycleProgress - back * 0.02) * Math.PI * 6) * 4;
          const pr = opPR + Math.cos((phase.cycleProgress - back * 0.02) * Math.PI * 6) * 0.04;
          return <circle key={i} cx={xF(f)} cy={yPR(pr)} r={2 + (1 - back) * 2} fill={color} opacity={1 - back} />;
        })}

        {/* Operating point */}
        <circle cx={xF(opFlow)} cy={yPR(opPR)} r="6" fill={color} stroke="#0b1220" strokeWidth="1.5" />
        {surging && (
          <g>
            <circle cx={xF(opFlow)} cy={yPR(opPR)} r="14" fill="none" stroke="#ef4444" strokeWidth="1" opacity="0.7">
              <animate attributeName="r" from="6" to="22" dur="0.6s" repeatCount="indefinite" />
              <animate attributeName="opacity" from="0.7" to="0" dur="0.6s" repeatCount="indefinite" />
            </circle>
            <text x={xF(opFlow) + 8} y={yPR(opPR) - 14} fontSize="11" fill="#ef4444" fontFamily="monospace">
              SURGE — recycle valve open
            </text>
          </g>
        )}
        {choking && (
          <text x={xF(opFlow) + 8} y={yPR(opPR) + 16} fontSize="11" fill="#22d3ee" fontFamily="monospace">
            Approaching choke — speed limit
          </text>
        )}
      </svg>
    </div>
  );
}

function interpolateAtY(pts: { flow: number; pr: number }[], y: number) {
  // Find segment containing y (PR), linearly interpolate flow.
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if ((a.pr <= y && y <= b.pr) || (b.pr <= y && y <= a.pr)) {
      const t = (y - a.pr) / (b.pr - a.pr || 1);
      return a.flow + (b.flow - a.flow) * t;
    }
  }
  return pts[0].flow;
}

export const performanceMapDescriptor: DiagnosticDescriptor = {
  id: 'perf-map',
  label: 'Head / Flow Map',
  subtitle: 'Operating point vs. surge & stonewall envelopes',
  applies: ['centrifugal'],
  render: (p) => <PerformanceMap {...p} />,
  recommend: (ctx: RecommendationContext) => {
    const stress = ctx.phase.stress;
    const sev = severityForStress(stress);
    if (stress < 0.15) {
      return {
        headline: 'Operating point centered with healthy surge & choke margins.',
        findings: [
          'Surge margin > 25 % at design speed.',
          'Operating point oscillates ±3 mmcfd around design — normal load variation.',
        ],
        action: 'No action. Maintain antisurge controller setpoint.',
        citation: 'Solar Turbines surge-control bulletin',
      };
    }
    if (stress < 0.4) {
      return {
        headline: 'Operating point drifting toward surge envelope.',
        findings: [
          'Surge margin trending into the 12–15 % alert band.',
          'Pressure pulsation rising — sub-synchronous content emerging on FFT.',
        ],
        action: 'Increase recycle-valve trim by 5 %; trend over the next 30 min.',
        citation: 'SRD §3.3.3 surge-choke alert',
      };
    }
    if (stress < 0.75) {
      return {
        headline: `Surge margin breached (${sev}).`,
        findings: [
          'Operating point inside the 7 % danger band; intermittent flow reversal predicted.',
          'Polytropic efficiency dropped 5–8 % in the last cycle.',
        ],
        action: 'Open recycle valve to recover margin and reduce setpoint pressure ratio. Verify FCV-101 stroke.',
        citation: 'Solar Turbines anti-surge — danger threshold',
      };
    }
    return {
      headline: 'Critical: active surge — flow reversal imminent.',
      findings: [
        'Operating point has crossed the surge line; pressure-pulsation pk-pk above 14 psi.',
        'Bearing axial load reversal will damage thrust pads if sustained.',
      ],
      action: 'Force recycle valve fully open and step station speed down. Place unit on hot-standby and inspect thrust bearing at next outage.',
      citation: 'API 670 + Solar service bulletin — emergency surge response',
    };
  },
};
