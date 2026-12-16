import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSecurityComplianceDossierPayload } from './securityComplianceDossierPdf.ts';
import { runOscalScan } from './oscalScanner.ts';
import { evaluateIaCManifest, SAMPLE_IAC_MANIFESTS } from './iacRegoScanner.ts';
import {
  MOCK_OPA_REGO_POLICY,
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  scanOscal123WithRego,
} from './oscal123RegoScanner.ts';
import { AUTONOMOUS_AGENTS, RISK_INDICES_DATA } from '../data/mockData.ts';
import { INITIAL_PQC_LEDGER_TELEMETRY } from './telemetrySimulationEngine.ts';

test('buildSecurityComplianceDossierPayload aggregates OSCAL 1.1.2, 1.2.3, IaC Rego, agent drift, and FIPS 204 seal', () => {
  const oscalSummary = runOscalScan(AUTONOMOUS_AGENTS, RISK_INDICES_DATA);
  const iacReport = evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[0].content);
  const oscal123Report = scanOscal123WithRego(
    MOCK_OSCAL_123_ASSESSMENT_JSON,
    MOCK_OPA_REGO_POLICY
  );

  const payload = buildSecurityComplianceDossierPayload({
    oscalSummary,
    iacReport,
    oscal123Report,
    riskIndices: RISK_INDICES_DATA,
    agents: AUTONOMOUS_AGENTS,
    pqcLedgerTelemetry: INITIAL_PQC_LEDGER_TELEMETRY,
    signerRole: 'REGULATOR',
    governancePhase: 'Phase VI-δ',
    evaluationWindow: '2026-10-20 09:00 UTC',
    generatedAtIso: '2026-10-20T09:00:00.000Z',
  });

  assert.equal(payload.schemaVersion, 'GIEN-SEC-COMP-DOSSIER-2.4');
  assert.ok(payload.titleTag.includes('Security & Compliance Assessment Dossier'));
  assert.ok(payload.abstractTag.includes('NIST FIPS 204 ML-DSA-65'));
  assert.ok(payload.boundaryNotice.includes('fictional simulated constructs'));
  assert.equal(payload.cryptographicSeal.algorithm, 'NIST FIPS 204 (ML-DSA-65)');
  assert.ok(payload.cryptographicSeal.signatureDigest.startsWith('ML-DSA-65::0x'));
  assert.equal(payload.cryptographicSeal.wormObjectLock, 'COMPLIANCE');
  assert.ok(payload.postureMetrics.overallSecurityPosturePct > 0);
  assert.ok(payload.postureMetrics.overallSecurityPosturePct <= 100);
  assert.ok(payload.actionPlan.length >= 1);
});

test('buildSecurityComplianceDossierPayload includes failing IaC & OSCAL 1.2.3 items in priority actionPlan', () => {
  const oscalSummary = runOscalScan(AUTONOMOUS_AGENTS, RISK_INDICES_DATA);
  const brokenIac = evaluateIaCManifest('apiVersion: apps/v1\nkind: Deployment\nmetadata:\n  name: rogue\n');
  const oscal123Report = scanOscal123WithRego(
    MOCK_OSCAL_123_ASSESSMENT_JSON,
    MOCK_OPA_REGO_POLICY
  );

  const payload = buildSecurityComplianceDossierPayload({
    oscalSummary,
    iacReport: brokenIac,
    oscal123Report,
    riskIndices: RISK_INDICES_DATA,
    agents: AUTONOMOUS_AGENTS,
    pqcLedgerTelemetry: INITIAL_PQC_LEDGER_TELEMETRY,
    signerRole: 'ENGINEER',
    governancePhase: 'Phase VI-δ',
    evaluationWindow: '2026-10-20 09:00 UTC',
  });

  assert.equal(payload.postureMetrics.iacVerdict, 'FAIL');
  assert.ok(payload.actionPlan.some(a => a.status === 'OPA_DENY'));
  assert.ok(payload.actionPlan.some(a => a.priority === 'P1-CRITICAL'));
});
