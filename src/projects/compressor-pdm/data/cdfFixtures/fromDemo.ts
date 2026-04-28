import type {
  Alert,
  Compressor,
  MaintenanceTask,
  SensorKind,
  Station,
} from '../../types';
import { FAILURE_MODES } from '../failureModes';
import { mapSensorUnitToCdf } from './units';
import type {
  CdfAnnotation,
  CdfAsset,
  CdfDataset,
  CdfDatapointsResponse,
  CdfDiagramAnnotation,
  CdfDiagramParseJob,
  CdfDocumentParseJob,
  CdfEntityMatch,
  CdfEntityMatchingModel,
  CdfEpochMs,
  CdfEvent,
  CdfFile,
  CdfFunction,
  CdfLabel,
  CdfRelationship,
  CdfRuleset,
  CdfRulesetVersion,
  CdfSequence,
  CdfSequenceRow,
  CdfTimeSeries,
  CdfVisionJob,
} from './types';

// FNV-1a 32-bit hash → stable positive int from any externalId. Used so demo
// data deterministically gets the same CDF numeric id across runs.
export function stableId(externalId: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < externalId.length; i++) {
    h ^= externalId.charCodeAt(i);
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h % 0x7fffffff;
}

const COMPONENT_NAMES_RECIP = ['cylinders', 'rod', 'crosshead', 'valves'] as const;
const COMPONENT_NAMES_CENT = ['bearings', 'impeller', 'seal'] as const;

function stationExternalId(stationId: string): string {
  return `mg:station:${stationId}`;
}
function compressorExternalId(compressorId: string): string {
  return `mg:compressor:${compressorId}`;
}
function componentExternalId(compressorId: string, componentName: string): string {
  return `mg:component:${compressorId}:${componentName}`;
}
function timeseriesExternalId(compressorId: string, kind: SensorKind): string {
  return `mg:ts:${compressorId}:${kind}`;
}
function sequenceExternalId(compressorId: string, kind: SensorKind): string {
  return `mg:seq:${compressorId}:${kind}:fft`;
}
function alertEventExternalId(alertId: string): string {
  return `mg:event:alert:${alertId}`;
}
function maintenanceEventExternalId(taskId: string): string {
  return `mg:event:maint:${taskId}`;
}
function pidFileExternalId(stationId: string): string {
  return `mg:file:pid:${stationId}`;
}
function manualFileExternalId(compressorId: string): string {
  return `mg:file:manual:${compressorId}`;
}
function datasetExternalId(stationId: string): string {
  return `mg:dataset:${stationId}`;
}

// epoch-ms helpers — fixture commits/updates fan out from "now" so the data
// looks current when imported.
const NOW: CdfEpochMs = Date.now();
const ONE_DAY = 24 * 60 * 60 * 1000;

function pickComponentForSensor(kind: SensorKind, compressor: Compressor): string {
  if (compressor.kind === 'reciprocating') {
    if (kind === 'rod_drop' || kind === 'rod_runout') return 'rod';
    if (kind === 'rod_packing_temp') return 'rod';
    if (kind === 'crosshead_vibration') return 'crosshead';
    if (kind === 'valve_dp') return 'valves';
    if (kind === 'cylinder_temp') return 'cylinders';
    return 'cylinders';
  }
  if (kind === 'bearing_temp' || kind === 'axial_vibration') return 'bearings';
  if (kind === 'seal_dp') return 'seal';
  return 'impeller';
}

export function datasetsFromDemo(stations: Station[]): CdfDataset[] {
  return stations.map((s) => {
    const externalId = datasetExternalId(s.id);
    return {
      id: stableId(externalId),
      externalId,
      name: `${s.name} dataset`,
      description: `Operational data scope for ${s.name} (${s.basin}).`,
      metadata: {
        region: s.region,
        basin: s.basin,
        service: s.service,
        throughputMmcfd: String(s.throughputMmcfd),
      },
      writeProtected: false,
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - ONE_DAY,
    };
  });
}

