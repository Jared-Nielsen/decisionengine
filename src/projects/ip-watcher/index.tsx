import { Globe } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { IpWatcherLayout } from './components/IpWatcherLayout';
import { DashboardPage } from './pages/DashboardPage';
import { InventoryPage } from './pages/InventoryPage';
import { DecisionsPage } from './pages/DecisionsPage';

export const ipWatcherProject: ProjectManifest = {
  id: 'ip-watcher',
  name: 'IP Watcher',
  codename: 'Exposure Risk Scoring Engine',
  description:
    'Risk-scores public IPs on Check Point NATs and Cisco SD-WAN edges across Marathon Petroleum locations. Drives quarantine and escalation decisions.',
  basePath: '/p/ip-watcher',
  icon: Globe,
  accent: 'cyan',
  layout: IpWatcherLayout,
  defaultChild: 'dashboard',
  status: 'active',
  routes: [
    { path: 'dashboard', element: <DashboardPage /> },
    { path: 'inventory', element: <InventoryPage /> },
    { path: 'decisions', element: <DecisionsPage /> },
  ],
};
