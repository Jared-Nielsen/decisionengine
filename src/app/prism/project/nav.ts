// =============================================================================
// Project module catalog — drives the top-right "Project" dropdown.
//
// Order is significant; it follows the SRD sequence:
//   1. Lean Business Case
//   2. Solution Intent
//   3. Solution Vision
//   4. Solution Roadmap
//   5. Executive Approval Hub (CEO View)
// =============================================================================
import {
  BadgeCheck,
  ClipboardList,
  Compass,
  GanttChart,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

export interface ProjectModule {
  /** URL slug under `/prism/project/` */
  slug: string;
  /** Menu label */
  title: string;
  /** Short tagline shown beneath the label */
  blurb: string;
  /** Lucide icon */
  icon: LucideIcon;
  /** Full route */
  to: string;
  /** SRD reference for cross-linking */
  srd: string;
}

export const PROJECT_MODULES: ProjectModule[] = [
  {
    slug: 'lean-business-case',
    title: 'Lean Business Case',
    blurb: 'SAFe LBC — auto-populated from POA + PRISM core',
    icon: ClipboardList,
    to: '/prism/project/lean-business-case',
    srd: 'LBCSRD.txt',
  },
  {
    slug: 'solution-intent',
    title: 'Solution Intent',
    blurb: 'Fixed / variable intent · ADRs · traceability',
    icon: Compass,
    to: '/prism/project/solution-intent',
    srd: 'SolutionIntent.txt',
  },
  {
    slug: 'solution-vision',
    title: 'Solution Vision',
    blurb: 'Executive one-pager · OKRs · transformative outcomes',
    icon: Sparkles,
    to: '/prism/project/solution-vision',
    srd: 'SolutionVisionSRD.txt',
  },
  {
    slug: 'solution-roadmap',
    title: 'Solution Roadmap',
    blurb: 'PI-banded timeline with Monte Carlo P50/P70/P90',
    icon: GanttChart,
    to: '/prism/project/solution-roadmap',
    srd: 'SolutionRoadmapSRD.txt',
  },
  {
    slug: 'approval-hub',
    title: 'Executive Approval Hub',
    blurb: 'CEO cockpit · one-click sign-off · auto-baseline',
    icon: BadgeCheck,
    to: '/prism/project/approval-hub',
    srd: 'ApprovalHubSRD.txt',
  },
];

export const projectBySlug = (slug: string): ProjectModule | undefined =>
  PROJECT_MODULES.find((m) => m.slug === slug);
