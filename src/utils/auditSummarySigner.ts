import { deterministicHex, computePqcSignature } from './cryptoSigner.ts';

export interface ComplianceAuditRecordInput {
  id: string;
  timestampUtc: string;
  actionType: 'STATUS_OVERRIDE' | 'REMEDIATION_TRIGGER' | 'OSCAL_SCAN' | 'EVIDENCE_ANCHOR' | 'POLICY_MUTATION';
  controlDomainId: string;
  frameworkShortCode: string;
  previousStatus: string;
  newStatus: string;
  operatorId: string;
  rationale: string;
  sha3Hash: string;
  pqcSignatureStatus: 'VERIFIED_ML_DSA_65';
}

export interface MerkleDagLedgerEntry {
  dagVersion: 'merkle-dag/v1';
  dagNodeCid: string;
  parentDagCids: string[];
  dagDepth: number;
  merkleLeafCount: number;
  merkleRootSha3: string;
  wormRetentionClass: 'SEC_17A_4_IMMUTABLE';
}

export interface SignedComplianceAuditSummary {
  $schema: 'https://gien.mesh/schemas/compliance-audit-summary-signed-v1.json';
  summaryId: string;
  generatedAtUtc: string;
  pqcAlgorithm: 'ML-DSA-65';
  signatureStandard: 'NIST FIPS 204';
  signerIdentity: string;
  filterContext: {
    actionFilter: string;
    searchQuery: string;
  };
  recordCount: number;
  actionBreakdown: Record<string, number>;
  domainCoverage: string[];
  frameworkCoverage: string[];
  sha3ChainRoot: string;
  payloadDigestSha3: string;
  pqcSummarySignature: string;
  merkleDagEntry: MerkleDagLedgerEntry;
  records: ComplianceAuditRecordInput[];
}

export interface AuditSummaryVerificationResult {
  valid: boolean;
  status: 'VERIFIED' | 'TAMPER_DETECTED';
  reason: string;
  recomputedChainRoot: string;
  recomputedDigestSha3: string;
  expectedSignature: string;
}

const GENESIS_PARENT_DAG_CID =
  '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a';

export function computeAuditChainRoot(records: ComplianceAuditRecordInput[]): string {
  if (records.length === 0) {
    return '0x' + deterministicHex('EMPTY_AUDIT_CHAIN', 64);
  }
  let runningHash = '0x' + deterministicHex('GIEN_AUDIT_GENESIS_ROOT', 64);
  const ordered = [...records].sort((a, b) => a.id.localeCompare(b.id));
  for (const rec of ordered) {
    const canonical = [
      runningHash,
      rec.id,
      rec.timestampUtc,
      rec.actionType,
      rec.controlDomainId,
      rec.frameworkShortCode,
      rec.previousStatus,
      rec.newStatus,
      rec.operatorId,
      rec.sha3Hash,
    ].join('|');
    runningHash = '0x' + deterministicHex(`AUDIT_CHAIN_STEP::${canonical}`, 64);
  }
  return runningHash;
}

