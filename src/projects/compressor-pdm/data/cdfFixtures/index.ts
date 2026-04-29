import { generateMaintenanceTasks } from '../../lib/decisions';
import { buildDemoDataset } from '../demoData';
import {
  annotationsFromDemo,
  assetsFromDemo,
  datapointsFromDemo,
  datasetsFromDemo,
  diagramParseJobsFromDemo,
  documentParseJobsFromDemo,
  entityMatchingFromDemo,
  equipmentDatapointsFromDemo,
  equipmentTimeSeriesFromDemo,
  eventsFromDemo,
  filesFromDemo,
  functionsFromDemo,
  labelsFromDemo,
  pidEdgeRelationshipExternalId,
  pidEdgeRelationshipsFromDemo,
  relationshipsFromDemo,
  richDatapointsFromDemo,
  richTimeSeriesFromDemo,
  rulesetsFromDemo,
  sequencesFromDemo,
  timeSeriesFromDemo,
  visionJobsFromDemo,
} from './fromDemo';
import {
  aiAgentFromDemo,
  aiChatFromDemo,
  aiDocumentsAskFromDemo,
  aiEmbeddingsFromDemo,
  aiEvalRunsFromDemo,
  aiQueryFromDemo,
  aiServicesFromDemo,
  dataProductsFromDemo,
  extPipesFromDemo,
  extractorsFromDemo,
  fdmFromDemo,
  geospatialFromDemo,
  hostedExtractorsFromDemo,
  orgsFromDemo,
  postgresGatewayFromDemo,
  principalsFromDemo,
  processSignalsFromDemo,
  profilesFromDemo,
  projectsFromDemo,
  rawFromDemo,
  reportDeletionFromDemo,
  sapWritebackFromDemo,
  securityCategoriesFromDemo,
  seismicFromDemo,
  sessionsFromDemo,
  simulatorsFromDemo,
  streamsFromDemo,
  tokenInspectFromDemo,
  transformationsFromDemo,
  workflowsFromDemo,
} from './fromDemoExtras';
import { CDF_UNITS } from './units';
import type {
  CdfAiAgent,
  CdfAiAgentConversation,
  CdfAiChatRequest,
  CdfAiChatResponse,
  CdfAiDocumentsAskRequest,
  CdfAiDocumentsAskResponse,
  CdfAiEmbeddingsRequest,
  CdfAiEmbeddingsResponse,
  CdfAiEvalRun,
  CdfAiQueryGenerateRequest,
  CdfAiQueryGenerateResponse,
  CdfAiServiceAvailability,
  CdfAnnotation,
  CdfAsset,
  CdfContainer,
  CdfDataModel,
  CdfDataProduct,
  CdfDataset,
  CdfDatapointsResponse,
  CdfDiagramParseJob,
  CdfDocumentParseJob,
  CdfEntityMatch,
  CdfEntityMatchingModel,
  CdfEvent,
  CdfExtractionPipeline,
  CdfExtractionPipelineRun,
  CdfExtractor,
  CdfFdmStatistics,
  CdfFile,
  CdfFunction,
  CdfGeospatialFeature,
  CdfGeospatialFeatureType,
  CdfHostedExtractorMapping,
  CdfHostedExtractorSource,
  CdfInstance,
  CdfIntegration,
  CdfLabel,
  CdfOrg,
  CdfPostgresGatewayUser,
  CdfPrincipal,
  CdfProcessSignalSink,
  CdfProcessSignalSubscription,
  CdfProfile,
  CdfProject,
  CdfRawDatabase,
  CdfRawRow,
  CdfRawTable,
  CdfRelationship,
  CdfReportDeletionStatus,
  CdfRuleset,
  CdfRulesetVersion,
  CdfSapWritebackEndpoint,
  CdfSapWritebackInstance,
  CdfSapWritebackRequest,
  CdfSecurityCategory,
  CdfSeismicDataset,
  CdfSequence,
  CdfSequenceRow,
  CdfSession,
  CdfSimulator,
  CdfSimulatorIntegration,
  CdfSimulatorModel,
  CdfSimulatorRoutine,
  CdfSimulatorRun,
  CdfSpace,
  CdfStream,
  CdfStreamRecord,
  CdfTimeSeries,
  CdfTokenInspectResponse,
  CdfTransformation,
  CdfUnit,
  CdfView,
  CdfVisionJob,
  CdfWorkflow,
  CdfWorkflowExecution,
  CdfWorkflowVersion,
} from './types';

