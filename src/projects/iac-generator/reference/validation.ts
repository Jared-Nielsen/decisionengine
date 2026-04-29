import type { ValidationCriterion } from '@/projects/reference-types';

/**
 * Management "Soundness Rubric" from SRD Addendum §4.
 * Maps the five governance criteria to auditable ValidationCriterion entries.
 * Pass criteria are set to the "5 — Scientific Grade" target from the rubric.
 */
export const validation: ValidationCriterion[] = [
  {
    id: 'reproducibility',
    group: 'Governance Rubric',
    title: 'Reproducibility',
    check:
      'Identical inputs to the IaC Generator always produce character-for-character identical Terraform HCL, verified by SHA-256 hash comparison.',
    procedure:
      'Supply the same 6-field input set to runDecisionEngine() + generateCode() twice in the same session. ' +
      'Compare SHA-256 hashes of the resulting terraform string. ' +
      'The comment header includes a generated date — exclude that line from the hash or freeze the date for the test.',
    passCriteria:
      '5 — Scientific Grade: Identical inputs always yield identical hash-matched output. ' +
      'sha256(run1.terraform.replace(dateComment, "")) === sha256(run2.terraform.replace(dateComment, ""))',
    sampleRequirement: 'Minimum 10 independently-triggered generation runs with the same inputs.',
    confidence: 'Deterministic — any mismatch is a code defect, not a statistical tolerance.',
    evidenceLocation: 'src/projects/iac-generator/lib/codeGenerator.ts — generateCode() is a pure function of (blueprintId, DeploymentParameters)',
    signoffRole: 'Cloud Centre of Excellence (CCoE) Lead',
  },
  {
    id: 'compliance',
    group: 'Governance Rubric',
    title: 'Compliance',
    check:
      'All active Azure Policy deny-rules and data sovereignty constraints are applied to the generated module configuration before code is emitted. ' +
      'The compliance_checklist parameter is injected for UAE deployments.',
    procedure:
      'For each Data Sovereignty option, verify: (1) the correct Azure region is set, (2) the secondary region matches the jurisdiction, ' +
      '(3) UAE deployments include compliance_checklist = "uae-pipeline-v2" in the HCL, ' +
      '(4) DE-2 decision entry appears with status "applied".',
    passCriteria:
      '5 — Scientific Grade: Real-time validation against NIST/Azure Policy APIs. ' +
      'Every generated configuration passes az policy compliance show with zero non-compliant resources at Plan stage.',
    sampleRequirement: 'All 4 sovereignty options tested independently.',
    confidence: 'Binary — compliant or not compliant. No statistical band.',
    evidenceLocation: 'src/projects/iac-generator/lib/decisionEngine.ts → SOVEREIGNTY_CONFIG + DE-2 logic',
    signoffRole: 'Information Security Officer',
  },
  {
    id: 'modularity',
    group: 'Governance Rubric',
    title: 'Modularity',
    check:
      'Each of the 9 blueprints maps to an independent, version-locked Corporate Terraform Module sourced from the private registry. ' +
      'No module shares internal resource definitions with another. All module versions are pinned with ~> constraints.',
    procedure:
      'For each blueprint in BLUEPRINTS array, verify: (1) module source path is unique, ' +
      '(2) version uses ~> (pessimistic constraint), (3) module has a corresponding Terratest suite in the corporate test registry.',
    passCriteria:
      '5 — Scientific Grade: Hierarchical, version-locked modules with unit testing (Terratest). ' +
      'Each module passes its Terratest suite with 100% pass rate before being listed in BLUEPRINTS.',
    sampleRequirement: 'All 9 blueprint modules verified.',
    confidence: 'Exact match required — no tolerance on version pinning.',
    evidenceLocation: 'src/projects/iac-generator/data/blueprints.ts → BLUEPRINTS[].module + moduleVersion',
    signoffRole: 'Cloud Platform Team Lead',
  },
  {
    id: 'error-handling',
    group: 'Governance Rubric',
    title: 'Error Handling',
    check:
      'The Policy Decision Engine surfaces all validation errors before code generation. ' +
      'Invalid Cost Center, missing Project ID, and sovereignty conflicts each produce an explicit named error that prevents HCL output.',
    procedure:
      'Run each negative test case from the Test Cases reference page (DE-4 missing CC, DE-4 bad format, DE-4 missing PID). ' +
      'Verify result.valid === false, result.errors is non-empty, and generateCode() is never invoked.',
    passCriteria:
      '5 — Scientific Grade: Predeterministic "Plan" stage that catches 99%+ of SKU/Region conflicts. ' +
      'All test cases in the "DE-4 Tag Validation" and "DE-5 Multi-AZ" groups pass with status "covered".',
    sampleRequirement: 'All negative test cases in testCases.ts executed.',
    confidence: 'Binary for each test case.',
    evidenceLocation: 'src/projects/iac-generator/lib/decisionEngine.ts — errors[] array construction logic',
    signoffRole: 'QA Lead',
  },
  {
    id: 'auditability',
    group: 'Governance Rubric',
    title: 'Auditability',
    check:
      'Every code generation event is linked to a full audit lineage: requesting user (from AD/HRIS), Cost Center, Project ID, all 6 input values, ' +
      'the resulting module name and version, and the SHA-256 hash of the generated HCL.',
    procedure:
      'Inspect the auditLineageId field in the Terraform Output data source sample. ' +
      'Verify the audit record includes: userId, costCenter, projectId, blueprintId, timestamp, outputHash. ' +
      'Confirm the record is immutable (append-only storage, no update/delete endpoint).',
    passCriteria:
      '5 — Scientific Grade: Full lineage — Who triggered, what inputs, which cost center, and the resulting diff. ' +
      'Audit record stored in immutable append-only Log Analytics workspace with 7-year retention. ' +
      'Record retrievable within 60 seconds of generation event.',
    sampleRequirement: 'Minimum 30-day audit trail sample for the review period.',
    confidence: 'Binary — record either exists with all required fields or it does not.',
    evidenceLocation: 'src/projects/iac-generator/reference/dataSources.ts → terraform-output node → auditLineageId',
    signoffRole: 'Chief Information Security Officer (CISO)',
  },
];
