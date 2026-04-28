import { Database } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { EVOLayout } from './components/EVOLayout';
import { DataSourcesPage } from './pages/DataSourcesPage';
import { KnowledgeGraphPage } from './pages/KnowledgeGraphPage';
import { DataQualityPage } from './pages/DataQualityPage';
import { IntegrationStatusPage } from './pages/IntegrationStatusPage';
import { referenceManifest } from './reference';

export const evoProject: ProjectManifest = {
  id: 'evo',
  name: 'EVO Silo 2',
  codename: 'Data Foundation & Integration',
  description:
    'Data ingestion, knowledge graph, entity matching, and quality scoring for the MPC Enterprise Value Optimizer. Feeds Silos 3–6.',
  basePath: '/p/evo',
  icon: Database,
  accent: 'cyan',
  layout: EVOLayout,
  defaultChild: 'data-sources',
  status: 'beta',
  routes: [
    { path: 'data-sources',       element: <DataSourcesPage /> },
    { path: 'knowledge-graph',    element: <KnowledgeGraphPage /> },
    { path: 'data-quality',       element: <DataQualityPage /> },
    { path: 'integration-status', element: <IntegrationStatusPage /> },
  ],
  reference: referenceManifest,
};
