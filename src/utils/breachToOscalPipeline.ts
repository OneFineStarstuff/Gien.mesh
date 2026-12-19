import { AutonomousAgent, ControlDomain, RiskIndexItem, Role } from '../types/index.ts';
import { RiskThresholdBreach, evaluateRiskThresholdBreaches } from './riskThresholdMonitor.ts';
import { Oscal123RegoScanReport } from './oscal123RegoScanner.ts';
import {
  Oscal123CryptographicDossier,
  buildOscal123CryptographicDossier,
} from './oscal123DossierExporter.ts';
import { PqcSigningAlgorithm, deterministicHex } from './cryptoSigner.ts';

export type BreachWorkflowStage =
  | 'DETECTED'
  | 'CONTAINED'
  | 'AUDIT_SEALED'
  | 'OSCAL_EXPORTED';

export interface BreachRemediationAssessment {
  workflowId: string;
  breaches: RiskThresholdBreach[];
  affectedAgents: AutonomousAgent[];
  isSyntheticDrill: boolean;
  headline: string;
  primaryCitation: string;
  controlDomainId: string;
  frameworkShortCode: string;
  recommendedAction: string;
  opaGatePackage: string;
}

export interface BreachWorkflowAuditDraft {
  auditEventId: string;
  merkleDigest: string;
  rationale: string;
  controlDomainId: string;
  frameworkShortCode: string;
  timestampUtc: string;
}

export interface BreachWorkflowOscalArtifact {
  dossier: Oscal123CryptographicDossier;
  breachAttachment: {
    workflowId: string;
    detectedBreachCount: number;
    quarantinedAgentIds: string[];
    wormAuditEventId: string;
    wormMerkleDigest: string;
    containmentMode: 'SAFEGUARD_LOCKED';
  };
}

export function assessActiveBreachesForPipeline(
  riskIndices: RiskIndexItem[],
  agents: AutonomousAgent[],
  nowIso = new Date().toISOString()
): BreachRemediationAssessment {
  const breaches = evaluateRiskThresholdBreaches(riskIndices);
  const affectedAgents = agents.filter(
    a => a.containmentStatus !== 'NOMINAL' || a.driftDelta >= 0.04
  );

  const isSyntheticDrill = breaches.length === 0 && affectedAgents.length === 0;
  const fallbackBreaches: RiskThresholdBreach[] =
    breaches.length > 0
      ? breaches
      : affectedAgents.length > 0
      ? [
          {
            indexId: 'delta_drift',
            riskId: 'Δ_drift',
            name: 'Autonomous Agent Drift Surge',
            value: affectedAgents[0].driftDelta,
            threshold: 0.04,
            exceedanceRatio: Number((affectedAgents[0].driftDelta / 0.04).toFixed(3)),
            severity: affectedAgents[0].driftDelta >= 0.05 ? 'CRITICAL' : 'WARNING',
            decimals: 3,
            citation: 'EU AI Act Art. 14(4) & Protocol SGR-028 §4.2',
            mitigationAction: `Quarantine drifting agent ${affectedAgents[0].id} and seal OSCAL compliance bundle.`,
          },
        ]
      : [
          {
            indexId: 's_sys',
            riskId: 'S_sys',
            name: 'Preventive Supervisory Drill (S_sys Headroom)',
            value: riskIndices[0]?.value ?? 0.242,
            threshold: riskIndices[0]?.threshold ?? 0.35,
            exceedanceRatio: Number(
              ((riskIndices[0]?.value ?? 0.242) / (riskIndices[0]?.threshold ?? 0.35)).toFixed(3)
            ),
            severity: 'WARNING',
            decimals: 3,
            citation: 'Protocol SGR-028 §3.1 Preventive Audit Drill',
            mitigationAction:
              'Verify containment locks, append WORM audit seal, and export signed OSCAL 1.2.3 dossier.',
          },
        ];

  const primary = fallbackBreaches[0];
  const workflowId = `REM-${deterministicHex(
    `${nowIso.slice(0, 16)}-${primary.riskId}-${fallbackBreaches.length}`,
    8
  ).toUpperCase()}`;

  return {
    workflowId,
    breaches: fallbackBreaches,
    affectedAgents: affectedAgents.length > 0 ? affectedAgents : agents.slice(0, 2),
    isSyntheticDrill,
    headline: isSyntheticDrill
      ? `Preventive Drill: ${primary.name}`
      : `${fallbackBreaches.length} Active Supervisory Breach${fallbackBreaches.length > 1 ? 'es' : ''} (${primary.riskId} ${primary.severity})`,
    primaryCitation: primary.citation,
    controlDomainId: primary.riskId === 'Δ_drift' ? 'CD-04' : 'CD-05',
    frameworkShortCode: primary.citation.includes('DORA')
      ? 'DORA Art. 17'
      : primary.citation.includes('Basel')
      ? 'Basel III'
      : 'EU AI Act',
    recommendedAction: primary.mitigationAction,
    opaGatePackage: 'gien.safeguard.containment.v1',
  };
}

