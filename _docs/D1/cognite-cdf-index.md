# Cognite CDF API Index — D1 Compressor PdM Decision Engine

Index of Cognite Data Fusion (CDF) API endpoints from `_docs/swagger.json` that
are relevant to the D1 *Compressor PdM Decision Engine* (Midstream Guardian).

The focus is **contextualized data** — the resources and endpoints that let us
represent a compressor station as a connected digital asset (station →
compressors → components → sensors → P&IDs → maintenance events) instead of
isolated tables. Sections are ordered by directness of fit to the D1 SRD.

All paths are relative to `/api/v1/projects/{project}` unless noted otherwise.

---

## 1. Core asset graph (the spine of the digital twin)

These are the resources that represent the physical world of the SRD's
*Station → Compressor → Component* hierarchy and the sensor signals attached to
it.

### 1.1 Assets — the equipment hierarchy
Maps directly to SRD §6 (`Station → Compressors → Sensor Readings`).
Use parent/child relationships to model: Station → Reciprocating Unit →
Cylinder/Rod/Valve, and Station → Centrifugal Unit → Impeller/Bearing.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /assets` | Create station / compressor / component nodes |
| `POST /assets/byids`, `POST /assets/list` | Fetch unit + child component tree |
| `POST /assets/search`, `POST /assets/aggregate` | Tag search ("Unit-2"), counts per station |
| `POST /assets/update`, `POST /assets/delete` | Reorg hierarchy, decommission units |
| `GET /assets/{id}` | Detail for `CompressorTwin3D` clickable parts (FR-03) |

### 1.2 Time Series — the sensor signals
The body of FR-02 (Sensor Monitoring & Trending). One time series per signal:
vibration RMS, FFT band amplitudes, rod drop mm, bearing temp, suction/discharge
pressure, valve ΔT/ΔP, RPM, polytropic efficiency. Each linked to its component
via `assetId`.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /timeseries`, `POST /timeseries/byids`, `POST /timeseries/list` | Define and discover signals |
| `POST /timeseries/data` | Ingest raw samples (replaces the demo data generator) |
| `POST /timeseries/data/list` | Pull windowed history for `TimeSeriesChart` |
| `POST /timeseries/data/latest` | Real-time KPI cards on `DashboardPage` |
| `POST /timeseries/data/delete` | Remove bad data |
| `POST /timeseries/synthetic/query` | Server-side calc'd signals (e.g. ΔP = discharge − suction, polytropic η). Lets us drop math out of `lib/analytics.ts` |
| `POST /timeseries/subscriptions`, `/timeseries/subscriptions/data/list` | Streaming push of new samples — replaces polling |
| `POST /timeseries/aggregate`, `POST /timeseries/search` | Roll-ups and tag search |

### 1.3 Sequences — FFT spectra & batch records
A sequence is a numbered table of rows; ideal for FFT spectra (row = bin, cols
= frequency/amplitude/phase) and per-stroke recip indicator diagrams. Beats
shoving an FFT into a single time-series sample.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /sequences`, `/sequences/byids`, `/sequences/list` | Define an "FFT spectrum" or "PV indicator" sequence per compressor |
| `POST /sequences/data`, `/sequences/data/list`, `/sequences/data/latest` | Read/write spectrum rows for `FftChart` |
| `POST /sequences/search`, `/sequences/aggregate` | Find spectra by run / fault label |

### 1.4 Events — alerts, inspections, faults
SRD FR-07 (Alerts) and FR-08 (maintenance logs). Events have start/end + asset
links → perfect for "rod drop excursion on Unit 2 from t1..t2" or "valve
replaced on Cylinder 3A".

| Endpoint | Use for D1 |
| --- | --- |
| `POST /events`, `/events/byids`, `/events/list` | Persist alerts and maintenance log entries |
| `POST /events/search`, `/events/aggregate` | Alert history, MTBF rollups |
| `POST /events/update`, `/events/delete`, `GET /events/{id}` | Acknowledge / annotate |

### 1.5 Relationships — non-hierarchical links
Use when a link isn't strict parent/child: e.g. a *valve assembly* relates to
the *vibration channel* monitoring it; a *fault* relates to the *recommended
work order*.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /relationships`, `/relationships/byids`, `/relationships/list` | Cross-link asset↔timeseries↔event↔file |
| `POST /relationships/update`, `/relationships/delete` | Maintain the graph |

