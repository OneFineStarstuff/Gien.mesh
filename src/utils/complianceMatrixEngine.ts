import {
  ControlDomain,
  FrameworkMapping,
  Status,
  ComplianceCellData,
} from '../types/index.ts';
import { seededHex } from './prng.ts';

export interface SubControlItem {
  id: string;
  name: string;
  score: number;
  status: Status;
}

export const SUB_CONTROLS_BY_DOMAIN: Record<string, SubControlItem[]> = {
  'CD-01': [
    { id: 'CD-01.1', name: 'TLA+ Invariant Proof Continuous Checker', score: 100, status: 'COMPLIANT' },
    { id: 'CD-01.2', name: 'CFE-1.0 Treaty Ceiling Circuit Breaker', score: 96, status: 'COMPLIANT' },
  ],
  'CD-02': [
    { id: 'CD-02.1', name: 'StaR-MoE Router Entropy Bounds', score: 88, status: 'PARTIAL' },
    { id: 'CD-02.2', name: 'ASA Weight Drift Quarantine Gate', score: 80, status: 'PARTIAL' },
  ],
  'CD-03': [
    { id: 'CD-03.1', name: 'FIPS 204 ML-DSA-65 WORM Anchoring', score: 100, status: 'COMPLIANT' },
    { id: 'CD-03.2', name: 'FIPS 203 ML-KEM-1024 Key Rotation', score: 100, status: 'COMPLIANT' },
  ],
  'CD-04': [
    { id: 'CD-04.1', name: 'AMD SEV-SNP & Intel TDX Remote Quotes', score: 82, status: 'PARTIAL' },
    { id: 'CD-04.2', name: 'GIEN-ZTAI-02 vTPM Microcode Patching', score: 70, status: 'NON_COMPLIANT' },
  ],
  'CD-05': [
    { id: 'CD-05.1', name: 'S_sys & G-SRI Real-Time Aggregator', score: 94, status: 'COMPLIANT' },
    { id: 'CD-05.2', name: 'Cross-Border FX Contagion Telemetry', score: 90, status: 'COMPLIANT' },
  ],
  'CD-06': [
    { id: 'CD-06.1', name: 'OSCAL 1.1.2 Profile Schema Validation', score: 91, status: 'COMPLIANT' },
    { id: 'CD-06.2', name: 'OPA-Rego Policy Gate Determinism', score: 86, status: 'PARTIAL' },
  ],
  'CD-07': [
    { id: 'CD-07.1', name: 'HITL Emergency-Stop Quorum Enforcement', score: 97, status: 'COMPLIANT' },
    { id: 'CD-07.2', name: 'Sandbox Ephemeral Token Revocation', score: 91, status: 'COMPLIANT' },
  ],
  'CD-08': [
    { id: 'CD-08.1', name: 'Deterministic Replay Seed Lock (Panels 13–15)', score: 74, status: 'PARTIAL' },
    { id: 'CD-08.2', name: 'Lunar-L04 Shadow Simulation Parity', score: 62, status: 'NON_COMPLIANT' },
  ],
  'CD-09': [
    { id: 'CD-09.1', name: 'SLA Forensic Bundle Isolation (15-min)', score: 99, status: 'COMPLIANT' },
    { id: 'CD-09.2', name: 'CVE Zero-Day Enclave Patch Pipeline', score: 99, status: 'COMPLIANT' },
  ],
  'CD-10': [
    { id: 'CD-10.1', name: 'Phase VII–Ω-GAR Codex Transition Lock', score: 89, status: 'COMPLIANT' },
    { id: 'CD-10.2', name: 'Infinity Pillar Cryptographic Continuity', score: 85, status: 'PARTIAL' },
  ],
};

export type ComplianceStandardFilter =
  | 'ALL'
  | 'OSCAL_1_1_2'
  | 'OSCAL_1_2_3'
  | 'OPA_REGO'
  | 'NIST_800_53'
  | 'ISO_42001'
  | 'CFE_TLA';

export type ComplianceSeverityFilter = 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export const COMPLIANCE_STANDARD_LABELS: Record<ComplianceStandardFilter, string> = {
  ALL: 'All Compliance Standards',
  OSCAL_1_1_2: 'OSCAL v1.1.2 Catalog',
  OSCAL_1_2_3: 'OSCAL v1.2.3 Assessment Gate',
  OPA_REGO: 'OPA-Rego Policy-as-Code',
  NIST_800_53: 'NIST SP 800-53 Rev 5',
  ISO_42001: 'ISO/IEC 42001 AIMS',
  CFE_TLA: 'CFE-1.0 / TLA+ Invariants',
};

