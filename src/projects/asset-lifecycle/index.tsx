import { BarChart3 } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { AssetLifecycleLayout } from './components/AssetLifecycleLayout';
import { DashboardPage } from './pages/DashboardPage';
import { AssetsPage } from './pages/AssetsPage';
import { ForecastPage } from './pages/ForecastPage';
import { ScenariosPage } from './pages/ScenariosPage';
import { DecisionsPage } from './pages/DecisionsPage';

export const assetLifecycleProject: ProjectManifest = {
  id: 'asset-lifecycle',
  name: 'Asset Lifecycle',
  codename: 'Budget Forecasting Engine',
  description:
    'Predicts multi-year CAPEX and OPEX for IT/OT hardware refresh cycles. Surfaces EoL/EoS risks, runs scenario models, and drives budget planning decisions across refinery, offshore, and midstream assets.',
  basePath: '/p/asset-lifecycle',
  icon: BarChart3,
  accent: 'amber',
  layout: AssetLifecycleLayout,
  defaultChild: 'dashboard',
  status: 'active',
  routes: [
    { path: 'dashboard',  element: <DashboardPage /> },
    { path: 'assets',     element: <AssetsPage /> },
    { path: 'forecast',   element: <ForecastPage /> },
    { path: 'scenarios',  element: <ScenariosPage /> },
    { path: 'decisions',  element: <DecisionsPage /> },
  ],
};