export function assetsFromDemo(stations: Station[], compressors: Compressor[]): CdfAsset[] {
  const assets: CdfAsset[] = [];

  for (const s of stations) {
    const externalId = stationExternalId(s.id);
    const id = stableId(externalId);
    const datasetId = stableId(datasetExternalId(s.id));
    assets.push({
      id,
      externalId,
      name: s.name,
      description: `${s.service} station, ${s.basin}`,
      rootId: id,
      source: 'midstream-guardian',
      labels: [{ externalId: `service:${s.service}` }],
      metadata: {
        region: s.region,
        basin: s.basin,
        throughputMmcfd: String(s.throughputMmcfd),
      },
      dataSetId: datasetId,
      createdTime: NOW - 365 * ONE_DAY,
      lastUpdatedTime: NOW - 7 * ONE_DAY,
    });
  }

  for (const c of compressors) {
    const externalId = compressorExternalId(c.id);
    const id = stableId(externalId);
    const stationXid = stationExternalId(c.stationId);
    const stationId = stableId(stationXid);
    const datasetId = stableId(datasetExternalId(c.stationId));
    assets.push({
      id,
      externalId,
      name: `${c.tag} — ${c.name}`,
      description: `${c.manufacturer} ${c.frame} ${c.kind} compressor, ${c.ratedPowerKw} kW.`,
      parentId: stationId,
      parentExternalId: stationXid,
      rootId: stationId,
      source: 'midstream-guardian',
      labels: [
        { externalId: `compressor:${c.kind}` },
        { externalId: `service:${c.service}` },
      ],
      metadata: {
        tag: c.tag,
        manufacturer: c.manufacturer,
        frame: c.frame,
        driver: c.driver,
        ratedPowerKw: String(c.ratedPowerKw),
        ratedFlowMmcfd: String(c.ratedFlowMmcfd),
        installedYear: String(c.installedYear),
      },
      dataSetId: datasetId,
      createdTime: NOW - 365 * ONE_DAY,
      lastUpdatedTime: NOW - 3 * ONE_DAY,
    });

    const componentNames =
      c.kind === 'reciprocating' ? COMPONENT_NAMES_RECIP : COMPONENT_NAMES_CENT;
    for (const componentName of componentNames) {
      const compXid = componentExternalId(c.id, componentName);
      assets.push({
        id: stableId(compXid),
        externalId: compXid,
        name: `${c.tag} ${componentName}`,
        description: `${componentName} sub-assembly of ${c.tag}.`,
        parentId: id,
        parentExternalId: externalId,
        rootId: stationId,
        source: 'midstream-guardian',
        labels: [{ externalId: `component:${componentName}` }],
        metadata: { component: componentName, parentTag: c.tag },
        dataSetId: datasetId,
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 14 * ONE_DAY,
      });
    }
  }

  return assets;
}

export function timeSeriesFromDemo(compressors: Compressor[]): CdfTimeSeries[] {
  const out: CdfTimeSeries[] = [];
  for (const c of compressors) {
    const compressorXid = compressorExternalId(c.id);
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor) continue;
      const kind = k as SensorKind;
      const componentName = pickComponentForSensor(kind, c);
      const componentXid = componentExternalId(c.id, componentName);
      const externalId = timeseriesExternalId(c.id, kind);
      const datasetId = stableId(datasetExternalId(c.stationId));
      out.push({
        id: stableId(externalId),
        externalId,
        name: `${c.tag} ${sensor.spec.label}`,
        isString: false,
        isStep: false,
        unit: sensor.spec.unit,
        unitExternalId: mapSensorUnitToCdf(sensor.spec.unit),
        assetId: stableId(componentXid),
        dataSetId: datasetId,
        description: `${sensor.spec.label} on ${c.tag}. Threshold source: ${sensor.spec.thresholdSource}.`,
        metadata: {
          compressorId: c.id,
          compressorTag: c.tag,
          sensorKind: kind,
          group: sensor.spec.group,
          warn: String(sensor.spec.warn),
          crit: String(sensor.spec.crit),
          higherIsWorse: String(sensor.spec.higherIsWorse),
          parentCompressor: compressorXid,
        },
        securityCategories: [],
        createdTime: NOW - 365 * ONE_DAY,
        lastUpdatedTime: NOW - 60 * 1000,
      });
    }
  }
  return out;
}