export * from './types';
export { CDF_UNITS, mapSensorUnitToCdf } from './units';

export interface CdfFixtureSet {
  assets: CdfAsset[];
  timeSeries: CdfTimeSeries[];
  datapoints: CdfDatapointsResponse[];
  sequences: CdfSequence[];
  sequenceRows: Record<string, CdfSequenceRow[]>;
  events: CdfEvent[];
  files: CdfFile[];
  relationships: CdfRelationship[];
  labels: CdfLabel[];
  datasets: CdfDataset[];
  units: CdfUnit[];
  annotations: CdfAnnotation[];
  entityMatchModel: CdfEntityMatchingModel;
  entityMatches: CdfEntityMatch[];
  diagramJobs: CdfDiagramParseJob[];
  documentJobs: CdfDocumentParseJob[];
  visionJobs: CdfVisionJob[];
  functions: CdfFunction[];
  rulesets: CdfRuleset[];
  rulesetVersions: CdfRulesetVersion[];
}

let memo: CdfFixtureSet | null = null;

export function getCdfFixtures(): CdfFixtureSet {
  if (memo) return memo;
  const demo = buildDemoDataset();
  const maintenance = generateMaintenanceTasks(demo.compressors);
  const sequencesBundle = sequencesFromDemo(demo.compressors);
  const entityMatching = entityMatchingFromDemo(demo.compressors);
  const rulesetsBundle = rulesetsFromDemo();

  memo = {
    assets: assetsFromDemo(demo.stations, demo.compressors),
    timeSeries: [
      ...timeSeriesFromDemo(demo.compressors),
      ...equipmentTimeSeriesFromDemo(demo.stations, demo.compressors),
      ...richTimeSeriesFromDemo(demo.stations, demo.compressors),
    ],
    datapoints: [
      ...datapointsFromDemo(demo.compressors),
      ...equipmentDatapointsFromDemo(demo.stations, demo.compressors),
      ...richDatapointsFromDemo(demo.stations, demo.compressors),
    ],
    sequences: sequencesBundle.sequences,
    sequenceRows: sequencesBundle.rows,
    events: eventsFromDemo(demo.alerts, maintenance, demo.compressors),
    files: filesFromDemo(demo.stations, demo.compressors),
    relationships: [
      ...relationshipsFromDemo(
        demo.alerts,
        maintenance,
        demo.stations,
        demo.compressors,
      ),
      ...pidEdgeRelationshipsFromDemo(demo.stations, demo.compressors),
    ],
    labels: labelsFromDemo(),
    datasets: datasetsFromDemo(demo.stations),
    units: CDF_UNITS,
    annotations: annotationsFromDemo(demo.stations, demo.compressors),
    entityMatchModel: entityMatching.model,
    entityMatches: entityMatching.predictions,
    diagramJobs: diagramParseJobsFromDemo(demo.stations, demo.compressors),
    documentJobs: documentParseJobsFromDemo(demo.compressors),
    visionJobs: visionJobsFromDemo(demo.compressors),
    functions: functionsFromDemo(),
    rulesets: rulesetsBundle.rulesets,
    rulesetVersions: rulesetsBundle.versions,
  };
  return memo;
}

