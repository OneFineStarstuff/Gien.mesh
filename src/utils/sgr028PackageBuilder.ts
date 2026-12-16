import {
  AUDIT_LEDGER_BLOCKS,
  CONSTITUTIONAL_INVARIANTS,
  CONTROL_DOMAINS,
  EVALUATION_WINDOW_DEFAULT,
  RISK_INDICES_DATA,
  RTEE_NODES,
  SUPERVISORY_FILING_REF,
} from '../data/mockData.ts';
import { ZKML_MODELS } from '../data/zkmlProofsData.ts';
import { GovernancePhase, RiskIndexItem, Role, WatermarkConfig } from '../types/index.ts';
import {
  PqcSigningAlgorithm,
  buildInitialWormLogEntries,
  computePqcSignature,
  deterministicHex,
} from './cryptoSigner.ts';
import { INITIAL_OSCAL_DEVIATIONS } from './oscalScanner.ts';

export type Sgr028ArtifactCategory =
  | 'OSCAL_ASSESSMENT'
  | 'MERKLE_ARTEFACT'
  | 'ARCHITECTURAL_PROOF';

export interface Sgr028SelectableOscalItem {
  id: string;
  category: 'OSCAL_ASSESSMENT';
  controlId: string;
  title: string;
  framework: string;
  domain: string;
  severity: string;
  status: string;
  observedValue: string;
  expectedBaseline: string;
  evidenceHash: string;
}

export interface Sgr028SelectableMerkleItem {
  id: string;
  category: 'MERKLE_ARTEFACT';
  blockHeight: number;
  title: string;
  operationType: string;
  timestampUtc: string;
  merkleLeafHash: string;
  pqcSignature: string;
  retentionClass: 'SEC_17A_4_IMMUTABLE';
}

export interface Sgr028SelectableProofItem {
  id: string;
  category: 'ARCHITECTURAL_PROOF';
  proofKind: 'ZKML_CIRCUIT' | 'TLA_INVARIANT' | 'RTEE_HARDWARE';
  title: string;
  system: string;
  status: string;
  enclaveOrProver: string;
  commitmentHash: string;
}

export interface SignedSgr028FilingJson {
  $schema: 'https://gien.mesh/schemas/sgr-028-signed-filing-v1.json';
  filingType: 'SGR-028-CRYPTOGRAPHIC-FILING';
  filingId: string;
  header: {
    filing_reference: string;
    package_type: string;
    target_audience: string;
    evaluation_window: string;
    evaluation_cutoff_utc: string;
    generated_at_utc: string;
    governance_mesh_phase: GovernancePhase | string;
    signer_identity: string;
    signer_role: Role | string;
    watermark: {
      enabled: boolean;
      role: string;
      clearance_level: string;
      delegate_name?: string;
      institution_code?: string;
      style: string;
    };
  };
  oscalAssessmentResults: {
    oscalVersion: '1.1.2';
    selectedCount: number;
    items: Sgr028SelectableOscalItem[];
  };
  merkleAnchoredArtefacts: {
    retentionStandard: 'SEC Rule 17a-4(f) WORM';
    selectedCount: number;
    items: Sgr028SelectableMerkleItem[];
  };
  architecturalProofs: {
    selectedCount: number;
    items: Sgr028SelectableProofItem[];
  };
  telemetry: Record<string, number> & {
    compliance_score_percent: number;
    invariants_verified_count: number;
    zk_inference_proofs_24h: number;
    ztai02_remediation_pct: number;
  };
  sections_included: string[];
  cryptographicSeal: {
    selectedArtifactCount: number;
    merkleRootSha3: string;
    payloadDigestSha3: string;
    pqcAlgorithm: PqcSigningAlgorithm;
    pqcStandard: string;
    pqcSignature: string;
    wormRetentionClass: 'SEC_17A_4_IMMUTABLE';
  };
}

export interface Sgr028VerificationResult {
  valid: boolean;
  status: 'VERIFIED' | 'TAMPER_DETECTED';
  reason: string;
  recomputedMerkleRoot: string;
  recomputedDigestSha3: string;
  expectedSignature: string;
}

