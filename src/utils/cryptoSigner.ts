export type ZkCircuitId = 'groth16-gien-audit-v2' | 'plonk-cfe-compliance-v1';
export type PqcSigningAlgorithm = 'ML-DSA-65' | 'ML-DSA-87' | 'SLH-DSA-SHA2-128s';

export interface ZkSnarkProof {
  proofId: string;
  circuit: ZkCircuitId;
  protocol: 'Groth16 (BN254)' | 'PLONK (BLS12-381)';
  eventId: string;
  actionTitle: string;
  actorRole: string;
  signerName: string;
  createdAtUtc: string;
  pi_a: [string, string];
  pi_b: [[string, string], [string, string]];
  pi_c: [string, string];
  publicSignals: string[];
  proofHash: string;
  verified: boolean;
  verificationTimeMs: number;
}

export interface PqcWormLogEntry {
  id: string;
  blockHeight: number;
  timestampUtc: string;
  eventId: string;
  actionCategory: 'COMPLIANCE_SIGNOFF' | 'WORM_SEAL' | 'ZKML_ATTESTATION' | 'POLICY_GATE' | 'KEY_ROTATION';
  actionTitle: string;
  actorName: string;
  actorRole: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  pqcSignature: string;
  merkleLeafHash: string;
  parentRootHash: string;
  wormLocked: true;
  retentionClass: 'SEC_17A_4_IMMUTABLE';
  signatureStatus: 'VERIFIED' | 'PENDING_VERIFICATION' | 'TAMPER_DETECTED';
  zkProofHash?: string;
  zkCircuit?: string;
}

export interface WormVerificationResult {
  valid: boolean;
  status: 'VERIFIED' | 'TAMPER_DETECTED';
  reason: string;
  recomputedLeafHash: string;
}

/**
 * Deterministic 64-bit mixing hash outputting hex characters of exact requested length.
 * Runs synchronously in both browser and Node unit tests.
 */