// Extras live in a parallel set so the original CdfFixtureSet shape stays
// stable for any external consumer that closed over it.
export interface CdfFixtureExtras {
  dataProducts: CdfDataProduct[];
  extractors: CdfExtractor[];
  extPipes: CdfExtractionPipeline[];
  extPipeRuns: CdfExtractionPipelineRun[];
  integrations: CdfIntegration[];
  hostedExtractorSources: CdfHostedExtractorSource[];
  hostedExtractorMappings: CdfHostedExtractorMapping[];
  transformations: CdfTransformation[];
  rawDatabases: CdfRawDatabase[];
  rawTables: CdfRawTable[];
  rawRows: Record<string, CdfRawRow[]>;
  streams: CdfStream[];
  streamRecords: Record<string, CdfStreamRecord[]>;
  processSignalSinks: CdfProcessSignalSink[];
  processSignalSubscriptions: CdfProcessSignalSubscription[];
  simulators: CdfSimulator[];
  simulatorIntegrations: CdfSimulatorIntegration[];
  simulatorModels: CdfSimulatorModel[];
  simulatorRoutines: CdfSimulatorRoutine[];
  simulatorRuns: CdfSimulatorRun[];
  workflows: CdfWorkflow[];
  workflowVersions: CdfWorkflowVersion[];
  workflowExecutions: CdfWorkflowExecution[];
  spaces: CdfSpace[];
  containers: CdfContainer[];
  views: CdfView[];
  dataModels: CdfDataModel[];
  instances: CdfInstance[];
  fdmStatistics: CdfFdmStatistics;
  aiChatRequest: CdfAiChatRequest;
  aiChatResponse: CdfAiChatResponse;
  aiEmbeddingsRequest: CdfAiEmbeddingsRequest;
  aiEmbeddingsResponse: CdfAiEmbeddingsResponse;
  aiAgent: CdfAiAgent;
  aiAgentConversation: CdfAiAgentConversation;
  aiDocumentsAskRequest: CdfAiDocumentsAskRequest;
  aiDocumentsAskResponse: CdfAiDocumentsAskResponse;
  aiQueryRequest: CdfAiQueryGenerateRequest;
  aiQueryResponse: CdfAiQueryGenerateResponse;
  aiEvalRuns: CdfAiEvalRun[];
  aiServiceAvailability: CdfAiServiceAvailability;
  principals: CdfPrincipal[];
  profiles: CdfProfile[];
  sessions: CdfSession[];
  orgs: CdfOrg[];
  projects: CdfProject[];
  securityCategories: CdfSecurityCategory[];
  tokenInspect: CdfTokenInspectResponse;
  geospatialFeatureTypes: CdfGeospatialFeatureType[];
  geospatialFeatures: CdfGeospatialFeature[];
  seismicDatasets: CdfSeismicDataset[];
  postgresGatewayUsers: CdfPostgresGatewayUser[];
  sapWritebackEndpoints: CdfSapWritebackEndpoint[];
  sapWritebackInstances: CdfSapWritebackInstance[];
  sapWritebackRequests: CdfSapWritebackRequest[];
  reportDeletion: CdfReportDeletionStatus;
}

let extrasMemo: CdfFixtureExtras | null = null;