### 1.6 Labels — typed tags for categorization
Tag assets / events / files with `compressor:reciprocating`, `failure:rod-drop`,
`severity:critical`, etc. — drives the color-coded health status in FR-01.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /labels`, `/labels/byids`, `/labels/list`, `/labels/delete` | Define and apply tags |

### 1.7 Datasets & Data Products — governance scoping
Group everything for one station (assets + time series + files) under a single
dataset for access control and lineage. Useful when the portal grows past one
station.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /datasets`, `/datasets/byids`, `/datasets/list`, `/datasets/aggregate` | Per-station dataset scoping |
| `POST /dataproducts`, `GET /dataproducts/{externalId}/versions/{version}` | Versioned "Compressor Health" data product surface |

### 1.8 Units catalog — engineering units
Maps SRD parameters to canonical units (mm/s RMS, psig, °F, mm rod drop).

| Endpoint | Use for D1 |
| --- | --- |
| `GET /units`, `/units/byids`, `/units/systems`, `/units/{externalId}` | Look up & validate units; pair with each time series' `unitExternalId` |

---

## 2. Contextualization services (the *raison d'être* of CDF)

These endpoints turn raw data into a connected graph. Highest-leverage section
for D1 because they automate the work of mapping "what we have" to "what it
represents physically."

