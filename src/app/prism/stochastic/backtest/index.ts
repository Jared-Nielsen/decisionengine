// =============================================================================
// Backtest module — barrel.
// =============================================================================
export type {
  Deployment,
  DeploymentStatus,
  BacktestMeta,
  BacktestDataset,
} from './types';
export { BACKTEST_SCHEMA_VERSION, buildBacktestDataset } from './synth';
export {
  loadOrSynthDataset,
  regenerateDataset,
  clearDataset,
} from './store';
export {
  aggregateBySolver,
  aggregateFleet,
  type SolverAggregate,
} from './aggregate';
export {
  BacktestProvider,
  useBacktest,
  useSolverBacktest,
} from './BacktestContext';