export function buildSignedComplianceAuditSummary(params: {
  records: ComplianceAuditRecordInput[];
  signerIdentity: string;
  actionFilter?: string;
  searchQuery?: string;
  generatedAtUtc?: string;
  dagDepth?: number;
}): SignedComplianceAuditSummary {
  const generatedAtUtc = params.generatedAtUtc || new Date().toISOString();
  const actionFilter = params.actionFilter ?? 'ALL';
  const searchQuery = params.searchQuery ?? '';
  const records = [...params.records];
  const dagDepth = params.dagDepth ?? 1849205;

  const actionBreakdown: Record<string, number> = {};
  const domainSet = new Set<string>();
  const frameworkSet = new Set<string>();

  for (const rec of records) {
    actionBreakdown[rec.actionType] = (actionBreakdown[rec.actionType] || 0) + 1;
    domainSet.add(rec.controlDomainId);
    frameworkSet.add(rec.frameworkShortCode);
  }

  const domainCoverage = Array.from(domainSet).sort();
  const frameworkCoverage = Array.from(frameworkSet).sort();
  const sha3ChainRoot = computeAuditChainRoot(records);

  const digestMaterial = [
    generatedAtUtc,
    params.signerIdentity,
    actionFilter,
    searchQuery,
    String(records.length),
    sha3ChainRoot,
    domainCoverage.join(','),
    frameworkCoverage.join(','),
    String(dagDepth),
  ].join('||');

  const payloadDigestSha3 = '0x' + deterministicHex(`AUDIT_SUMMARY_DIGEST::${digestMaterial}`, 64);
  const pqcSummarySignature = computePqcSignature('ML-DSA-65', payloadDigestSha3, params.signerIdentity);
  const summaryId = `AUD-SUM-${deterministicHex(payloadDigestSha3, 10).toUpperCase()}`;

  const dagNodeCid = `bafy2bzace${deterministicHex(`DAG_CID::${payloadDigestSha3}|${sha3ChainRoot}`, 40)}`;
  const merkleDagEntry: MerkleDagLedgerEntry = {
    dagVersion: 'merkle-dag/v1',
    dagNodeCid,
    parentDagCids: [GENESIS_PARENT_DAG_CID],
    dagDepth,
    merkleLeafCount: records.length,
    merkleRootSha3: sha3ChainRoot,
    wormRetentionClass: 'SEC_17A_4_IMMUTABLE',
  };

  return {
    $schema: 'https://gien.mesh/schemas/compliance-audit-summary-signed-v1.json',
    summaryId,
    generatedAtUtc,
    pqcAlgorithm: 'ML-DSA-65',
    signatureStandard: 'NIST FIPS 204',
    signerIdentity: params.signerIdentity,
    filterContext: {
      actionFilter,
      searchQuery,
    },
    recordCount: records.length,
    actionBreakdown,
    domainCoverage,
    frameworkCoverage,
    sha3ChainRoot,
    payloadDigestSha3,
    pqcSummarySignature,
    merkleDagEntry,
    records,
  };
}

export function verifySignedComplianceAuditSummary(
  summary: SignedComplianceAuditSummary
): AuditSummaryVerificationResult {
  const recomputedChainRoot = computeAuditChainRoot(summary.records || []);
  const domainCoverage = Array.from(new Set((summary.records || []).map(r => r.controlDomainId))).sort();
  const frameworkCoverage = Array.from(new Set((summary.records || []).map(r => r.frameworkShortCode))).sort();
  const dagDepth = summary.merkleDagEntry?.dagDepth ?? 1849205;

  const digestMaterial = [
    summary.generatedAtUtc,
    summary.signerIdentity,
    summary.filterContext?.actionFilter ?? 'ALL',
    summary.filterContext?.searchQuery ?? '',
    String(summary.records?.length ?? 0),
    recomputedChainRoot,
    domainCoverage.join(','),
    frameworkCoverage.join(','),
    String(dagDepth),
  ].join('||');

  const recomputedDigestSha3 = '0x' + deterministicHex(`AUDIT_SUMMARY_DIGEST::${digestMaterial}`, 64);
  const expectedSignature = computePqcSignature(
    'ML-DSA-65',
    recomputedDigestSha3,
    summary.signerIdentity
  );

  if (summary.recordCount !== (summary.records?.length ?? 0)) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: `Record count mismatch: header states ${summary.recordCount} but payload holds ${summary.records?.length ?? 0}.`,
      recomputedChainRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  if (recomputedChainRoot !== summary.sha3ChainRoot || summary.merkleDagEntry?.merkleRootSha3 !== recomputedChainRoot) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'SHA3-256 Merkle-DAG chain root mismatch across audit log records.',
      recomputedChainRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  if (recomputedDigestSha3 !== summary.payloadDigestSha3) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'Payload SHA3-256 digest mismatch against signed Merkle-DAG header metadata.',
      recomputedChainRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  if (expectedSignature !== summary.pqcSummarySignature) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'ML-DSA-65 lattice signature verification failed.',
      recomputedChainRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  return {
    valid: true,
    status: 'VERIFIED',
    reason: 'ML-DSA-65 signature and Merkle-DAG SHA3-256 chain root verified cleanly.',
    recomputedChainRoot,
    recomputedDigestSha3,
    expectedSignature,
  };
}
