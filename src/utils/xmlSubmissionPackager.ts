import {
  CONTROL_DOMAINS,
  EVALUATION_WINDOW_DEFAULT,
  GOVERNANCE_PHASES,
  RISK_INDICES_DATA,
  RTEE_NODES,
  SUPERVISORY_FILING_REF,
} from '../data/mockData.ts';
import { GovernancePhase, RiskIndexItem, Role } from '../types/index.ts';
import {
  PqcSigningAlgorithm,
  buildInitialWormLogEntries,
  computePqcSignature,
  deterministicHex,
} from './cryptoSigner.ts';
import {
  SignedSgr028FilingJson,
  buildSignedSgr028Filing,
  getDefaultSelectedArtifactIds,
} from './sgr028PackageBuilder.ts';

export type SubmissionDocumentCategory =
  | 'COMPLIANCE_MATRIX'
  | 'RISK_REPORT'
  | 'ATTESTATION_LOG';

export interface SelectableSubmissionDocument {
  id: string;
  category: SubmissionDocumentCategory;
  categoryLabel: string;
  title: string;
  jurisdictionOrScope: string;
  summary: string;
  digestSha3: string;
  mandateRef: string;
}

export const SUBMISSION_DOCUMENT_CATALOG: SelectableSubmissionDocument[] = [
  {
    id: 'DOC-CM-01',
    category: 'COMPLIANCE_MATRIX',
    categoryLabel: 'Compliance Matrix',
    title: 'CD-01..CD-10 Multi-Jurisdictional Control Matrix (20 Global Frameworks)',
    jurisdictionOrScope: 'EU AI Act, DORA, NIST AI RMF, ISO 42001, Basel IV, SR 11-7',
    summary: `Crosswalk across ${CONTROL_DOMAINS.length} GIEN control domains (92.4% composite posture; OPA-Rego & OSCAL 1.1.2 mappings).`,
    digestSha3:
      '0x' +
      deterministicHex(
        `CM-01::${CONTROL_DOMAINS.map((d) => `${d.code}:${d.score}`).join('|')}`,
        64
      ),
    mandateRef: 'EU AI Act Art. 9–15 / NIST AI 600-1',
  },
  {
    id: 'DOC-CM-02',
    category: 'COMPLIANCE_MATRIX',
    categoryLabel: 'Compliance Matrix',
    title: 'EU Core Priority Set Conformity & Remediation Matrix',
    jurisdictionOrScope: 'EU AI Act (2024/1689), DORA (2022/2554), GDPR, NIS2',
    summary: 'Tracks remaining 2 DORA non-compliant & 4 EU AI Act partial items with Δ_OSCAL = 0.012.',
    digestSha3: '0x' + deterministicHex('CM-02::EU_CORE_PRIORITY_SET::2026-10', 64),
    mandateRef: 'Reg. (EU) 2024/1689 & 2022/2554',
  },
  {
    id: 'DOC-RR-01',
    category: 'RISK_REPORT',
    categoryLabel: 'Risk Report',
    title: '24h Systemic Risk Index Telemetry Report (12 GIEN Indices)',
    jurisdictionOrScope: 'S_sys, G-SRI, C-SRI, CGR-I, CCR-I, p(doom), Δ_drift, Δ_OSCAL',
    summary: 'Evaluates 24-hour supervisory window ending 09:00 UTC against 0.350 statutory fragility ceiling.',
    digestSha3:
      '0x' +
      deterministicHex(
        `RR-01::${RISK_INDICES_DATA.map((r) => `${r.id}:${r.value}`).join('|')}`,
        64
      ),
    mandateRef: 'Protocol SGR-028 §4.1 / Basel IV',
  },
  {
    id: 'DOC-RR-02',
    category: 'RISK_REPORT',
    categoryLabel: 'Risk Report',
    title: 'ASA-01..12 Drift & StaR-MoE Entropy Containment Report',
    jurisdictionOrScope: 'Autonomous Supervisory Agents & Mixture-of-Experts Fabric',
    summary: 'Documents ASA-09 (0.046) and ASA-12 (0.048) circuit-breaker throttling and -3 bps MoE variance.',
    digestSha3: '0x' + deterministicHex('RR-02::ASA_DRIFT_STAR_MOE::2026-10', 64),
    mandateRef: 'SR 11-7 / SR 26-2 Model Risk',
  },
  {
    id: 'DOC-AL-01',
    category: 'ATTESTATION_LOG',
    categoryLabel: 'Attestation Log',
    title: 'PQC WORM Merkle-DAG Attestation Log (#1849200–#1849204)',
    jurisdictionOrScope: 'SEC Rule 17a-4(f), FINRA 4511, ML-DSA-65 Chain',
    summary: `Immutable append-only WORM ledger covering ${buildInitialWormLogEntries().length} chained blocks with zero tamper flags.`,
    digestSha3: '0x' + deterministicHex('AL-01::WORM_CHAIN_1849200_1849204', 64),
    mandateRef: 'SEC Rule 17a-4(f) / NIST FIPS 204',
  },
  {
    id: 'DOC-AL-02',
    category: 'ATTESTATION_LOG',
    categoryLabel: 'Attestation Log',
    title: 'RTEE Hardware Enclave PCR & GIEN-ZTAI-02 Remediation Log',
    jurisdictionOrScope: `${RTEE_NODES.length} Sovereign Enclave Clusters (TDX, SEV-SNP, TPM 2.0)`,
    summary: '94% fleet coverage microcode isolation attestation across 962/1,024 clusters; Lunar L-04 patch queued.',
    digestSha3:
      '0x' +
      deterministicHex(
        `AL-02::${RTEE_NODES.map((n) => `${n.nodeId}:${n.pcrDigest}`).join('|')}`,
        64
      ),
    mandateRef: 'DORA Art. 17 & ISO/IEC 42001',
  },
];

