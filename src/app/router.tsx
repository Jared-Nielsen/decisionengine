import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Layout } from './Layout';
import { HomePage } from './HomePage';
import { NotFoundPage } from './NotFoundPage';
import { PrismLandingPage } from './PrismLandingPage';
import { PrismLayout } from './prism/PrismLayout';
import { CommandCenter } from './prism/pages/CommandCenter';
import { MissionControl } from './prism/pages/MissionControl';
import { SatelliteView } from './prism/pages/SatelliteView';
import { MarginIntelligence } from './prism/pages/MarginIntelligence';
import { StochasticHub } from './prism/stochastic/StochasticHub';
import { PitchDeck } from './prism/PitchDeck';
import {
  RefineryLp,
  PoolingBlend,
  MultiPeriod,
  YieldMinlp,
  HydrogenNetwork,
  HenCleaning,
  CrudeStochastic,
  MarginMonteCarlo,
  RlSetpoint,
  MultiSiteDecomp,
  CrudeTransportNetwork,
  SteamBalance,
  FuelGasBalance,
  CatalystCycle,
  OutageMc,
  HedgingPortfolio,
  InventoryRl,
  DecarbonizationPortfolio,
  ColumnGeneration,
  DemurrageMc,
} from './prism/stochastic/pages';
import { LeanBusinessCase } from './prism/project/pages/LeanBusinessCase';
import { SolutionIntent } from './prism/project/pages/SolutionIntent';
import { SolutionVision } from './prism/project/pages/SolutionVision';
import { SolutionRoadmap } from './prism/project/pages/SolutionRoadmap';
import { ExecutiveApprovalHub } from './prism/project/pages/ExecutiveApprovalHub';
import { TurnaroundCapex } from './prism/pages/TurnaroundCapex';
import { WhatIfSimulator } from './prism/pages/WhatIfSimulator';
import { Analytics } from './prism/pages/Analytics';
import { DataFoundation } from './prism/pages/DataFoundation';
import { Reports } from './prism/pages/Reports';
import {
  FeedstockIntelligence,
  CrudeScheduling,
  YieldSlate,
  EnergyCarbon,
  BlendingOffsites,
  DigitalTwin,
  AssetReliability,
  ProcessSafety,
  LogisticsMplx,
  InventoryCapital,
  Decarbonization,
  ModelExplainability,
  CybersecurityOt,
  ProductionAccounting,
} from './prism/pages/intelligence';
import { DigitalTwin3D } from './prism/pages/intelligence/DigitalTwin3D';
import { ReferenceLayout } from './reference/ReferenceLayout';
import { ReferenceIndexPage } from './reference/IndexPage';
import {
  GlossaryPage,
  StandardsPage,
  ChangelogPage,
  HealthCheckPage,
  ApiPage,
  ShortcutsPage,
} from './reference/SecondaryPages';
import { DataSourcesPage } from './reference/DataSourcesPage';
import { FormulasPage } from './reference/FormulasPage';
import { TestCasesPage } from './reference/TestCasesPage';
import { ScoringPage } from './reference/ScoringPage';
import { CdfMapPage } from './reference/CdfMapPage';
import { DeploymentPage } from './reference/DeploymentPage';
import { projects } from '@/projects/registry';

