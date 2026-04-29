import { CalendarRange } from 'lucide-react';
import { Navigate } from 'react-router-dom';
import type { ProjectManifest } from '../types';
import { TarSchedulerLayout } from './components/TarSchedulerLayout';
import { DashboardPage }   from './pages/DashboardPage';
import { ProjectsPage }    from './pages/ProjectsPage';
import { ResourcesPage }   from './pages/ResourcesPage';
import { ScenariosPage }   from './pages/ScenariosPage';
import { OptimizationPage } from './pages/OptimizationPage';

export const tarSchedulerProject: ProjectManifest = {
  id: 'tar-scheduler',
  name: 'TAR Scheduler',
  codename: 'Multi-Site Turnaround & Capex Scheduler',
  description:
    'Dynamic multi-site scheduling for turnarounds and capital projects. Integrates resource constraints, risk bands, and market impacts to produce optimized Gantt schedules with priority scoring across refinery sites.',
  basePath: '/p/tar-scheduler',
  icon: CalendarRange,
  accent: 'orange',
  status: 'active',
  layout: TarSchedulerLayout,
  defaultChild: 'dashboard',
  routes: [
    { index: true, element: <Navigate to="dashboard" replace /> },
    { path: 'dashboard',    element: <DashboardPage /> },
    { path: 'projects',     element: <ProjectsPage /> },
    { path: 'resources',    element: <ResourcesPage /> },
    { path: 'scenarios',    element: <ScenariosPage /> },
    { path: 'optimization', element: <OptimizationPage /> },
  ],
};