export function deterministicHex(seed: string, length = 64): string {
  let h1 = 0xdeadbeef ^ seed.length;
  let h2 = 0x41c6ce57 ^ seed.length;
  let out = '';
  let round = 0;

  while (out.length < length) {
    const chunkSeed = `${seed}::round=${round}`;
    for (let i = 0; i < chunkSeed.length; i++) {
      const ch = chunkSeed.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

    const p1 = (h1 >>> 0).toString(16).padStart(8, '0');
    const p2 = (h2 >>> 0).toString(16).padStart(8, '0');
    out += p1 + p2;
    round++;
  }

  return out.slice(0, length);
}

export function generateSimulatedZkSnarkProof(input: {
  eventId: string;
  actionTitle: string;
  actorRole: string;
  signerName: string;
  circuit?: ZkCircuitId;
  timestampUtc?: string;
  nonce?: number;
}): ZkSnarkProof {
  const circuit: ZkCircuitId = input.circuit || 'groth16-gien-audit-v2';
  const protocol: ZkSnarkProof['protocol'] =
    circuit === 'plonk-cfe-compliance-v1' ? 'PLONK (BLS12-381)' : 'Groth16 (BN254)';
  const createdAtUtc = input.timestampUtc || new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const nonce = input.nonce ?? 1;

  const baseSeed = `${circuit}|${input.eventId}|${input.actionTitle}|${input.actorRole}|${input.signerName}|${nonce}`;
  const proofHash = '0x' + deterministicHex(`${baseSeed}|proofHash`, 64);

  const pi_a: [string, string] = [
    '0x' + deterministicHex(`${baseSeed}|pi_a_0`, 64),
    '0x' + deterministicHex(`${baseSeed}|pi_a_1`, 64),
  ];

  const pi_b: [[string, string], [string, string]] = [
    [
      '0x' + deterministicHex(`${baseSeed}|pi_b_00`, 64),
      '0x' + deterministicHex(`${baseSeed}|pi_b_01`, 64),
    ],
    [
      '0x' + deterministicHex(`${baseSeed}|pi_b_10`, 64),
      '0x' + deterministicHex(`${baseSeed}|pi_b_11`, 64),
    ],
  ];

  const pi_c: [string, string] = [
    '0x' + deterministicHex(`${baseSeed}|pi_c_0`, 64),
    '0x' + deterministicHex(`${baseSeed}|pi_c_1`, 64),
  ];

  const publicSignals = [
    '0x' + deterministicHex(`event:${input.eventId}`, 32),
    '0x' + deterministicHex(`role:${input.actorRole}`, 32),
    '0x' + deterministicHex(`vk:vkFMv3`, 32),
    '1', // invariant_satisfied = true
  ];

  const verificationTimeMs = 11 + (parseInt(deterministicHex(baseSeed, 4), 16) % 18);

  return {
    proofId: `ZK-${deterministicHex(baseSeed, 8).toUpperCase()}`,
    circuit,
    protocol,
    eventId: input.eventId,
    actionTitle: input.actionTitle,
    actorRole: input.actorRole,
    signerName: input.signerName,
    createdAtUtc,
    pi_a,
    pi_b,
    pi_c,
    publicSignals,
    proofHash,
    verified: true,
    verificationTimeMs,
  };
}

export function computeWormLeafHash(fields: {
  blockHeight: number;
  timestampUtc: string;
  eventId: string;
  actionCategory: PqcWormLogEntry['actionCategory'];
  actionTitle: string;
  actorName: string;
  actorRole: string;
  parentRootHash: string;
  zkProofHash?: string;
}): string {
  const canonical = [
    fields.blockHeight,
    fields.timestampUtc,
    fields.eventId,
    fields.actionCategory,
    fields.actionTitle,
    fields.actorName,
    fields.actorRole,
    fields.parentRootHash,
    fields.zkProofHash || 'NONE',
  ].join('|');

  return '0x' + deterministicHex(`WORM_LEAF::${canonical}`, 64);
}

export function computePqcSignature(
  pqcAlgorithm: PqcSigningAlgorithm,
  merkleLeafHash: string,
  actorName: string
): string {
  return `${pqcAlgorithm}::0x${deterministicHex(`SIG::${pqcAlgorithm}|${merkleLeafHash}|${actorName}`, 48)}`;
}

export function signGovernanceAction(input: {
  eventId: string;
  actionTitle: string;
  actionCategory?: PqcWormLogEntry['actionCategory'];
  actorName: string;
  actorRole: string;
  pqcAlgorithm?: PqcSigningAlgorithm;
  previousEntry?: PqcWormLogEntry;
  zkProof?: ZkSnarkProof;
  timestampUtc?: string;
  idOverride?: string;
}): PqcWormLogEntry {
  const blockHeight = input.previousEntry ? input.previousEntry.blockHeight + 1 : 1849205;
  const parentRootHash = input.previousEntry
    ? input.previousEntry.merkleLeafHash
    : '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a';
  const timestampUtc = input.timestampUtc || new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const actionCategory = input.actionCategory || 'COMPLIANCE_SIGNOFF';
  const pqcAlgorithm: PqcSigningAlgorithm = input.pqcAlgorithm || 'ML-DSA-65';

  const merkleLeafHash = computeWormLeafHash({
    blockHeight,
    timestampUtc,
    eventId: input.eventId,
    actionCategory,
    actionTitle: input.actionTitle,
    actorName: input.actorName,
    actorRole: input.actorRole,
    parentRootHash,
    zkProofHash: input.zkProof?.proofHash,
  });

  const pqcSignature = computePqcSignature(pqcAlgorithm, merkleLeafHash, input.actorName);
  const id = input.idOverride || `WORM-${blockHeight}-${deterministicHex(merkleLeafHash, 4).toUpperCase()}`;

  return {
    id,
    blockHeight,
    timestampUtc,
    eventId: input.eventId,
    actionCategory,
    actionTitle: input.actionTitle,
    actorName: input.actorName,
    actorRole: input.actorRole,
    pqcAlgorithm,
    pqcSignature,
    merkleLeafHash,
    parentRootHash,
    wormLocked: true,
    retentionClass: 'SEC_17A_4_IMMUTABLE',
    signatureStatus: 'VERIFIED',
    zkProofHash: input.zkProof?.proofHash,
    zkCircuit: input.zkProof?.circuit,
  };
}

export function verifyWormLogSignature(entry: PqcWormLogEntry): WormVerificationResult {
  const recomputedLeafHash = computeWormLeafHash({
    blockHeight: entry.blockHeight,
    timestampUtc: entry.timestampUtc,
    eventId: entry.eventId,
    actionCategory: entry.actionCategory,
    actionTitle: entry.actionTitle,
    actorName: entry.actorName,
    actorRole: entry.actorRole,
    parentRootHash: entry.parentRootHash,
    zkProofHash: entry.zkProofHash,
  });

  if (!entry.wormLocked) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'SEC Rule 17a-4 WORM immutability flag is not locked.',
      recomputedLeafHash,
    };
  }

  if (entry.merkleLeafHash !== recomputedLeafHash) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'Merkle leaf hash mismatch against canonical block payload.',
      recomputedLeafHash,
    };
  }

  const expectedSig = computePqcSignature(entry.pqcAlgorithm, recomputedLeafHash, entry.actorName);
  if (entry.pqcSignature !== expectedSig) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: `${entry.pqcAlgorithm} signature digest failed cryptographic parity check.`,
      recomputedLeafHash,
    };
  }

  return {
    valid: true,
    status: 'VERIFIED',
    reason: `${entry.pqcAlgorithm} NIST FIPS 204/205 signature and WORM Merkle leaf hash verified.`,
    recomputedLeafHash,
  };
}

