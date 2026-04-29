import { Cog } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { CompressorLayout } from './components/CompressorLayout';
import { CompressorErrorElement } from './components/ResetDataBanner';
import { DashboardPage } from './pages/DashboardPage';
import { MonitoringPage } from './pages/MonitoringPage';
import { TwinPage } from './pages/TwinPage';
import { DiagramPage } from './pages/DiagramPage';
import { DecisionsPage } from './pages/DecisionsPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { referenceManifest } from './reference';

export const compressorPdmProject: ProjectManifest = {
  id: 'compressor-pdm',
  name: 'Compressor PdM',
  codename: 'Midstream Guardian',
  description:
    'Vibration, performance, and decision engine for reciprocating + centrifugal gas compressors.',
  basePath: '/p/compressor-pdm',
  icon: Cog,
  accent: 'cyan',
  layout: CompressorLayout,
  defaultChild: 'dashboard',
  status: 'active',
  routes: [
    { path: 'dashboard',   element: <DashboardPage />,   errorElement: <CompressorErrorElement /> },
    { path: 'monitoring',  element: <MonitoringPage />,  errorElement: <CompressorErrorElement /> },
    { path: 'diagnostics', element: <DiagnosticsPage />, errorElement: <CompressorErrorElement /> },
    { path: 'twin',        element: <TwinPage />,        errorElement: <CompressorErrorElement /> },
    { path: 'diagram',     element: <DiagramPage />,     errorElement: <CompressorErrorElement /> },
    { path: 'decisions',   element: <DecisionsPage />,   errorElement: <CompressorErrorElement /> },
    { path: 'maintenance', element: <MaintenancePage />, errorElement: <CompressorErrorElement /> },
  ],
  reference: referenceManifest,
};