export const router = createBrowserRouter([
  { path: '/', element: <PrismLandingPage /> },
  { path: '/prism/mission-control', element: <MissionControl /> },
  { path: '/prism/pitch', element: <PitchDeck /> },
  {
    path: '/prism',
    element: <PrismLayout />,
    children: [
      { index: true, element: <CommandCenter /> },
      { path: 'satellite-view',       element: <SatelliteView /> },
      { path: 'margin-intelligence',  element: <MarginIntelligence /> },
      {
        path: 'stochastic-optimizer',
        children: [
          { index: true,                element: <StochasticHub /> },
          { path: 'refinery-lp',        element: <RefineryLp /> },
          { path: 'pooling-blend',      element: <PoolingBlend /> },
          { path: 'multi-period',       element: <MultiPeriod /> },
          { path: 'yield-minlp',        element: <YieldMinlp /> },
          { path: 'hydrogen-network',   element: <HydrogenNetwork /> },
          { path: 'hen-cleaning',       element: <HenCleaning /> },
          { path: 'crude-stochastic',   element: <CrudeStochastic /> },
          { path: 'margin-montecarlo',  element: <MarginMonteCarlo /> },
          { path: 'rl-setpoint',        element: <RlSetpoint /> },
          { path: 'multi-site-decomp',  element: <MultiSiteDecomp /> },
          // Layer 2 — impact-pack additions
          { path: 'crude-transport-network',  element: <CrudeTransportNetwork /> },
          { path: 'steam-balance',            element: <SteamBalance /> },
          { path: 'fuel-gas-balance',         element: <FuelGasBalance /> },
          { path: 'catalyst-cycle',           element: <CatalystCycle /> },
          { path: 'outage-mc',                element: <OutageMc /> },
          { path: 'hedging-portfolio',        element: <HedgingPortfolio /> },
          { path: 'inventory-rl',             element: <InventoryRl /> },
          { path: 'decarbonization-portfolio',element: <DecarbonizationPortfolio /> },
          { path: 'column-generation',        element: <ColumnGeneration /> },
          { path: 'demurrage-mc',             element: <DemurrageMc /> },
        ],
      },
      {
        path: 'project',
        children: [
          { index: true, element: <Navigate to="lean-business-case" replace /> },
          { path: 'lean-business-case', element: <LeanBusinessCase /> },
          { path: 'solution-intent',    element: <SolutionIntent /> },
          { path: 'solution-vision',    element: <SolutionVision /> },
          { path: 'solution-roadmap',   element: <SolutionRoadmap /> },
          { path: 'approval-hub',       element: <ExecutiveApprovalHub /> },
        ],
      },
      { path: 'turnaround-capex',     element: <TurnaroundCapex /> },
      { path: 'what-if',              element: <WhatIfSimulator /> },
      { path: 'analytics',            element: <Analytics /> },
      { path: 'data-foundation',      element: <DataFoundation /> },
      { path: 'reports',              element: <Reports /> },
      {
        path: 'intelligence',
        children: [
          { path: 'feedstock-intelligence', element: <FeedstockIntelligence /> },
          { path: 'crude-scheduling',       element: <CrudeScheduling /> },
          { path: 'yield-slate',            element: <YieldSlate /> },
          { path: 'energy-carbon',          element: <EnergyCarbon /> },
          { path: 'blending-offsites',      element: <BlendingOffsites /> },
          { path: 'digital-twin',           element: <DigitalTwin /> },
          { path: 'digital-twin/3d',        element: <DigitalTwin3D /> },
          { path: 'asset-reliability',      element: <AssetReliability /> },
          { path: 'process-safety',         element: <ProcessSafety /> },
          { path: 'logistics-mplx',         element: <LogisticsMplx /> },
          { path: 'inventory-capital',      element: <InventoryCapital /> },
          { path: 'decarbonization',        element: <Decarbonization /> },
          { path: 'model-explainability',   element: <ModelExplainability /> },
          { path: 'cybersecurity-ot',       element: <CybersecurityOt /> },
          { path: 'production-accounting',  element: <ProductionAccounting /> },
        ],
      },
    ],
  },
  {
    element: <Layout />,
    children: [
      { path: '/midstream', element: <HomePage /> },
      ...projects.map((p) => ({
        path: `p/${p.id}`,
        children: [
          {
            element: <p.layout />,
            children: [
              { index: true, element: <Navigate to={p.defaultChild} replace /> },
              ...p.routes,
            ],
          },
          ...(p.reference
            ? [
                {
                  path: 'ref',
                  element: <ReferenceLayout />,
                  children: [
                    { index: true, element: <ReferenceIndexPage /> },
                    { path: 'data-sources', element: <DataSourcesPage /> },
                    { path: 'formulas',     element: <FormulasPage /> },
                    { path: 'test-cases',   element: <TestCasesPage /> },
                    { path: 'scoring',      element: <ScoringPage /> },
                    { path: 'cdf-map',      element: <CdfMapPage /> },
                    { path: 'deployment',   element: <DeploymentPage /> },
                    { path: 'glossary',     element: <GlossaryPage /> },
                    { path: 'standards',    element: <StandardsPage /> },
                    { path: 'changelog',    element: <ChangelogPage /> },
                    { path: 'health',       element: <HealthCheckPage /> },
                    { path: 'api',          element: <ApiPage /> },
                    { path: 'shortcuts',    element: <ShortcutsPage /> },
                  ],
                },
              ]
            : []),
        ],
      })),
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);
