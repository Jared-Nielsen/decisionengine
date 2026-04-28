import type { Compressor, Station } from '../../types';
import { stableId } from './fromDemo';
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
  CdfContainer,
  CdfDataModel,
  CdfDataProduct,
  CdfEpochMs,
  CdfExtractionPipeline,
  CdfExtractionPipelineRun,
  CdfExtractor,
  CdfFdmStatistics,
  CdfGeospatialFeature,
  CdfGeospatialFeatureType,
  CdfHostedExtractorMapping,
  CdfHostedExtractorSource,
  CdfInstance,
  CdfIntegration,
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
  CdfReportDeletionStatus,
  CdfSapWritebackEndpoint,
  CdfSapWritebackInstance,
  CdfSapWritebackRequest,
  CdfSecurityCategory,
  CdfSeismicDataset,
  CdfSession,
  CdfSimulator,
  CdfSimulatorIntegration,
  CdfSimulatorModel,
  CdfSimulatorRoutine,
  CdfSimulatorRun,
  CdfSpace,
  CdfStream,
  CdfStreamRecord,
  CdfTokenInspectResponse,
  CdfTransformation,
  CdfView,
  CdfWorkflow,
  CdfWorkflowExecution,
  CdfWorkflowVersion,
} from './types';

const NOW: CdfEpochMs = Date.now();
const ONE_DAY = 24 * 60 * 60 * 1000;

function compressorExternalId(compressorId: string): string {
  return `mg:compressor:${compressorId}`;
}
function datasetExternalId(stationId: string): string {
  return `mg:dataset:${stationId}`;
}

// ─────────────── Data Products ───────────────

