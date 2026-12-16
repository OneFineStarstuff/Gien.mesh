import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  MOCK_OSCAL_123_COMPLIANT_JSON,
  MOCK_OPA_REGO_POLICY,
  scanOscal123WithRego,
  applyOscal123Remediation,
} from './oscal123RegoScanner.ts';

test('scanOscal123WithRego flags NON-COMPLIANT and COMPLIANT controls accurately', () => {
  const report = scanOscal123WithRego(MOCK_OSCAL_123_ASSESSMENT_JSON, MOCK_OPA_REGO_POLICY);

  assert.equal(report.valid, true);
  assert.equal(report.oscalVersion, '1.2.3');
  assert.equal(report.policyPackage, 'gien.oscal123.compliance');
  assert.equal(report.totalControls, 6);
  assert.equal(report.compliantCount, 3);
  assert.equal(report.nonCompliantCount, 3);
  assert.equal(report.complianceRatePct, 50);

  const driftFinding = report.findings.find((f) => f.controlId === 'CTRL-ASA-DRIFT-12');
  assert.equal(driftFinding?.status, 'NON-COMPLIANT');
  assert.ok(driftFinding?.breachReason?.includes('0.054'));

  const pqcFinding = report.findings.find((f) => f.controlId === 'CTRL-PQC-FIPS-04');
  assert.equal(pqcFinding?.status, 'COMPLIANT');
  assert.equal(pqcFinding?.breachReason, null);
});

test('editing Rego threshold or triggering remediation flips NON-COMPLIANT control to COMPLIANT', () => {
  const { updatedJson, patched } = applyOscal123Remediation(
    MOCK_OSCAL_123_ASSESSMENT_JSON,
    'CTRL-ASA-DRIFT-12',
    MOCK_OPA_REGO_POLICY
  );
  assert.equal(patched, true);

  const afterRemediate = scanOscal123WithRego(updatedJson, MOCK_OPA_REGO_POLICY);
  assert.equal(afterRemediate.compliantCount, 4);
  assert.equal(afterRemediate.nonCompliantCount, 2);
  assert.equal(
    afterRemediate.findings.find((f) => f.controlId === 'CTRL-ASA-DRIFT-12')?.status,
    'COMPLIANT'
  );

  // Relaxing threshold directly inside Rego policy also affects evaluation
  const relaxedRego = MOCK_OPA_REGO_POLICY.replace('max_agent_drift = 0.040', 'max_agent_drift = 0.060');
  const relaxedReport = scanOscal123WithRego(MOCK_OSCAL_123_ASSESSMENT_JSON, relaxedRego);
  assert.equal(
    relaxedReport.findings.find((f) => f.controlId === 'CTRL-ASA-DRIFT-12')?.status,
    'COMPLIANT'
  );
});

test('scanOscal123WithRego returns explicit schema error for non-1.2.3 or malformed JSON', () => {
  const badJson = scanOscal123WithRego('{not valid json', MOCK_OPA_REGO_POLICY);
  assert.equal(badJson.valid, false);
  assert.ok(badJson.errorMessage?.includes('Invalid OSCAL JSON'));

  const wrongVerJson = MOCK_OSCAL_123_COMPLIANT_JSON.replace('"1.2.3"', '"1.1.2"');
  const wrongVer = scanOscal123WithRego(wrongVerJson, MOCK_OPA_REGO_POLICY);
  assert.equal(wrongVer.valid, false);
  assert.ok(wrongVer.errorMessage?.includes('1.2.3'));
});
