import { Truck } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { DLDALayout } from './components/DLDALayout';
import { DispatchPage } from './pages/DispatchPage';
import { OrdersPage } from './pages/OrdersPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuditPage } from './pages/AuditPage';

export const dldaProject: ProjectManifest = {
  id: 'dlda',
  name: 'Driver Selection',
  codename: 'Dispatch Engine',
  description: 'Dynamic load-to-driver assignment optimizer for midstream trucking dispatch.',
  basePath: '/p/dlda',
  icon: Truck,
  accent: 'amber',
  layout: DLDALayout,
  defaultChild: 'dispatch',
  status: 'beta',
  routes: [
    { path: 'dispatch', element: <DispatchPage /> },
    { path: 'orders',   element: <OrdersPage /> },
    { path: 'reports',  element: <ReportsPage /> },
    { path: 'audit',    element: <AuditPage /> },
  ],
};
