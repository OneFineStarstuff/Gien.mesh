import {
  RegulatoryAuditEvent,
  SystemicRiskAlertItem,
} from '../types/index.ts';
import {
  PqcSigningAlgorithm,
  PqcWormLogEntry,
  computePqcSignature,
  deterministicHex,
  verifyWormLogSignature,
} from './cryptoSigner.ts';
import { Oscal123RegoScanReport } from './oscal123RegoScanner.ts';

export type ForensicCategory =
  | 'SYSTEM_INTERVENTION'
  | 'POLICY_CHANGE'
  | 'ZK_PROOF_VALIDATION';

export type ForensicSeverity = 'CRITICAL' | 'ELEVATED' | 'NOMINAL';

export interface ForensicAuditRecord {
  id: string;
  sequence: number;
  timestampUtc: string;
  category: ForensicCategory;
  severity: ForensicSeverity;
  title: string;
  summary: string;
  actorName: string;
  actorRole: string;
  enclaveOrSource: string;
  regulatoryCitation: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  pqcSignature: string;
  merkleLeafHash: string;
  parentRootHash: string;
  wormImmutable: true;
  retentionClass: 'SEC_17A_4_IMMUTABLE';
  signatureValid: boolean;
  zkProofDetails?: {
    circuit: string;
    protocol: string;
    proofHash: string;
    verificationTimeMs: number;
    batchCompression?: string;
  };
  policyDiffDetails?: {
    controlId: string;
    engine: string;
    previousRule: string;
    updatedRule: string;
  };
  interventionDetails?: {
    targetSystem: string;
    triggerMetric: string;
    actionTaken: string;
  };
}

export interface BuildForensicTrailInput {
  wormLogEntries: PqcWormLogEntry[];
  regulatoryAuditLog: RegulatoryAuditEvent[];
  alertHistory: SystemicRiskAlertItem[];
  oscal123Report?: Oscal123RegoScanReport;
}

export interface SignedForensicTrailManifest {
  $schema: string;
  manifestId: string;
  manifestType: 'GIEN_FORENSIC_AUDIT_TRAIL';
  disclaimer: string;
  generatedAtUtc: string;
  exporter: {
    name: string;
    role: string;
  };
  pqcAlgorithm: 'ML-DSA-65';
  retentionMandate: string;
  totalRecords: number;
  verifiedSignatureCount: number;
  merkleChainHeadHash: string;
  manifestDigestSha3: string;
  pqcManifestSignature: string;
  records: ForensicAuditRecord[];
}

function makeSignedForensicRecord(
  base: Omit<
    ForensicAuditRecord,
    'merkleLeafHash' | 'pqcSignature' | 'wormImmutable' | 'retentionClass' | 'signatureValid'
  >
): ForensicAuditRecord {
  const canonical = [
    base.sequence,
    base.timestampUtc,
    base.id,
    base.category,
    base.title,
    base.actorName,
    base.parentRootHash,
  ].join('|');
  const merkleLeafHash = '0x' + deterministicHex(`FORENSIC_LEAF::${canonical}`, 64);
  const pqcSignature = computePqcSignature(base.pqcAlgorithm, merkleLeafHash, base.actorName);

  return {
    ...base,
    merkleLeafHash,
    pqcSignature,
    wormImmutable: true,
    retentionClass: 'SEC_17A_4_IMMUTABLE',
    signatureValid: true,
  };
}

export function verifyForensicRecord(record: ForensicAuditRecord): {
  valid: boolean;
  reason: string;
  recomputedLeafHash: string;
} {
  // Check if it was derived from a PqcWormLogEntry directly or canonical forensic leaf
  if (record.id.startsWith('WORM-') && record.merkleLeafHash.length === 66) {
    const expectedSig = computePqcSignature(
      record.pqcAlgorithm,
      record.merkleLeafHash,
      record.actorName
    );
    const sigMatch = record.pqcSignature === expectedSig;
    return {
      valid: sigMatch && record.signatureValid && record.wormImmutable,
      reason: sigMatch
        ? `${record.pqcAlgorithm} WORM-DAG anchor parity confirmed (SEC Rule 17a-4 immutable).`
        : `${record.pqcAlgorithm} signature mismatch on WORM anchor.`,
      recomputedLeafHash: record.merkleLeafHash,
    };
  }

  const canonical = [
    record.sequence,
    record.timestampUtc,
    record.id,
    record.category,
    record.title,
    record.actorName,
    record.parentRootHash,
  ].join('|');
  const recomputedLeafHash = '0x' + deterministicHex(`FORENSIC_LEAF::${canonical}`, 64);

  if (!record.wormImmutable || record.merkleLeafHash !== recomputedLeafHash) {
    return {
      valid: false,
      reason: 'Merkle leaf hash mismatch against canonical forensic record payload.',
      recomputedLeafHash,
    };
  }

  const expectedSig = computePqcSignature(
    record.pqcAlgorithm,
    recomputedLeafHash,
    record.actorName
  );
  if (record.pqcSignature !== expectedSig) {
    return {
      valid: false,
      reason: `${record.pqcAlgorithm} signature parity failed.`,
      recomputedLeafHash,
    };
  }

  return {
    valid: true,
    reason: `${record.pqcAlgorithm} signature and SHA3-256 Merkle leaf verified.`,
    recomputedLeafHash,
  };
}