export interface DatapointsOptions {
  // Cap the per-series datapoint count; CDF chunks at 100k. Demo only has ~336.
  maxPerSeries?: number;
}

export function datapointsFromDemo(
  compressors: Compressor[],
  opts: DatapointsOptions = {},
): CdfDatapointsResponse[] {
  const cap = opts.maxPerSeries ?? Infinity;
  const out: CdfDatapointsResponse[] = [];
  for (const c of compressors) {
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor) continue;
      const kind = k as SensorKind;
      const externalId = timeseriesExternalId(c.id, kind);
      const datapoints = sensor.history
        .slice(-cap)
        .map((r) => ({ timestamp: r.t, value: r.value }));
      out.push({
        id: stableId(externalId),
        externalId,
        isString: false,
        isStep: false,
        unit: sensor.spec.unit,
        unitExternalId: mapSensorUnitToCdf(sensor.spec.unit),
        datapoints,
      });
    }
  }
  return out;
}

export interface SequencesBundle {
  sequences: CdfSequence[];
  rows: Record<string, CdfSequenceRow[]>;
}

export function sequencesFromDemo(compressors: Compressor[]): SequencesBundle {
  const sequences: CdfSequence[] = [];
  const rows: Record<string, CdfSequenceRow[]> = {};
  for (const c of compressors) {
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor || !sensor.spectrum) continue;
      const kind = k as SensorKind;
      const externalId = sequenceExternalId(c.id, kind);
      const compXid = compressorExternalId(c.id);
      const datasetId = stableId(datasetExternalId(c.stationId));
      sequences.push({
        id: stableId(externalId),
        externalId,
        name: `${c.tag} ${sensor.spec.label} FFT`,
        description: `FFT spectrum derived from ${sensor.spec.label} channel on ${c.tag}.`,
        assetId: stableId(compXid),
        dataSetId: datasetId,
        metadata: {
          sensorKind: kind,
          runningHz: String(sensor.spectrum.runningHz ?? 0),
          binCount: String(sensor.spectrum.freqs.length),
        },
        columns: [
          {
            externalId: 'frequency_hz',
            name: 'Frequency',
            valueType: 'DOUBLE',
            metadata: { unit: 'Hz' },
            createdTime: NOW - 90 * ONE_DAY,
            lastUpdatedTime: NOW - 90 * ONE_DAY,
          },
          {
            externalId: 'magnitude',
            name: 'Magnitude',
            valueType: 'DOUBLE',
            metadata: { unit: sensor.spec.unit },
            createdTime: NOW - 90 * ONE_DAY,
            lastUpdatedTime: NOW - 90 * ONE_DAY,
          },
          {
            externalId: 'phase_deg',
            name: 'Phase',
            valueType: 'DOUBLE',
            metadata: { unit: 'deg' },
            createdTime: NOW - 90 * ONE_DAY,
            lastUpdatedTime: NOW - 90 * ONE_DAY,
          },
        ],
        createdTime: NOW - 90 * ONE_DAY,
        lastUpdatedTime: NOW - ONE_DAY,
      });
      const seqRows: CdfSequenceRow[] = sensor.spectrum.freqs.map((f, i) => ({
        rowNumber: i,
        // phase isn't carried in the demo spectrum — fixture fills with NaN to
        // mark it absent rather than fabricating a value.
        values: [f, sensor.spectrum!.mags[i] ?? 0, Number.NaN],
      }));
      rows[externalId] = seqRows;
    }
  }
  return { sequences, rows };
}

