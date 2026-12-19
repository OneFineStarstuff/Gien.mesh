import { ControlDomain, RiskIndexItem, Role } from '../types/index.ts';
import { PqcSigningAlgorithm, computePqcSignature, deterministicHex } from './cryptoSigner.ts';
import { Oscal123RegoScanReport } from './oscal123RegoScanner.ts';

export interface Oscal123DossierInput {
  filingRef: string;
  evaluationWindow: string;
  phase: string;
  role: Role;
  signerName: string;
  institutionCode?: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  includeSspAttestation: boolean;
  includeRegoPolicyProof: boolean;
  riskIndices: RiskIndexItem[];
  controlDomains: ControlDomain[];
  oscal123Report: Oscal123RegoScanReport;
  generatedAtUtc?: string;
}

export interface Oscal123CryptographicDossier {
  filename: string;
  sha3Digest: string;
  pqcSignature: string;
  controlCount: number;
  compliantRatePct: number;
  jsonString: string;
  document: Record<string, unknown>;
}

export function buildOscal123CryptographicDossier(
  input: Oscal123DossierInput
): Oscal123CryptographicDossier {
  const generatedAtUtc = input.generatedAtUtc || new Date().toISOString();
  const safeFiling = input.filingRef.trim() || 'SGR-028-OSCAL123';

  const canonicalSeed = [
    safeFiling,
    input.evaluationWindow,
    input.phase,
    input.pqcAlgorithm,
    input.oscal123Report.policyAuditHash,
    input.riskIndices.map(r => `${r.id}:${r.value}`).join(','),
    input.controlDomains.map(d => `${d.id}:${d.score}`).join(','),
    String(input.includeSspAttestation),
    String(input.includeRegoPolicyProof),
  ].join('|');

  const sha3Digest = '0x' + deterministicHex(`OSCAL123-DOSSIER::${canonicalSeed}`, 64);
  const pqcSignature = computePqcSignature(input.pqcAlgorithm, sha3Digest, input.signerName);

  const findings = [
    ...input.oscal123Report.findings.map((f, idx) => ({
      uuid: `oscal123-finding-${idx + 1}`,
      'control-id': f.controlId,
      title: f.title,
      framework: f.framework,
      'implementation-status': f.status === 'COMPLIANT' ? 'satisfied' : 'not-satisfied',
      'opa-rule-id': f.ruleId,
      observed: f.observedDisplay,
      expected: f.expectedDisplay,
      remarks: f.breachReason || 'Satisfied within OPA-Rego policy thresholds.',
    })),
    ...input.controlDomains.map(dom => ({
      uuid: `domain-${dom.id.toLowerCase()}`,
      'control-id': dom.code,
      title: dom.name,
      framework: 'GIEN-CD-01..10',
      'implementation-status': dom.status === 'COMPLIANT' ? 'satisfied' : 'not-satisfied',
      scorePercent: dom.score,
      openFindings: dom.openFindings,
    })),
  ];

  const document: Record<string, unknown> = {
    $schema: 'https://pages.nist.gov/OSCAL/schemas/oscal_assessment-results_schema.json',
    'oscal-version': '1.2.3',
    'simulation-notice':
      'FICTIONAL / SIMULATED SUPERVISORY TELEMETRY — Compliant with NIST OSCAL 1.2.3 structural schema.',
    'assessment-results': {
      uuid: `ar-123-${deterministicHex(safeFiling, 16)}`,
      metadata: {
        title: `GIEN Cryptographic Compliance Dossier (${safeFiling})`,
        'last-modified': generatedAtUtc,
        version: '1.2.3-pqc',
        'oscal-version': '1.2.3',
        parties: [
          {
            uuid: 'party-signatory-01',
            type: 'organization',
            name: input.institutionCode || 'SUPERVISORY-COLLEGE-CORE',
            remarks: `Signatory: ${input.signerName} (${input.role})`,
          },
        ],
      },
      results: [
        {
          uuid: `res-${deterministicHex(input.evaluationWindow, 12)}`,
          title: `Automated OSCAL 1.2.3 Assessment (${input.evaluationWindow})`,
          start: generatedAtUtc,
          props: [
            { name: 'governance-phase', value: input.phase },
            { name: 'compliance-rate-pct', value: String(input.oscal123Report.complianceRatePct) },
            { name: 'opa-policy-package', value: input.oscal123Report.policyPackage },
          ],
          observations: input.riskIndices.map(idx => ({
            uuid: `obs-${idx.id}`,
            title: `${idx.symbol} (${idx.name})`,
            collected: generatedAtUtc,
            props: [
              { name: 'observed-value', value: String(idx.value) },
              { name: 'statutory-ceiling', value: String(idx.threshold) },
              { name: 'status', value: idx.status },
            ],
          })),
          findings,
        },
      ],
    },
    ...(input.includeSspAttestation
      ? {
          'system-security-plan-attestation': {
            sspId: `SSP-${safeFiling}`,
            oscalVersion: '1.2.3',
            authorizationBoundary: 'Sentinel v2.4 + Omni-Sentinel v4.0 + SCP v3.0 + RTEE Enclaves',
            enclaveQuorumVerified: true,
            controlDomainsEvaluated: input.controlDomains.length,
          },
        }
      : {}),
    ...(input.includeRegoPolicyProof
      ? {
          'opa-rego-policy-proof': {
            policyPackage: input.oscal123Report.policyPackage,
            policyAuditHash: input.oscal123Report.policyAuditHash,
            totalControlsEvaluated: input.oscal123Report.totalControls,
            compliantCount: input.oscal123Report.compliantCount,
            nonCompliantCount: input.oscal123Report.nonCompliantCount,
          },
        }
      : {}),
    'cryptographic-envelope': {
      pqcSigningAlgorithm: input.pqcAlgorithm,
      nistStandard: input.pqcAlgorithm === 'SLH-DSA-SHA2-128s' ? 'NIST FIPS 205' : 'NIST FIPS 204',
      kemTransportProfile: 'ML-KEM-1024 (NIST FIPS 203)',
      sha3PayloadDigest: sha3Digest,
      pqcSignature,
      wormLedgerAnchor: 'APPEND_ONLY_MERKLE_DAG_VERIFIED',
      signedAtUtc: generatedAtUtc,
    },
  };

  const jsonString = JSON.stringify(document, null, 2);
  const filename = `${safeFiling}-OSCAL-1.2.3-cryptographic-dossier.oscal.json`;

  return {
    filename,
    sha3Digest,
    pqcSignature,
    controlCount: findings.length,
    compliantRatePct: input.oscal123Report.complianceRatePct,
    jsonString,
    document,
  };
}

export function downloadOscal123Dossier(dossier: Oscal123CryptographicDossier): string {
  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    const blob = new Blob([dossier.jsonString], {
      type: 'application/oscal+json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = dossier.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
  return dossier.filename;
}
