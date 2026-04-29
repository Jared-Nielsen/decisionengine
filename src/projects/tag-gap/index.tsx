import { GitCompareArrows } from 'lucide-react';
import type { ProjectManifest } from '../types';
import { TagGapLayout } from './components/TagGapLayout';
import { DashboardPage }      from './pages/DashboardPage';
import { SitesPage }          from './pages/SitesPage';
import { GapAnalysisPage }    from './pages/GapAnalysisPage';
import { CostAnalysisPage }   from './pages/CostAnalysisPage';
import { RecommendationsPage } from './pages/RecommendationsPage';
import { referenceManifest } from './reference';

export const tagGapProject: ProjectManifest = {
  id: 'tag-gap',
  name: 'Tag Gap Analyzer',
  codename: 'ECHO Coverage',
  description: 'Compares site DCS/SCADA tag lists against the ECHO Data Points Library; recommends instrumentation or mcore and generates cost estimates.',
  basePath: '/p/tag-gap',
  icon: GitCompareArrows,
  accent: 'amber',
  layout: TagGapLayout,
  defaultChild: 'dashboard',
  status: 'beta',
  routes: [
    { path: 'dashboard',       element: <DashboardPage /> },
    { path: 'sites',           element: <SitesPage /> },
    { path: 'gap-analysis',    element: <GapAnalysisPage /> },
    { path: 'cost-analysis',   element: <CostAnalysisPage /> },
    { path: 'recommendations', element: <RecommendationsPage /> },
  ],
  reference: referenceManifest,
};
