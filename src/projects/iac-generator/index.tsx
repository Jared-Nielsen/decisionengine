import { Layers } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { IaCLayout } from './components/IaCLayout';
import { GeneratorPage } from './pages/GeneratorPage';
import { BlueprintsPage } from './pages/BlueprintsPage';
import { ArchitecturePage } from './pages/ArchitecturePage';
import { referenceManifest } from './reference';

export const iacGeneratorProject: ProjectManifest = {
  id: 'iac-generator',
  name: 'IaC Generator',
  codename: 'D30 — Midstream/Downstream',
  description:
    'Governed Azure Infrastructure-as-Code generator for Midstream and Downstream operations. Policy engine validates and configures custom Terraform modules.',
  basePath: '/p/iac-generator',
  icon: Layers,
  accent: 'amber',
  layout: IaCLayout,
  defaultChild: 'generator',
  status: 'beta',
  routes: [
    { path: 'generator',    element: <GeneratorPage /> },
    { path: 'blueprints',   element: <BlueprintsPage /> },
    { path: 'architecture', element: <ArchitecturePage /> },
  ],
  reference: referenceManifest,
};