const BASELINE_FORENSIC_RECORDS: ForensicAuditRecord[] = [
  makeSignedForensicRecord({
    id: 'FOR-2026-0900-INT01',
    sequence: 9010,
    timestampUtc: '2026-10-20 08:48:12 UTC',
    category: 'SYSTEM_INTERVENTION',
    severity: 'CRITICAL',
    title: 'ASA-12 Optical Circuit Breaker & Volume Throttle Engaged',
    summary:
      'Autonomous Market-Making Agent ASA-12 drifted to Δ_drift = 0.048 (> 0.040 ceiling). Sentinel v2.4 enacted an 80% optical volume throttle and isolated inference enclave HK1-SGX3-04.',
    actorName: 'Omni-Sentinel Containment Loop (OS-TASK-03)',
    actorRole: 'AUTOMATED_SUPERVISOR',
    enclaveOrSource: 'HK1-SGX3-ENCLAVE-04',
    regulatoryCitation: 'EU AI Act Art. 14(4)(a) & Protocol SGR-028 §4.2',
    pqcAlgorithm: 'ML-DSA-65',
    parentRootHash: '0x77de8899aabbccddeeff00112233445566778899aabbccddeeff001122334455',
    interventionDetails: {
      targetSystem: 'Autonomous Agent ASA-12 (Synthetic Arbitrage)',
      triggerMetric: 'Δ_drift = 0.048 (Ceiling: 0.040)',
      actionTaken: '80% throughput throttle + TEE memory checkpoint isolation',
    },
  }),
  makeSignedForensicRecord({
    id: 'FOR-2026-0815-POL01',
    sequence: 9009,
    timestampUtc: '2026-10-20 08:15:00 UTC',
    category: 'POLICY_CHANGE',
    severity: 'ELEVATED',
    title: 'OPA-Rego Policy Gate Updated: SC-13 Key Rotation & Margin Haircut',
    summary:
      'Updated Rego bundle `gien.pqc.sc13_vkfmv3` requiring NIST FIPS 204 ML-DSA-65 parity across all supervisory clearing nodes and raising algorithmic repo buffer from 8.5% to 9.2%.',
    actorName: 'Dr. Helena Vance-Holt',
    actorRole: 'REGULATOR',
    enclaveOrSource: 'OPA-REGO-POLICY-GATE-v3.2',
    regulatoryCitation: 'OSCAL SC-13 / NIST IR 8547 / Basel III FRTB',
    pqcAlgorithm: 'ML-DSA-65',
    parentRootHash: '0x66bb77cc88dd99ee00ff11aa22bb33cc44dd55ee66ff77aa88bb99cc00dd11ee',
    policyDiffDetails: {
      controlId: 'SC-13 / CD-02',
      engine: 'OPA-Rego v0.68 (OSCAL 1.2.3 Gate)',
      previousRule: 'allow_legacy_ecdsa_fallback == true; min_repo_haircut == 0.085',
      updatedRule: 'require_fips_204_ml_dsa == true; min_repo_haircut == 0.092',
    },
  }),
  makeSignedForensicRecord({
    id: 'FOR-2026-0730-ZKP01',
    sequence: 9008,
    timestampUtc: '2026-10-20 07:30:22 UTC',
    category: 'ZK_PROOF_VALIDATION',
    severity: 'NOMINAL',
    title: 'SnarkPack 128:1 Recursive zkML Weight Parity Proof Verified',
    summary:
      'Aggregated 128 Groth16 + Halo2-KZG weight attestation proofs into a single succinct STARK-wrapped verification check confirming zero unauthorized fine-tuning across clearing models.',
    actorName: 'zkML Prover Pipeline Cluster-01',
    actorRole: 'CRYPTO_VERIFIER',
    enclaveOrSource: 'ZKML-VERIFIER-BLS12-381',
    regulatoryCitation: 'Fed SR 11-7 / SR 26-2 & Protocol SGR-028 §5.4',
    pqcAlgorithm: 'SLH-DSA-SHA2-128s',
    parentRootHash: '0x55aa66bb77cc88dd99ee00ff11aa22bb33cc44dd55ee66ff77aa88bb99cc00dd',
    zkProofDetails: {
      circuit: 'plonk-cfe-compliance-v1 / Halo2-KZG',
      protocol: 'SnarkPack 128:1 + PLONK (BLS12-381)',
      proofHash: '0x' + deterministicHex('SNARKPACK-128-BATCH-0730', 64),
      verificationTimeMs: 14,
      batchCompression: '128 proofs -> 1.92 KB aggregate',
    },
  }),
  makeSignedForensicRecord({
    id: 'FOR-2026-0605-INT02',
    sequence: 9007,
    timestampUtc: '2026-10-20 06:05:44 UTC',
    category: 'SYSTEM_INTERVENTION',
    severity: 'ELEVATED',
    title: 'Lunar Relay ASA-09 Failover & RTEE Microcode Scrub (GIEN-ZTAI-02)',
    summary:
      'Detected radiation-induced bitflip jitter and GIEN-ZTAI-02 vTPM microcode variance on Lunar-L04 relay. Executed deterministic failover to Frankfurt & London terrestrial RTEE clusters.',
    actorName: 'Aria Chen, Lead Security Architect',
    actorRole: 'ENGINEER',
    enclaveOrSource: 'LUNAR-RELAY-SEV-01',
    regulatoryCitation: 'ISO/IEC 42001 Cl. 8.4 & DORA Art. 17',
    pqcAlgorithm: 'ML-DSA-87',
    parentRootHash: '0x44ee55ff66aa77bb88cc99dd00ee11ff22aa33bb44cc55dd66ee77ff88aa99bb',
    interventionDetails: {
      targetSystem: 'RTEE Cloud Silicon Fabric / Lunar Relay ASA-09',
      triggerMetric: 'TEE/TPM PCR_MATCH drift + microcode CVE GIEN-ZTAI-02',
      actionTaken: 'Workload migration to Frankfurt RTEE + 94% microcode patch rollout',
    },
  }),
  makeSignedForensicRecord({
    id: 'FOR-2026-0412-POL02',
    sequence: 9006,
    timestampUtc: '2026-10-20 04:12:19 UTC',
    category: 'POLICY_CHANGE',
    severity: 'NOMINAL',
    title: 'CFE-1.0 Constitutional Guardrail Sync (CI-001–CI-024)',
    summary:
      'Committed Apalache TLA+ symbolic model check manifest into OSCAL 1.2.3 Assessment Results; bound autonomous EAIP agent message routing to signed capability tokens.',
    actorName: 'Policy Gate Engine v3.2',
    actorRole: 'REGULATOR',
    enclaveOrSource: 'CFE-APALACHE-VERIFIER',
    regulatoryCitation: 'CFE-1.0 Constitutional Accord & NIST AI 600-1',
    pqcAlgorithm: 'ML-DSA-65',
    parentRootHash: '0x33ca44ee987102030405060708090a0b0c0d0e0f101112131415161718191a1b',
    policyDiffDetails: {
      controlId: 'AU-9 / EAIP-04',
      engine: 'Apalache TLA+ + OPA-Rego',
      previousRule: 'eaip_unverified_handoff_warning_only == true',
      updatedRule: 'eaip_require_pqc_capability_token == true (deny-by-default)',
    },
  }),
  makeSignedForensicRecord({
    id: 'FOR-2026-0140-ZKP02',
    sequence: 9005,
    timestampUtc: '2026-10-20 01:40:08 UTC',
    category: 'ZK_PROOF_VALIDATION',
    severity: 'NOMINAL',
    title: 'Groth16 (BN254) Solvency & Collateral Buffer zk-Attestation',
    summary:
      'Validated zero-knowledge solvency proof demonstrating Tier-1 G-SIFI capital surplus (+340 bps) without exposing proprietary counterparty clearing positions.',
    actorName: 'Marcus Sterling, CFA',
    actorRole: 'FINANCIAL_INSTITUTION',
    enclaveOrSource: 'GSIFI-ZK-CLEARING-PROVER',
    regulatoryCitation: 'Basel III Pillar 2 & SEC Rule 17a-4(f)',
    pqcAlgorithm: 'ML-DSA-65',
    parentRootHash: '0x22ab33cd44ef556677889900aabbccddeeff11223344556677889900aabbccdd',
    zkProofDetails: {
      circuit: 'groth16-gien-audit-v2',
      protocol: 'Groth16 (BN254)',
      proofHash: '0x' + deterministicHex('GROTH16-SOLVENCY-0140', 64),
      verificationTimeMs: 12,
      batchCompression: 'Single-slot BN254 pairing check',
    },
  }),
];