export function getDefaultSelectedDocumentIds(): string[] {
  return SUBMISSION_DOCUMENT_CATALOG.map((doc) => doc.id);
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export interface AssembleXmlSubmissionParams {
  filingRef?: string;
  packageType?: string;
  targetAudience?: string;
  evalWindow?: string;
  phase?: GovernancePhase | string;
  signerIdentity?: string;
  signerRole?: Role | string;
  pqcAlgorithm?: PqcSigningAlgorithm;
  selectedDocumentIds: string[];
  includedSections?: string[];
  sgr028Filing?: SignedSgr028FilingJson;
  riskIndices?: RiskIndexItem[];
  generatedAtUtc?: string;
}

export interface AssembledXmlSubmissionPackage {
  packageId: string;
  filingRef: string;
  title: string;
  abstract: string;
  selectedDocuments: SelectableSubmissionDocument[];
  xmlPayload: string;
  xmlByteLength: number;
  xmlDigestSha3: string;
  merkleRootSha3: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  pqcSignature: string;
  generatedAtUtc: string;
}

export function assembleXmlSubmissionPackage(
  params: AssembleXmlSubmissionParams
): AssembledXmlSubmissionPackage {
  const filingRef = params.filingRef || SUPERVISORY_FILING_REF;
  const packageType = params.packageType || 'DAILY_SUPERVISORY_BRIEF';
  const targetAudience = params.targetAudience || 'SUPERVISORY_COLLEGE';
  const evalWindow = params.evalWindow || EVALUATION_WINDOW_DEFAULT;
  const phase = String(params.phase || GOVERNANCE_PHASES[0].code);
  const signerIdentity = params.signerIdentity || 'Supervisory College Dispatcher Omega-1';
  const signerRole = String(params.signerRole || 'REGULATOR');
  const pqcAlgorithm: PqcSigningAlgorithm = params.pqcAlgorithm || 'ML-DSA-65';
  const generatedAtUtc = params.generatedAtUtc || '2026-10-20T09:00:00.000Z';

  const docSet = new Set(params.selectedDocumentIds);
  const selectedDocuments = SUBMISSION_DOCUMENT_CATALOG.filter((d) => docSet.has(d.id));

  const defaults = getDefaultSelectedArtifactIds();
  const sgr028Filing =
    params.sgr028Filing ??
    buildSignedSgr028Filing({
      selectedOscalIds: defaults.oscalIds,
      selectedMerkleIds: defaults.merkleIds,
      selectedProofIds: defaults.proofIds,
      pqcAlgorithm,
      filingRef,
      packageType,
      targetAudience,
      evalWindow,
      phase,
      signerIdentity,
      signerRole,
      riskIndices: params.riskIndices,
      includedSections: params.includedSections,
      generatedAtUtc,
    });

  const indices =
    params.riskIndices && params.riskIndices.length > 0 ? params.riskIndices : RISK_INDICES_DATA;
  const sSys = indices.find((i) => i.id === 's_sys')?.value ?? 0.242;
  const gSri = indices.find((i) => i.id === 'g_sri')?.value ?? 0.298;

  const title = `GIEN Supervisory Package [${filingRef}] — ${packageType.replace(/_/g, ' ')}`;
  const abstract = `Synthetic SGR-028 supervisory dispatch assembled for ${targetAudience} over evaluation window ${evalWindow} (${phase}). Bundles ${selectedDocuments.length} core governance document(s) (Compliance Matrices, Risk Reports, Attestation Logs) alongside ${sgr028Filing.cryptographicSeal.selectedArtifactCount} OSCAL 1.1.2 / WORM / zkML proofs. Projected S_sys=${sSys.toFixed(3)}, G-SRI=${gSri.toFixed(3)}.`;

  const includedSections = params.includedSections ?? sgr028Filing.sections_included;

  const docsXml = selectedDocuments
    .map(
      (doc) => `      <document id="${escapeXml(doc.id)}" category="${escapeXml(doc.category)}" mandate="${escapeXml(doc.mandateRef)}">
        <docTitle>${escapeXml(doc.title)}</docTitle>
        <scope>${escapeXml(doc.jurisdictionOrScope)}</scope>
        <summary>${escapeXml(doc.summary)}</summary>
        <digestSha3>${escapeXml(doc.digestSha3)}</digestSha3>
      </document>`
    )
    .join('\n');

  const indicesXml = indices
    .map(
      (idx) =>
        `      <metric id="${escapeXml(idx.id)}" symbol="${escapeXml(idx.symbol)}" status="${escapeXml(idx.status)}" threshold="${idx.threshold}">${idx.value}</metric>`
    )
    .join('\n');

  const domainsXml = CONTROL_DOMAINS.map(
    (dom) =>
      `      <domain code="${escapeXml(dom.code)}" status="${escapeXml(dom.status)}" score="${dom.score}">${escapeXml(dom.name)}</domain>`
  ).join('\n');

  const sectionsXml = includedSections
    .map((sec) => `      <sectionKey>${escapeXml(sec)}</sectionKey>`)
    .join('\n');

  const bodySeed = [
    filingRef,
    packageType,
    targetAudience,
    evalWindow,
    phase,
    pqcAlgorithm,
    selectedDocuments.map((d) => `${d.id}:${d.digestSha3}`).join('|'),
    sgr028Filing.cryptographicSeal.merkleRootSha3,
    includedSections.join(','),
  ].join('||');

  const xmlDigestSha3 = '0x' + deterministicHex(`XML_PKG_SHA3::${bodySeed}`, 64);
  const merkleRootSha3 =
    '0x' +
    deterministicHex(
      `XML_MERKLE::${sgr028Filing.cryptographicSeal.merkleRootSha3}|${xmlDigestSha3}`,
      64
    );
  const pqcSignature = computePqcSignature(pqcAlgorithm, xmlDigestSha3, signerIdentity);
  const packageId = `XML-SGR028-${deterministicHex(xmlDigestSha3, 8).toUpperCase()}`;

  const xmlPayload = `<?xml version="1.0" encoding="UTF-8"?>
<submissionPackage xmlns="https://gien.mesh/schemas/sgr-028-xml-dispatch-v1" id="${escapeXml(packageId)}" filingRef="${escapeXml(filingRef)}" packageType="${escapeXml(packageType)}" audience="${escapeXml(targetAudience)}" evaluationWindow="${escapeXml(evalWindow)}" phase="${escapeXml(phase)}" generatedAtUtc="${escapeXml(generatedAtUtc)}">
  <title>${escapeXml(title)}</title>
  <abstract>${escapeXml(abstract)}</abstract>
  <content>
    <simulationDisclaimer>SYNTHETIC_PLACEHOLDER_TELEMETRY — Fictional GIEN/Omni-Sentinel research constructs paired with real regulatory frameworks for governance schema modeling.</simulationDisclaimer>
    <includedSections count="${includedSections.length}">
${sectionsXml}
    </includedSections>
    <selectedDocuments count="${selectedDocuments.length}">
${docsXml}
    </selectedDocuments>
    <riskTelemetrySummary count="${indices.length}">
${indicesXml}
    </riskTelemetrySummary>
    <complianceMatrixSummary domains="${CONTROL_DOMAINS.length}" compositeScore="92.4">
${domainsXml}
    </complianceMatrixSummary>
    <sgr028CryptographicManifest oscalCount="${sgr028Filing.oscalAssessmentResults.selectedCount}" merkleCount="${sgr028Filing.merkleAnchoredArtefacts.selectedCount}" proofCount="${sgr028Filing.architecturalProofs.selectedCount}">
      <filingId>${escapeXml(sgr028Filing.filingId)}</filingId>
      <oscalMerkleRoot>${escapeXml(sgr028Filing.cryptographicSeal.merkleRootSha3)}</oscalMerkleRoot>
      <jsonPayloadDigestSha3>${escapeXml(sgr028Filing.cryptographicSeal.payloadDigestSha3)}</jsonPayloadDigestSha3>
    </sgr028CryptographicManifest>
  </content>
  <cryptographicEnvelope>
    <signerIdentity role="${escapeXml(signerRole)}">${escapeXml(signerIdentity)}</signerIdentity>
    <merkleRootSha3>${escapeXml(merkleRootSha3)}</merkleRootSha3>
    <xmlDigestSha3>${escapeXml(xmlDigestSha3)}</xmlDigestSha3>
    <pqcSignature algorithm="${escapeXml(pqcAlgorithm)}" standard="${escapeXml(sgr028Filing.cryptographicSeal.pqcStandard)}">${escapeXml(pqcSignature)}</pqcSignature>
  </cryptographicEnvelope>
</submissionPackage>`;

  return {
    packageId,
    filingRef,
    title,
    abstract,
    selectedDocuments,
    xmlPayload,
    xmlByteLength: xmlPayload.length,
    xmlDigestSha3,
    merkleRootSha3,
    pqcAlgorithm,
    pqcSignature,
    generatedAtUtc,
  };
}

export interface SupervisoryCollegeReceiptNode {
  authorityCode: string;
  authorityName: string;
  jurisdiction: string;
  kemProtocol: 'ML-KEM-768' | 'ML-KEM-1024';
  latencyMs: number;
  status: 'ACKNOWLEDGED';
  receiptHash: string;
}

export interface BundledDispatchReceipt {
  dispatchId: string;
  packageId: string;
  filingRef: string;
  dispatchedAtUtc: string;
  kemAlgorithm: 'ML-KEM-768' | 'ML-KEM-1024';
  kemStandard: 'NIST FIPS 203';
  kemCiphertextDigest: string;
  signingAlgorithm: PqcSigningAlgorithm;
  signingStandard: string;
  pqcSignature: string;
  xmlDigestSha3: string;
  merkleRootSha3: string;
  documentCount: number;
  xmlByteLength: number;
  collegeNodesReached: number;
  totalCollegeAuthorities: number;
  wormAnchorBlock: number;
  nodeReceipts: SupervisoryCollegeReceiptNode[];
}

const SUPERVISORY_RECEIPT_NODES: Array<{
  authorityCode: string;
  authorityName: string;
  jurisdiction: string;
}> = [
  {
    authorityCode: 'EU-AI-OFFICE',
    authorityName: 'European AI Office & ESAs DORA Joint Node',
    jurisdiction: 'European Union (EU AI Act / DORA)',
  },
  {
    authorityCode: 'US-FED-SR11-7',
    authorityName: 'Federal Reserve Model Risk & SEC 17a-4 Vault',
    jurisdiction: 'United States (SR 11-7 / SR 26-2 / SEC)',
  },
  {
    authorityCode: 'UK-FCA-PRA',
    authorityName: 'UK FCA SMCR & PRA Systemic Supervisory Relay',
    jurisdiction: 'United Kingdom (SMCR / Consumer Duty)',
  },
  {
    authorityCode: 'APAC-HKMA-MAS',
    authorityName: 'HKMA Fintech 2030 AI² & MAS FEAT Consortium',
    jurisdiction: 'Hong Kong / Singapore (FEAT / AI²)',
  },
  {
    authorityCode: 'EU-ANSM-MED',
    authorityName: 'ANSM Clinical Safety & NIS2 Critical Enclave',
    jurisdiction: 'France / EU (ANSM / NIS2 / GDPR)',
  },
];

export function simulatePqcBundledDispatch(
  pkg: AssembledXmlSubmissionPackage,
  dispatchedAtUtc = '2026-10-20T09:05:12.000Z'
): BundledDispatchReceipt {
  const kemAlgorithm: 'ML-KEM-768' | 'ML-KEM-1024' =
    pkg.pqcAlgorithm === 'ML-DSA-87' ? 'ML-KEM-1024' : 'ML-KEM-768';
  const signingStandard =
    pkg.pqcAlgorithm === 'SLH-DSA-SHA2-128s'
      ? 'NIST FIPS 205 (SLH-DSA)'
      : `NIST FIPS 204 (${pkg.pqcAlgorithm})`;

  const dispatchSeed = `${pkg.packageId}|${pkg.xmlDigestSha3}|${pkg.pqcSignature}|${dispatchedAtUtc}`;
  const dispatchId = `TX-SGR028-${deterministicHex(dispatchSeed, 10).toUpperCase()}`;
  const kemCiphertextDigest =
    '0x' + deterministicHex(`ML_KEM_CT::${kemAlgorithm}|${dispatchSeed}`, 64);

  const nodeReceipts: SupervisoryCollegeReceiptNode[] = SUPERVISORY_RECEIPT_NODES.map(
    (node, idx) => {
      const nodeSeed = `${dispatchId}|${node.authorityCode}|${pkg.merkleRootSha3}`;
      const latencyMs = 34 + (parseInt(deterministicHex(nodeSeed, 4), 16) % 75) + idx * 4;
      const receiptHash = '0x' + deterministicHex(`RECEIPT::${nodeSeed}`, 48);
      return {
        authorityCode: node.authorityCode,
        authorityName: node.authorityName,
        jurisdiction: node.jurisdiction,
        kemProtocol: kemAlgorithm,
        latencyMs,
        status: 'ACKNOWLEDGED',
        receiptHash,
      };
    }
  );

  return {
    dispatchId,
    packageId: pkg.packageId,
    filingRef: pkg.filingRef,
    dispatchedAtUtc,
    kemAlgorithm,
    kemStandard: 'NIST FIPS 203',
    kemCiphertextDigest,
    signingAlgorithm: pkg.pqcAlgorithm,
    signingStandard,
    pqcSignature: pkg.pqcSignature,
    xmlDigestSha3: pkg.xmlDigestSha3,
    merkleRootSha3: pkg.merkleRootSha3,
    documentCount: pkg.selectedDocuments.length,
    xmlByteLength: pkg.xmlByteLength,
    collegeNodesReached: 194,
    totalCollegeAuthorities: 194,
    wormAnchorBlock: 1849205,
    nodeReceipts,
  };
}