export const SGR028_OSCAL_CATALOG: Sgr028SelectableOscalItem[] = [
  {
    id: 'OSCAL-ASSESS-CORE-112',
    category: 'OSCAL_ASSESSMENT',
    controlId: 'OSCAL-ASSESS-1.1.2',
    title: 'CD-01..CD-10 Multi-Jurisdictional Compliance Matrix Assessment (542 Controls)',
    framework: 'EU AI Act, DORA, NIST AI RMF, ISO 42001, Basel IV',
    domain: `CD-01..CD-10 (${CONTROL_DOMAINS.length} Domains)`,
    severity: 'NOMINAL',
    status: 'SATISFIED',
    observedValue: 'Δ_OSCAL = 0.012 (92.4% Compliance)',
    expectedBaseline: 'Δ_OSCAL <= 0.050 across core statutory controls',
    evidenceHash:
      '0x' +
      deterministicHex(
        `OSCAL-CORE::${CONTROL_DOMAINS.map((d) => `${d.id}:${d.score}`).join('|')}`,
        64
      ),
  },
  ...INITIAL_OSCAL_DEVIATIONS.map((dev) => ({
    id: dev.id,
    category: 'OSCAL_ASSESSMENT' as const,
    controlId: dev.controlId,
    title: dev.title,
    framework: dev.framework,
    domain: dev.domain,
    severity: dev.severity,
    status: dev.status,
    observedValue: dev.observedValue,
    expectedBaseline: dev.expectedBaseline,
    evidenceHash: dev.wormEvidenceHash,
  })),
];

const INITIAL_WORM_ENTRIES = buildInitialWormLogEntries();

export const SGR028_MERKLE_CATALOG: Sgr028SelectableMerkleItem[] = [
  ...INITIAL_WORM_ENTRIES.map((entry) => ({
    id: entry.id,
    category: 'MERKLE_ARTEFACT' as const,
    blockHeight: entry.blockHeight,
    title: entry.actionTitle,
    operationType: entry.actionCategory,
    timestampUtc: entry.timestampUtc,
    merkleLeafHash: entry.merkleLeafHash,
    pqcSignature: entry.pqcSignature,
    retentionClass: entry.retentionClass,
  })),
  ...AUDIT_LEDGER_BLOCKS.slice(0, 2).map((blk) => ({
    id: `DAG-BLK-${blk.blockNumber}`,
    category: 'MERKLE_ARTEFACT' as const,
    blockHeight: blk.blockNumber,
    title: `Ledger Snapshot Block #${blk.blockNumber} (${blk.txCount} tx)`,
    operationType: blk.operationType,
    timestampUtc: blk.timestamp,
    merkleLeafHash: blk.merkleRoot,
    pqcSignature: `ML-DSA-65::${blk.pqcSignature}`,
    retentionClass: 'SEC_17A_4_IMMUTABLE' as const,
  })),
];

export const SGR028_PROOF_CATALOG: Sgr028SelectableProofItem[] = [
  ...ZKML_MODELS.map((m) => ({
    id: m.id,
    category: 'ARCHITECTURAL_PROOF' as const,
    proofKind: 'ZKML_CIRCUIT' as const,
    title: `${m.modelName} (${m.proofSystem})`,
    system: m.proofSystem,
    status: m.status,
    enclaveOrProver: m.enclaveLocation,
    commitmentHash:
      '0x' + deterministicHex(`ZKML::${m.id}|${m.verificationKeyHash}|${m.weightCommitment}`, 64),
  })),
  ...CONSTITUTIONAL_INVARIANTS.slice(0, 3).map((ci) => ({
    id: ci.id,
    category: 'ARCHITECTURAL_PROOF' as const,
    proofKind: 'TLA_INVARIANT' as const,
    title: `${ci.code}: ${ci.name}`,
    system: 'Apalache v0.44.1 / TLA+',
    status: ci.proofStatus,
    enclaveOrProver: ci.regulatoryMappings.join(', '),
    commitmentHash:
      '0x' + deterministicHex(`TLA::${ci.id}|${ci.proofHash}|${ci.tlaSpecification}`, 64),
  })),
  ...RTEE_NODES.slice(0, 2).map((node) => ({
    id: node.nodeId,
    category: 'ARCHITECTURAL_PROOF' as const,
    proofKind: 'RTEE_HARDWARE' as const,
    title: `${node.nodeId} Hardware Enclave Attestation (${node.platform})`,
    system: node.type,
    status: node.attestationStatus,
    enclaveOrProver: `PCR ${node.pcrDigest} • ${node.firmwareVersion}`,
    commitmentHash:
      '0x' + deterministicHex(`RTEE::${node.nodeId}|${node.pcrDigest}|${node.firmwareVersion}`, 64),
  })),
];

export function getDefaultSelectedArtifactIds(): {
  oscalIds: string[];
  merkleIds: string[];
  proofIds: string[];
} {
  return {
    oscalIds: SGR028_OSCAL_CATALOG.map((item) => item.id),
    merkleIds: SGR028_MERKLE_CATALOG.map((item) => item.id),
    proofIds: SGR028_PROOF_CATALOG.map((item) => item.id),
  };
}