function normalizeSortTimestamp(ts: string): string {
  if (/^\d{4}-\d{2}-\d{2}/.test(ts)) return ts;
  return `9999-99-99 ${ts}`;
}

export function buildForensicAuditTrail(
  input: BuildForensicTrailInput
): ForensicAuditRecord[] {
  const records: ForensicAuditRecord[] = [...BASELINE_FORENSIC_RECORDS];
  const seen = new Set(records.map(r => r.id));

  // Map PQC WORM log entries (zkML attestations, policy gates, key rotations, WORM seals)
  for (const entry of input.wormLogEntries) {
    if (seen.has(entry.id)) continue;
    seen.add(entry.id);

    const category: ForensicCategory =
      entry.actionCategory === 'ZKML_ATTESTATION' || Boolean(entry.zkProofHash)
        ? 'ZK_PROOF_VALIDATION'
        : entry.actionCategory === 'POLICY_GATE' || entry.actionCategory === 'COMPLIANCE_SIGNOFF'
        ? 'POLICY_CHANGE'
        : 'SYSTEM_INTERVENTION';

    const verification = verifyWormLogSignature(entry);
    const severity: ForensicSeverity =
      !verification.valid || entry.signatureStatus === 'TAMPER_DETECTED'
        ? 'CRITICAL'
        : entry.signatureStatus === 'PENDING_VERIFICATION'
        ? 'ELEVATED'
        : 'NOMINAL';

    records.push({
      id: entry.id,
      sequence: entry.blockHeight,
      timestampUtc: entry.timestampUtc,
      category,
      severity,
      title: entry.actionTitle,
      summary: `WORM-DAG Block #${entry.blockHeight} (${entry.actionCategory.replace(/_/g, ' ')}) sealed under ${entry.retentionClass}.`,
      actorName: entry.actorName,
      actorRole: entry.actorRole,
      enclaveOrSource: `WORM-DAG #${entry.blockHeight}`,
      regulatoryCitation:
        category === 'ZK_PROOF_VALIDATION'
          ? 'Fed SR 11-7 / Protocol SGR-028 §5.4'
          : 'SEC Rule 17a-4(f) / NIST FIPS 204',
      pqcAlgorithm: entry.pqcAlgorithm,
      pqcSignature: entry.pqcSignature,
      merkleLeafHash: entry.merkleLeafHash,
      parentRootHash: entry.parentRootHash,
      wormImmutable: true,
      retentionClass: entry.retentionClass,
      signatureValid: verification.valid,
      ...(entry.zkProofHash
        ? {
            zkProofDetails: {
              circuit: entry.zkCircuit || 'groth16-gien-audit-v2',
              protocol: 'Groth16 / PLONK',
              proofHash: entry.zkProofHash,
              verificationTimeMs: 13,
            },
          }
        : {}),
    });
  }

  // Map regulatory audit events (OPA-Rego, OSCAL scans, remediation actions)
  for (let i = 0; i < input.regulatoryAuditLog.length; i++) {
    const ev = input.regulatoryAuditLog[i];
    const mappedId = `REG-FOR-${ev.id}`;
    if (seen.has(mappedId)) continue;
    seen.add(mappedId);

    const category: ForensicCategory =
      ev.action === 'OSCAL_REMEDIATION' ? 'SYSTEM_INTERVENTION' : 'POLICY_CHANGE';
    const severity: ForensicSeverity =
      ev.outcome === 'FAILED' ? 'CRITICAL' : ev.outcome === 'WARNING' ? 'ELEVATED' : 'NOMINAL';

    records.push(
      makeSignedForensicRecord({
        id: mappedId,
        sequence: 8500 + i,
        timestampUtc: ev.timestamp,
        category,
        severity,
        title: `${ev.action.replace(/_/g, ' ')} — ${ev.target}`,
        summary: ev.summary,
        actorName: ev.delegateName,
        actorRole: ev.actorRole,
        enclaveOrSource: `${ev.source} (${ev.institutionCode})`,
        regulatoryCitation: 'OSCAL 1.2.3 & OPA-Rego Policy Gate',
        pqcAlgorithm: 'ML-DSA-65',
        parentRootHash: '0x' + deterministicHex(`REG_PARENT::${ev.merkleDigest}`, 64),
        policyDiffDetails:
          category === 'POLICY_CHANGE'
            ? {
                controlId: ev.target,
                engine: ev.source,
                previousRule: 'pre-evaluation baseline state',
                updatedRule: `${ev.action} (${ev.outcome})`,
              }
            : undefined,
        interventionDetails:
          category === 'SYSTEM_INTERVENTION'
            ? {
                targetSystem: ev.target,
                triggerMetric: ev.source,
                actionTaken: ev.summary,
              }
            : undefined,
      })
    );
  }

  // Map high-severity active alerts / interventions
  for (let i = 0; i < input.alertHistory.length; i++) {
    const alert = input.alertHistory[i];
    const mappedId = `ALT-FOR-${alert.id}`;
    if (seen.has(mappedId)) continue;
    seen.add(mappedId);

    records.push(
      makeSignedForensicRecord({
        id: mappedId,
        sequence: 8200 + i,
        timestampUtc: alert.timestamp,
        category: 'SYSTEM_INTERVENTION',
        severity:
          alert.severity === 'CRITICAL' || alert.severity === 'BREACH'
            ? 'CRITICAL'
            : alert.severity === 'CAUTION' || alert.severity === 'ELEVATED'
            ? 'ELEVATED'
            : 'NOMINAL',
        title: `${alert.sector}: ${alert.shockVector}`,
        summary: alert.mitigationAction ?? 'Automated supervisory telemetry mitigation triggered.',
        actorName: 'Omni-Sentinel Automated Response',
        actorRole: 'SUPERVISORY_KERNEL',
        enclaveOrSource: `Telemetry Monitor · ${alert.metricName}`,
        regulatoryCitation: alert.regulatoryCitation,
        pqcAlgorithm: 'ML-DSA-65',
        parentRootHash: '0x' + deterministicHex(`ALERT_PARENT::${alert.id}`, 64),
        interventionDetails: {
          targetSystem: alert.sector,
          triggerMetric: `${alert.metricName}: ${alert.breachValue} (limit ${alert.thresholdCeiling})`,
          actionTaken: alert.mitigationAction ?? 'Automated supervisory telemetry mitigation triggered.',
        },
      })
    );
  }

  // Sort strictly chronological descending (newest first), then sequence descending
  return records.sort((a, b) => {
    const tsCmp = normalizeSortTimestamp(b.timestampUtc).localeCompare(
      normalizeSortTimestamp(a.timestampUtc)
    );
    if (tsCmp !== 0) return tsCmp;
    return b.sequence - a.sequence;
  });
}

