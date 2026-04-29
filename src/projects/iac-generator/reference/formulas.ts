import type { Formula } from '@/projects/reference-types';

export const formulas: Formula[] = [
  // ── Cost & Complexity ──────────────────────────────────────────────────────
  {
    id: 'redundancy-multiplier',
    section: 'Cost & Complexity',
    title: 'Redundancy Multiplier (Rₘ)',
    summary:
      'Determines the relative cost and operational complexity of a deployment based on the selected ' +
      'Environment Stage (E) and Scale (S), scaled by the High-Availability constant (Φ) for the ' +
      'chosen redundancy tier. Management uses Rₘ to forecast cloud spend before any resource is deployed.',
    expression: [
      { text: 'Rₘ', kind: 'var', meaning: 'Redundancy Multiplier — unitless cost and complexity factor (1.0 = baseline Dev/Small).' },
      { text: '=', kind: 'op' },
      { text: '(', kind: 'paren' },
      { text: 'E', kind: 'var', meaning: 'Environment Stage factor: Development = 1, Staging = 2, Production = 3.' },
      { text: '×', kind: 'op' },
      { text: 'S', kind: 'var', meaning: 'Scale factor: Small (Single Zone) = 1, Medium (Multi-AZ) = 2, Large (Cross-Region DR) = 3.' },
      { text: ')', kind: 'paren' },
      { text: '·', kind: 'op' },
      { text: 'Φ', kind: 'const', meaning: 'High-Availability constant: Single Zone = 1.0, Multi-AZ = 1.5, Geo-Redundancy (Cross-Region DR) = 2.5.' },
    ],
    symbols: [
      { symbol: 'Rₘ', description: 'Redundancy Multiplier — relative cost scaling factor.', unit: 'dimensionless', source: 'SRD Addendum §2' },
      { symbol: 'E', description: 'Environment Stage numeric value.', unit: 'Dev=1 | Staging=2 | Prod=3', source: 'SRD §3 Input 2' },
      { symbol: 'S', description: 'Scale numeric value.', unit: 'Small=1 | Medium=2 | Large=3', source: 'SRD §3 Input 3' },
      { symbol: 'Φ', description: 'High-Availability constant, determined by Scale tier.', unit: '1.0 | 1.5 | 2.5', source: 'SRD Addendum §2' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts:runDecisionEngine (metrics.redundancyMultiplier)',
    references: [
      'SRD Addendum §2 — Decision Formulas',
      'Azure Pricing Calculator — Reserved Instance tiers',
    ],
  },

  // ── Latency & Edge ─────────────────────────────────────────────────────────
  {
    id: 'latency-sensitivity-score',
    section: 'Latency & Edge',
    title: 'Latency Sensitivity Score (Lₛ)',
    summary:
      'Determines whether an Azure IoT Edge on-device compute module should be injected into the ' +
      'architecture instead of relying on a cloud-only processing path. Applied to latency-sensitive ' +
      'Midstream blueprints: Real-time Pipeline Leak Detection (BP1) and Multi-Region SCADA Hub (BP3). ' +
      'If Lₛ exceeds the threshold (100), the generator automatically injects the IoT Edge module.',
    expression: [
      { text: 'Lₛ', kind: 'var', meaning: 'Latency Sensitivity Score — if > 100, Azure IoT Edge is injected instead of cloud-only path.' },
      { text: '=', kind: 'op' },
      { text: 'FieldDistance', kind: 'var', meaning: 'Linear distance from the field sensor site to the nearest Azure region data centre (km).' },
      { text: '÷', kind: 'op' },
      { text: 'Bandwidth', kind: 'var', meaning: 'Available uplink bandwidth from the field site to the WAN (Mbps).' },
      { text: '+', kind: 'op' },
      { text: 'ProcessingJitter', kind: 'var', meaning: 'Variable cloud-pipeline processing delay measured at the 95th percentile (ms).' },
    ],
    symbols: [
      { symbol: 'Lₛ', description: 'Latency Sensitivity Score.', unit: 'dimensionless', source: 'SRD Addendum §2' },
      { symbol: 'FieldDistance', description: 'Distance from field site to nearest Azure PoP.', unit: 'km', source: 'Network engineering survey' },
      { symbol: 'Bandwidth', description: 'Available uplink bandwidth from field site.', unit: 'Mbps', source: 'Network capacity plan' },
      { symbol: 'ProcessingJitter', description: 'Cloud pipeline 95th-percentile processing delay.', unit: 'ms', source: 'Azure Monitor — p95 latency' },
    ],
    implementedAt: 'src/projects/iac-generator/lib/decisionEngine.ts:runDecisionEngine (DE-6 Ls check)',
    references: [
      'SRD Addendum §2 — Latency Sensitivity Score',
      'Azure IoT Edge — Decision Guide for Hybrid Processing',
      'IEC 62443-3-3 — Industrial communication networks, system security requirements (latency constraints)',
    ],
  },
];