export function getCdfFixtureExtras(): CdfFixtureExtras {
  if (extrasMemo) return extrasMemo;
  const demo = buildDemoDataset();
  const extPipes = extPipesFromDemo(demo.stations);
  const hosted = hostedExtractorsFromDemo();
  const raw = rawFromDemo();
  const streamsBundle = streamsFromDemo();
  const processSignals = processSignalsFromDemo();
  const sims = simulatorsFromDemo(demo.stations, demo.compressors);
  const wfs = workflowsFromDemo();
  const fdm = fdmFromDemo(demo.compressors);
  const chat = aiChatFromDemo();
  const embeddings = aiEmbeddingsFromDemo();
  const agent = aiAgentFromDemo();
  const docsAsk = aiDocumentsAskFromDemo(demo.compressors);
  const query = aiQueryFromDemo();
  const sap = sapWritebackFromDemo();
  const geo = geospatialFromDemo();

  extrasMemo = {
    dataProducts: dataProductsFromDemo(demo.stations),
    extractors: extractorsFromDemo(),
    extPipes: extPipes.pipelines,
    extPipeRuns: extPipes.runs,
    integrations: extPipes.integrations,
    hostedExtractorSources: hosted.sources,
    hostedExtractorMappings: hosted.mappings,
    transformations: transformationsFromDemo(demo.stations),
    rawDatabases: raw.databases,
    rawTables: raw.tables,
    rawRows: raw.rows,
    streams: streamsBundle.streams,
    streamRecords: streamsBundle.records,
    processSignalSinks: processSignals.sinks,
    processSignalSubscriptions: processSignals.subscriptions,
    simulators: sims.simulators,
    simulatorIntegrations: sims.integrations,
    simulatorModels: sims.models,
    simulatorRoutines: sims.routines,
    simulatorRuns: sims.runs,
    workflows: wfs.workflows,
    workflowVersions: wfs.versions,
    workflowExecutions: wfs.executions,
    spaces: fdm.spaces,
    containers: fdm.containers,
    views: fdm.views,
    dataModels: fdm.dataModels,
    instances: fdm.instances,
    fdmStatistics: fdm.statistics,
    aiChatRequest: chat.request,
    aiChatResponse: chat.response,
    aiEmbeddingsRequest: embeddings.request,
    aiEmbeddingsResponse: embeddings.response,
    aiAgent: agent.agent,
    aiAgentConversation: agent.conversation,
    aiDocumentsAskRequest: docsAsk.request,
    aiDocumentsAskResponse: docsAsk.response,
    aiQueryRequest: query.request,
    aiQueryResponse: query.response,
    aiEvalRuns: aiEvalRunsFromDemo(),
    aiServiceAvailability: aiServicesFromDemo(),
    principals: principalsFromDemo(),
    profiles: profilesFromDemo(),
    sessions: sessionsFromDemo(),
    orgs: orgsFromDemo(),
    projects: projectsFromDemo(),
    securityCategories: securityCategoriesFromDemo(),
    tokenInspect: tokenInspectFromDemo(),
    geospatialFeatureTypes: geo.featureTypes,
    geospatialFeatures: geo.features,
    seismicDatasets: seismicFromDemo(),
    postgresGatewayUsers: postgresGatewayFromDemo(),
    sapWritebackEndpoints: sap.endpoints,
    sapWritebackInstances: sap.instances,
    sapWritebackRequests: sap.requests,
    reportDeletion: reportDeletionFromDemo(),
  };
  return extrasMemo;
}

export interface PidEntityTimeSeriesSample {
  ts: CdfTimeSeries;
  latest?: { timestamp: number; value: number };
  series: { timestamp: number; value: number }[];
}

export interface PidEntityTelemetry {
  asset: CdfAsset;
  timeSeries: PidEntityTimeSeriesSample[];
  events: CdfEvent[];
  relationships: CdfRelationship[];
}

export interface PidEdgeTelemetry {
  rel: CdfRelationship;
  source: CdfAsset | null;
  target: CdfAsset | null;
  flowSeries?: { ts: CdfTimeSeries; series: { timestamp: number; value: number }[] };
}

export function getPidEntityTelemetry(assetExternalId: string): PidEntityTelemetry | null {
  const f = getCdfFixtures();
  const asset = f.assets.find((a) => a.externalId === assetExternalId);
  if (!asset) return null;
  const tsList = f.timeSeries.filter(
    (t) => t.assetId === asset.id || t.metadata?.parentCompressor === assetExternalId,
  );
  const dpByXid = new Map<string, CdfDatapointsResponse>();
  for (const dp of f.datapoints) dpByXid.set(dp.externalId, dp);
  const timeSeries: PidEntityTimeSeriesSample[] = tsList.map((ts) => {
    const dp = dpByXid.get(ts.externalId);
    const series = dp?.datapoints ?? [];
    const latest = series.length ? series[series.length - 1] : undefined;
    return { ts, latest, series };
  });
  const events = f.events.filter((e) => e.assetIds?.includes(asset.id) ?? false);
  const relationships = f.relationships.filter(
    (r) => r.sourceExternalId === assetExternalId || r.targetExternalId === assetExternalId,
  );
  return { asset, timeSeries, events, relationships };
}