export const SIGNABLE_AUDIT_ACTIONS: Array<{
  eventId: string;
  title: string;
  category: PqcWormLogEntry['actionCategory'];
  frameworkRef: string;
}> = [
  {
    eventId: 'EVT-108',
    title: 'Ratify SGR-028 Final 24h WORM Merkle-DAG Cycle Seal (#1849204)',
    category: 'WORM_SEAL',
    frameworkRef: 'SEC Rule 17a-4 & Protocol SGR-028',
  },
  {
    eventId: 'EVT-104',
    title: 'Approve OPA-Rego Cross-Border Compliance Gate (CD-01..CD-10)',
    category: 'POLICY_GATE',
    frameworkRef: 'EU AI Act Art. 9-15 & DORA Chapter II',
  },
  {
    eventId: 'EVT-103',
    title: 'Co-Sign SnarkPack 128:1 zkML Inference Parity Batch Proof',
    category: 'ZKML_ATTESTATION',
    frameworkRef: 'Fed SR 11-7 / SR 26-2 Model Governance',
  },
  {
    eventId: 'EVT-106',
    title: 'Authorize Lattice Key Rotation vkFMv2 -> vkFMv3 Quorum Ratification',
    category: 'KEY_ROTATION',
    frameworkRef: 'NIST FIPS 204 ML-DSA-65',
  },
  {
    eventId: 'EVT-107',
    title: 'Attest Intel TDX & AMD SEV-SNP Remote Enclave PCR Parity',
    category: 'COMPLIANCE_SIGNOFF',
    frameworkRef: 'ISO/IEC 42001 & GIEN-ZTAI-02',
  },
];

export function buildInitialWormLogEntries(): PqcWormLogEntry[] {
  const genesisProof = generateSimulatedZkSnarkProof({
    eventId: 'EVT-101',
    actionTitle: 'WORM Merkle-DAG Block #1849200 Genesis Anchor',
    actorRole: 'REGULATOR',
    signerName: 'Dr. Helena Vance-Holt',
    timestampUtc: '2026-10-20 03:15:00 UTC',
  });

  const e1 = signGovernanceAction({
    idOverride: 'WORM-1849200',
    eventId: 'EVT-101',
    actionTitle: 'WORM Merkle-DAG Block #1849200 Genesis Anchor (148 telemetry records)',
    actionCategory: 'WORM_SEAL',
    actorName: 'Dr. Helena Vance-Holt',
    actorRole: 'REGULATOR',
    pqcAlgorithm: 'ML-DSA-65',
    zkProof: genesisProof,
    timestampUtc: '2026-10-20 03:15:00 UTC',
    previousEntry: {
      id: 'GENESIS',
      blockHeight: 1849199,
      timestampUtc: '2026-10-20 03:00:00 UTC',
      eventId: 'EVT-100',
      actionCategory: 'WORM_SEAL',
      actionTitle: 'Epoch Genesis',
      actorName: 'System',
      actorRole: 'REGULATOR',
      pqcAlgorithm: 'ML-DSA-65',
      pqcSignature: 'ML-DSA-65::0x0',
      merkleLeafHash: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
      parentRootHash: '0x0',
      wormLocked: true,
      retentionClass: 'SEC_17A_4_IMMUTABLE',
      signatureStatus: 'VERIFIED',
    },
  });

  const zkBatchProof = generateSimulatedZkSnarkProof({
    eventId: 'EVT-103',
    actionTitle: 'SnarkPack 128:1 Batch Proof Aggregation Attestation',
    actorRole: 'ENGINEER',
    signerName: 'Aria Chen, Lead Security Architect',
    circuit: 'plonk-cfe-compliance-v1',
    timestampUtc: '2026-10-20 05:45:00 UTC',
  });

  const e2 = signGovernanceAction({
    idOverride: 'WORM-1849201',
    eventId: 'EVT-103',
    actionTitle: 'SnarkPack 128:1 Batch Proof Aggregation Attestation (128 inferences)',
    actionCategory: 'ZKML_ATTESTATION',
    actorName: 'Aria Chen, Lead Security Architect',
    actorRole: 'ENGINEER',
    pqcAlgorithm: 'SLH-DSA-SHA2-128s',
    zkProof: zkBatchProof,
    previousEntry: e1,
    timestampUtc: '2026-10-20 05:45:00 UTC',
  });

  const e3 = signGovernanceAction({
    idOverride: 'WORM-1849202',
    eventId: 'EVT-104',
    actionTitle: 'OPA-Rego Cross-Border Gate Scan (CD-01..CD-10 vs EU AI Act & DORA)',
    actionCategory: 'POLICY_GATE',
    actorName: 'Policy Gate Engine v3.2',
    actorRole: 'REGULATOR',
    pqcAlgorithm: 'ML-DSA-65',
    previousEntry: e2,
    timestampUtc: '2026-10-20 06:20:45 UTC',
  });

  const e4 = signGovernanceAction({
    idOverride: 'WORM-1849203',
    eventId: 'EVT-106',
    actionTitle: 'Lattice Key Pair vkFMv2 -> vkFMv3 5-of-7 Quorum Ratification',
    actionCategory: 'KEY_ROTATION',
    actorName: 'Quorum Key Custodian College',
    actorRole: 'ENGINEER',
    pqcAlgorithm: 'ML-DSA-87',
    previousEntry: e3,
    timestampUtc: '2026-10-20 08:00:00 UTC',
  });

  const finalProof = generateSimulatedZkSnarkProof({
    eventId: 'EVT-108',
    actionTitle: 'Final 24h Supervisory Cycle SGR-028 Seal Verification',
    actorRole: 'REGULATOR',
    signerName: 'Supervisory Agent Omega-1',
    timestampUtc: '2026-10-20 09:00:00 UTC',
  });

  const e5 = signGovernanceAction({
    idOverride: 'WORM-1849204',
    eventId: 'EVT-108',
    actionTitle: 'Final 24h Supervisory Cycle SGR-028 Seal Verification (Zero Divergences)',
    actionCategory: 'WORM_SEAL',
    actorName: 'Supervisory Agent Omega-1',
    actorRole: 'REGULATOR',
    pqcAlgorithm: 'ML-DSA-65',
    zkProof: finalProof,
    previousEntry: e4,
    timestampUtc: '2026-10-20 09:00:00 UTC',
  });

  // Return newest first for ledger viewer display
  return [e5, e4, e3, e2, e1];
}