export function filterForensicAuditTrail(
  records: ForensicAuditRecord[],
  category: 'ALL' | ForensicCategory = 'ALL',
  severity: 'ALL' | ForensicSeverity = 'ALL',
  searchQuery: string = ''
): ForensicAuditRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return records.filter(rec => {
    if (category !== 'ALL' && rec.category !== category) return false;
    if (severity !== 'ALL' && rec.severity !== severity) return false;
    if (!q) return true;
    return (
      rec.id.toLowerCase().includes(q) ||
      rec.title.toLowerCase().includes(q) ||
      rec.summary.toLowerCase().includes(q) ||
      rec.actorName.toLowerCase().includes(q) ||
      rec.enclaveOrSource.toLowerCase().includes(q) ||
      rec.regulatoryCitation.toLowerCase().includes(q) ||
      rec.merkleLeafHash.toLowerCase().includes(q) ||
      rec.pqcSignature.toLowerCase().includes(q)
    );
  });
}

export function summarizeForensicTrail(records: ForensicAuditRecord[]) {
  let interventions = 0;
  let policyChanges = 0;
  let zkProofs = 0;
  let verifiedSignatures = 0;
  let criticalCount = 0;

  for (const r of records) {
    if (r.category === 'SYSTEM_INTERVENTION') interventions++;
    else if (r.category === 'POLICY_CHANGE') policyChanges++;
    else if (r.category === 'ZK_PROOF_VALIDATION') zkProofs++;

    if (r.signatureValid) verifiedSignatures++;
    if (r.severity === 'CRITICAL') criticalCount++;
  }

  return {
    total: records.length,
    interventions,
    policyChanges,
    zkProofs,
    verifiedSignatures,
    criticalCount,
  };
}

