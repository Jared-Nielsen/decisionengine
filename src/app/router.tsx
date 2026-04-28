import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Layout } from './Layout';
import { HomePage } from './HomePage';
import { NotFoundPage } from './NotFoundPage';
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
import { projects } from '@/projects/registry';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <HomePage /> },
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