export function eventsFromDemo(
  alerts: Alert[],
  maintenance: MaintenanceTask[],
  compressors: Compressor[],
): CdfEvent[] {
  const out: CdfEvent[] = [];
  const compressorIndex = new Map(compressors.map((c) => [c.id, c]));

  for (const a of alerts) {
    const c = compressorIndex.get(a.compressorId);
    const compXid = compressorExternalId(a.compressorId);
    const externalId = alertEventExternalId(a.id);
    const datasetId = c ? stableId(datasetExternalId(c.stationId)) : undefined;
    out.push({
      id: stableId(externalId),
      externalId,
      dataSetId: datasetId,
      startTime: a.t,
      type: 'alert',
      subtype: a.severity,
      description: `${a.title} — ${a.detail}`,
      metadata: {
        compressorId: a.compressorId,
        sensor: a.sensor ?? '',
        failureMode: a.failureMode ?? '',
        severity: a.severity,
        acknowledged: String(a.acknowledged),
        title: a.title,
      },
      assetIds: [stableId(compXid)],
      source: 'midstream-guardian:rule-engine',
      createdTime: a.t,
      lastUpdatedTime: a.t + 60 * 1000,
    });
  }

  for (const m of maintenance) {
    const c = compressorIndex.get(m.compressorId);
    const compXid = compressorExternalId(m.compressorId);
    const externalId = maintenanceEventExternalId(m.id);
    const datasetId = c ? stableId(datasetExternalId(c.stationId)) : undefined;
    const start = NOW + m.recommendedInDays * ONE_DAY;
    const end = start + m.estimatedHours * 60 * 60 * 1000;
    out.push({
      id: stableId(externalId),
      externalId,
      dataSetId: datasetId,
      startTime: start,
      endTime: end,
      type: 'maintenance',
      subtype: m.category,
      description: `${m.action} — ${m.rationale}`,
      metadata: {
        compressorId: m.compressorId,
        failureMode: m.failureMode ?? '',
        category: m.category,
        estimatedHours: String(m.estimatedHours),
        estimatedCostUsd: String(m.estimatedCostUsd),
        crew: String(m.crew),
        partsRequired: m.partsRequired.join('|'),
        recommendedInDays: String(m.recommendedInDays),
        failureWindowDays: String(m.failureWindowDays),
      },
      assetIds: [stableId(compXid)],
      source: 'midstream-guardian:decision-engine',
      createdTime: NOW - 1 * ONE_DAY,
      lastUpdatedTime: NOW - 1 * ONE_DAY,
    });
  }

  return out;
}

export function filesFromDemo(stations: Station[], compressors: Compressor[]): CdfFile[] {
  const out: CdfFile[] = [];
  const manualByFrame = new Map<string, string>();

  for (const s of stations) {
    const stationXid = stationExternalId(s.id);
    const externalId = pidFileExternalId(s.id);
    const datasetId = stableId(datasetExternalId(s.id));
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    out.push({
      id: stableId(externalId),
      externalId,
      name: `${s.id}-PID-rev3.pdf`,
      source: 'midstream-guardian:engineering',
      mimeType: 'application/pdf',
      metadata: {
        documentType: 'P&ID',
        revision: '3',
        station: s.name,
      },
      assetIds: [
        stableId(stationXid),
        ...stationCompressors.map((c) => stableId(compressorExternalId(c.id))),
      ],
      dataSetId: datasetId,
      sourceCreatedTime: NOW - 220 * ONE_DAY,
      sourceModifiedTime: NOW - 30 * ONE_DAY,
      uploaded: true,
      uploadedTime: NOW - 30 * ONE_DAY,
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - 30 * ONE_DAY,
      labels: [{ externalId: 'document:pid' }],
    });
  }

  for (const c of compressors) {
    const key = `${c.manufacturer}:${c.frame}`;
    if (manualByFrame.has(key)) continue;
    const externalId = manualFileExternalId(`${c.manufacturer}-${c.frame}`.replace(/\s+/g, '-'));
    manualByFrame.set(key, externalId);
    const datasetId = stableId(datasetExternalId(c.stationId));
    const safeName = `${c.manufacturer}-${c.frame}-Service-Manual.pdf`.replace(/\s+/g, '-');
    out.push({
      id: stableId(externalId),
      externalId,
      name: safeName,
      source: 'midstream-guardian:oem-library',
      mimeType: 'application/pdf',
      metadata: {
        documentType: 'service-manual',
        manufacturer: c.manufacturer,
        frame: c.frame,
      },
      assetIds: [stableId(compressorExternalId(c.id))],
      dataSetId: datasetId,
      sourceCreatedTime: NOW - 700 * ONE_DAY,
      sourceModifiedTime: NOW - 200 * ONE_DAY,
      uploaded: true,
      uploadedTime: NOW - 60 * ONE_DAY,
      createdTime: NOW - 60 * ONE_DAY,
      lastUpdatedTime: NOW - 60 * ONE_DAY,
      labels: [{ externalId: 'document:manual' }],
    });
  }

  return out;
}

