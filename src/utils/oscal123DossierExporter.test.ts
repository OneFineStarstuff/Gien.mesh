import test from 'node:test';
import assert from 'node:assert/strict';
import { buildOscal123CryptographicDossier } from './oscal123DossierExporter';
import { RISK_INDICES_DATA, CONTROL_DOMAINS } from '../data/mockData';
import {
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  MOCK_OPA_REGO_POLICY,
  scanOscal123WithRego,
} from './oscal123RegoScanner';

test('buildOscal123CryptographicDossier produces valid OSCAL 1.2.3 payload with PQC cryptographic envelope', () => {
  const report = scanOscal123WithRego(MOCK_OSCAL_123_ASSESSMENT_JSON, MOCK_OPA_REGO_POLICY);
  const dossier = buildOscal123CryptographicDossier({
    filingRef: 'SGR-028-TEST',
    evaluationWindow: '2026-12-15 09:00 UTC',
    phase: 'Phase VI-δ',
    role: 'REGULATOR',
    signerName: 'Dr. Helena Vance-Holt',
    institutionCode: 'ECB-PRA-FINMA',
    pqcAlgorithm: 'ML-DSA-65',
    includeSspAttestation: true,
    includeRegoPolicyProof: true,
    riskIndices: RISK_INDICES_DATA,
    controlDomains: CONTROL_DOMAINS,
    oscal123Report: report,
    generatedAtUtc: '2026-12-15T09:00:00Z',
  });

  assert.equal(dossier.filename, 'SGR-028-TEST-OSCAL-1.2.3-cryptographic-dossier.oscal.json');
  assert.equal(dossier.document['oscal-version'], '1.2.3');
  assert.ok(dossier.sha3Digest.startsWith('0x'));
  assert.ok(dossier.pqcSignature.includes('ML-DSA-65'));
  assert.ok(dossier.controlCount >= 16);
  assert.ok('system-security-plan-attestation' in dossier.document);
  assert.ok('opa-rego-policy-proof' in dossier.document);
});