export function computeSgr028MerkleRoot(leafHashes: string[]): string {
  if (leafHashes.length === 0) {
    return '0x' + deterministicHex('SGR028_EMPTY_BUNDLE', 64);
  }
  let layer = [...leafHashes];
  let depth = 0;
  while (layer.length > 1) {
    const nextLayer: string[] = [];
    for (let i = 0; i < layer.length; i += 2) {
      const left = layer[i];
      const right = layer[i + 1] ?? left;
      nextLayer.push('0x' + deterministicHex(`SGR028_MERKLE::d=${depth}|${left}|${right}`, 64));
    }
    layer = nextLayer;
    depth += 1;
  }
  return layer[0];
}

function getPqcStandardLabel(algorithm: PqcSigningAlgorithm): string {
  if (algorithm === 'SLH-DSA-SHA2-128s') return 'NIST FIPS 205 (SLH-DSA)';
  return `NIST FIPS 204 (${algorithm})`;
}

export interface BuildSignedSgr028FilingParams {
  selectedOscalIds: string[];
  selectedMerkleIds: string[];
  selectedProofIds: string[];
  pqcAlgorithm?: PqcSigningAlgorithm;
  filingRef?: string;
  packageType?: string;
  targetAudience?: string;
  evalWindow?: string;
  phase?: GovernancePhase | string;
  signerIdentity?: string;
  signerRole?: Role | string;
  watermark?: Partial<WatermarkConfig>;
  riskIndices?: RiskIndexItem[];
  includedSections?: string[];
  generatedAtUtc?: string;
}

export function buildSignedSgr028Filing(
  params: BuildSignedSgr028FilingParams
): SignedSgr028FilingJson {
  const oscalSet = new Set(params.selectedOscalIds);
  const merkleSet = new Set(params.selectedMerkleIds);
  const proofSet = new Set(params.selectedProofIds);

  const selectedOscal = SGR028_OSCAL_CATALOG.filter((item) => oscalSet.has(item.id));
  const selectedMerkle = SGR028_MERKLE_CATALOG.filter((item) => merkleSet.has(item.id));
  const selectedProofs = SGR028_PROOF_CATALOG.filter((item) => proofSet.has(item.id));

  const pqcAlgorithm: PqcSigningAlgorithm = params.pqcAlgorithm || 'ML-DSA-65';
  const filingRef = params.filingRef || SUPERVISORY_FILING_REF;
  const packageType = params.packageType || 'DAILY_SUPERVISORY_BRIEF';
  const targetAudience = params.targetAudience || 'SUPERVISORY_COLLEGE';
  const evalWindow = params.evalWindow || EVALUATION_WINDOW_DEFAULT;
  const phase = params.phase || 'Phase VI-δ';
  const signerIdentity = params.signerIdentity || 'Supervisory College Dispatcher Omega-1';
  const signerRole = params.signerRole || 'REGULATOR';
  const generatedAtUtc = params.generatedAtUtc || '2026-10-20T09:00:00.000Z';

  const indicesSource =
    params.riskIndices && params.riskIndices.length > 0 ? params.riskIndices : RISK_INDICES_DATA;
  const telemetryMap = indicesSource.reduce<Record<string, number>>((acc, item) => {
    acc[item.id] = Number(item.value.toFixed(6));
    return acc;
  }, {});

  const leafHashes = [
    ...selectedOscal.map((o) => `OSCAL:${o.id}:${o.evidenceHash}`),
    ...selectedMerkle.map((m) => `MERKLE:${m.id}:${m.merkleLeafHash}`),
    ...selectedProofs.map((p) => `PROOF:${p.id}:${p.commitmentHash}`),
  ];

  const merkleRootSha3 = computeSgr028MerkleRoot(leafHashes);
  const selectedArtifactCount = selectedOscal.length + selectedMerkle.length + selectedProofs.length;

  const digestSeed = [
    filingRef,
    packageType,
    targetAudience,
    evalWindow,
    generatedAtUtc,
    String(phase),
    signerIdentity,
    pqcAlgorithm,
    merkleRootSha3,
    String(selectedArtifactCount),
    selectedOscal.map((o) => o.id).join(','),
    selectedMerkle.map((m) => m.id).join(','),
    selectedProofs.map((p) => p.id).join(','),
  ].join('||');

  const payloadDigestSha3 = '0x' + deterministicHex(`SGR028_PAYLOAD::${digestSeed}`, 64);
  const pqcSignature = computePqcSignature(pqcAlgorithm, payloadDigestSha3, signerIdentity);
  const filingId = `SGR028-${deterministicHex(payloadDigestSha3, 10).toUpperCase()}`;

  return {
    $schema: 'https://gien.mesh/schemas/sgr-028-signed-filing-v1.json',
    filingType: 'SGR-028-CRYPTOGRAPHIC-FILING',
    filingId,
    header: {
      filing_reference: filingRef,
      package_type: packageType,
      target_audience: targetAudience,
      evaluation_window: evalWindow,
      evaluation_cutoff_utc: '09:00 UTC (24h Window)',
      generated_at_utc: generatedAtUtc,
      governance_mesh_phase: phase,
      signer_identity: signerIdentity,
      signer_role: signerRole,
      watermark: {
        enabled: params.watermark?.enabled ?? true,
        role: String(signerRole),
        clearance_level: params.watermark?.clearanceLevel ?? 'UNRESTRICTED_SUPERVISORY',
        delegate_name: params.watermark?.delegateName,
        institution_code: params.watermark?.institutionCode,
        style: params.watermark?.style ?? 'DIAGONAL_STAMP',
      },
    },
    oscalAssessmentResults: {
      oscalVersion: '1.1.2',
      selectedCount: selectedOscal.length,
      items: selectedOscal,
    },
    merkleAnchoredArtefacts: {
      retentionStandard: 'SEC Rule 17a-4(f) WORM',
      selectedCount: selectedMerkle.length,
      items: selectedMerkle,
    },
    architecturalProofs: {
      selectedCount: selectedProofs.length,
      items: selectedProofs,
    },
    telemetry: {
      ...telemetryMap,
      compliance_score_percent: 92.4,
      invariants_verified_count: 24,
      zk_inference_proofs_24h: 142850,
      ztai02_remediation_pct: 94,
    },
    sections_included: params.includedSections ?? [
      'execSummary',
      'complianceMatrix',
      'riskIndices',
      'cryptoIntegrity',
      'oscalResults',
      'digitalTwinPanels',
      'constitutionalInvariants',
    ],
    cryptographicSeal: {
      selectedArtifactCount,
      merkleRootSha3,
      payloadDigestSha3,
      pqcAlgorithm,
      pqcStandard: getPqcStandardLabel(pqcAlgorithm),
      pqcSignature,
      wormRetentionClass: 'SEC_17A_4_IMMUTABLE',
    },
  };
}

