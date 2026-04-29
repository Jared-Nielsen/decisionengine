import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

export type ReferenceView =
  | { kind: 'closed' }
  | { kind: 'formulas-index' }
  | { kind: 'formulas-viz'; vizId: string }
  | { kind: 'viz-index' }
  | {
      kind: 'data-sources';
      mode: 'list' | 'diagram';
      selectedNodeId?: string;
      selectedConnectorId?: string;
      /** When set, the list view restricts to these source ids (viz-scoped). */
      filterSourceIds?: string[];
      /** Optional viz label shown in the header when scoped. */
      scopeLabel?: string;
    }
  | { kind: 'live-stream'; targetKind: 'node' | 'connector'; targetId: string }
  | { kind: 'deployment' };

interface ReferenceContextValue {
  view: ReferenceView;
  isOpen: boolean;
  close(): void;
  openFormulasIndex(): void;
  openFormulasForViz(vizId: string): void;
  openVizIndex(): void;
  openDataSources(): void;
  openDataSourcesForViz(vizId: string, sourceIds: string[], scopeLabel?: string): void;
  openDiagram(): void;
  openNode(nodeId: string): void;
  openConnector(connectorId: string): void;
  openLiveStreamForNode(nodeId: string): void;
  openLiveStreamForConnector(connectorId: string): void;
  openDeployment(): void;
}

const Ctx = createContext<ReferenceContextValue | null>(null);

export function ReferenceProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<ReferenceView>({ kind: 'closed' });

  const close = useCallback(() => setView({ kind: 'closed' }), []);
  const openFormulasIndex = useCallback(() => setView({ kind: 'formulas-index' }), []);
  const openFormulasForViz = useCallback(
    (vizId: string) => setView({ kind: 'formulas-viz', vizId }),
    [],
  );
  const openVizIndex = useCallback(() => setView({ kind: 'viz-index' }), []);
  const openDataSources = useCallback(
    () => setView({ kind: 'data-sources', mode: 'list' }),
    [],
  );
  const openDataSourcesForViz = useCallback(
    (_vizId: string, sourceIds: string[], scopeLabel?: string) =>
      setView({
        kind: 'data-sources',
        mode: 'list',
        filterSourceIds: sourceIds,
        scopeLabel,
      }),
    [],
  );
  const openDiagram = useCallback(
    () => setView({ kind: 'data-sources', mode: 'diagram' }),
    [],
  );
  const openNode = useCallback(
    (nodeId: string) =>
      setView({ kind: 'data-sources', mode: 'diagram', selectedNodeId: nodeId }),
    [],
  );
  const openConnector = useCallback(
    (connectorId: string) =>
      setView({ kind: 'data-sources', mode: 'diagram', selectedConnectorId: connectorId }),
    [],
  );
  const openLiveStreamForNode = useCallback(
    (nodeId: string) =>
      setView({ kind: 'live-stream', targetKind: 'node', targetId: nodeId }),
    [],
  );
  const openLiveStreamForConnector = useCallback(
    (connectorId: string) =>
      setView({ kind: 'live-stream', targetKind: 'connector', targetId: connectorId }),
    [],
  );
  const openDeployment = useCallback(() => setView({ kind: 'deployment' }), []);

  const value = useMemo<ReferenceContextValue>(
    () => ({
      view,
      isOpen: view.kind !== 'closed',
      close,
      openFormulasIndex,
      openFormulasForViz,
      openVizIndex,
      openDataSources,
      openDataSourcesForViz,
      openDiagram,
      openNode,
      openConnector,
      openLiveStreamForNode,
      openLiveStreamForConnector,
      openDeployment,
    }),
    [
      view,
      close,
      openFormulasIndex,
      openFormulasForViz,
      openVizIndex,
      openDataSources,
      openDataSourcesForViz,
      openDiagram,
      openNode,
      openConnector,
      openLiveStreamForNode,
      openLiveStreamForConnector,
      openDeployment,
    ],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useReference(): ReferenceContextValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useReference must be used inside <ReferenceProvider>');
  return ctx;
}