export function dataProductsFromDemo(stations: Station[]): CdfDataProduct[] {
  return [
    {
      externalId: 'mg-compressor-health',
      name: 'Compressor Health',
      description:
        'Curated compressor health surface: assets, monitored time series, alerts, and decision recommendations across the fleet.',
      owner: 'pdm@midstream-guardian',
      versions: [
        {
          version: '2026-04-01',
          status: 'published',
          datasetExternalIds: stations.map((s) => datasetExternalId(s.id)),
          publishedBy: 'pdm@midstream-guardian',
          publishedTime: NOW - 14 * ONE_DAY,
        },
      ],
      createdTime: NOW - 60 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];
}

// ─────────────── Extractor catalog ───────────────

export function extractorsFromDemo(): CdfExtractor[] {
  return [
    {
      externalId: 'cognite-opcua-extractor',
      name: 'Cognite OPC UA Extractor',
      description: 'Reads tags from a station SCADA OPC-UA server and lands them as time series.',
      documentationUri: 'https://docs.cognite.com/cdf/integration/guides/extraction/opc_ua/',
      latestVersion: '2.27.0',
      artifacts: [
        { platform: 'windows-x64', uri: 'https://downloads.cognite.com/opcua/2.27.0/win-x64.zip' },
        { platform: 'linux-x64', uri: 'https://downloads.cognite.com/opcua/2.27.0/linux-x64.tar.gz' },
      ],
    },
    {
      externalId: 'cognite-db-extractor',
      name: 'Cognite DB Extractor',
      description: 'Pulls historian rows (PI / OSIsoft / aspentech) into RAW tables on a schedule.',
      documentationUri: 'https://docs.cognite.com/cdf/integration/guides/extraction/db_extractor/',
      latestVersion: '3.4.1',
      artifacts: [
        { platform: 'windows-x64', uri: 'https://downloads.cognite.com/db/3.4.1/win-x64.zip' },
      ],
    },
  ];
}

// ─────────────── ExtPipes + runs + integrations ───────────────

export interface ExtPipeBundle {
  pipelines: CdfExtractionPipeline[];
  runs: CdfExtractionPipelineRun[];
  integrations: CdfIntegration[];
}

export function extPipesFromDemo(stations: Station[]): ExtPipeBundle {
  const station = stations[0];
  if (!station) return { pipelines: [], runs: [], integrations: [] };
  const datasetId = stableId(datasetExternalId(station.id));
  const pipelineXid = 'mg-pid-extractor';
  const pipelines: CdfExtractionPipeline[] = [
    {
      id: stableId(pipelineXid),
      externalId: pipelineXid,
      name: 'P&ID extractor',
      description: 'Lands station P&ID PDFs and sensor tag CSVs into RAW for downstream contextualization.',
      dataSetId: datasetId,
      schedule: 'Every 30 minutes',
      source: 'midstream-guardian:engineering',
      contacts: [
        { name: 'Reliability On-Call', email: 'pdm@midstream-guardian', role: 'Owner' },
      ],
      rawTables: [
        { dbName: 'mg_raw', tableName: 'tags' },
        { dbName: 'mg_raw', tableName: 'alarms' },
      ],
      createdTime: NOW - 60 * ONE_DAY,
      lastUpdatedTime: NOW - ONE_DAY,
    },
  ];
  const runXid = 'mg-pid-extractor:run-latest';
  const runs: CdfExtractionPipelineRun[] = [
    {
      id: stableId(runXid),
      externalId: pipelineXid,
      status: 'success',
      message: 'Ingested 412 tag rows, 18 alarm rows in 7.2s',
      createdTime: NOW - 30 * 60 * 1000,
    },
  ];
  const integrations: CdfIntegration[] = [
    {
      externalId: 'mg-pid-extractor:integration',
      name: 'P&ID extractor integration',
      extPipeExternalId: pipelineXid,
      status: 'healthy',
      lastCheckin: NOW - 30 * 60 * 1000,
      errorCount: 0,
    },
  ];
  return { pipelines, runs, integrations };
}

// ─────────────── Hosted extractors ───────────────

export interface HostedExtractorBundle {
  sources: CdfHostedExtractorSource[];
  mappings: CdfHostedExtractorMapping[];
}

export function hostedExtractorsFromDemo(): HostedExtractorBundle {
  const sources: CdfHostedExtractorSource[] = [
    {
      externalId: 'mg-scada-mqtt',
      type: 'mqtt5',
      host: 'scada.midstream.local',
      port: 8883,
      username: 'mg-extractor',
      useTls: true,
      createdTime: NOW - 45 * ONE_DAY,
      lastUpdatedTime: NOW - 7 * ONE_DAY,
    },
  ];
  const mappings: CdfHostedExtractorMapping[] = [
    {
      externalId: 'mg-scada-mqtt:vibration',
      sourceExternalId: 'mg-scada-mqtt',
      topicFilter: 'compressor/+/vibration/+',
      mapping: {
        format: 'json',
        timestamp: '$.t',
        externalId: { template: 'mg:ts:{{compressor_id}}:vibration_rms' },
        value: '$.rms_ips',
      },
      createdTime: NOW - 45 * ONE_DAY,
    },
  ];
  return { sources, mappings };
}

// ─────────────── Transformations ───────────────

export function transformationsFromDemo(stations: Station[]): CdfTransformation[] {
  const datasetId = stations[0] ? stableId(datasetExternalId(stations[0].id)) : undefined;
  return [
    {
      id: stableId('mg-tx-raw-to-assets'),
      externalId: 'mg-tx-raw-to-assets',
      name: 'RAW tags → Assets',
      query:
        "SELECT key AS externalId, value['name'] AS name, value['parent'] AS parentExternalId, dataSetId\n" +
        "FROM `mg_raw`.`tags`\n" +
        "WHERE value['kind'] = 'asset'",
      destination: { type: 'assets', dataSetId: datasetId },
      conflictMode: 'upsert',
      isPublic: false,
      schedule: { interval: '*/15 * * * *', isPaused: false },
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - 2 * ONE_DAY,
      ownerIsCurrentUser: true,
    },
    {
      id: stableId('mg-tx-raw-to-events'),
      externalId: 'mg-tx-raw-to-events',
      name: 'RAW alarms → Events',
      query:
        "SELECT key AS externalId, value['type'] AS type, value['subtype'] AS subtype,\n" +
        "       cast(value['startTime'] AS bigint) AS startTime, value['description'] AS description\n" +
        'FROM `mg_raw`.`alarms`',
      destination: { type: 'events', dataSetId: datasetId },
      conflictMode: 'upsert',
      isPublic: false,
      schedule: { interval: '*/5 * * * *', isPaused: false },
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - 2 * ONE_DAY,
      ownerIsCurrentUser: true,
    },
  ];
}

// ─────────────── RAW ───────────────

export interface RawBundle {
  databases: CdfRawDatabase[];
  tables: CdfRawTable[];
  rows: Record<string, CdfRawRow[]>;
}

export function rawFromDemo(): RawBundle {
  const dbName = 'mg_raw';
  const databases: CdfRawDatabase[] = [
    { name: dbName, createdTime: NOW - 90 * ONE_DAY },
  ];
  const tables: CdfRawTable[] = [
    { name: 'tags', dbName, createdTime: NOW - 90 * ONE_DAY },
    { name: 'alarms', dbName, createdTime: NOW - 90 * ONE_DAY },
  ];
  const rows: Record<string, CdfRawRow[]> = {
    tags: [
      {
        key: 'STN-EF-01_C-101_VIB_X',
        columns: { name: 'C-101 Vibration X', kind: 'sensor', parent: 'mg:compressor:c-101' },
        lastUpdatedTime: NOW - 60 * 60 * 1000,
      },
      {
        key: 'STN-EF-01_C-101_RDP',
        columns: { name: 'C-101 Rod drop', kind: 'sensor', parent: 'mg:compressor:c-101' },
        lastUpdatedTime: NOW - 60 * 60 * 1000,
      },
    ],
    alarms: [
      {
        key: 'mg:alarm:c-101:rod-drop:2026-04-26T10:14:00Z',
        columns: {
          type: 'alert',
          subtype: 'critical',
          startTime: NOW - 2 * ONE_DAY,
          description: 'Rod drop exceeds 45 mils.',
        },
        lastUpdatedTime: NOW - 2 * ONE_DAY,
      },
    ],
  };
  return { databases, tables, rows };
}

// ─────────────── Streams ───────────────

export interface StreamsBundle {
  streams: CdfStream[];
  records: Record<string, CdfStreamRecord[]>;
}

export function streamsFromDemo(): StreamsBundle {
  const streamXid = 'mg-vibration-stream';
  const streams: CdfStream[] = [
    {
      externalId: streamXid,
      description: 'High-rate vibration samples streamed from station SCADA via the MQTT hosted extractor.',
      createdTime: NOW - 45 * ONE_DAY,
    },
  ];
  const records: Record<string, CdfStreamRecord[]> = {
    [streamXid]: [
      {
        externalId: `${streamXid}:rec-1`,
        data: { compressorId: 'c-101', rms_ips: 0.41, sampleRateHz: 12800 },
        ingestionTime: NOW - 5 * 60 * 1000,
      },
      {
        externalId: `${streamXid}:rec-2`,
        data: { compressorId: 'c-101', rms_ips: 0.43, sampleRateHz: 12800 },
        ingestionTime: NOW - 4 * 60 * 1000,
      },
      {
        externalId: `${streamXid}:rec-3`,
        data: { compressorId: 'c-104', rms_ips: 0.18, sampleRateHz: 12800 },
        ingestionTime: NOW - 3 * 60 * 1000,
      },
    ],
  };
  return { streams, records };
}

// ─────────────── Process signals ───────────────

export interface ProcessSignalsBundle {
  sinks: CdfProcessSignalSink[];
  subscriptions: CdfProcessSignalSubscription[];
}

export function processSignalsFromDemo(): ProcessSignalsBundle {
  const sinkXid = 'mg-pagerduty-sink';
  return {
    sinks: [
      {
        externalId: sinkXid,
        type: 'webhook',
        target: 'https://events.pagerduty.com/integration/mg-midstream/enqueue',
        createdTime: NOW - 30 * ONE_DAY,
      },
    ],
    subscriptions: [
      {
        externalId: 'mg-critical-alert-route',
        sinkExternalId: sinkXid,
        filter: { eventType: 'alert', severity: 'critical' },
        createdTime: NOW - 30 * ONE_DAY,
      },
    ],
  };
}

// ─────────────── Simulators ───────────────

export interface SimulatorBundle {
  simulators: CdfSimulator[];
  integrations: CdfSimulatorIntegration[];
  models: CdfSimulatorModel[];
  routines: CdfSimulatorRoutine[];
  runs: CdfSimulatorRun[];
}

export function simulatorsFromDemo(stations: Station[], compressors: Compressor[]): SimulatorBundle {
  const simXid = 'aspen-hysys';
  const datasetId = stations[0] ? stableId(datasetExternalId(stations[0].id)) : undefined;
  const compressor = compressors[0];
  const modelXid = compressor ? `mg-sim-model:${compressor.id}` : 'mg-sim-model:default';
  const routineXid = `${modelXid}:polytropic-eff`;
  const simulators: CdfSimulator[] = [
    {
      externalId: simXid,
      name: 'Aspen HYSYS',
      fileExtensionTypes: ['hsc'],
      modelTypes: [{ name: 'Steady-state', key: 'steady-state' }],
      stepFields: [
        {
          schemaName: 'PolytropicEfficiency',
          fields: [
            { name: 'inletP', label: 'Inlet pressure (psia)' },
            { name: 'outletP', label: 'Outlet pressure (psia)' },
            { name: 'inletT', label: 'Inlet temperature (°F)' },
          ],
        },
      ],
      unitQuantities: [
        {
          name: 'Pressure',
          label: 'Pressure',
          units: [
            { label: 'psia', name: 'psia' },
            { label: 'kPa', name: 'kPa' },
          ],
        },
      ],
      createdTime: NOW - 120 * ONE_DAY,
    },
  ];
  const integrations: CdfSimulatorIntegration[] = [
    {
      externalId: 'aspen-hysys:integration:houston',
      simulatorExternalId: simXid,
      heartbeat: NOW - 60 * 1000,
      connectorVersion: '1.4.2',
      active: true,
    },
  ];
  const models: CdfSimulatorModel[] = [
    {
      externalId: modelXid,
      simulatorExternalId: simXid,
      name: compressor ? `${compressor.tag} polytropic head model` : 'Compressor polytropic head model',
      description: 'Polytropic head / efficiency model for the lead compressor in the demo fleet.',
      type: 'steady-state',
      dataSetId: datasetId,
      createdTime: NOW - 60 * ONE_DAY,
    },
  ];
  const routines: CdfSimulatorRoutine[] = [
    {
      externalId: routineXid,
      modelExternalId: modelXid,
      name: 'Polytropic efficiency check',
      description: 'Checks measured polytropic efficiency against the OEM curve and emits a warning if it drifts >5%.',
      steps: [
        { order: 1, stepType: 'set-input', description: 'Read latest suction/discharge P, T from CDF.' },
        { order: 2, stepType: 'simulate', description: 'Run HYSYS solve to predicted η.' },
        { order: 3, stepType: 'set-output', description: 'Write predicted η back as a time series datapoint.' },
      ],
      createdTime: NOW - 60 * ONE_DAY,
    },
  ];
  const runs: CdfSimulatorRun[] = [
    {
      id: stableId(`${routineXid}:run-latest`),
      routineExternalId: routineXid,
      status: 'success',
      runType: 'scheduled',
      outputs: { measuredEta: 0.78, predictedEta: 0.83, deltaPct: -6.0 },
      createdTime: NOW - 12 * 60 * 60 * 1000,
      lastUpdatedTime: NOW - 12 * 60 * 60 * 1000 + 90 * 1000,
    },
  ];
  return { simulators, integrations, models, routines, runs };
}

// ─────────────── Workflows ───────────────

export interface WorkflowsBundle {
  workflows: CdfWorkflow[];
  versions: CdfWorkflowVersion[];
  executions: CdfWorkflowExecution[];
}

export function workflowsFromDemo(): WorkflowsBundle {
  const wfXid = 'mg-pdm-pipeline';
  const workflows: CdfWorkflow[] = [
    {
      externalId: wfXid,
      description: 'Predictive-maintenance pipeline: parse → match → analyze → recommend.',
      createdTime: NOW - 90 * ONE_DAY,
      lastUpdatedTime: NOW - 7 * ONE_DAY,
    },
  ];
  const versions: CdfWorkflowVersion[] = [
    {
      workflowExternalId: wfXid,
      version: '1',
      description: 'Initial release: rule-engine only, no ML.',
      tasks: [
        {
          externalId: 'evaluate-rules',
          type: 'function',
          parameters: { functionExternalId: 'mg-fft-bandpass' },
        },
      ],
      createdTime: NOW - 90 * ONE_DAY,
    },
    {
      workflowExternalId: wfXid,
      version: '2',
      description: 'Adds RUL estimator + schedule optimizer.',
      tasks: [
        {
          externalId: 'compute-bands',
          type: 'function',
          parameters: { functionExternalId: 'mg-fft-bandpass' },
        },
        {
          externalId: 'estimate-rul',
          type: 'function',
          parameters: { functionExternalId: 'mg-rul-estimator' },
        },
        {
          externalId: 'optimize-schedule',
          type: 'function',
          parameters: { functionExternalId: 'mg-schedule-optimizer' },
        },
      ],
      createdTime: NOW - 14 * ONE_DAY,
    },
  ];
  const executions: CdfWorkflowExecution[] = [
    {
      id: 'exec-2026-04-28-0600',
      workflowExternalId: wfXid,
      version: '2',
      status: 'completed',
      createdTime: NOW - 6 * 60 * 60 * 1000,
      startTime: NOW - 6 * 60 * 60 * 1000,
      endTime: NOW - 6 * 60 * 60 * 1000 + 4 * 60 * 1000,
    },
  ];
  return { workflows, versions, executions };
}

// ─────────────── FDM ───────────────

export interface FdmBundle {
  spaces: CdfSpace[];
  containers: CdfContainer[];
  views: CdfView[];
  dataModels: CdfDataModel[];
  instances: CdfInstance[];
  statistics: CdfFdmStatistics;
}

export function fdmFromDemo(compressors: Compressor[]): FdmBundle {
  const space = 'mg_compressor_health';
  const containerXid = 'Compressor';
  const viewXid = 'Compressor';
  const viewVersion = '1';
  const modelXid = 'MidstreamGuardian';
  const modelVersion = '1.0';

  const spaces: CdfSpace[] = [
    {
      space,
      name: 'Midstream Guardian — Compressor Health',
      description: 'FDM space holding the typed compressor twin model.',
      createdTime: NOW - 120 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];

  const containers: CdfContainer[] = [
    {
      space,
      externalId: containerXid,
      name: 'Compressor',
      description: 'Storage container for compressor properties.',
      usedFor: 'node',
      properties: {
        tag: { type: { type: 'text' }, nullable: false, description: 'Plant tag (e.g. C-101).' },
        frame: { type: { type: 'text' }, nullable: false },
        manufacturer: { type: { type: 'text' }, nullable: false },
        kind: { type: { type: 'text' }, nullable: false, description: 'reciprocating | centrifugal' },
        ratedPowerKw: { type: { type: 'float64' }, nullable: false },
        ratedFlowMmcfd: { type: { type: 'float64' }, nullable: false },
      },
      createdTime: NOW - 120 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];

  const views: CdfView[] = [
    {
      space,
      externalId: viewXid,
      version: viewVersion,
      name: 'Compressor',
      description: 'Typed view over the Compressor container.',
      properties: {
        tag: { container: { space, externalId: containerXid }, containerPropertyIdentifier: 'tag' },
        frame: { container: { space, externalId: containerXid }, containerPropertyIdentifier: 'frame' },
        manufacturer: {
          container: { space, externalId: containerXid },
          containerPropertyIdentifier: 'manufacturer',
        },
        kind: { container: { space, externalId: containerXid }, containerPropertyIdentifier: 'kind' },
        ratedPowerKw: {
          container: { space, externalId: containerXid },
          containerPropertyIdentifier: 'ratedPowerKw',
        },
        ratedFlowMmcfd: {
          container: { space, externalId: containerXid },
          containerPropertyIdentifier: 'ratedFlowMmcfd',
        },
      },
      createdTime: NOW - 120 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];

  const dataModels: CdfDataModel[] = [
    {
      space,
      externalId: modelXid,
      version: modelVersion,
      name: 'Midstream Guardian',
      description: 'Compressor twin data model used by the Midstream Guardian app.',
      views: [{ space, externalId: viewXid, version: viewVersion }],
      createdTime: NOW - 120 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];

  const viewKey = `${viewXid}/${viewVersion}`;
  const sample = compressors.slice(0, 3);
  const instances: CdfInstance[] = sample.map((c) => ({
    instanceType: 'node',
    space,
    externalId: compressorExternalId(c.id),
    version: 1,
    createdTime: NOW - 120 * ONE_DAY,
    lastUpdatedTime: NOW - 7 * ONE_DAY,
    properties: {
      [space]: {
        [viewKey]: {
          tag: c.tag,
          frame: c.frame,
          manufacturer: c.manufacturer,
          kind: c.kind,
          ratedPowerKw: c.ratedPowerKw,
          ratedFlowMmcfd: c.ratedFlowMmcfd,
        },
      },
    },
  }));

  const statistics: CdfFdmStatistics = {
    project: 'midstream-guardian',
    spacesCount: spaces.length,
    containersCount: containers.length,
    viewsCount: views.length,
    dataModelsCount: dataModels.length,
    instancesCount: compressors.length,
    nodesCount: compressors.length,
    edgesCount: 0,
    concurrentReadLimit: 50,
    concurrentWriteLimit: 10,
  };

  return { spaces, containers, views, dataModels, instances, statistics };
}

// ─────────────── AI ───────────────

export interface AiChatBundle {
  request: CdfAiChatRequest;
  response: CdfAiChatResponse;
}

export function aiChatFromDemo(): AiChatBundle {
  const request: CdfAiChatRequest = {
    model: 'cdf-claude-sonnet',
    messages: [
      { role: 'system', content: 'You are the Midstream Guardian reliability assistant.' },
      { role: 'user', content: "Why is Unit 2's rod drop trending up?" },
    ],
    temperature: 0.2,
  };
  const response: CdfAiChatResponse = {
    id: 'chatcmpl-mg-2026-04-28-001',
    model: 'cdf-claude-sonnet',
    choices: [
      {
        index: 0,
        finishReason: 'stop',
        message: {
          role: 'assistant',
          content:
            "Unit 2's rod drop has crossed 38 mils on cylinder #1 over the past 11 days, consistent with rider-band wear (per Ariel service guidance, replace at 45 mils). I recommend scheduling a piston changeout within 14 days. Confidence: high (3 corroborating signals: rising packing-case temp, slight crosshead vibration uptick, and matching FFT 1× growth).",
        },
      },
    ],
    usage: { promptTokens: 412, completionTokens: 118, totalTokens: 530 },
    createdTime: NOW - 30 * 60 * 1000,
  };
  return { request, response };
}

export interface AiEmbeddingsBundle {
  request: CdfAiEmbeddingsRequest;
  response: CdfAiEmbeddingsResponse;
}

export function aiEmbeddingsFromDemo(): AiEmbeddingsBundle {
  // 16-dim sample; CDF returns 1536-dim by default — we truncate for display only.
  const embedding = [
    0.0123, -0.0456, 0.0789, -0.0234, 0.0567, -0.0891, 0.0345, -0.0678,
    0.0912, -0.0123, 0.0456, -0.0789, 0.0234, -0.0567, 0.0891, -0.0345,
  ];
  return {
    request: {
      model: 'cdf-text-embedding-3',
      input: ['Rider band inspection threshold per Ariel service manual.'],
    },
    response: {
      model: 'cdf-text-embedding-3',
      data: [{ index: 0, embedding, truncated: true }],
      usage: { promptTokens: 12, totalTokens: 12 },
    },
  };
}

export interface AiAgentBundle {
  agent: CdfAiAgent;
  conversation: CdfAiAgentConversation;
}

export function aiAgentFromDemo(): AiAgentBundle {
  const agent: CdfAiAgent = {
    externalId: 'midstream-reliability-agent',
    name: 'Midstream Reliability Agent',
    description:
      'Persistent agent for compressor reliability questions. Has access to assets, time series, events, manuals.',
    model: 'cdf-claude-sonnet',
    instructions:
      'You are a midstream reliability engineer. When asked about a compressor, ground your answer in CDF time series, events, and OEM manuals. Cite the failure mode codes from the rules engine when relevant.',
    tools: [
      { name: 'documents.ask', type: 'ai-tools-documents' },
      { name: 'query.generate', type: 'ai-tools-query' },
    ],
    createdTime: NOW - 30 * ONE_DAY,
    lastUpdatedTime: NOW - 7 * ONE_DAY,
  };
  const conversation: CdfAiAgentConversation = {
    externalId: 'conv:2026-04-28:c-101',
    agentExternalId: agent.externalId,
    messages: [
      { role: 'user', content: 'Summarize the open critical alerts on Unit 2.' },
      {
        role: 'assistant',
        content:
          'Unit 2 (C-102) has 1 open critical alert: rod drop at 47 mils on cyl #1, opened 2 days ago. Recommended action: piston changeout within 14 days.',
        toolCalls: [
          { name: 'query.generate', arguments: { prompt: 'open critical alerts for compressor c-102' } },
        ],
        reasoning: 'Generated a CDF events filter, found 1 hit, summarized.',
      },
    ],
    createdTime: NOW - 60 * 60 * 1000,
    lastUpdatedTime: NOW - 60 * 60 * 1000 + 30 * 1000,
  };
  return { agent, conversation };
}

export interface AiDocumentsAskBundle {
  request: CdfAiDocumentsAskRequest;
  response: CdfAiDocumentsAskResponse;
}

export function aiDocumentsAskFromDemo(compressors: Compressor[]): AiDocumentsAskBundle {
  const ariel = compressors.find((c) => c.manufacturer === 'Ariel') ?? compressors[0];
  const fileExternalId = `mg:file:manual:Ariel-${ariel?.frame ?? 'JGC-4'}`.replace(/\s+/g, '-');
  return {
    request: {
      fileIds: [stableId(fileExternalId)],
      question: 'What rod drop value triggers rider band replacement?',
    },
    response: {
      answer:
        'Per Ariel service manual section 3.4, rider bands must be inspected when rod drop exceeds 30 mils, and replaced when rod drop exceeds 45 mils or visible scoring is observed on the cylinder bore.',
      citations: [
        {
          fileId: stableId(fileExternalId),
          page: 14,
          text: 'Rider bands shall be inspected when rod drop exceeds 30 mils. Replace if drop exceeds 45 mils...',
        },
      ],
    },
  };
}

export interface AiQueryBundle {
  request: CdfAiQueryGenerateRequest;
  response: CdfAiQueryGenerateResponse;
}

export function aiQueryFromDemo(): AiQueryBundle {
  return {
    request: {
      prompt: 'Which compressors had a critical alert in the last 7 days?',
      scope: { resourceTypes: ['events', 'assets'] },
    },
    response: {
      query: {
        resourceType: 'events',
        filter: {
          type: 'alert',
          subtype: 'critical',
          startTime: { min: NOW - 7 * ONE_DAY },
        },
        limit: 100,
      },
      rationale:
        'Events of type=alert with subtype=critical filtered to the last 7 days; assetIds[] on each result identifies the compressor.',
    },
  };
}

export function aiEvalRunsFromDemo(): CdfAiEvalRun[] {
  return [
    {
      externalId: 'mg-decision-eval:run-2026-04-28',
      evalExternalId: 'mg-decision-eval',
      model: 'cdf-claude-sonnet',
      metrics: [
        { name: 'correctness', value: 0.91 },
        { name: 'groundedness', value: 0.96 },
        { name: 'recall', value: 0.88 },
      ],
      caseCount: 60,
      createdTime: NOW - 2 * ONE_DAY,
    },
  ];
}

export function aiServicesFromDemo(): CdfAiServiceAvailability {
  return {
    available: true,
    region: 'us-west-2',
    reportedTime: NOW - 60 * 1000,
    models: [
      { name: 'cdf-claude-sonnet', available: true, rateLimitPerMinute: 200 },
      { name: 'cdf-text-embedding-3', available: true, rateLimitPerMinute: 5000 },
    ],
  };
}

// ─────────────── Identity ───────────────

export function principalsFromDemo(): CdfPrincipal[] {
  return [
    {
      identifier: 'jared@fuzionagency.com',
      type: 'USER',
      email: 'jared@fuzionagency.com',
      displayName: 'Jared (FUZION Agency)',
      active: true,
    },
  ];
}

export function profilesFromDemo(): CdfProfile[] {
  return [
    {
      userIdentifier: 'jared@fuzionagency.com',
      email: 'jared@fuzionagency.com',
      displayName: 'Jared (FUZION Agency)',
      givenName: 'Jared',
      surname: 'Reliability',
      jobTitle: 'Reliability Engineering Lead',
      lastUpdatedTime: NOW - 7 * ONE_DAY,
    },
  ];
}

export function sessionsFromDemo(): CdfSession[] {
  return [
    {
      id: stableId('mg:session:jared:2026-04-28'),
      type: 'CLIENT_CREDENTIALS',
      status: 'ACTIVE',
      creatingPrincipal: 'jared@fuzionagency.com',
      createdTime: NOW - 30 * 60 * 1000,
      expirationTime: NOW + 23 * 60 * 60 * 1000,
    },
  ];
}

export function orgsFromDemo(): CdfOrg[] {
  return [
    {
      org: 'fuzion-agency',
      displayName: 'FUZION Agency',
      region: 'us-west-2',
      createdTime: NOW - 365 * ONE_DAY,
    },
  ];
}

export function projectsFromDemo(): CdfProject[] {
  return [
    {
      project: 'midstream-guardian',
      displayName: 'Midstream Guardian',
      org: 'fuzion-agency',
      cluster: 'westus-1',
      createdTime: NOW - 200 * ONE_DAY,
    },
  ];
}

export function securityCategoriesFromDemo(): CdfSecurityCategory[] {
  return [
    {
      id: stableId('mg:sec:reliability-confidential'),
      name: 'reliability-confidential',
      description: 'Restricts visibility of unredacted root-cause findings.',
    },
  ];
}

export function tokenInspectFromDemo(): CdfTokenInspectResponse {
  return {
    subject: 'jared@fuzionagency.com',
    projects: [{ projectUrlName: 'midstream-guardian', groups: [101, 102] }],
    capabilities: [
      { acl: 'assetsAcl', actions: ['READ', 'WRITE'], scope: { all: {} } },
      { acl: 'eventsAcl', actions: ['READ', 'WRITE'], scope: { all: {} } },
      { acl: 'timeSeriesAcl', actions: ['READ', 'WRITE'], scope: { all: {} } },
    ],
    expiresAt: NOW + 23 * 60 * 60 * 1000,
  };
}

// ─────────────── Other / parked ───────────────

export interface GeospatialBundle {
  featureTypes: CdfGeospatialFeatureType[];
  features: CdfGeospatialFeature[];
}

export function geospatialFromDemo(): GeospatialBundle {
  const ftXid = 'compressor_station_locations';
  const featureTypes: CdfGeospatialFeatureType[] = [
    {
      externalId: ftXid,
      attributes: {
        name: { type: 'STRING', description: 'Station display name.' },
        basin: { type: 'STRING' },
        throughputMmcfd: { type: 'DOUBLE' },
        position: { type: 'GEOMETRY' },
      },
      searchSpec: { byBasin: { properties: ['basin'] } },
      createdTime: NOW - 200 * ONE_DAY,
    },
  ];
  const features: CdfGeospatialFeature[] = [
    {
      externalId: 'eagle-ford-station-1',
      featureTypeExternalId: ftXid,
      geometry: { type: 'Point', coordinates: [-98.4516, 28.7041] },
      properties: { name: 'Eagle Ford Station 1', basin: 'Eagle Ford', throughputMmcfd: 220 },
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'permian-station-3',
      featureTypeExternalId: ftXid,
      geometry: { type: 'Point', coordinates: [-102.0779, 31.8457] },
      properties: { name: 'Permian Station 3', basin: 'Permian', throughputMmcfd: 480 },
      createdTime: NOW - 200 * ONE_DAY,
    },
  ];
  return { featureTypes, features };
}

export function seismicFromDemo(): CdfSeismicDataset[] {
  return [
    {
      id: stableId('mg:seismic:placeholder'),
      externalId: 'mg:seismic:placeholder',
      name: 'Seismic (placeholder)',
      description:
        'Not applicable to midstream — included for completeness so the CDF Map renders a non-empty sample.',
      applicableToMidstream: false,
    },
  ];
}

export function postgresGatewayFromDemo(): CdfPostgresGatewayUser[] {
  return [
    {
      username: 'mg_bi_reader',
      serviceAccountId: stableId('mg:pg:bi-reader'),
      tableMappings: [
        {
          tableName: 'compressor_health_v',
          resourceType: 'instance',
          filter: { space: 'mg_compressor_health', view: 'Compressor', version: '1' },
        },
      ],
      createdTime: NOW - 30 * ONE_DAY,
    },
  ];
}

export interface SapWritebackBundle {
  endpoints: CdfSapWritebackEndpoint[];
  instances: CdfSapWritebackInstance[];
  requests: CdfSapWritebackRequest[];
}

export function sapWritebackFromDemo(): SapWritebackBundle {
  const endpointXid = 'mg-sap-midstream-wo';
  const endpoints: CdfSapWritebackEndpoint[] = [
    {
      externalId: endpointXid,
      systemId: 'MIDSTREAM_WO',
      baseUrl: 'https://sap.midstream.local/odata/sap/MIDSTREAM_WO',
      authType: 'oauth2',
      createdTime: NOW - 60 * ONE_DAY,
    },
  ];
  const instances: CdfSapWritebackInstance[] = [
    {
      externalId: 'mg-sap-mapping:maintenance-event',
      endpointExternalId: endpointXid,
      cdfResourceType: 'event',
      sapObjectType: 'PM_NOTIFICATION',
      active: true,
    },
  ];
  const requests: CdfSapWritebackRequest[] = [
    {
      externalId: 'mg-sap-req:2026-04-28-001',
      endpointExternalId: endpointXid,
      status: 'queued',
      payload: {
        notificationType: 'M2',
        functionalLocation: 'STN-EF-01-C-102',
        description: 'Piston changeout — rod drop > 45 mils',
      },
      createdTime: NOW - 30 * 60 * 1000,
    },
  ];
  return { endpoints, instances, requests };
}

export function reportDeletionFromDemo(): CdfReportDeletionStatus {
  return {
    pendingCount: 0,
    inProgressCount: 0,
    completedCount: 3,
    lastReportTime: NOW - 30 * ONE_DAY,
  };
}