export interface SignedWormManifest {
  $schema: string;
  manifestId: string;
  manifestType: 'GIEN_PQC_WORM_AUDIT_MANIFEST';
  regulatoryCompliance: string[];
  generatedAtUtc: string;
  exporter: {
    name: string;
    role: string;
  };
  pqcAlgorithm: 'ML-DSA-65';
  wormImmutabilityClass: 'SEC_17A_4_IMMUTABLE';
  entryCount: number;
  verifiedCount: number;
  merkleChainHeadHash: string;
  manifestDigestSha3: string;
  pqcManifestSignature: string;
  entries: PqcWormLogEntry[];
}

export function generateSignedWormManifest(
  entries: PqcWormLogEntry[],
  exporterName: string,
  exporterRole: string,
  timestampUtc?: string
): SignedWormManifest {
  const generatedAtUtc = timestampUtc || new Date().toISOString();
  const sorted = [...entries].sort((a, b) => b.blockHeight - a.blockHeight);
  const merkleChainHeadHash = sorted[0]?.merkleLeafHash || '0x0';
  const verifiedCount = sorted.filter(e => verifyWormLogSignature(e).valid).length;

  const digestSeed = sorted.map(e => `${e.blockHeight}:${e.merkleLeafHash}:${e.pqcSignature}`).join('|');
  const manifestDigestSha3 = '0x' + deterministicHex(`MANIFEST_SHA3::${generatedAtUtc}|${digestSeed}`, 64);
  const pqcManifestSignature = computePqcSignature('ML-DSA-65', manifestDigestSha3, exporterName);

  return {
    $schema: 'https://gien.mesh/schemas/pqc-worm-signed-manifest-v1.json',
    manifestId: `MAN-${deterministicHex(manifestDigestSha3, 10).toUpperCase()}`,
    manifestType: 'GIEN_PQC_WORM_AUDIT_MANIFEST',
    regulatoryCompliance: [
      'SEC Rule 17a-4(f)',
      'NIST FIPS 204 (ML-DSA-65)',
      'EU AI Act Art. 12 Record-Keeping',
      'Protocol SGR-028 §7',
    ],
    generatedAtUtc,
    exporter: {
      name: exporterName,
      role: exporterRole,
    },
    pqcAlgorithm: 'ML-DSA-65',
    wormImmutabilityClass: 'SEC_17A_4_IMMUTABLE',
    entryCount: sorted.length,
    verifiedCount,
    merkleChainHeadHash,
    manifestDigestSha3,
    pqcManifestSignature,
    entries: sorted,
  };
}