### 2.1 Entity Matching — bind tags/signals to assets
The classic CDF flow: a CSV of sensor tags (`COMP-2-VIB-X`,
`U2-CYL3-RODDROP`) → ML-matched to the right asset. Replaces the hand-coded
asset-id wiring in `data/demoData.ts` once we ingest real tag lists.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /context/entitymatching` | Train a model on labeled examples |
| `POST /context/entitymatching/predict` | Auto-link new sensor tags → assets |
| `POST /context/entitymatching/refit` | Improve model with corrections |
| `GET /context/entitymatching/jobs/{jobId}` | Poll long-running match jobs |
| `/context/entitymatching/byids`, `/list`, `/update`, `/delete`, `/{id}` | Manage models |

### 2.2 Diagram parsing — turn P&IDs into clickable maps
Two parallel APIs in the swagger; the newer `/diagram-parsing/*` family
replaces the older `/context/diagram/*` jobs. Drives FR-04 (interactive P&ID).
Ingest a station P&ID PDF → detect tags → annotate → click a symbol on
`PIDDiagram` to jump to the asset and its live KPIs.

Newer (preferred):
| Endpoint | Use for D1 |
| --- | --- |
| `POST /diagram-parsing/parsing/instant` | Synchronous parse for a single page (demo path) |
| `POST /api/v1/projects/{project}/diagram-parsing/parsing/full` | Async full-document parse |
| `POST /diagram-parsing/parsing/symbol-detection` | Pull symbol bounding boxes |
| `/diagram-parsing/diagrams`, `/diagrams/{diagramId}`, `/diagrams/{diagramId}/with-paths` | Persisted parsed diagrams |
| `/diagram-parsing/entities`, `/symbols`, `/geometries`, `/connections` | The graph extracted from the drawing |
| `/diagram-parsing/libraries`, `/libraries/{libraryId}/copy` | Reusable symbol libraries (compressor-specific) |
| `/diagram-parsing/svg-data/...` | SVG renderable output for React Flow |

Legacy (still in spec):
| Endpoint | Use for D1 |
| --- | --- |
| `POST /context/diagram/detect`, `GET /context/diagram/detect/{jobId}` | Older detection jobs |
| `POST /context/diagram/convert`, `GET /context/diagram/convert/{jobId}` | Convert diagram into linked SVG |

### 2.3 Annotations — the link layer
Annotations represent "this region of file X corresponds to asset Y" or "this
pixel range is sensor Z." Used as the persisted output of diagram parsing and
vision extraction.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /annotations`, `/annotations/byids`, `/annotations/list` | Persist symbol→asset links from P&ID parsing |
| `POST /annotations/suggest` | Suggest links for a region |
| `/annotations/update`, `/annotations/delete`, `/{annotationId}` | Maintain |

### 2.4 Vision — image-based extraction
Useful for nameplate OCR, gauge reading from photos, leak/heat anomaly
flagging on thermal images of cylinders.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /context/vision/extract`, `GET /context/vision/extract/{jobId}` | OCR / object detection |
| `POST /context/vision/segment` | Region segmentation |

### 2.5 Document parsing — extract structure from manuals/reports
Parse OEM service manuals, API 618 references, prior reliability reports into
structured passages — fuel for the AI ask-a-document flow below.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /context/documentparser/jobs`, `/jobs/start`, `/jobs/byids`, `/jobs/write`, `GET /context/documentparser/{jobId}` | Async parse jobs |

---

## 3. Files & documents (the unstructured side)

Underpins both contextualization and FR-09 reporting (export PDF reports).

| Endpoint | Use for D1 |
| --- | --- |
| `POST /files`, `/files/byids`, `/files/list`, `/files/search`, `/files/aggregate` | Manage P&ID PDFs, manuals, reports |
| `POST /files/uploadlink`, `/initmultipartupload`, `/multiuploadlink`, `/completemultipartupload` | Upload large drawings |
| `POST /files/downloadlink`, `GET /files/icon` | Render in the UI |
| `POST /files/update`, `/files/delete`, `GET /files/{id}` | Versioning |
| `POST /documents/list`, `/documents/search`, `/documents/aggregate` | Full-text over docs |
| `POST /documents/passages/search` | Semantic passage search → AI grounding |
| `POST /documents/content` | Pull parsed text body |
| `GET /documents/{documentId}/preview/pdf`, `/preview/image/pages/{pageNumber}` | In-app PDF/page preview |

---

## 4. Data modeling (FDM) — the graph layer above the classics

Cognite's Fusion Data Modeling (`/models/*`) is the recommended way to define a
typed, schema'd "Compressor" / "Station" / "Valve" model with explicit
properties and relationships, on top of (or instead of) the classic asset
hierarchy. Heavier to set up, but the right home for a richly-typed twin.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /models/spaces`, `/spaces/byids`, `/spaces/delete` | Namespace per project (e.g. `midstream_guardian`) |
| `POST /models/datamodels`, `/datamodels/byids`, `/datamodels/delete` | The model schema itself |
| `POST /models/views`, `/models/containers`, `/views/byids`, `/containers/byids` | Typed views (Compressor, Stage, Valve…) and storage containers |
| `POST /models/containers/indexes/...`, `/constraints/...`, `/properties/retry` | Schema evolution |
| `POST /models/instances`, `/instances/byids`, `/instances/list`, `/instances/search`, `/instances/aggregate` | CRUD on typed instances |
| `POST /models/instances/query`, `/instances/sync` | Graph queries + change-feed sync |
| `GET /models/statistics`, `/statistics/spaces`, `/statistics/spaces/byids` | Capacity reporting |

---

## 5. Streaming & ingestion

Replaces the demo-data path in `data/demoData.ts` once real ingestion is
wired (out of scope for SRD Phase 1 but the bridge is here).

| Endpoint | Use for D1 |
| --- | --- |
| `POST /streams`, `/streams/{streamId}`, `/streams/{streamId}/records/...` | Append-only event/sample streams (sync, upsert, filter, aggregate, delete) |
| `POST /raw/dbs`, `/raw/dbs/{dbName}/tables`, `/.../rows`, `/.../cursors` | RAW staging for landing CSV/JSON sensor dumps |
| `POST /extpipes`, `/extpipes/runs`, `/extpipes/config`, `/extpipes/config/revisions` | Extraction-pipeline registration & runs |
| `POST /integrations`, `/integrations/checkin`, `/integrations/sync`, `/integrations/errors`, `/integrations/history`, `/integrations/extpipes/runs` | Newer integration framework |
| `POST /hostedextractors/sources`, `/hostedextractors/preview`, `/hostedextractors/mappings/...` | Hosted (no-VM) extractors — e.g. MQTT from a station SCADA |
| `GET /extractors`, `/extractors/releases`, `/extractors/sources`, `/extractors/solutions`, `/extractors/schemas/{extractor}/{version}` | Extractor catalog |
| `POST /transformations`, `/transformations/run`, `/transformations/jobs`, `/transformations/schedules`, `/transformations/query/run`, `/transformations/schema/{schemaType}` | SQL-style data prep into asset/timeseries shape |

---

## 6. Compute, simulation & orchestration

Where the SRD's analytics (FR-05) and prescriptive engine (FR-06) could move
server-side later.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /functions`, `/functions/{functionId}/call`, `/functions/{functionId}/calls/list`, `/functions/schedules`, `/functions/limits` | Hosted Python — could host the HiGHS optimizer remotely |
| `GET /function-apps`, `/function-apps/{functionExternalId}/calls`, `/function-apps/{functionExternalId}/mcp` | Newer function-apps + MCP tool surface |
| `POST /workflows`, `/workflows/versions`, `/workflows/{workflowExternalId}/versions/{version}/run`, `/workflows/executions/...`, `/workflows/triggers` | Orchestrate parse → match → analyze → recommend |
| `POST /simulators`, `/simulators/models`, `/simulators/models/revisions`, `/simulators/routines`, `/simulators/run`, `/simulators/runs/poll`, `/simulators/integrations` | Couple to a real compressor simulator (vendor: Aspen, etc.) for "what-if" maintenance scenarios (FR-06) |
| `POST /processes/signals/sinks`, `/signals/subscriptions`, `/api/v1/processes/signals` | Push-style signal routing |

---

## 7. AI surfaces (grounded on the contextualized graph)

This is where contextualization pays off — the AI endpoints can query across
assets, time series, and documents because they're linked.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /ai/chat/completions` | Chat against the graph for FR-07 voice/alert summaries |
| `POST /ai/embeddings` | Embed manual passages / fault libraries |
| `POST /ai/agents`, `/ai/agents/chat`, `/ai/agents/conversations` | Persistent reliability-engineer agent |
| `POST /ai/tools/documents/ask`, `/ai/tools/documents/summarize` | "What does API 618 say about valve life?" against ingested manuals |
| `POST /ai/tools/query/generate`, `/ai/tools/query/execute` | Natural-language → CDF query for diagnostics |
| `POST /ai/evals`, `/ai/evals/runs`, `/ai/evals/metrics/correctness` | Ground-truth scoring for the decision engine |
| `GET /ai/services/availability`, `POST /ai/usage/metrics/aggregate` | Capacity / cost monitoring |

---

## 8. Rules & prescriptive logic

Maps to FR-06 (Prescriptive Decision Engine) — codified rules ("if rod drop
trend > X mm/day, schedule inspection within 14 days") versioned outside code.

| Endpoint | Use for D1 |
| --- | --- |
| `POST /rulesets`, `GET /rulesets/{externalId}`, `POST /rulesets/{externalId}/versions`, `/rulesetversions/byids` | Versioned rule sets |
| `POST /rulesets/byids`, `/rulesets/{externalId}/versions/delete`, `/{externalId}/versions/{version}` | Manage rule revisions |

---

## 9. Identity, sessions, governance (lower priority for D1 v1)

Needed only when the SRD's "out of scope" auth is added.

| Endpoint | Use for D1 |
| --- | --- |
| `GET /api/v1/principals/me`, `/principals/me`, `/profiles/me`, `/profiles`, `/profiles/byids`, `/profiles/search` | Whoami / user profile |
| `POST /sessions`, `/sessions/token`, `/sessions/byids`, `/sessions/batchrefresh`, `/sessions/revoke`, `/sessions/detach`, `POST /token/inspect` | OAuth-style sessions |
| `GET /api/v1/orgs/{org}`, `/orgs/{org}/projects`, `/orgs/{org}/principals`, `/orgs/{org}/principals/byids`, `/principals/{principal}/sessions`, `/principals/{principal}/sessions/revoke`, `POST /api/v0/orgs/{org}/projects` | Org / project / principal admin |
| `GET /projects`, `/projects/{project}` | Project lookup |
| `POST /securitycategories`, `/securitycategories/delete` | Per-row ACLs |

---

## 10. Probably not relevant for D1 (parked, but in spec)

- **Geospatial** (`/geospatial/compute`, `/geospatial/crs`, `/geospatial/featuretypes`, …) — only useful if station GPS / pipeline GIS is in scope.
- **Seismic** (`/seismic/batchdownload`, `/seismic/seismics/segy/{seismicId}`) — upstream/exploration, not midstream compression.
- **Postgres gateway** (`/postgresgateway`, `/postgresgateway/tables/{username}`, …) — read-side BI integration.
- **SAP writeback** (`/writeback/sap/endpoints`, `/writeback/sap/instances`, `/writeback/sap/mappings`, `/writeback/sap/requests`) — would matter if recommendations need to create real SAP work orders; out of scope Phase 1.
- **Report deletion** (`/reportdeletion`, `/reportdeletion/pending`, `/reportdeletion/reset`) — GDPR-style deletion reporting.

---

## Suggested D1 → CDF mapping cheat sheet

| D1 SRD concept | CDF resource |
| --- | --- |
| Station | Asset (root per station) |
| Compressor (recip / centrifugal) | Asset (child of station) + Label |
| Cylinder, Rod, Valve, Bearing, Impeller | Asset (children of compressor) |
| Vibration RMS / temp / pressure / RPM channel | Time Series (with `assetId` + `unitExternalId`) |
| FFT spectrum / PV indicator card | Sequence (rows = frequency bins / crank angle) |
| Polytropic efficiency, ΔP | Synthetic time series |
| Alert ("rod drop critical") | Event (severity in metadata, label `severity:critical`) |
| Maintenance log entry | Event (subtype `maintenance`) |
| Acknowledged-by, work-order link | Relationship + Event metadata |
| OEM manual, station P&ID | File + parsed Document |
| P&ID symbol → asset link | Annotation + diagram-parsing entity |
| "Schedule valve replacement in 14d" | Ruleset version → Function call → Event (planned) |
| Whole-station digital twin schema | Data Model (FDM) space + view |
| Demo dataset reset | Dataset + RAW table |