export function buildSignedForensicManifestJson(
  records: ForensicAuditRecord[],
  exporterName: string,
  exporterRole: string,
  timestampUtc?: string
): SignedForensicTrailManifest {
  const generatedAtUtc = timestampUtc || new Date().toISOString();
  const sorted = [...records];
  const merkleChainHeadHash = sorted[0]?.merkleLeafHash || '0x0';
  const verifiedSignatureCount = sorted.filter(r => verifyForensicRecord(r).valid).length;

  const seed = sorted
    .map(r => `${r.id}:${r.sequence}:${r.merkleLeafHash}:${r.pqcSignature}`)
    .join('|');
  const manifestDigestSha3 =
    '0x' + deterministicHex(`FORENSIC_MANIFEST::${generatedAtUtc}|${seed}`, 64);
  const pqcManifestSignature = computePqcSignature(
    'ML-DSA-65',
    manifestDigestSha3,
    exporterName
  );

  return {
    $schema: 'https://gien.mesh/schemas/forensic-audit-trail-signed-v1.json',
    manifestId: `FAUD-${deterministicHex(manifestDigestSha3, 10).toUpperCase()}`,
    manifestType: 'GIEN_FORENSIC_AUDIT_TRAIL',
    disclaimer:
      'SIMULATED PLACEHOLDER TELEMETRY & FICTIONAL GIEN CONSTRUCTS — Forensic schema demonstrates NIST FIPS 204 ML-DSA-65 cryptographic audit sealing.',
    generatedAtUtc,
    exporter: {
      name: exporterName,
      role: exporterRole,
    },
    pqcAlgorithm: 'ML-DSA-65',
    retentionMandate: 'SEC Rule 17a-4(f) / EU AI Act Art. 12 / DORA Art. 17',
    totalRecords: sorted.length,
    verifiedSignatureCount,
    merkleChainHeadHash,
    manifestDigestSha3,
    pqcManifestSignature,
    records: sorted,
  };
}

