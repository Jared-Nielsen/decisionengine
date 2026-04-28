import type { ReferenceManifest } from '@/projects/reference-types';
import { dataSources } from './dataSources';
import { formulas } from './formulas';
import { testCases } from './testCases';
import { validation } from './validation';

/**
 * Reference manifest for the Compressor PdM decision engine.
 *
 * This file is shared between four sibling subagents — Data Sources, Formulas,
 * Test Cases, and Scoring/Validation. Each owns one field and should leave the
 * others alone (other agents may replace empty stubs with their own content).
 */
export const referenceManifest: ReferenceManifest = {
  engineId: 'compressor-pdm',
  engineName: 'Compressor PdM',
  dataSources,
  formulas,
  testCases,
  validation,
  glossary: [
    {
      term: 'Rod Drop',
      definition:
        'Vertical displacement of the piston rod, measured in mils, used to detect rider-band wear in horizontal reciprocating compressors.',
      source: 'Ariel JG-series service bulletin',
    },
    {
      term: 'Surge Margin',
      definition:
        'Percentage distance between the current operating point and the surge line on a centrifugal compressor map. Below 7 % is audibly unstable.',
      source: 'Solar Turbines control standard',
    },
    {
      term: 'Rider Band',
      definition:
        'Non-metallic wear band on the piston that supports rod weight and prevents piston/cylinder contact. Wears predictably; replaced at piston changeout.',
      source: 'Ariel',
    },
    {
      term: 'Crosshead',
      definition:
        'Mechanical guide between the connecting rod and the piston rod in a reciprocating compressor; carries side-load and is sensitive to alignment.',
    },
    {
      term: 'Dry-Gas Seal',
      definition:
        'Non-contacting gas seal used on centrifugal compressors. Fails fast when contaminated; ΔP drop is the canonical signature.',
      source: 'Solar service bulletin',
    },
    {
      term: 'Valve ΔP',
      definition:
        'Differential pressure across a suction or discharge valve, used to detect plate wear, seat damage, or leakage in reciprocating cylinders.',
      source: 'API 618',
    },
    {
      term: 'Packing',
      definition:
        'Stack of segmented rings sealing the piston rod; temperature rise indicates wear and is a fugitive-emissions risk.',
      source: 'Ariel',
    },
    {
      term: 'RUL (Remaining Useful Life)',
      definition:
        'Estimated time (in days) until a sensor crosses its critical threshold, computed from the current value and linear-regression slope.',
    },
    {
      term: 'FFT (Fast Fourier Transform)',
      definition:
        'Frequency-domain decomposition of a vibration signal; isolates 1× (imbalance), 2× (misalignment), and higher orders.',
      source: 'API 670',
    },
    {
      term: '1× Synchronous',
      definition:
        'Vibration component at running speed (1× RPM). The canonical signature of rotor imbalance.',
      source: 'API 670',
    },
    {
      term: 'HiGHS',
      definition:
        'Open-source MILP solver compiled to WebAssembly; used as the primary optimizer for the maintenance scheduler with greedy fallback.',
    },
    {
      term: 'LDAR',
      definition:
        'Leak Detection and Repair — the EPA / consent-decree compliance program that drives low-emission packing upgrades.',
      source: 'MPLX consent decree',
    },
    {
      term: 'MaintenanceTask',
      definition:
        'A scheduled work order produced by the decision engine, with category, estimated cost, hours, crew, and recommended start window.',
    },
    {
      term: 'Failure Mode',
      definition:
        'A documented degradation pathway (e.g. rod-drop, valve wear, surge) with primary sensors, alert/danger thresholds, prescription, and source citation.',
    },
    {
      term: 'Z-score',
      definition:
        'Number of standard deviations a sample is from a baseline mean; used to flag rapid drift independent of the absolute threshold.',
    },
  ],
  standards: [
    {
      code: 'API 670',
      title: 'Machinery Protection Systems',
      relevance:
        'Defines vibration measurement chains, alarm/trip levels, and shaft-relative displacement thresholds for centrifugal compressors.',
    },
    {
      code: 'API 618',
      title: 'Reciprocating Compressors for Petroleum, Chemical, and Gas Industry Services',
      relevance:
        'Sets the design and condition-monitoring framework for reciprocating compressors, including valve ΔP and pulsation thresholds.',
    },
    {
      code: 'ISO 20816-1',
      title: 'Mechanical Vibration — Measurement and Evaluation of Machine Vibration (Part 1)',
      relevance:
        'Defines Zone A/B/C/D vibration severity bands used as the basis for warn/critical thresholds across compressor types.',
    },
    {
      code: 'OEM — Ariel JG-series',
      title: 'Ariel JG/JGC/JGD Reciprocating Compressor Service Bulletins',
      relevance:
        'Source of rod-drop (30 / 45–60 mils), packing-temperature, and piston-changeout interval guidance.',
    },
    {
      code: 'OEM — Solar Turbines',
      title: 'Solar Centaur / Mars / Titan Service Bulletins',
      relevance:
        'Source of surge-margin recovery procedures and dry-gas-seal isolation requirements.',
    },
  ],
};