export function getPidEdgeTelemetry(relationshipExternalId: string): PidEdgeTelemetry | null {
  const f = getCdfFixtures();
  const rel = f.relationships.find((r) => r.externalId === relationshipExternalId);
  if (!rel) return null;
  const source = f.assets.find((a) => a.externalId === rel.sourceExternalId) ?? null;
  const target = f.assets.find((a) => a.externalId === rel.targetExternalId) ?? null;
  // Pick a "flow-like" series from the target if it has one — gives the panel
  // a representative throughput plot for the line.
  const targetTs = target
    ? f.timeSeries.find(
        (t) =>
          t.assetId === target.id &&
          (t.metadata?.signal === 'flow_mmcfd' ||
            t.metadata?.signal === 'recycle_flow_mmcfd' ||
            t.metadata?.signal === 'vent_flow_slpm'),
      )
    : undefined;
  const dp = targetTs ? f.datapoints.find((d) => d.externalId === targetTs.externalId) : undefined;
  const flowSeries = targetTs && dp ? { ts: targetTs, series: dp.datapoints } : undefined;
  return { rel, source, target, flowSeries };
}

export { pidEdgeRelationshipExternalId };

export interface CdfFixtureSample {
  sample: unknown;
  count: number;
  envelope: string;
}

// CDF Map node ids live in src/app/reference/cdfMap/data.ts. This switch
// covers every node we have a fixture for and returns null otherwise.
export function getCdfSampleByNodeId(nodeId: string): CdfFixtureSample | null {
  const f = getCdfFixtures();
  switch (nodeId) {
    case 'assets':
      return {
        sample: f.assets[0],
        count: f.assets.length,
        envelope: 'POST /assets/list → { items: CdfAsset[] }',
      };
    case 'timeseries':
      return {
        sample: f.timeSeries[0],
        count: f.timeSeries.length,
        envelope: 'POST /timeseries/list → { items: CdfTimeSeries[] }',
      };
    case 'sequences':
      return {
        sample: f.sequences[0],
        count: f.sequences.length,
        envelope: 'POST /sequences/list → { items: CdfSequence[] }',
      };
    case 'events':
      return {
        sample: f.events[0],
        count: f.events.length,
        envelope: 'POST /events/list → { items: CdfEvent[] }',
      };
    case 'files':
      return {
        sample: f.files[0],
        count: f.files.length,
        envelope: 'POST /files/list → { items: CdfFile[] }',
      };
    case 'relationships':
      return {
        sample: f.relationships[0],
        count: f.relationships.length,
        envelope: 'POST /relationships/list → { items: CdfRelationship[] }',
      };
    case 'labels':
      return {
        sample: f.labels[0],
        count: f.labels.length,
        envelope: 'POST /labels/list → { items: CdfLabel[] }',
      };
    case 'datasets':
      return {
        sample: f.datasets[0],
        count: f.datasets.length,
        envelope: 'POST /datasets/list → { items: CdfDataset[] }',
      };
    case 'units':
      return {
        sample: f.units[0],
        count: f.units.length,
        envelope: 'GET /units → { items: CdfUnit[] }',
      };
    case 'annotations':
      return {
        sample: f.annotations[0],
        count: f.annotations.length,
        envelope: 'POST /annotations/list → { items: CdfAnnotation[] }',
      };
    case 'entity-matching':
      return {
        sample: {
          model: f.entityMatchModel,
          matchExample: f.entityMatches[0],
        },
        count: f.entityMatches.length,
        envelope:
          'POST /context/entitymatching/predict → { items: { source, matches: CdfEntityMatch[] }[] }',
      };
    case 'diagram-parsing':
      return {
        sample: f.diagramJobs[0],
        count: f.diagramJobs.length,
        envelope:
          'GET /diagram-parsing/jobs/{jobId} → { jobId, status, items: { fileId, annotations[] }[] }',
      };
    case 'legacy-context-diagram':
      return {
        sample: f.diagramJobs[0],
        count: f.diagramJobs.length,
        envelope:
          'GET /context/diagram/detect/{jobId} → { jobId, status, items: { fileId, annotations[] }[] }',
      };
    case 'document-parser':
      return {
        sample: f.documentJobs[0],
        count: f.documentJobs.length,
        envelope:
          'GET /context/documentparser/{jobId} → { jobId, status, items: { fileId, passages[] }[] }',
      };
    case 'documents': {
      const doc = f.documentJobs[0];
      return {
        sample: doc
          ? {
              id: doc.items[0]?.fileId,
              externalId: doc.items[0]?.fileExternalId,
              passages: doc.items[0]?.passages ?? [],
            }
          : null,
        count: doc?.items[0]?.passages.length ?? 0,
        envelope: 'POST /documents/passages/search → { items: { id, passages[] }[] }',
      };
    }
    case 'vision':
      return {
        sample: f.visionJobs[0],
        count: f.visionJobs.length,
        envelope:
          'GET /context/vision/extract/{jobId} → { jobId, status, items: { fileId, annotations[] }[] }',
      };
    case 'functions':
      return {
        sample: f.functions[0],
        count: f.functions.length,
        envelope: 'POST /functions/list → { items: CdfFunction[] }',
      };
    case 'function-apps':
      return {
        sample: f.functions[0],
        count: f.functions.length,
        envelope: 'GET /function-apps → { items: CdfFunction[] }',
      };
    case 'rulesets':
      return {
        sample: f.rulesets[0],
        count: f.rulesets.length,
        envelope: 'POST /rulesets/byids → { items: CdfRuleset[] }',
      };
    case 'ruleset-versions':
      return {
        sample: f.rulesetVersions[0],
        count: f.rulesetVersions.length,
        envelope: 'POST /rulesetversions/byids → { items: CdfRulesetVersion[] }',
      };
    default:
      return getCdfSampleByNodeIdExtras(nodeId);
  }
}

