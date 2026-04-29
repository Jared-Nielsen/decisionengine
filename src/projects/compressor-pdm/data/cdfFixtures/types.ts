// CDF returns epoch-ms for createdTime / lastUpdatedTime / event start/end /
// datapoint timestamps; we mirror that here.

export type CdfEpochMs = number;

export interface CdfLabelRef {
  externalId: string;
}

export interface CdfAsset {
  id: number;
  externalId: string;
  name: string;
  description?: string;
  parentId?: number;
  parentExternalId?: string;
  rootId: number;
  source?: string;
  labels?: CdfLabelRef[];
  metadata?: Record<string, string>;
  dataSetId?: number;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfTimeSeries {
  id: number;
  externalId: string;
  name: string;
  isString: boolean;
  isStep: boolean;
  unit?: string;
  unitExternalId?: string;
  assetId?: number;
  dataSetId?: number;
  description?: string;
  metadata?: Record<string, string>;
  securityCategories?: number[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfDatapoint {
  timestamp: CdfEpochMs;
  value: number;
}

export interface CdfDatapointsResponse {
  id: number;
  externalId: string;
  isString: boolean;
  isStep: boolean;
  unit?: string;
  unitExternalId?: string;
  datapoints: CdfDatapoint[];
}

export type CdfSequenceColumnValueType = 'DOUBLE' | 'STRING' | 'LONG';

export interface CdfSequenceColumn {
  externalId: string;
  name?: string;
  description?: string;
  valueType: CdfSequenceColumnValueType;
  metadata?: Record<string, string>;
  createdTime?: CdfEpochMs;
  lastUpdatedTime?: CdfEpochMs;
}

export interface CdfSequence {
  id: number;
  externalId: string;
  name: string;
  description?: string;
  assetId?: number;
  dataSetId?: number;
  metadata?: Record<string, string>;
  columns: CdfSequenceColumn[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export type CdfSequenceCellValue = number | string | null;

export interface CdfSequenceRow {
  rowNumber: number;
  values: CdfSequenceCellValue[];
}

export interface CdfEvent {
  id: number;
  externalId: string;
  dataSetId?: number;
  startTime?: CdfEpochMs;
  endTime?: CdfEpochMs;
  type: string;
  subtype?: string;
  description?: string;
  metadata?: Record<string, string>;
  assetIds?: number[];
  source?: string;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfFile {
  id: number;
  externalId: string;
  name: string;
  source?: string;
  mimeType?: string;
  metadata?: Record<string, string>;
  assetIds?: number[];
  dataSetId?: number;
  sourceCreatedTime?: CdfEpochMs;
  sourceModifiedTime?: CdfEpochMs;
  uploaded: boolean;
  uploadedTime?: CdfEpochMs;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
  labels?: CdfLabelRef[];
}

export type CdfRelationshipResourceType =
  | 'asset'
  | 'timeSeries'
  | 'event'
  | 'file'
  | 'sequence';

export interface CdfRelationship {
  externalId: string;
  sourceExternalId: string;
  sourceType: CdfRelationshipResourceType;
  targetExternalId: string;
  targetType: CdfRelationshipResourceType;
  startTime?: CdfEpochMs;
  endTime?: CdfEpochMs;
  confidence?: number;
  dataSetId?: number;
  labels?: CdfLabelRef[];
  // CDF Relationships now carry an optional metadata bag (string-valued, like
  // assets/timeSeries) — used by the P&ID for line tags, sizes, and service.
  metadata?: Record<string, string>;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfLabel {
  externalId: string;
  name: string;
  description?: string;
  dataSetId?: number;
  createdTime: CdfEpochMs;
}

export interface CdfDataset {
  id: number;
  externalId: string;
  name: string;
  description?: string;
  metadata?: Record<string, string>;
  writeProtected: boolean;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfUnitConversion {
  multiplier: number;
  offset: number;
}

export interface CdfUnit {
  externalId: string;
  name: string;
  longName: string;
  symbol: string;
  aliasNames: string[];
  quantity: string;
  conversion: CdfUnitConversion;
  source: string;
}

export type CdfAnnotationStatus = 'suggested' | 'approved' | 'rejected';

export type CdfAnnotatedResourceType = 'file' | 'asset' | 'event';

export interface CdfAnnotation {
  id: number;
  status: CdfAnnotationStatus;
  annotationType: string;
  annotatedResourceType: CdfAnnotatedResourceType;
  annotatedResourceId: number;
  source: string;
  data: Record<string, unknown>;
  creatingApp: string;
  creatingAppVersion?: string;
  creatingUser?: string;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfEntityMatch {
  source: Record<string, unknown>;
  target: Record<string, unknown>;
  score: number;
}

export interface CdfEntityMatchingPrediction {
  source: Record<string, unknown>;
  matches: CdfEntityMatch[];
}

export type CdfMatchingFeatureType =
  | 'simple'
  | 'insensitive'
  | 'bigram'
  | 'frequency-weighted-bigram'
  | 'bigram-extra-tokenizers'
  | 'bigram-combo';

export type CdfMatchingClassifier =
  | 'randomforest'
  | 'decisiontree'
  | 'augmentedtree'
  | 'logisticregression';

export type CdfModelStatus = 'Queued' | 'Running' | 'Completed' | 'Failed';

export interface CdfEntityMatchingModel {
  id: number;
  externalId: string;
  name: string;
  status: CdfModelStatus;
  featureType: CdfMatchingFeatureType;
  classifier: CdfMatchingClassifier;
  originalId?: number;
  isSupervised: boolean;
  createdTime: CdfEpochMs;
}

export interface CdfBoundingBox {
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;
}

export interface CdfDiagramAnnotation {
  text?: string;
  confidence: number;
  boundingBox: CdfBoundingBox;
  region?: {
    page: number;
    shape: 'rectangle' | 'polygon';
    vertices: { x: number; y: number }[];
  };
  entities: { externalId: string; resourceType: 'asset' | 'file' }[];
}

export interface CdfDiagramParseItem {
  fileId: number;
  fileExternalId?: string;
  annotations: CdfDiagramAnnotation[];
}

export interface CdfDiagramParseJob {
  jobId: number;
  status: CdfModelStatus;
  items: CdfDiagramParseItem[];
  createdTime: CdfEpochMs;
  statusTime: CdfEpochMs;
}

export interface CdfDocumentParseItem {
  fileId: number;
  fileExternalId?: string;
  pageCount: number;
  passages: {
    page: number;
    text: string;
    section?: string;
  }[];
}

export interface CdfDocumentParseJob {
  jobId: number;
  status: CdfModelStatus;
  items: CdfDocumentParseItem[];
  createdTime: CdfEpochMs;
}

export interface CdfVisionAnnotation {
  text?: string;
  confidence: number;
  boundingBox: CdfBoundingBox;
  type: 'ocr' | 'asset_link' | 'object';
}

export interface CdfVisionItem {
  fileId: number;
  fileExternalId?: string;
  annotations: CdfVisionAnnotation[];
}

export interface CdfVisionJob {
  jobId: number;
  status: CdfModelStatus;
  items: CdfVisionItem[];
  createdTime: CdfEpochMs;
}

export interface CdfFunction {
  id: number;
  externalId: string;
  name: string;
  description?: string;
  fileId: number;
  runtime: 'py39' | 'py310' | 'py311';
  status: 'Queued' | 'Deploying' | 'Ready' | 'Failed';
  owner?: string;
  createdTime: CdfEpochMs;
}

export interface CdfRuleset {
  externalId: string;
  name: string;
  description?: string;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export type CdfRuleSeverity = 'info' | 'warn' | 'critical';

export interface CdfRule {
  id: string;
  description: string;
  when: string;
  then: string;
  severity: CdfRuleSeverity;
}

export interface CdfRulesetVersion {
  externalId: string;
  version: number;
  rules: CdfRule[];
  publishedBy?: string;
  createdTime: CdfEpochMs;
}

// ─────────────── Data Products (1.7 extension) ───────────────

export interface CdfDataProductVersion {
  version: string;
  status: 'draft' | 'published' | 'deprecated';
  datasetExternalIds: string[];
  publishedBy?: string;
  publishedTime?: CdfEpochMs;
}

export interface CdfDataProduct {
  externalId: string;
  name: string;
  description?: string;
  owner?: string;
  versions: CdfDataProductVersion[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

// ─────────────── Streaming & Ingestion ───────────────

export interface CdfExtractor {
  externalId: string;
  name: string;
  description: string;
  documentationUri: string;
  latestVersion: string;
  artifacts: { platform: string; uri: string }[];
}

export interface CdfExtractionPipeline {
  id: number;
  externalId: string;
  name: string;
  description?: string;
  dataSetId: number;
  schedule: string;
  source?: string;
  contacts?: { name: string; email: string; role: string }[];
  rawTables?: { dbName: string; tableName: string }[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export type CdfExtPipeRunStatus = 'success' | 'failure' | 'seen';

export interface CdfExtractionPipelineRun {
  id: number;
  externalId: string;
  status: CdfExtPipeRunStatus;
  message?: string;
  createdTime: CdfEpochMs;
}

export type CdfHostedExtractorSourceType = 'mqtt5' | 'mqtt3' | 'eventhubs' | 'rest';

export interface CdfHostedExtractorSource {
  externalId: string;
  type: CdfHostedExtractorSourceType;
  host: string;
  port: number;
  username?: string;
  useTls: boolean;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfHostedExtractorMapping {
  externalId: string;
  sourceExternalId: string;
  topicFilter: string;
  // Inline JSON-mapping spec; CDF stores as a JSON document.
  mapping: Record<string, unknown>;
  createdTime: CdfEpochMs;
}

export interface CdfIntegration {
  externalId: string;
  name: string;
  extPipeExternalId: string;
  status: 'healthy' | 'degraded' | 'failed';
  lastCheckin: CdfEpochMs;
  errorCount: number;
}

export interface CdfTransformation {
  id: number;
  externalId: string;
  name: string;
  query: string;
  destination: {
    type: 'assets' | 'events' | 'timeseries' | 'datapoints' | 'raw' | 'instances';
    dataSetId?: number;
  };
  conflictMode: 'abort' | 'upsert' | 'update' | 'delete';
  isPublic: boolean;
  schedule?: { interval: string; isPaused: boolean };
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
  ownerIsCurrentUser?: boolean;
}

export interface CdfRawDatabase {
  name: string;
  createdTime: CdfEpochMs;
}

export interface CdfRawTable {
  name: string;
  dbName: string;
  createdTime: CdfEpochMs;
}

export interface CdfRawRow {
  key: string;
  columns: Record<string, string | number | boolean | null>;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfStream {
  externalId: string;
  description?: string;
  createdTime: CdfEpochMs;
}

export interface CdfStreamRecord {
  externalId: string;
  // Streams allow heterogeneous payloads — narrow only the keys we actually set.
  data: Record<string, string | number | boolean>;
  ingestionTime: CdfEpochMs;
}

export interface CdfProcessSignalSink {
  externalId: string;
  type: 'webhook' | 'queue';
  target: string;
  createdTime: CdfEpochMs;
}

export interface CdfProcessSignalSubscription {
  externalId: string;
  sinkExternalId: string;
  filter: { eventType?: string; severity?: string };
  createdTime: CdfEpochMs;
}

// ─────────────── Compute & Orchestration ───────────────

export interface CdfSimulator {
  externalId: string;
  name: string;
  fileExtensionTypes: string[];
  modelTypes: { name: string; key: string }[];
  stepFields: { schemaName: string; fields: { name: string; label: string }[] }[];
  unitQuantities: { name: string; label: string; units: { label: string; name: string }[] }[];
  createdTime: CdfEpochMs;
}

export interface CdfSimulatorIntegration {
  externalId: string;
  simulatorExternalId: string;
  heartbeat: CdfEpochMs;
  connectorVersion: string;
  active: boolean;
}

export interface CdfSimulatorModel {
  externalId: string;
  simulatorExternalId: string;
  name: string;
  description?: string;
  type: string;
  dataSetId?: number;
  createdTime: CdfEpochMs;
}

export interface CdfSimulatorRoutine {
  externalId: string;
  modelExternalId: string;
  name: string;
  description?: string;
  // Step list is open-ended in the API; only the shape we actually populate is typed.
  steps: { order: number; stepType: string; description: string }[];
  createdTime: CdfEpochMs;
}

export type CdfSimulatorRunStatus = 'ready' | 'running' | 'success' | 'failure';

export interface CdfSimulatorRun {
  id: number;
  routineExternalId: string;
  status: CdfSimulatorRunStatus;
  runType: 'scheduled' | 'manual' | 'external';
  outputs?: Record<string, number>;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfWorkflow {
  externalId: string;
  description?: string;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfWorkflowTask {
  externalId: string;
  type: 'function' | 'transformation' | 'cdf' | 'subworkflow';
  parameters: Record<string, string | number | boolean>;
  retries?: number;
  timeout?: number;
}

export interface CdfWorkflowVersion {
  workflowExternalId: string;
  version: string;
  description?: string;
  tasks: CdfWorkflowTask[];
  createdTime: CdfEpochMs;
}

export type CdfWorkflowExecutionStatus =
  | 'running'
  | 'completed'
  | 'failed'
  | 'terminated'
  | 'timed_out';

export interface CdfWorkflowExecution {
  id: string;
  workflowExternalId: string;
  version: string;
  status: CdfWorkflowExecutionStatus;
  createdTime: CdfEpochMs;
  startTime?: CdfEpochMs;
  endTime?: CdfEpochMs;
  reasonForIncompletion?: string;
}

// ─────────────── Data Modeling (FDM) ───────────────

export interface CdfSpace {
  space: string;
  name?: string;
  description?: string;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export type CdfPropertyType =
  | 'text'
  | 'int32'
  | 'int64'
  | 'float32'
  | 'float64'
  | 'boolean'
  | 'timestamp'
  | 'json';

export interface CdfContainerProperty {
  type: { type: CdfPropertyType; list?: boolean };
  nullable: boolean;
  autoIncrement?: boolean;
  description?: string;
}

export interface CdfContainer {
  space: string;
  externalId: string;
  name?: string;
  description?: string;
  usedFor: 'node' | 'edge' | 'all';
  properties: Record<string, CdfContainerProperty>;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfViewPropertyRef {
  // CDF returns space + externalId pair as a NodeOrEdgeId.
  container: { space: string; externalId: string };
  containerPropertyIdentifier: string;
}

export interface CdfView {
  space: string;
  externalId: string;
  version: string;
  name?: string;
  description?: string;
  properties: Record<string, CdfViewPropertyRef>;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfDataModel {
  space: string;
  externalId: string;
  version: string;
  name?: string;
  description?: string;
  views: { space: string; externalId: string; version: string }[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfInstance {
  instanceType: 'node' | 'edge';
  space: string;
  externalId: string;
  version: number;
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
  // CDF nests properties as { space: { viewId/version: { propName: value } } }.
  properties: Record<string, Record<string, Record<string, unknown>>>;
}

export interface CdfFdmStatistics {
  project: string;
  spacesCount: number;
  containersCount: number;
  viewsCount: number;
  dataModelsCount: number;
  instancesCount: number;
  nodesCount: number;
  edgesCount: number;
  concurrentReadLimit: number;
  concurrentWriteLimit: number;
}

// ─────────────── AI Surfaces ───────────────

export interface CdfAiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface CdfAiChatRequest {
  model: string;
  messages: CdfAiChatMessage[];
  temperature?: number;
}

export interface CdfAiChatResponse {
  id: string;
  model: string;
  choices: { index: number; message: CdfAiChatMessage; finishReason: string }[];
  usage: { promptTokens: number; completionTokens: number; totalTokens: number };
  createdTime: CdfEpochMs;
}

export interface CdfAiEmbeddingsRequest {
  model: string;
  input: string[];
}

export interface CdfAiEmbeddingsResponse {
  model: string;
  data: { index: number; embedding: number[]; truncated: boolean }[];
  usage: { promptTokens: number; totalTokens: number };
}

export interface CdfAiAgent {
  externalId: string;
  name: string;
  description?: string;
  model: string;
  instructions: string;
  tools: { name: string; type: string }[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfAiAgentMessage {
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: { name: string; arguments: Record<string, unknown> }[];
  reasoning?: string;
}

export interface CdfAiAgentConversation {
  externalId: string;
  agentExternalId: string;
  messages: CdfAiAgentMessage[];
  createdTime: CdfEpochMs;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfAiDocumentsAskRequest {
  fileIds: number[];
  question: string;
}

export interface CdfAiDocumentsAskResponse {
  answer: string;
  citations: { fileId: number; page: number; text: string }[];
}

export interface CdfAiQueryGenerateRequest {
  prompt: string;
  scope?: { resourceTypes: string[] };
}

export interface CdfAiQueryGenerateResponse {
  query: {
    resourceType: string;
    filter: Record<string, unknown>;
    limit: number;
  };
  rationale: string;
}

export interface CdfAiEvalRun {
  externalId: string;
  evalExternalId: string;
  model: string;
  metrics: { name: string; value: number }[];
  caseCount: number;
  createdTime: CdfEpochMs;
}

export interface CdfAiServiceAvailability {
  available: boolean;
  models: { name: string; available: boolean; rateLimitPerMinute: number }[];
  region: string;
  reportedTime: CdfEpochMs;
}

// ─────────────── Identity & Governance ───────────────

export interface CdfPrincipal {
  identifier: string;
  type: 'USER' | 'SERVICE_ACCOUNT';
  email?: string;
  displayName?: string;
  active: boolean;
}

export interface CdfProfile {
  userIdentifier: string;
  email?: string;
  displayName?: string;
  givenName?: string;
  surname?: string;
  jobTitle?: string;
  lastUpdatedTime: CdfEpochMs;
}

export interface CdfSession {
  id: number;
  type: 'CLIENT_CREDENTIALS' | 'TOKEN_EXCHANGE';
  status: 'READY' | 'ACTIVE' | 'CANCELLED' | 'EXPIRED' | 'REVOKED';
  nonce?: string;
  creatingPrincipal: string;
  createdTime: CdfEpochMs;
  expirationTime: CdfEpochMs;
}

export interface CdfOrg {
  org: string;
  displayName: string;
  region: string;
  createdTime: CdfEpochMs;
}

export interface CdfProject {
  project: string;
  displayName: string;
  org: string;
  cluster: string;
  createdTime: CdfEpochMs;
}

export interface CdfSecurityCategory {
  id: number;
  name: string;
  description?: string;
}

export interface CdfTokenInspectResponse {
  subject: string;
  projects: { projectUrlName: string; groups: number[] }[];
  capabilities: { acl: string; actions: string[]; scope: Record<string, unknown> }[];
  expiresAt: CdfEpochMs;
}

// ─────────────── Other / Parked ───────────────

export interface CdfGeospatialFeatureType {
  externalId: string;
  attributes: Record<string, { type: string; description?: string }>;
  searchSpec?: Record<string, { properties: string[] }>;
  createdTime: CdfEpochMs;
}

export interface CdfGeospatialFeature {
  externalId: string;
  featureTypeExternalId: string;
  // Geometry payloads are GeoJSON-shaped; we keep the discriminator narrow.
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: Record<string, string | number>;
  createdTime: CdfEpochMs;
}

export interface CdfSeismicDataset {
  id: number;
  externalId: string;
  name: string;
  description: string;
  applicableToMidstream: boolean;
}

export interface CdfPostgresGatewayUser {
  username: string;
  serviceAccountId: number;
  tableMappings: { tableName: string; resourceType: string; filter: Record<string, unknown> }[];
  createdTime: CdfEpochMs;
}

export interface CdfSapWritebackEndpoint {
  externalId: string;
  systemId: string;
  baseUrl: string;
  authType: 'basic' | 'oauth2';
  createdTime: CdfEpochMs;
}

export interface CdfSapWritebackInstance {
  externalId: string;
  endpointExternalId: string;
  cdfResourceType: 'event' | 'asset';
  sapObjectType: string;
  active: boolean;
}

export interface CdfSapWritebackRequest {
  externalId: string;
  endpointExternalId: string;
  status: 'queued' | 'sent' | 'acknowledged' | 'failed';
  payload: Record<string, string | number>;
  createdTime: CdfEpochMs;
}

export interface CdfReportDeletionStatus {
  pendingCount: number;
  inProgressCount: number;
  completedCount: number;
  lastReportTime: CdfEpochMs;
}