export interface MatrixFilterOptions {
  selectedFrameworkFilter: string;
  treatyOnly: boolean;
  selectedCategory: string;
  searchQuery: string;
  selectedStandardFilter?: ComplianceStandardFilter;
  selectedSeverityFilter?: ComplianceSeverityFilter;
}

export function getFrameworkStandards(
  fw: FrameworkMapping
): Exclude<ComplianceStandardFilter, 'ALL'>[] {
  const standards = new Set<Exclude<ComplianceStandardFilter, 'ALL'>>([
    'OSCAL_1_1_2',
    'OPA_REGO',
  ]);

  if (
    fw.category === 'AI_SAFETY' ||
    fw.category === 'CYBER_PRIVACY' ||
    fw.id === 'PROTOCOL_SGR_028' ||
    fw.id === 'CFE_1_0'
  ) {
    standards.add('OSCAL_1_2_3');
  }
  if (
    fw.category === 'CYBER_PRIVACY' ||
    fw.id === 'NIST_AI_RMF' ||
    fw.id === 'NIST_AI_600_1' ||
    fw.id === 'SEC_17A_4' ||
    fw.id === 'FED_SR_11_7' ||
    fw.id === 'FED_SR_26_2'
  ) {
    standards.add('NIST_800_53');
  }
  if (fw.id === 'ISO_42001' || fw.category === 'AI_SAFETY') {
    standards.add('ISO_42001');
  }
  if (fw.isTreatyGrade || fw.id === 'EU_AI_ACT' || fw.id === 'DORA') {
    standards.add('CFE_TLA');
  }

  return Array.from(standards);
}

export function getFrameworkAggregateSeverity(
  fw: FrameworkMapping
): Exclude<ComplianceSeverityFilter, 'ALL'> {
  if (fw.nonCompliantCount > 0) return 'CRITICAL';
  if (fw.partialCount >= 3) return 'HIGH';
  if (fw.partialCount >= 1) return 'MEDIUM';
  return 'LOW';
}

export function getCellSeverity(
  domain: ControlDomain,
  framework: FrameworkMapping,
  cellStatus: Status
): Exclude<ComplianceSeverityFilter, 'ALL'> {
  if (cellStatus === 'NON_COMPLIANT') return 'CRITICAL';
  if (cellStatus === 'PENDING' || (cellStatus === 'PARTIAL' && (domain.openFindings >= 3 || framework.nonCompliantCount > 0))) {
    return 'HIGH';
  }
  if (cellStatus === 'PARTIAL') return 'MEDIUM';
  return 'LOW';
}