export function relationshipsFromDemo(
  alerts: Alert[],
  maintenance: MaintenanceTask[],
  stations: Station[],
  compressors: Compressor[],
): CdfRelationship[] {
  const out: CdfRelationship[] = [];

  // Alert → recommended maintenance task. Match by failureMode + compressor.
  for (const a of alerts) {
    const m = maintenance.find(
      (t) => t.compressorId === a.compressorId && t.failureMode === a.failureMode,
    );
    if (!m) continue;
    const sourceXid = alertEventExternalId(a.id);
    const targetXid = maintenanceEventExternalId(m.id);
    out.push({
      externalId: `mg:rel:alert-maint:${a.id}->${m.id}`,
      sourceExternalId: sourceXid,
      sourceType: 'event',
      targetExternalId: targetXid,
      targetType: 'event',
      startTime: a.t,
      confidence: 0.97,
      labels: [{ externalId: 'relation:alert-prescribes-task' }],
      createdTime: NOW - ONE_DAY,
      lastUpdatedTime: NOW - ONE_DAY,
    });
  }

  // Time series → component asset. One per sensor.
  for (const c of compressors) {
    for (const [k, sensor] of Object.entries(c.sensors)) {
      if (!sensor) continue;
      const kind = k as SensorKind;
      const tsXid = timeseriesExternalId(c.id, kind);
      const componentName = pickComponentForSensor(kind, c);
      const componentXid = componentExternalId(c.id, componentName);
      out.push({
        externalId: `mg:rel:ts-component:${c.id}:${kind}`,
        sourceExternalId: tsXid,
        sourceType: 'timeSeries',
        targetExternalId: componentXid,
        targetType: 'asset',
        confidence: 0.92,
        labels: [{ externalId: 'relation:senses' }],
        createdTime: NOW - 90 * ONE_DAY,
        lastUpdatedTime: NOW - 90 * ONE_DAY,
      });
    }
  }

  // P&ID file → station asset.
  for (const s of stations) {
    out.push({
      externalId: `mg:rel:pid-station:${s.id}`,
      sourceExternalId: pidFileExternalId(s.id),
      sourceType: 'file',
      targetExternalId: stationExternalId(s.id),
      targetType: 'asset',
      confidence: 1.0,
      labels: [{ externalId: 'relation:documents' }],
      createdTime: NOW - 30 * ONE_DAY,
      lastUpdatedTime: NOW - 30 * ONE_DAY,
    });
  }

  return out;
}

