import type { ReferenceManifest } from '@/projects/reference-types';
import { dataSources } from './dataSources';
import { formulas } from './formulas';
import { testCases } from './testCases';
import { validation } from './validation';

export const referenceManifest: ReferenceManifest = {
  engineId: 'iac-generator',
  engineName: 'IaC Generator D30',
  dataSources,
  formulas,
  testCases,
  validation,
  glossary: [
    {
      term: 'IaC (Infrastructure as Code)',
      definition:
        'Managing and provisioning infrastructure through machine-readable definition files, rather than physical hardware configuration or interactive configuration tools. Enables version control, peer review, and repeatable deployments.',
      source: 'SRD Addendum §3',
    },
    {
      term: 'Custom Terraform Module',
      definition:
        'A "wrapper" or "template" created by the Cloud Centre of Excellence that encapsulates several Azure resources with pre-configured security baselines, diagnostic logging, and mandatory resource tagging. Operators cannot override the hardened defaults.',
      source: 'SRD Addendum §3',
    },
    {
      term: 'Midstream',
      definition:
        'The sector of the Oil & Gas industry involving the transportation (via pipeline or rail) and storage of crude oil or refined petroleum products between the wellhead and the end customer. Examples: pipeline operators, terminal operators.',
      source: 'SRD Addendum §3',
    },
    {
      term: 'Downstream',
      definition:
        'The sector of the Oil & Gas industry involving the refining of petroleum crude oil and the processing and purifying of raw natural gas. Includes petrochemical plants, refineries, and marketing/distribution operations.',
      source: 'SRD Addendum §3',
    },
    {
      term: 'Sovereign Perimeter',
      definition:
        'A network architecture designed to ensure that data never leaves a specific legal jurisdiction. For example, UK pipeline SCADA telemetry must remain on UK soil (uksouth + ukwest only) to satisfy the UK Data Protection Act 2018 and UK GDPR.',
      source: 'SRD Addendum §3',
    },
    {
      term: 'SCADA (Supervisory Control and Data Acquisition)',
      definition:
        'A control system architecture comprising computers, networked data communications, and graphical user interfaces for high-level supervisory management of industrial processes. In O&G, SCADA systems control pipeline pressure, flow rates, and valve states in real time.',
      source: 'SRD Addendum §3',
    },
    {
      term: 'Redundancy Multiplier (Rₘ)',
      definition:
        'A dimensionless cost and complexity scaling factor computed as (E × S) · Φ. Provides management with a pre-deployment estimate of relative cloud spend compared to a Development / Single-Zone baseline (Rₘ = 1.0).',
      source: 'SRD Addendum §2',
    },
    {
      term: 'Latency Sensitivity Score (Lₛ)',
      definition:
        'A score computed as FieldDistance / Bandwidth + ProcessingJitter. When Lₛ exceeds the threshold of 100, the generator automatically injects an Azure IoT Edge module to handle real-time processing at the field site instead of relying on a cloud round-trip.',
      source: 'SRD Addendum §2',
    },
    {
      term: 'Configuration Drift',
      definition:
        'The divergence between the intended infrastructure configuration (as declared in code) and the actual running state (as deployed in the cloud portal or via CLI). Custom Terraform Modules eliminate drift by preventing manual resource modification.',
    },
    {
      term: 'CCoE (Cloud Centre of Excellence)',
      definition:
        'The internal team responsible for defining, publishing, and maintaining the corporate Terraform module library, Azure Policy initiatives, and the governance rules embedded in the IaC Generator.',
    },
  ],
  standards: [
    {
      code: 'UK GDPR / UK DPA 2018',
      title: 'UK General Data Protection Regulation / Data Protection Act 2018',
      relevance:
        'Mandates that UK-origin pipeline and operational technology (OT) data must be stored and processed within the United Kingdom. Drives the North Sea (UK) sovereignty option (DE-2) requiring uksouth primary + ukwest secondary with no cross-jurisdiction replication.',
    },
    {
      code: 'UAE PDPL',
      title: 'UAE Federal Decree-Law No. 45 of 2021 on Personal Data Protection',
      relevance:
        'Governs the processing and transfer of data in UAE. For Middle East deployments (uaenorth), the compliance_checklist parameter is injected and a pre-go-live regulatory sign-off step is added to the deployment guide (DE-2).',
    },
    {
      code: 'NIST SP 800-53 Rev 5',
      title: 'Security and Privacy Controls for Information Systems and Organizations',
      relevance:
        'Provides the control baseline for "Golden Image" security configurations embedded in each Custom Terraform Module via the CIS/NIST data source. CCoE maps the applicable controls (AC, AU, IA, SC families) to Azure Policy definitions.',
    },
    {
      code: 'CIS Microsoft Azure Foundations Benchmark v2.0',
      title: 'Center for Internet Security — Azure Foundations Benchmark',
      relevance:
        'The concrete Azure-specific implementation guide derived from NIST 800-53. Applied to module OSes, network security groups, Key Vault configurations, and diagnostic settings. Modules must achieve ≥ 95% compliance score before publication.',
    },
    {
      code: 'IEC 62443-3-3',
      title: 'Industrial communication networks — Network and system security — Part 3-3: System security requirements and security levels',
      relevance:
        'Defines latency and security requirements for Industrial Control System (ICS) networks. The Latency Sensitivity Score (Lₛ) threshold is calibrated against IEC 62443-3-3 real-time communication constraints for SCADA and pipeline leak-detection systems.',
    },
  ],
};