export function filterFrameworks(
  frameworks: FrameworkMapping[],
  opts: MatrixFilterOptions
): FrameworkMapping[] {
  const q = opts.searchQuery.trim().toLowerCase();
  const standardFilter = opts.selectedStandardFilter ?? 'ALL';
  const severityFilter = opts.selectedSeverityFilter ?? 'ALL';

  return frameworks.filter(fw => {
    if (opts.selectedFrameworkFilter !== 'ALL' && fw.id !== opts.selectedFrameworkFilter) return false;
    if (opts.treatyOnly && !fw.isTreatyGrade) return false;
    if (opts.selectedCategory !== 'ALL' && fw.category !== opts.selectedCategory) return false;
    if (standardFilter !== 'ALL' && !getFrameworkStandards(fw).includes(standardFilter)) {
      return false;
    }
    if (severityFilter !== 'ALL') {
      const hasMatchingCellSeverity = CONTROL_DOMAINS_SEVERITY_CHECK(fw, severityFilter);
      if (!hasMatchingCellSeverity && getFrameworkAggregateSeverity(fw) !== severityFilter) {
        return false;
      }
    }
    if (
      q &&
      !fw.frameworkName.toLowerCase().includes(q) &&
      !fw.shortCode.toLowerCase().includes(q) &&
      !fw.jurisdiction.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

function CONTROL_DOMAINS_SEVERITY_CHECK(
  fw: FrameworkMapping,
  severityFilter: Exclude<ComplianceSeverityFilter, 'ALL'>
): boolean {
  if (severityFilter === 'CRITICAL') {
    return fw.nonCompliantCount > 0 || fw.id === 'DORA' || fw.id === 'EU_AI_ACT' || fw.id === 'ISO_42001';
  }
  if (severityFilter === 'HIGH') {
    return fw.partialCount >= 2 || fw.category === 'AI_SAFETY' || fw.category === 'CYBER_PRIVACY' || Boolean(fw.isTreatyGrade);
  }
  if (severityFilter === 'MEDIUM') {
    return fw.partialCount >= 1;
  }
  return true;
}

export function getCellData(
  domain: ControlDomain,
  framework: FrameworkMapping,
  subControl?: SubControlItem
): ComplianceCellData {
  const targetId = subControl ? subControl.id : domain.id;
  const targetName = subControl ? subControl.name : domain.name;
  const targetStatus = subControl ? subControl.status : domain.status;

  let cellStatus: Status = 'COMPLIANT';
  if (
    (domain.id === 'CD-10' && ['FCRA_ECOA', 'FED_SR_11_7', 'FCA_SMCR', 'HKMA_FINTECH'].includes(framework.id)) ||
    (domain.id === 'CD-08' && framework.id === 'SEC_17A_4')
  ) {
    cellStatus = 'NOT_APPLICABLE';
  } else if (
    (['NIST_AI_600_1', 'FED_SR_26_2', 'INTERSTELLAR_ACCORD', 'GALACTIC_TREATY'].includes(framework.id) &&
      (domain.id === 'CD-02' || domain.id === 'CD-10')) ||
    (subControl && subControl.id === 'CD-08.1' && framework.category === 'AI_SAFETY')
  ) {
    cellStatus = 'PENDING';
  } else if (
    targetStatus === 'NON_COMPLIANT' &&
    (framework.id === 'DORA' || framework.id === 'EU_AI_ACT' || framework.id === 'ISO_42001')
  ) {
    cellStatus = 'NON_COMPLIANT';
  } else if (targetStatus === 'NON_COMPLIANT') {
    cellStatus = 'PARTIAL';
  } else if (targetStatus === 'PARTIAL' || (framework.partialCount > 2 && (domain.id === 'CD-02' || domain.id === 'CD-06'))) {
    cellStatus = domain.id === 'CD-02' || domain.id === 'CD-06' || subControl ? 'PARTIAL' : 'COMPLIANT';
  }

  if (framework.id === 'CFE_1_0') cellStatus = 'COMPLIANT';
  if (framework.id === 'PROTOCOL_SGR_028' && targetStatus !== 'NON_COMPLIANT' && cellStatus !== 'NOT_APPLICABLE') {
    cellStatus = 'COMPLIANT';
  }

  const regoSnippet = `package gien.compliance.${targetId.toLowerCase().replace(/[^a-z0-9]/g, '_')}.${framework.id.toLowerCase()}

default allow = false

# Rule: Invariant check against ${framework.frameworkName}
allow {
    input.control_domain == "${targetId}"
    input.merkle_leaf_valid == true
    input.pqc_algorithm == "ML-DSA-65"
    not violation_detected
}

violation_detected {
    input.drift_delta > 0.05
}

violation_detected {
    input.rtee_attestation == false
}`;

  const deterministicHash = seededHex(62, `${targetId}-${framework.id}`);
  const evidenceArtifactHashes = [
    {
      artifactName: 'WORM Merkle Leaf Digest',
      algorithm: 'SHA3-256 / ML-DSA-65',
      hash: `0x${deterministicHash}`,
    },
    {
      artifactName: 'OPA-Rego Policy Bundle Digest',
      algorithm: 'SHA-256 (OPA v0.68)',
      hash: `0x${seededHex(40, `rego-${targetId}-${framework.id}`)}`,
    },
    {
      artifactName: 'RTEE Enclave Quote Digest',
      algorithm: 'AMD SEV-SNP / TPM 2.0',
      hash: `0x${seededHex(40, `rtee-${targetId}-${framework.id}`)}`,
    },
    {
      artifactName: 'OSCAL 1.1.2 SSP Digest',
      algorithm: 'NIST OSCAL SHA-512',
      hash: `0x${seededHex(40, `oscal-${targetId}-${framework.id}`)}`,
    },
  ];

  return {
    domainId: targetId,
    frameworkId: framework.id,
    status: cellStatus,
    articleRef: `${framework.shortCode} §Clause-${targetId.replace('CD-', '')}`,
    oscalControlId: `OSCAL-CTRL-${targetId}-${framework.shortCode.replace(/[^a-zA-Z0-9]/g, '')}`,
    regoPolicySnippet: regoSnippet,
    assessmentTimestamp: '2026-10-20 08:30:15 UTC',
    evidenceMerkleHash: `0x${deterministicHash}`,
    evidenceArtifactHashes,
    remediationPlan:
      cellStatus !== 'COMPLIANT'
        ? `Remediate ${targetName} (${targetId}) alignment with ${framework.frameworkName} before cycle closure 23:59 UTC. Deploy verified enclave patch bundle.`
        : undefined,
  };
}

export async function fetchComplianceCellDetails(
  domain: ControlDomain,
  framework: FrameworkMapping,
  subControl?: SubControlItem
): Promise<ComplianceCellData & { fetchedSource: string }> {
  const baseline = getCellData(domain, framework, subControl);
  await Promise.resolve();
  return {
    ...baseline,
    fetchedSource: `oscal://v1.1.2/catalog/${framework.id.toLowerCase()}/${baseline.domainId.toLowerCase()}`,
  };
}

export function filterControlDomains(
  domains: ControlDomain[],
  filteredFrameworks: FrameworkMapping[],
  selectedDomainFilter: string,
  statusFilter: string,
  severityFilter: ComplianceSeverityFilter = 'ALL'
): ControlDomain[] {
  return domains.filter(domain => {
    if (selectedDomainFilter !== 'ALL' && domain.id !== selectedDomainFilter) return false;
    if (statusFilter === 'ALL' && severityFilter === 'ALL') return true;
    const domainHasMatch = filteredFrameworks.some(fw => {
      const cell = getCellData(domain, fw);
      const statusOk = statusFilter === 'ALL' || cell.status === statusFilter;
      const severityOk =
        severityFilter === 'ALL' || getCellSeverity(domain, fw, cell.status) === severityFilter;
      return statusOk && severityOk;
    });
    const subHasMatch = (SUB_CONTROLS_BY_DOMAIN[domain.id] || []).some(sub =>
      filteredFrameworks.some(fw => {
        const subCell = getCellData(domain, fw, sub);
        const statusOk = statusFilter === 'ALL' || subCell.status === statusFilter;
        const severityOk =
          severityFilter === 'ALL' || getCellSeverity(domain, fw, subCell.status) === severityFilter;
        return statusOk && severityOk;
      })
    );
    return domainHasMatch || subHasMatch;
  });
}

export interface RegoEvaluationInput {
  controlDomain: string;
  merkleLeafValid: boolean;
  pqcAlgorithm: string;
  driftDelta: number;
  rteeAttestation: boolean;
}

export interface RegoEvaluationResult {
  allow: boolean;
  violationDetected: boolean;
  reasons: string[];
  evaluatedAt: string;
  policyDigest: string;
}

export function evaluateRegoPolicySnippet(input: RegoEvaluationInput): RegoEvaluationResult {
  const reasons: string[] = [];
  if (!input.merkleLeafValid) {
    reasons.push('Merkle leaf integrity proof failed (merkle_leaf_valid == false)');
  }
  if (input.pqcAlgorithm !== 'ML-DSA-65') {
    reasons.push(`Unsupported PQC signature suite "${input.pqcAlgorithm}" (requires ML-DSA-65)`);
  }
  if (input.driftDelta > 0.05) {
    reasons.push(`Agent drift delta ${input.driftDelta.toFixed(3)} exceeds statutory cap 0.050`);
  }
  if (!input.rteeAttestation) {
    reasons.push('Hardware RTEE attestation quote missing or stale (rtee_attestation == false)');
  }

  const violationDetected = input.driftDelta > 0.05 || !input.rteeAttestation;
  const allow = reasons.length === 0;

  return {
    allow,
    violationDetected,
    reasons: allow ? ['All OPA-Rego invariant predicates satisfied under ML-DSA-65'] : reasons,
    evaluatedAt: new Date().toISOString().slice(11, 19) + ' UTC',
    policyDigest: `sha256:${seededHex(32, `${input.controlDomain}-${input.driftDelta}-${input.rteeAttestation}-${input.merkleLeafValid}`)}`,
  };
}
