import type { Site, SiteTag } from '../types';

// Emerson DeltaV-style tags — Station Alpha, Compressor A (2-stage recip, ~70% coverage)
const alphaCompATagList: SiteTag[] = [
  { tagName: 'K101_S1_SUCT_PT',      description: 'Stage 1 Suction Pressure' },
  { tagName: 'K101_S1_DISCH_PT',     description: 'Stage 1 Discharge Pressure' },
  { tagName: 'K101_S1_SUCT_TE',      description: 'Stage 1 Suction Temperature' },
  { tagName: 'K101_S1_DISCH_TE',     description: 'Stage 1 Discharge Temperature' },
  { tagName: 'K101_S2_SUCT_PT',      description: 'Stage 2 Suction Pressure' },
  { tagName: 'K101_S2_DISCH_PT',     description: 'Stage 2 Discharge Pressure' },
  { tagName: 'K101_S2_SUCT_TE',      description: 'Stage 2 Suction Temperature' },
  { tagName: 'K101_S2_DISCH_TE',     description: 'Stage 2 Discharge Temperature' },
  { tagName: 'K101_RPM',             description: 'Compressor Speed' },
  { tagName: 'K101_LOAD_PCT',        description: 'Compressor Load Percentage' },
  { tagName: 'K101_POWER_KW',        description: 'Shaft Power kW' },
  { tagName: 'K101_DE_VIB_X',        description: 'Drive End Vibration X' },
  { tagName: 'K101_DE_VIB_Y',        description: 'Drive End Vibration Y' },
  { tagName: 'K101_NDE_VIB_X',       description: 'Non-Drive End Vibration X' },
  // NDE_VIB_Y intentionally absent
  { tagName: 'K101_BRG1_TE',         description: 'Bearing 1 Temperature' },
  { tagName: 'K101_BRG2_TE',         description: 'Bearing 2 Temperature' },
  // Bearings 3 and 4 absent
  { tagName: 'K101_LO_PRESS',        description: 'Lube Oil Supply Pressure' },
  { tagName: 'K101_LO_TEMP_SUPP',    description: 'Lube Oil Supply Temperature' },
  { tagName: 'K101_LO_SUMP_LVL',     description: 'Lube Oil Sump Level' },
  { tagName: 'K101_SEAL_GAS_PRESS',  description: 'Seal Gas Supply Pressure' },
  { tagName: 'K101_RUNNING_STATUS',  description: 'Compressor Running Status' },
  { tagName: 'K101_ESD',             description: 'Emergency Shutdown' },
  { tagName: 'K101_HIGH_VIB_ALARM',  description: 'High Vibration Alarm' },
  { tagName: 'K101_LOW_LO_ALARM',    description: 'Low Lube Oil Pressure Alarm' },
  { tagName: 'K101_MOT_CURR_A',      description: 'Motor Phase A Current' },
  { tagName: 'K101_MOT_CURR_B',      description: 'Motor Phase B Current' },
  { tagName: 'K101_MOT_CURR_C',      description: 'Motor Phase C Current' },
  { tagName: 'K101_MOT_POWER_KW',    description: 'Motor Active Power kW' },
  { tagName: 'K101_MOT_PF',          description: 'Motor Power Factor' },
  { tagName: 'K101_CW_SUPP_PRESS',   description: 'Cooling Water Supply Pressure' },
  { tagName: 'K101_S1_CW_OUT_TE',    description: 'Stage 1 Cooler CW Outlet Temp' },
  { tagName: 'K101_S2_CW_OUT_TE',    description: 'Stage 2 Cooler CW Outlet Temp' },
];

// Station Alpha, Compressor B (3-stage centrifugal, ~35% coverage — needs significant work)
const alphaCompBTagList: SiteTag[] = [
  { tagName: 'K102_S1_SUCT_PT',  description: 'Stage 1 Suction Pressure' },
  { tagName: 'K102_S2_SUCT_PT',  description: 'Stage 2 Suction Pressure' },
  { tagName: 'K102_S3_SUCT_PT',  description: 'Stage 3 Suction Pressure' },
  { tagName: 'K102_S1_DISCH_PT', description: 'Stage 1 Discharge Pressure' },
  { tagName: 'K102_S2_DISCH_PT', description: 'Stage 2 Discharge Pressure' },
  { tagName: 'K102_S3_DISCH_PT', description: 'Stage 3 Discharge Pressure' },
  // All stage temperatures absent
  { tagName: 'K102_RPM',         description: 'Compressor Speed' },
  { tagName: 'K102_POWER_KW',    description: 'Shaft Power kW' },
  { tagName: 'K102_DE_VIB_X',    description: 'Drive End Vibration X Horizontal' },
  // Only 1 vibration axis
  { tagName: 'K102_LO_PRESS',    description: 'Lube Oil Supply Pressure' },
  { tagName: 'K102_RUNNING',     description: 'Compressor Running Status' },
  { tagName: 'K102_ESD',         description: 'Emergency Shutdown Signal' },
];

