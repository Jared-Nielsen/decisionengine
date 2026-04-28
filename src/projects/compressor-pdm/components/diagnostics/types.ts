import type { PhaseInfo, Severity } from '../../lib/diagnosticsScenarios';
import type { Compressor } from '../../types';

export interface RecommendationContext {
  phase: PhaseInfo;
  severity: Severity;
  compressor: Compressor;
}

export interface Recommendation {
  /** One-sentence headline. */
  headline: string;
  /** 1–3 supporting findings — each a complete sentence. */
  findings: string[];
  /** Concrete recommended action. */
  action: string;
  /** Threshold standard cited. */
  citation?: string;
}

export interface DiagnosticDescriptor {
  id: string;
  /** Display name of the tab. */
  label: string;
  /** Short subtitle. */
  subtitle: string;
  /** Which compressor kinds the diagnostic applies to. */
  applies: ('reciprocating' | 'centrifugal')[];
  /** Render component for the diagram. */
  render: (props: DiagnosticRenderProps) => JSX.Element;
  /** Returns a recommendation given current phase + compressor. */
  recommend: (ctx: RecommendationContext) => Recommendation;
}

export interface DiagnosticRenderProps {
  compressor: Compressor;
  phase: PhaseInfo;
  severity: Severity;
}
