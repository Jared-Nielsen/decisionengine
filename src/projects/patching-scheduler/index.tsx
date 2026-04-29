import { CalendarClock } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { PatchingSchedulerLayout }  from './components/PatchingSchedulerLayout';
import { DashboardPage }     from './pages/DashboardPage';
import { SchedulePage }      from './pages/SchedulePage';
import { ApprovalsPage }     from './pages/ApprovalsPage';
import { ReportsPage }       from './pages/ReportsPage';
import { AdminPage }         from './pages/AdminPage';
import { WindowDetailPage }  from './pages/WindowDetailPage';

export const patchingSchedulerProject: ProjectManifest = {
  id: 'patching-scheduler',
  name: 'Patching Scheduler',
  codename: 'PatchDesk',
  description:
    'Automates OT patch window scheduling, multi-role approvals, stakeholder notifications, and ServiceNow CHG creation for DeltaV and Wonderware sites.',
  basePath: '/p/patching-scheduler',
  icon: CalendarClock,
  accent: 'violet',
  layout: PatchingSchedulerLayout,
  defaultChild: 'dashboard',
  status: 'beta',
  routes: [
    { path: 'dashboard',    element: <DashboardPage /> },
    { path: 'schedule',     element: <SchedulePage /> },
    { path: 'approvals',    element: <ApprovalsPage /> },
    { path: 'reports',      element: <ReportsPage /> },
    { path: 'admin',        element: <AdminPage /> },
    { path: 'windows/:id',  element: <WindowDetailPage /> },
  ],
};