function getCdfSampleByNodeIdExtras(nodeId: string): CdfFixtureSample | null {
  const x = getCdfFixtureExtras();
  switch (nodeId) {
    // ─── Industrial Core extension ───
    case 'dataproducts':
      return {
        sample: x.dataProducts[0],
        count: x.dataProducts.length,
        envelope: 'POST /dataproducts → { items: CdfDataProduct[] }',
      };

    // ─── Streaming & Ingestion ───
    case 'extractors':
      return {
        sample: x.extractors[0],
        count: x.extractors.length,
        envelope: 'GET /extractors → { items: CdfExtractor[] }',
      };
    case 'extpipes':
      return {
        sample: { pipeline: x.extPipes[0], latestRun: x.extPipeRuns[0] },
        count: x.extPipes.length,
        envelope: 'POST /extpipes → { items: CdfExtractionPipeline[] }',
      };
    case 'hosted-extractors':
      return {
        sample: { source: x.hostedExtractorSources[0], mapping: x.hostedExtractorMappings[0] },
        count: x.hostedExtractorSources.length,
        envelope:
          'POST /hostedextractors/sources → { items: CdfHostedExtractorSource[] }',
      };
    case 'integrations':
      return {
        sample: x.integrations[0],
        count: x.integrations.length,
        envelope: 'POST /integrations → { items: CdfIntegration[] }',
      };
    case 'transformations':
      return {
        sample: x.transformations[0],
        count: x.transformations.length,
        envelope: 'POST /transformations/filter → { items: CdfTransformation[] }',
      };
    case 'raw': {
      const firstTable = x.rawTables[0];
      const sampleRows = firstTable ? x.rawRows[firstTable.name] ?? [] : [];
      return {
        sample: {
          database: x.rawDatabases[0],
          tables: x.rawTables,
          rows: sampleRows.slice(0, 2),
        },
        count: x.rawTables.length,
        envelope:
          'GET /raw/dbs/{dbName}/tables/{tableName}/rows → { items: CdfRawRow[] }',
      };
    }
    case 'streams': {
      const firstStream = x.streams[0];
      const records = firstStream ? x.streamRecords[firstStream.externalId] ?? [] : [];
      return {
        sample: { stream: firstStream, recentRecords: records.slice(0, 3) },
        count: x.streams.length,
        envelope:
          'POST /streams/{streamId}/records/filter → { items: CdfStreamRecord[] }',
      };
    }
    case 'process-signals':
      return {
        sample: { sink: x.processSignalSinks[0], subscription: x.processSignalSubscriptions[0] },
        count: x.processSignalSubscriptions.length,
        envelope:
          'POST /processes/signals/subscriptions → { items: CdfProcessSignalSubscription[] }',
      };

    // ─── Compute & Orchestration ───
    case 'simulators':
      return {
        sample: {
          simulator: x.simulators[0],
          integration: x.simulatorIntegrations[0],
          model: x.simulatorModels[0],
          routine: x.simulatorRoutines[0],
          latestRun: x.simulatorRuns[0],
        },
        count: x.simulators.length,
        envelope: 'POST /simulators → { items: CdfSimulator[] }',
      };
    case 'workflows':
      return {
        sample: {
          workflow: x.workflows[0],
          versions: x.workflowVersions,
          latestExecution: x.workflowExecutions[0],
        },
        count: x.workflowVersions.length,
        envelope: 'POST /workflows → { items: CdfWorkflow[] }',
      };

    // ─── Data Modeling (FDM) ───
    case 'spaces':
      return {
        sample: x.spaces[0],
        count: x.spaces.length,
        envelope: 'POST /models/spaces → { items: CdfSpace[] }',
      };
    case 'containers':
      return {
        sample: x.containers[0],
        count: x.containers.length,
        envelope: 'POST /models/containers → { items: CdfContainer[] }',
      };
    case 'views':
      return {
        sample: x.views[0],
        count: x.views.length,
        envelope: 'POST /models/views → { items: CdfView[] }',
      };
    case 'datamodels':
      return {
        sample: x.dataModels[0],
        count: x.dataModels.length,
        envelope: 'POST /models/datamodels → { items: CdfDataModel[] }',
      };
    case 'instances':
      return {
        sample: x.instances[0],
        count: x.instances.length,
        envelope: 'POST /models/instances/list → { items: CdfInstance[] }',
      };
    case 'fdm-statistics':
      return {
        sample: x.fdmStatistics,
        count: x.fdmStatistics.instancesCount,
        envelope: 'GET /models/statistics → CdfFdmStatistics',
      };

    // ─── AI Surfaces ───
    case 'ai-chat':
      return {
        sample: { request: x.aiChatRequest, response: x.aiChatResponse },
        count: x.aiChatResponse.choices.length,
        envelope: 'POST /ai/chat/completions → CdfAiChatResponse',
      };
    case 'ai-embeddings':
      return {
        sample: { request: x.aiEmbeddingsRequest, response: x.aiEmbeddingsResponse },
        count: x.aiEmbeddingsResponse.data.length,
        envelope: 'POST /ai/embeddings → CdfAiEmbeddingsResponse',
      };
    case 'ai-agents':
      return {
        sample: { agent: x.aiAgent, conversation: x.aiAgentConversation },
        count: x.aiAgentConversation.messages.length,
        envelope: 'POST /ai/agents → { items: CdfAiAgent[] }',
      };
    case 'ai-tools-documents':
      return {
        sample: { request: x.aiDocumentsAskRequest, response: x.aiDocumentsAskResponse },
        count: x.aiDocumentsAskResponse.citations.length,
        envelope: 'POST /ai/tools/documents/ask → CdfAiDocumentsAskResponse',
      };
    case 'ai-tools-query':
      return {
        sample: { request: x.aiQueryRequest, response: x.aiQueryResponse },
        count: 1,
        envelope: 'POST /ai/tools/query/generate → CdfAiQueryGenerateResponse',
      };
    case 'ai-evals':
      return {
        sample: x.aiEvalRuns[0],
        count: x.aiEvalRuns.length,
        envelope: 'POST /ai/evals/runs → { items: CdfAiEvalRun[] }',
      };
    case 'ai-services':
      return {
        sample: x.aiServiceAvailability,
        count: x.aiServiceAvailability.models.length,
        envelope: 'GET /ai/services/availability → CdfAiServiceAvailability',
      };

    // ─── Identity & Governance ───
    case 'principals':
      return {
        sample: x.principals[0],
        count: x.principals.length,
        envelope: 'GET /principals/me → CdfPrincipal',
      };
    case 'profiles':
      return {
        sample: x.profiles[0],
        count: x.profiles.length,
        envelope: 'GET /profiles/me → CdfProfile',
      };
    case 'sessions':
      return {
        sample: x.sessions[0],
        count: x.sessions.length,
        envelope: 'POST /sessions → { items: CdfSession[] }',
      };
    case 'orgs':
      return {
        sample: x.orgs[0],
        count: x.orgs.length,
        envelope: 'GET /orgs/{org} → CdfOrg',
      };
    case 'projects':
      return {
        sample: x.projects[0],
        count: x.projects.length,
        envelope: 'GET /projects → { items: CdfProject[] }',
      };
    case 'security-categories':
      return {
        sample: x.securityCategories[0],
        count: x.securityCategories.length,
        envelope: 'POST /securitycategories → { items: CdfSecurityCategory[] }',
      };
    case 'token':
      return {
        sample: x.tokenInspect,
        count: x.tokenInspect.capabilities.length,
        envelope: 'POST /token/inspect → CdfTokenInspectResponse',
      };

    // ─── Other / Parked ───
    case 'geospatial':
      return {
        sample: { featureType: x.geospatialFeatureTypes[0], features: x.geospatialFeatures },
        count: x.geospatialFeatures.length,
        envelope:
          'POST /geospatial/featuretypes → { items: CdfGeospatialFeatureType[] }',
      };
    case 'seismic':
      return {
        sample: x.seismicDatasets[0],
        count: x.seismicDatasets.length,
        envelope: 'GET /seismic/seismics/segy/{seismicId} → CdfSeismicDataset',
      };
    case 'postgres-gateway':
      return {
        sample: x.postgresGatewayUsers[0],
        count: x.postgresGatewayUsers.length,
        envelope:
          'GET /postgresgateway/tables/{username} → { items: CdfPostgresGatewayUser[] }',
      };
    case 'sap-writeback':
      return {
        sample: {
          endpoint: x.sapWritebackEndpoints[0],
          instance: x.sapWritebackInstances[0],
          queuedRequest: x.sapWritebackRequests[0],
        },
        count: x.sapWritebackRequests.length,
        envelope:
          'POST /writeback/sap/endpoints → { items: CdfSapWritebackEndpoint[] }',
      };
    case 'report-deletion':
      return {
        sample: x.reportDeletion,
        count: x.reportDeletion.pendingCount,
        envelope: 'POST /reportdeletion/pending → CdfReportDeletionStatus',
      };
    default:
      return null;
  }
}