export function verifySignedSgr028Filing(
  filing: SignedSgr028FilingJson
): Sgr028VerificationResult {
  const oscalItems = filing.oscalAssessmentResults?.items ?? [];
  const merkleItems = filing.merkleAnchoredArtefacts?.items ?? [];
  const proofItems = filing.architecturalProofs?.items ?? [];

  const leafHashes = [
    ...oscalItems.map((o) => `OSCAL:${o.id}:${o.evidenceHash}`),
    ...merkleItems.map((m) => `MERKLE:${m.id}:${m.merkleLeafHash}`),
    ...proofItems.map((p) => `PROOF:${p.id}:${p.commitmentHash}`),
  ];

  const recomputedMerkleRoot = computeSgr028MerkleRoot(leafHashes);
  const selectedArtifactCount = oscalItems.length + merkleItems.length + proofItems.length;

  const digestSeed = [
    filing.header.filing_reference,
    filing.header.package_type,
    filing.header.target_audience,
    filing.header.evaluation_window,
    filing.header.generated_at_utc,
    String(filing.header.governance_mesh_phase),
    filing.header.signer_identity,
    filing.cryptographicSeal.pqcAlgorithm,
    recomputedMerkleRoot,
    String(selectedArtifactCount),
    oscalItems.map((o) => o.id).join(','),
    merkleItems.map((m) => m.id).join(','),
    proofItems.map((p) => p.id).join(','),
  ].join('||');

  const recomputedDigestSha3 = '0x' + deterministicHex(`SGR028_PAYLOAD::${digestSeed}`, 64);
  const expectedSignature = computePqcSignature(
    filing.cryptographicSeal.pqcAlgorithm,
    recomputedDigestSha3,
    filing.header.signer_identity
  );

  if (selectedArtifactCount === 0) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'SGR-028 filing contains zero sealed artefacts or proofs.',
      recomputedMerkleRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  if (recomputedMerkleRoot !== filing.cryptographicSeal.merkleRootSha3) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'Merkle-DAG root mismatch across selected OSCAL, WORM, and proof artefacts.',
      recomputedMerkleRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  if (recomputedDigestSha3 !== filing.cryptographicSeal.payloadDigestSha3) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: 'Payload SHA3 digest mismatch against SGR-028 filing header.',
      recomputedMerkleRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  if (expectedSignature !== filing.cryptographicSeal.pqcSignature) {
    return {
      valid: false,
      status: 'TAMPER_DETECTED',
      reason: `${filing.cryptographicSeal.pqcAlgorithm} cryptographic signature mismatch.`,
      recomputedMerkleRoot,
      recomputedDigestSha3,
      expectedSignature,
    };
  }

  return {
    valid: true,
    status: 'VERIFIED',
    reason: `${filing.cryptographicSeal.pqcAlgorithm} signature and SHA3 Merkle root verified over ${selectedArtifactCount} artefacts.`,
    recomputedMerkleRoot,
    recomputedDigestSha3,
    expectedSignature,
  };
}
