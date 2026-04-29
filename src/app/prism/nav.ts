import {
  Activity,
  AreaChart,
  BarChart3,
  Battery,
  Beaker,
  Boxes,
  CalendarClock,
  Cpu,
  Database,
  Droplets,
  Factory,
  FileText,
  Gauge,
  Leaf,
  type LucideIcon,
  Maximize2,
  Network,
  Recycle,
  Satellite,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Truck,
  Wrench,
} from 'lucide-react';

export type IntelligenceCategoryId =
  | 'supply-feedstock'
  | 'production-optimization'
  | 'asset-performance'
  | 'logistics-network'
  | 'sustainability-transition'
  | 'governance-trust';

export interface NavLeaf {
  id: string;
  title: string;
  path: string;
  icon: LucideIcon;
  highlight?: boolean;
}

export interface IntelligenceCategory {
  id: IntelligenceCategoryId;
  title: string;
  icon: LucideIcon;
  items: NavLeaf[];
}

export const topLevelNav: NavLeaf[] = [
  { id: 'mission-control',    title: 'Mission Control',               path: '/prism/mission-control',          icon: Maximize2 },
  { id: 'command-center',     title: 'Command Center',                path: '/prism',                          icon: Gauge },
  { id: 'satellite-view',     title: 'Satellite View Analyzer',       path: '/prism/satellite-view',           icon: Satellite },
  { id: 'margin-intelligence',title: 'Margin Intelligence',           path: '/prism/margin-intelligence',      icon: Activity },
  { id: 'stochastic-optimizer',title:'Stochastic Optimizer',          path: '/prism/stochastic-optimizer',     icon: Cpu },
  { id: 'turnaround-capex',   title: 'Turnaround & Capex Scheduler',  path: '/prism/turnaround-capex',         icon: CalendarClock },
  { id: 'what-if',            title: 'What-If Simulator',             path: '/prism/what-if',                  icon: Sparkles },
];

export const intelligenceNav: IntelligenceCategory[] = [
  {
    id: 'supply-feedstock',
    title: 'Supply & Feedstock',
    icon: Droplets,
    items: [
      { id: 'feedstock-intelligence', title: 'Feedstock Intelligence',          path: '/prism/intelligence/feedstock-intelligence', icon: Beaker },
      { id: 'crude-scheduling',       title: 'Crude Scheduling & Trading',      path: '/prism/intelligence/crude-scheduling',       icon: Scale },
    ],
  },
  {
    id: 'production-optimization',
    title: 'Production Optimization',
    icon: Factory,
    items: [
      { id: 'yield-slate',         title: 'Yield & Product Slate Maximizer',     path: '/prism/intelligence/yield-slate',         icon: BarChart3 },
      { id: 'energy-carbon',       title: 'Energy & Carbon Intelligence',        path: '/prism/intelligence/energy-carbon',       icon: Battery },
      { id: 'blending-offsites',   title: 'Blending & Offsites Optimization',    path: '/prism/intelligence/blending-offsites',   icon: Boxes },
      { id: 'digital-twin',        title: 'Digital Twin & Closed-Loop Execution',path: '/prism/intelligence/digital-twin',        icon: Network, highlight: true },
    ],
  },
  {
    id: 'asset-performance',
    title: 'Asset Performance',
    icon: Wrench,
    items: [
      { id: 'asset-reliability', title: 'Asset Reliability & Predictive Maintenance', path: '/prism/intelligence/asset-reliability', icon: Wrench },
      { id: 'process-safety',    title: 'Process Safety & Operational Risk',          path: '/prism/intelligence/process-safety',    icon: ShieldAlert },
    ],
  },
  {
    id: 'logistics-network',
    title: 'Logistics Network',
    icon: Truck,
    items: [
      { id: 'logistics-mplx',    title: 'Integrated Logistics & MPLX',             path: '/prism/intelligence/logistics-mplx',    icon: Truck },
      { id: 'inventory-capital', title: 'Inventory & Working Capital Optimization',path: '/prism/intelligence/inventory-capital', icon: Boxes },
    ],
  },
  {
    id: 'sustainability-transition',
    title: 'Sustainability & Transition',
    icon: Leaf,
    items: [
      { id: 'decarbonization', title: 'Decarbonization & Transition Simulator', path: '/prism/intelligence/decarbonization', icon: Recycle },
    ],
  },
  {
    id: 'governance-trust',
    title: 'Governance & Trust',
    icon: ShieldCheck,
    items: [
      { id: 'model-explainability', title: 'Model Explainability & Audit Trail',     path: '/prism/intelligence/model-explainability', icon: FileText },
      { id: 'cybersecurity-ot',     title: 'Cybersecurity & OT Resilience',          path: '/prism/intelligence/cybersecurity-ot',     icon: ShieldCheck },
      { id: 'production-accounting',title: 'Production Accounting & Reconciliation', path: '/prism/intelligence/production-accounting',icon: Scale },
    ],
  },
];

export const utilityNav: NavLeaf[] = [
  { id: 'analytics',       title: 'Analytics & KPIs',  path: '/prism/analytics',       icon: AreaChart },
  { id: 'data-foundation', title: 'Data Foundation',   path: '/prism/data-foundation', icon: Database },
  { id: 'reports',         title: 'Reports & Exports', path: '/prism/reports',         icon: FileText },
];

export const allLeaves: NavLeaf[] = [
  ...topLevelNav,
  ...intelligenceNav.flatMap((c) => c.items),
  ...utilityNav,
];

export function findLeafByPath(pathname: string): NavLeaf | undefined {
  return allLeaves.find((l) => l.path === pathname);
}

export function findCategoryFor(leafId: string): IntelligenceCategory | undefined {
  return intelligenceNav.find((c) => c.items.some((i) => i.id === leafId));
}