export function labelsFromDemo(): CdfLabel[] {
  const out: CdfLabel[] = [];
  const severities: Array<'critical' | 'warn' | 'info'> = ['critical', 'warn', 'info'];
  for (const s of severities) {
    out.push({
      externalId: `severity:${s}`,
      name: `Severity: ${s}`,
      description: `Alert severity ${s}.`,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  for (const fm of Object.values(FAILURE_MODES)) {
    out.push({
      externalId: `failureMode:${fm.id}`,
      name: fm.name,
      description: fm.alertText,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  for (const k of ['reciprocating', 'centrifugal'] as const) {
    out.push({
      externalId: `compressor:${k}`,
      name: `${k} compressor`,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  const services = [
    'gathering',
    'booster',
    'residue-export',
    'pipeline-transmission',
    'processing-feed',
  ];
  for (const s of services) {
    out.push({
      externalId: `service:${s}`,
      name: `Service: ${s}`,
      createdTime: NOW - 200 * ONE_DAY,
    });
  }
  out.push(
    {
      externalId: 'document:pid',
      name: 'P&ID',
      description: 'Piping & instrumentation diagram.',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'document:manual',
      name: 'Service manual',
      description: 'OEM service / overhaul manual.',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'relation:alert-prescribes-task',
      name: 'Alert prescribes task',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'relation:senses',
      name: 'Senses',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'relation:documents',
      name: 'Documents',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:cylinders',
      name: 'Cylinders',
      createdTime: NOW - 200 * ONE_DAY,
    },
    { externalId: 'component:rod', name: 'Rod', createdTime: NOW - 200 * ONE_DAY },
    {
      externalId: 'component:crosshead',
      name: 'Crosshead',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:valves',
      name: 'Valves',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:bearings',
      name: 'Bearings',
      createdTime: NOW - 200 * ONE_DAY,
    },
    {
      externalId: 'component:impeller',
      name: 'Impeller',
      createdTime: NOW - 200 * ONE_DAY,
    },
    { externalId: 'component:seal', name: 'Seal', createdTime: NOW - 200 * ONE_DAY },
  );
  return out;
}

export function annotationsFromDemo(stations: Station[], compressors: Compressor[]): CdfAnnotation[] {
  const out: CdfAnnotation[] = [];
  let i = 0;
  for (const s of stations) {
    const fileId = stableId(pidFileExternalId(s.id));
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    for (const c of stationCompressors.slice(0, 3)) {
      const compXid = compressorExternalId(c.id);
      const xMin = 120 + (i % 4) * 180;
      const yMin = 200 + Math.floor(i / 4) * 140;
      out.push({
        id: stableId(`mg:annot:${s.id}:${c.id}`),
        status: 'approved',
        annotationType: 'diagrams.AssetLink',
        annotatedResourceType: 'file',
        annotatedResourceId: fileId,
        source: 'midstream-guardian:diagram-parser',
        data: {
          assetRef: { externalId: compXid },
          text: c.tag,
          textRegion: {
            xMin,
            yMin,
            xMax: xMin + 96,
            yMax: yMin + 28,
          },
          pageNumber: 1,
        },
        creatingApp: 'midstream-guardian',
        creatingAppVersion: '0.1.0',
        creatingUser: 'pdm@midstream-guardian',
        createdTime: NOW - 30 * ONE_DAY,
        lastUpdatedTime: NOW - 30 * ONE_DAY,
      });
      i += 1;
    }
  }
  return out;
}

export interface EntityMatchingBundle {
  model: CdfEntityMatchingModel;
  predictions: CdfEntityMatch[];
}

export function entityMatchingFromDemo(compressors: Compressor[]): EntityMatchingBundle {
  const externalId = 'mg:em:tag-to-asset:v1';
  const model: CdfEntityMatchingModel = {
    id: stableId(externalId),
    externalId,
    name: 'Tag → Asset matcher',
    status: 'Completed',
    featureType: 'bigram-extra-tokenizers',
    classifier: 'randomforest',
    isSupervised: true,
    createdTime: NOW - 14 * ONE_DAY,
  };

  const predictions: CdfEntityMatch[] = [];
  for (const c of compressors.slice(0, 4)) {
    const tagBase = c.tag.replace(/-/g, '_');
    if (c.kind === 'reciprocating') {
      predictions.push({
        source: { name: `${tagBase}_VIB_X`, sourceSystem: 'historian' },
        target: {
          externalId: timeseriesExternalId(c.id, 'vibration_rms'),
          name: `${c.tag} Vibration (overall)`,
        },
        score: 0.96,
      });
      if (c.sensors.rod_drop) {
        predictions.push({
          source: { name: `${tagBase}_RDP`, sourceSystem: 'historian' },
          target: {
            externalId: timeseriesExternalId(c.id, 'rod_drop'),
            name: `${c.tag} Rod drop`,
          },
          score: 0.94,
        });
      }
    } else {
      predictions.push({
        source: { name: `${tagBase}_BRG_T`, sourceSystem: 'historian' },
        target: {
          externalId: timeseriesExternalId(c.id, 'bearing_temp'),
          name: `${c.tag} Bearing temp`,
        },
        score: 0.93,
      });
      if (c.sensors.surge_margin) {
        predictions.push({
          source: { name: `${tagBase}_SURGE_MARG`, sourceSystem: 'historian' },
          target: {
            externalId: timeseriesExternalId(c.id, 'surge_margin'),
            name: `${c.tag} Surge margin`,
          },
          score: 0.89,
        });
      }
    }
  }

  return { model, predictions };
}

export function diagramParseJobsFromDemo(
  stations: Station[],
  compressors: Compressor[],
): CdfDiagramParseJob[] {
  const out: CdfDiagramParseJob[] = [];
  for (const s of stations) {
    const fileId = stableId(pidFileExternalId(s.id));
    const stationCompressors = compressors.filter((c) => c.stationId === s.id);
    const annotations: CdfDiagramAnnotation[] = stationCompressors.map((c, i) => {
      const xMin = 120 + (i % 4) * 180;
      const yMin = 200 + Math.floor(i / 4) * 140;
      return {
        text: c.tag,
        confidence: 0.9 + (i % 10) * 0.005,
        boundingBox: { xMin, yMin, xMax: xMin + 96, yMax: yMin + 28 },
        region: {
          page: 1,
          shape: 'rectangle',
          vertices: [
            { x: xMin, y: yMin },
            { x: xMin + 96, y: yMin },
            { x: xMin + 96, y: yMin + 28 },
            { x: xMin, y: yMin + 28 },
          ],
        },
        entities: [{ externalId: compressorExternalId(c.id), resourceType: 'asset' }],
      };
    });
    out.push({
      jobId: stableId(`mg:dp-job:${s.id}`),
      status: 'Completed',
      items: [
        {
          fileId,
          fileExternalId: pidFileExternalId(s.id),
          annotations,
        },
      ],
      createdTime: NOW - 30 * ONE_DAY,
      statusTime: NOW - 30 * ONE_DAY + 5 * 60 * 1000,
    });
  }
  return out;
}

export function documentParseJobsFromDemo(compressors: Compressor[]): CdfDocumentParseJob[] {
  const ariel = compressors.find((c) => c.manufacturer === 'Ariel');
  if (!ariel) return [];
  const externalId = manualFileExternalId(`Ariel-${ariel.frame}`.replace(/\s+/g, '-'));
  return [
    {
      jobId: stableId(`mg:doc-job:${ariel.frame}`),
      status: 'Completed',
      items: [
        {
          fileId: stableId(externalId),
          fileExternalId: externalId,
          pageCount: 412,
          passages: [
            {
              page: 14,
              section: '3.4 Rider Band Inspection',
              text:
                'Rider bands shall be inspected when rod drop exceeds 30 mils. Replace if drop exceeds 45 mils or visible scoring is observed on the cylinder bore.',
            },
            {
              page: 47,
              section: '5.2 Valve Service',
              text:
                'Suction and discharge valves should be replaced when valve ΔP exceeds the load-step baseline by 5 psi sustained over 24 hours.',
            },
            {
              page: 88,
              section: '7.1 Packing Replacement',
              text:
                'Low-emission packing kits reduce rod-packing leakage. Install when packing-case temperature exceeds 200 °F or after 8000 hours of service.',
            },
          ],
        },
      ],
      createdTime: NOW - 60 * ONE_DAY,
    },
  ];
}

export function visionJobsFromDemo(compressors: Compressor[]): CdfVisionJob[] {
  const c = compressors[0];
  if (!c) return [];
  const fileExternalId = `mg:file:nameplate:${c.id}`;
  return [
    {
      jobId: stableId(`mg:vision-job:${c.id}`),
      status: 'Completed',
      items: [
        {
          fileId: stableId(fileExternalId),
          fileExternalId,
          annotations: [
            {
              type: 'ocr',
              text: c.manufacturer,
              confidence: 0.99,
              boundingBox: { xMin: 40, yMin: 30, xMax: 220, yMax: 70 },
            },
            {
              type: 'ocr',
              text: `Frame ${c.frame}`,
              confidence: 0.97,
              boundingBox: { xMin: 40, yMin: 80, xMax: 260, yMax: 120 },
            },
            {
              type: 'ocr',
              text: `${c.ratedPowerKw} kW`,
              confidence: 0.95,
              boundingBox: { xMin: 40, yMin: 130, xMax: 200, yMax: 170 },
            },
            {
              type: 'asset_link',
              confidence: 0.91,
              boundingBox: { xMin: 40, yMin: 30, xMax: 260, yMax: 170 },
            },
          ],
        },
      ],
      createdTime: NOW - 14 * ONE_DAY,
    },
  ];
}

export function functionsFromDemo(): CdfFunction[] {
  const list: Array<Pick<CdfFunction, 'externalId' | 'name' | 'description'>> = [
    {
      externalId: 'mg-fft-bandpass',
      name: 'mg-fft-bandpass',
      description: 'Compute 1×/2×/3× band amplitudes from a vibration FFT sequence.',
    },
    {
      externalId: 'mg-rul-estimator',
      name: 'mg-rul-estimator',
      description: 'Estimate days-to-critical for each monitored channel.',
    },
    {
      externalId: 'mg-schedule-optimizer',
      name: 'mg-schedule-optimizer',
      description: 'Solve the maintenance window MILP across the fleet.',
    },
  ];
  return list.map((f, i) => ({
    id: stableId(f.externalId),
    externalId: f.externalId,
    name: f.name,
    description: f.description,
    fileId: stableId(`mg:file:fn:${f.externalId}`),
    runtime: 'py311',
    status: 'Ready',
    owner: 'pdm@midstream-guardian',
    createdTime: NOW - (30 + i * 5) * ONE_DAY,
  }));
}

export interface RulesetsBundle {
  rulesets: CdfRuleset[];
  versions: CdfRulesetVersion[];
}

export function rulesetsFromDemo(): RulesetsBundle {
  const externalId = 'mg-rod-drop-rule';
  const rulesets: CdfRuleset[] = [
    {
      externalId,
      name: 'Rod-drop / rider-band rule',
      description:
        'Codifies SRD §3.3.3 rod-drop logic: warn at 30 mils, schedule piston changeout within 14 days at crit (45–60 mils).',
      createdTime: NOW - 90 * ONE_DAY,
      lastUpdatedTime: NOW - 14 * ONE_DAY,
    },
  ];
  const versions: CdfRulesetVersion[] = [
    {
      externalId,
      version: 1,
      publishedBy: 'pdm@midstream-guardian',
      createdTime: NOW - 14 * ONE_DAY,
      rules: [
        {
          id: 'rod-drop-warn',
          description: 'Rod drop crosses warn threshold.',
          severity: 'warn',
          when: 'timeseries.kind == "rod_drop" AND latest.value >= spec.warn',
          then: 'emit Event{type=alert,subtype=warn,failureMode=rider-band-rod-drop}',
        },
        {
          id: 'rod-drop-crit',
          description: 'Rod drop crosses critical threshold — schedule piston changeout in <=14 days.',
          severity: 'critical',
          when: 'timeseries.kind == "rod_drop" AND latest.value >= spec.crit',
          then:
            'emit Event{type=maintenance,subtype=piston-changeout,recommendedInDays=min(daysToCritical-3,14)}',
        },
      ],
    },
  ];
  return { rulesets, versions };
}