// Aveva System Platform tags (dot-notation PVs) — Coastal Hub, Compressor C (4-stage recip, ~55%)
const coastalCompCTagList: SiteTag[] = [
  { tagName: 'K201.STG1.SUCT.PV',    description: 'Stage 1 Suction Pressure' },
  { tagName: 'K201.STG1.DISCH.PV',   description: 'Stage 1 Discharge Pressure' },
  { tagName: 'K201.STG1.SUCT.TEMP',  description: 'Stage 1 Suction Temperature' },
  { tagName: 'K201.STG1.DISCH.TEMP', description: 'Stage 1 Discharge Temperature' },
  { tagName: 'K201.STG2.SUCT.PV',    description: 'Stage 2 Suction Pressure' },
  { tagName: 'K201.STG2.DISCH.PV',   description: 'Stage 2 Discharge Pressure' },
  { tagName: 'K201.STG2.SUCT.TEMP',  description: 'Stage 2 Suction Temperature' },
  { tagName: 'K201.STG2.DISCH.TEMP', description: 'Stage 2 Discharge Temperature' },
  // Stages 3 & 4 absent (compressor has 4 stages)
  { tagName: 'K201.SPEED.PV',        description: 'Compressor Speed RPM' },
  { tagName: 'K201.LOAD.PV',         description: 'Load Percentage' },
  { tagName: 'K201.POWER.KW',        description: 'Shaft Power kW' },
  { tagName: 'K201.DE.VIB.X',        description: 'Drive End Vibration X' },
  { tagName: 'K201.DE.VIB.Y',        description: 'Drive End Vibration Y' },
  { tagName: 'K201.NDE.VIB.X',       description: 'Non-Drive End Vibration X' },
  { tagName: 'K201.NDE.VIB.Y',       description: 'Non-Drive End Vibration Y' },
  { tagName: 'K201.BRG1.TEMP',       description: 'Main Bearing 1 Temperature' },
  { tagName: 'K201.BRG2.TEMP',       description: 'Main Bearing 2 Temperature' },
  { tagName: 'K201.LO.PRESS.PV',     description: 'Lube Oil Supply Pressure' },
  { tagName: 'K201.LO.SUPPLY.TEMP',  description: 'Lube Oil Supply Temperature' },
  { tagName: 'K201.RUNNING',         description: 'Running Status' },
  { tagName: 'K201.ESD',             description: 'Emergency Shutdown' },
  { tagName: 'K201.HIGH.VIB.ALM',    description: 'High Vibration Alarm' },
  { tagName: 'K201.LOW.LO.ALM',      description: 'Low Lube Oil Pressure Alarm' },
  { tagName: 'K201.SEAL.GAS.PRESS',  description: 'Seal Gas Supply Pressure' },
];

const blankCompressor = {
  gapResults: [],
  mcoreGroups: [],
  mustHaveTotal: 0,
  mustHaveMissing: 0,
  totalInstrumentationCost: 0,
  totalMcoreApproachCost: 0,
  recommendedApproachCost: 0,
  recommendedApproach: 'none' as const,
  analysisComplete: false,
  lastAnalyzed: null,
};

export const DEMO_SITES: Site[] = [
  {
    id: 'site-alpha',
    name: 'Midstream Station Alpha',
    location: 'Permian Basin, TX',
    dcsType: 'emerson_deltav',
    compressors: [
      {
        id: 'comp-a',
        name: 'K-101 (Unit A)',
        type: 'reciprocating',
        stages: 2,
        siteTagList: alphaCompATagList,
        ...blankCompressor,
      },
      {
        id: 'comp-b',
        name: 'K-102 (Unit B)',
        type: 'centrifugal',
        stages: 3,
        siteTagList: alphaCompBTagList,
        ...blankCompressor,
      },
    ],
  },
  {
    id: 'site-coastal',
    name: 'Coastal Compression Hub',
    location: 'Gulf Coast, LA',
    dcsType: 'aveva_system_platform',
    compressors: [
      {
        id: 'comp-c',
        name: 'K-201 (Main Booster)',
        type: 'reciprocating',
        stages: 4,
        siteTagList: coastalCompCTagList,
        ...blankCompressor,
      },
    ],
  },
];