export function buildBreachRemediationAuditDraft(
  assessment: BreachRemediationAssessment,
  role: Role,
  nowIso = new Date().toISOString()
): BreachWorkflowAuditDraft {
  const auditEventId = `AUD-REM-${deterministicHex(
    `${assessment.workflowId}-${nowIso}`,
    10
  ).toUpperCase()}`;
  const merkleDigest = `ML-DSA-65::0x${deterministicHex(
    `${auditEventId}:${assessment.headline}:${role}`,
    40
  )}`;
  const agentList = assessment.affectedAgents.map(a => a.id).join(', ') || 'ALL-AGENTS';

  return {
    auditEventId,
    merkleDigest,
    rationale: `[${assessment.workflowId}] Contained ${assessment.headline}; quarantined ${agentList}; WORM-sealed & prepared OSCAL 1.2.3 proof (${assessment.primaryCitation}).`.slice(
      0,
      1000
    ),
    controlDomainId: assessment.controlDomainId,
    frameworkShortCode: assessment.frameworkShortCode,
    timestampUtc: nowIso.slice(0, 19).replace('T', ' ') + ' UTC',
  };
}

export function buildBreachToOscalArtifact(params: {
  assessment: BreachRemediationAssessment;
  auditDraft: BreachWorkflowAuditDraft;
  evaluationWindow: string;
  phase: string;
  role: Role;
  signerName: string;
  institutionCode?: string;
  pqcAlgorithm: PqcSigningAlgorithm;
  riskIndices: RiskIndexItem[];
  controlDomains: ControlDomain[];
  oscal123Report: Oscal123RegoScanReport;
  generatedAtUtc?: string;
}): BreachWorkflowOscalArtifact {
  const dossier = buildOscal123CryptographicDossier({
    filingRef: `SGR-028-${params.assessment.workflowId}`,
    evaluationWindow: params.evaluationWindow,
    phase: params.phase,
    role: params.role,
    signerName: params.signerName,
    institutionCode: params.institutionCode,
    pqcAlgorithm: params.pqcAlgorithm,
    includeSspAttestation: true,
    includeRegoPolicyProof: true,
    riskIndices: params.riskIndices,
    controlDomains: params.controlDomains,
    oscal123Report: params.oscal123Report,
    generatedAtUtc: params.generatedAtUtc,
  });

  const breachAttachment = {
    workflowId: params.assessment.workflowId,
    detectedBreachCount: params.assessment.breaches.length,
    quarantinedAgentIds: params.assessment.affectedAgents.map(a => a.id),
    wormAuditEventId: params.auditDraft.auditEventId,
    wormMerkleDigest: params.auditDraft.merkleDigest,
    containmentMode: 'SAFEGUARD_LOCKED' as const,
  };

  const enrichedDocument = {
    ...dossier.document,
    'breach-remediation-attestation': breachAttachment,
  };

  return {
    dossier: {
      ...dossier,
      document: enrichedDocument,
      jsonString: JSON.stringify(enrichedDocument, null, 2),
      filename: `${params.assessment.workflowId}-OSCAL-1.2.3-remediation-dossier.oscal.json`,
    },
    breachAttachment,
  };
}