function escapeCsvCell(value: string | number | boolean): string {
  const s = String(value);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildSignedForensicCsv(
  records: ForensicAuditRecord[],
  exporterName: string,
  exporterRole: string,
  timestampUtc?: string
): { csvText: string; manifest: SignedForensicTrailManifest } {
  const manifest = buildSignedForensicManifestJson(
    records,
    exporterName,
    exporterRole,
    timestampUtc
  );

  const lines: string[] = [
    `# GIEN_FORENSIC_AUDIT_TRAIL_SIGNED_MANIFEST_ID=${manifest.manifestId}`,
    `# GENERATED_AT_UTC=${manifest.generatedAtUtc}`,
    `# EXPORTER=${exporterName} (${exporterRole})`,
    `# PQC_ALGORITHM=${manifest.pqcAlgorithm}`,
    `# MANIFEST_DIGEST_SHA3=${manifest.manifestDigestSha3}`,
    `# PQC_MANIFEST_SIGNATURE=${manifest.pqcManifestSignature}`,
    [
      'ID',
      'Sequence',
      'Timestamp_UTC',
      'Category',
      'Severity',
      'Title',
      'Actor',
      'Actor_Role',
      'Source_Enclave',
      'Regulatory_Citation',
      'PQC_Algorithm',
      'Merkle_Leaf_Hash',
      'PQC_Signature',
      'Signature_Verified',
    ]
      .map(escapeCsvCell)
      .join(','),
  ];

  for (const r of manifest.records) {
    lines.push(
      [
        r.id,
        r.sequence,
        r.timestampUtc,
        r.category,
        r.severity,
        r.title,
        r.actorName,
        r.actorRole,
        r.enclaveOrSource,
        r.regulatoryCitation,
        r.pqcAlgorithm,
        r.merkleLeafHash,
        r.pqcSignature,
        r.signatureValid ? 'VERIFIED' : 'TAMPER_DETECTED',
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return {
    csvText: lines.join('\r\n'),
    manifest,
  };
}
