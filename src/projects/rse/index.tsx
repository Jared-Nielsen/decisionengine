import { Flame } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import type { ProjectManifest } from '../types';
import { RseLayout } from './components/RseLayout';
import { SimulatorPage } from './pages/SimulatorPage';

export const rseProject: ProjectManifest = {
  id: 'rse',
  name: 'RSE',
  codename: 'Refinery Simulation Engine',
  description:
    'AI-powered what-if scenario simulator for refinery operations. Generates branching decision trees with risk assessments, immediate effects, downstream impacts, and escalation recommendations across 10 process units.',
  basePath: '/p/rse',
  icon: Flame,
  accent: 'red',
  status: 'active',
  layout: RseLayout,
  defaultChild: 'simulator',
  routes: [
    { index: true, element: <Navigate to="simulator" replace /> },
    { path: 'simulator', element: <SimulatorPage /> },
  ],
};
