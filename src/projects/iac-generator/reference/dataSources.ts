import type { DataSourceGraph } from '@/projects/reference-types';

const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export const dataSources: DataSourceGraph = {
  nodes: [
    // ── Authoritative Sources (left column) ────────────────────────────────
    {
      id: 'ad-hris',
      category: 'external',
      label: 'Active Directory / HRIS',
      description:
        'Organizational authority. Validates that the requesting user has the correct authorization level for the target deployment tier, and that the provided Cost Center is active and assigned to their business unit.',
      schema: [
        { name: 'userId', type: 'string', description: 'UPN of the requesting engineer.' },
        { name: 'costCenterAccess', type: 'string[]', description: 'Cost Centers the user is authorized to charge.' },
        { name: 'authorizationLevel', type: 'enum', description: 'Developer | SeniorEngineer | Architect | CCoE' },
        { name: 'businessUnit', type: 'string', description: 'Midstream | Downstream | Shared' },
      ],
      sampleJson: {
        userId: 'j.smith@company.com',
        costCenterAccess: ['CC-MID001', 'CC-MID002'],
        authorizationLevel: 'SeniorEngineer',
        businessUnit: 'Midstream',
      },
      generate: () => ({
        userId: pick(['j.smith@company.com', 'a.jones@company.com', 'r.patel@company.com']),
        costCenterAccess: [pick(['CC-MID001', 'CC-DS007', 'CC-MID012'])],
        authorizationLevel: pick(['Developer', 'SeniorEngineer', 'Architect']),
        businessUnit: pick(['Midstream', 'Downstream']),
      }),
      position: { x: 50, y: 60 },
    },
    {
      id: 'sap-erp',
      category: 'external',
      label: 'SAP / ERP',
      description:
        'Financial authority. Confirms the Project ID exists in the ERP, validates budget availability against the projected Redundancy Multiplier cost, and returns the approved spend limit. Generator is blocked if budget threshold is exceeded.',
      schema: [
        { name: 'projectId', type: 'string', description: 'Validated PRJ-XXXXXX identifier from ERP master data.' },
        { name: 'budgetAvailableUsd', type: 'number', unit: 'USD', description: 'Remaining approved cloud budget for the project.' },
        { name: 'budgetCurrency', type: 'string', description: 'ISO 4217 currency code.' },
        { name: 'validationStatus', type: 'enum', description: 'APPROVED | PENDING | BLOCKED' },
        { name: 'costOwnerEmail', type: 'string', description: 'Finance contact for budget queries.' },
      ],
      sampleJson: {
        projectId: 'PRJ-GATE01',
        budgetAvailableUsd: 145000,
        budgetCurrency: 'USD',
        validationStatus: 'APPROVED',
        costOwnerEmail: 'finance.midstream@company.com',
      },
      generate: () => ({
        projectId: pick(['PRJ-GATE01', 'PRJ-REF04', 'PRJ-SCG11']),
        budgetAvailableUsd: Math.round(50000 + Math.random() * 200000),
        budgetCurrency: 'USD',
        validationStatus: pick(['APPROVED', 'APPROVED', 'APPROVED', 'PENDING']),
        costOwnerEmail: 'finance@company.com',
      }),
      position: { x: 50, y: 220 },
    },
    {
      id: 'arm',
      category: 'external',
      label: 'Azure Resource Manager (ARM)',
      description:
        'Technical authority. Queries the current state of shared Azure networking infrastructure (Hub VNets, Firewall IPs, existing resource groups) so the generator can produce spoke configuration that integrates correctly with existing topology.',
      schema: [
        { name: 'hubVnetId', type: 'string', description: 'Resource ID of the regional hub VNet.' },
        { name: 'hubAddressSpace', type: 'string', description: 'CIDR block of the hub.' },
        { name: 'availableSpokeCidrs', type: 'string[]', description: 'Pre-allocated spoke address blocks ready for assignment.' },
        { name: 'existingResourceGroups', type: 'string[]', description: 'Already-deployed RG names to avoid naming collisions.' },
        { name: 'firewallPrivateIp', type: 'string', description: 'Azure Firewall private IP for UDR default route.' },
      ],
      sampleJson: {
        hubVnetId: '/subscriptions/xxxxxxxx/resourceGroups/rg-network-hub/providers/Microsoft.Network/virtualNetworks/hub-vnet-uksouth',
        hubAddressSpace: '10.0.0.0/8',
        availableSpokeCidrs: ['10.10.0.0/20', '10.10.16.0/20'],
        existingResourceGroups: ['rg-shared-hub-uksouth', 'rg-devops-runners'],
        firewallPrivateIp: '10.0.0.4',
      },
      generate: () => ({
        hubVnetId: `/subscriptions/xxxxxxxx/resourceGroups/rg-network-hub/providers/Microsoft.Network/virtualNetworks/hub-vnet-${pick(['uksouth', 'uaenorth', 'eastus2'])}`,
        hubAddressSpace: '10.0.0.0/8',
        availableSpokeCidrs: [`10.${Math.floor(Math.random() * 20) + 10}.0.0/20`],
        existingResourceGroups: ['rg-shared-hub', 'rg-devops-runners'],
        firewallPrivateIp: '10.0.0.4',
      }),
      position: { x: 50, y: 380 },
    },
    {
      id: 'azure-policy',
      category: 'config',
      label: 'Azure Policy / Blueprints',
      description:
        'Regulatory authority. Provides the active Policy Set (initiative) definitions for the target location. Maps data sovereignty requirements (GDPR, UK Data Protection, UAE PDPL) to concrete deny/audit rules that are injected into the generated module configuration.',
      schema: [
        { name: 'policyInitiative', type: 'string', description: 'Active Azure Policy initiative name for the region.' },
        { name: 'sovereigntyEnforcements', type: 'string[]', description: 'Deny rules blocking cross-jurisdiction data flows.' },
        { name: 'complianceFrameworks', type: 'string[]', description: 'Frameworks the initiative satisfies.' },
        { name: 'auditPoliciesEnabled', type: 'boolean', description: 'Audit-mode policies active alongside deny policies.' },
        { name: 'nonCompliantExemptionRequired', type: 'boolean', description: 'Whether a named exemption is needed for any deny policy.' },
      ],
      sampleJson: {
        policyInitiative: 'company-baseline-uk-v2',
        sovereigntyEnforcements: ['deny-cross-geo-replication', 'deny-non-uk-backup-storage'],
        complianceFrameworks: ['GDPR', 'UK-DPA-2018', 'ISO-27001'],
        auditPoliciesEnabled: true,
        nonCompliantExemptionRequired: false,
      },
      generate: () => ({
        policyInitiative: pick(['company-baseline-uk-v2', 'company-baseline-uae-v1', 'company-baseline-us-v3']),
        sovereigntyEnforcements: [pick(['deny-cross-geo-replication', 'deny-non-sovereign-backup', 'audit-data-residency'])],
        complianceFrameworks: ['ISO-27001', pick(['GDPR', 'UAE-PDPL', 'CCPA'])],
        auditPoliciesEnabled: true,
        nonCompliantExemptionRequired: Math.random() < 0.1,
      }),
      position: { x: 50, y: 540 },
    },
    {
      id: 'cis-nist',
      category: 'config',
      label: 'CIS Benchmarks / NIST',
      description:
        'Security authority. Supplies the hardened "Golden Image" configurations baked into each Custom Terraform Module: OS baseline controls, network security group rules, diagnostic settings, and key rotation policies derived from CIS Azure Foundations Benchmark v2.0 and NIST SP 800-53 Rev 5.',
      schema: [
        { name: 'benchmarkVersion', type: 'string', description: 'CIS Azure Foundations Benchmark version.' },
        { name: 'appliedControlCount', type: 'number', description: 'Number of controls applied to the module.' },
        { name: 'complianceScore', type: 'number', unit: '%', description: 'Percentage of applicable controls passing.' },
        { name: 'criticalFindings', type: 'number', description: 'Count of Critical-severity findings (must be 0 to proceed).' },
        { name: 'lastAuditDate', type: 'string', description: 'ISO-8601 date of the most recent security audit.' },
      ],
      sampleJson: {
        benchmarkVersion: 'CIS-Azure-2.0',
        appliedControlCount: 85,
        complianceScore: 97.6,
        criticalFindings: 0,
        lastAuditDate: '2026-04-01',
      },
      generate: () => ({
        benchmarkVersion: 'CIS-Azure-2.0',
        appliedControlCount: 85,
        complianceScore: parseFloat((94 + Math.random() * 6).toFixed(1)),
        criticalFindings: 0,
        lastAuditDate: '2026-04-01',
      }),
      position: { x: 50, y: 700 },
    },

    // ── Synthesis Engine (centre) ─────────────────────────────────────────
    {
      id: 'iac-generator',
      category: 'transform',
      label: 'IaC Synthesis Engine (D30)',
      description:
        'The core decision engine. Ingests validated data from all five authoritative sources, applies the Policy-as-Code rules (DE-2, DE-4, DE-5, DE-6, DE-8), resolves the Redundancy Multiplier and optional Latency Sensitivity Score, then emits a deterministic Terraform module configuration.',
      schema: [
        { name: 'blueprintId', type: 'string', description: 'Selected architectural blueprint.' },
        { name: 'resolvedModule', type: 'string', description: 'Corporate Terraform module name + version.' },
        { name: 'resolvedLocation', type: 'string', description: 'Primary Azure region.' },
        { name: 'redundancyMultiplier', type: 'number', description: 'Rₘ = (E × S) · Φ — cost complexity factor.' },
        { name: 'decisionsApplied', type: 'string[]', description: 'List of Decision Engine rules that fired.' },
      ],
      sampleJson: {
        blueprintId: 'pipeline-leak-detect',
        resolvedModule: 'module_pipeline_leak_detect v2.1',
        resolvedLocation: 'uksouth',
        redundancyMultiplier: 4.5,
        decisionsApplied: ['DE-2 (sovereign secondary)', 'DE-4 (tag validation)', 'DE-5 (multi-AZ)'],
      },
      generate: () => ({
        blueprintId: pick(['pipeline-leak-detect', 'refinery-predict-maint', 'sovereign-perimeter']),
        resolvedModule: pick(['module_pipeline_leak_detect v2.1', 'module_refinery_predict_maint v2.3']),
        resolvedLocation: pick(['uksouth', 'uaenorth', 'eastus2']),
        redundancyMultiplier: parseFloat((Math.random() * 20 + 1).toFixed(2)),
        decisionsApplied: ['DE-4 (tag validation)', 'DE-5 (multi-AZ)'],
      }),
      position: { x: 530, y: 380 },
      consumedBy: ['terraform-output'],
    },

    // ── Output Sink (right) ───────────────────────────────────────────────
    {
      id: 'terraform-output',
      category: 'sink',
      label: 'Generated Terraform + Docs',
      description:
        'The output artifact package. Contains the Terraform HCL (deterministic, hash-matched), a machine-readable security notes block, and a step-by-step deployment guide. All outputs are versioned and linked to the audit lineage record.',
      schema: [
        { name: 'terraformHcl', type: 'string', description: 'Complete, immediately-runnable Terraform configuration.' },
        { name: 'outputHash', type: 'string', description: 'SHA-256 of the HCL content for reproducibility verification.' },
        { name: 'securityNotes', type: 'string[]', description: 'Security controls applied by the selected module.' },
        { name: 'deploymentSteps', type: 'string[]', description: 'Ordered runbook for safe deployment.' },
        { name: 'auditLineageId', type: 'string', description: 'Immutable reference linking inputs → output in the audit log.' },
      ],
      sampleJson: {
        terraformHcl: '# Generated by IaC Generator D30\nmodule "module_pipeline_leak_detect" { ... }',
        outputHash: 'sha256:a3f2c1...',
        securityNotes: ['TLS 1.2+ enforced', 'private endpoints only'],
        deploymentSteps: ['terraform init', 'terraform plan', 'terraform apply'],
        auditLineageId: 'iac-audit-2026-04-28-a3f2c1',
      },
      generate: () => ({
        outputHash: `sha256:${Math.random().toString(16).slice(2, 10)}...`,
        securityNotes: ['TLS 1.2+', 'Private endpoints', 'Resource tagging enforced'],
        deploymentSteps: ['terraform init', 'terraform plan -out=tfplan', 'terraform apply tfplan'],
        auditLineageId: `iac-audit-${new Date().toISOString().slice(0, 10)}-${Math.random().toString(16).slice(2, 8)}`,
      }),
      position: { x: 950, y: 380 },
    },
  ],

  edges: [
    {
      id: 'ad-to-engine',
      source: 'ad-hris',
      target: 'iac-generator',
      label: 'Authorization + CC',
      describes: 'User authorization level and validated Cost Center list for tag enforcement (DE-4).',
    },
    {
      id: 'sap-to-engine',
      source: 'sap-erp',
      target: 'iac-generator',
      label: 'Project ID + Budget',
      describes: 'Validated Project ID and remaining budget to gate deployment approval (DE-4).',
    },
    {
      id: 'arm-to-engine',
      source: 'arm',
      target: 'iac-generator',
      label: 'VNet State + Hub IPs',
      describes: 'Current hub topology, available spoke CIDRs, and Firewall IP for UDR injection.',
    },
    {
      id: 'policy-to-engine',
      source: 'azure-policy',
      target: 'iac-generator',
      label: 'Compliance Rules',
      describes: 'Active sovereignty deny-rules and compliance framework requirements (DE-2).',
    },
    {
      id: 'cis-to-engine',
      source: 'cis-nist',
      target: 'iac-generator',
      label: 'Golden Image Config',
      describes: 'Hardened security baselines embedded into each Custom Terraform Module.',
    },
    {
      id: 'engine-to-output',
      source: 'iac-generator',
      target: 'terraform-output',
      label: 'Deterministic HCL',
      describes: 'Hash-matched Terraform configuration, security notes, and deployment runbook.',
    },
  ],
};
