import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  assessActiveBreachesForPipeline,
  buildBreachRemediationAuditDraft,
  buildBreachToOscalArtifact,
} from './breachToOscalPipeline.ts';
import { AUTONOMOUS_AGENTS, CONTROL_DOMAINS, RISK_INDICES_DATA } from '../data/mockData.ts';
import {
  MOCK_OPA_REGO_POLICY,
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  scanOscal123WithRego,
} from './oscal123RegoScanner.ts';

describe('breachToOscalPipeline end-to-end pure state machine', () => {
  it('detects breached risk index, builds WORM audit draft, and generates signed OSCAL 1.2.3 dossier', () => {
    const shockedIndices = RISK_INDICES_DATA.map(idx =>
      idx.id === 's_sys' ? { ...idx, value: 0.44, status: 'CRITICAL' as const } : idx
    );

    const assessment = assessActiveBreachesForPipeline(
      shockedIndices,
      AUTONOMOUS_AGENTS,
      '2026-12-18T09:00:00Z'
    );
    assert.equal(assessment.isSyntheticDrill, false);
    assert.ok(assessment.breaches.some(b => b.riskId === 'S_sys' && b.severity === 'CRITICAL'));
    assert.ok(assessment.workflowId.startsWith('REM-'));

    const auditDraft = buildBreachRemediationAuditDraft(
      assessment,
      'REGULATOR',
      '2026-12-18T09:00:05Z'
    );
    assert.ok(auditDraft.auditEventId.startsWith('AUD-REM-'));
    assert.ok(auditDraft.merkleDigest.startsWith('ML-DSA-65::0x'));

    const oscalReport = scanOscal123WithRego(
      MOCK_OSCAL_123_ASSESSMENT_JSON,
      MOCK_OPA_REGO_POLICY
    );
    const artifact = buildBreachToOscalArtifact({
      assessment,
      auditDraft,
      evaluationWindow: '2026-12-18 09:00 UTC',
      phase: 'Phase VI-δ',
      role: 'REGULATOR',
      signerName: 'Dr. Helena Vance-Holt',
      institutionCode: 'ECB-PRA-FINMA',
      pqcAlgorithm: 'ML-DSA-65',
      riskIndices: shockedIndices,
      controlDomains: CONTROL_DOMAINS,
      oscal123Report: oscalReport,
      generatedAtUtc: '2026-12-18T09:00:10Z',
    });

    assert.ok(artifact.dossier.filename.endsWith('-OSCAL-1.2.3-remediation-dossier.oscal.json'));
    assert.equal(artifact.breachAttachment.wormAuditEventId, auditDraft.auditEventId);
    assert.equal(artifact.breachAttachment.containmentMode, 'SAFEGUARD_LOCKED');
    assert.ok(artifact.dossier.jsonString.includes('"breach-remediation-attestation"'));
    assert.ok(artifact.dossier.jsonString.includes('"oscal-version": "1.2.3"'));
  });
});
