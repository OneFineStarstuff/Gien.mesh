import test from 'node:test';
import assert from 'node:assert/strict';
import {
  validateOscalDocument,
  computeEvidenceMerkleRoot,
  formatOscalValidationJson,
} from './oscalValidatorEngine.ts';

test('validates certified OSCAL 1.1.2 assessment-results with green SSP status and deterministic Merkle root', () => {
  const payload = JSON.stringify({
    $schema: 'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.1.2/json/schema/oscal_assessment_results_schema.json',
    'assessment-results': {
      uuid: '5bbede71-7180-45de-b925-01fafceccb6d',
      metadata: {
        title: 'GIEN Planetary Mesh OSCAL 1.1.2 Assessment Results',
        'oscal-version': '1.1.2',
        'pqc-signature': 'ML-DSA-65 (NIST FIPS 204)',
      },
      'import-ap': { href: '#catalog-sgr-028' },
      results: [
        { 'control-id': 'CD-01', title: 'Planetary Invariant Core', status: 'satisfied' },
        { 'control-id': 'CD-02', title: 'Autonomous Agent Safeguards', status: 'satisfied' },
        { 'control-id': 'CD-03', title: 'Hardware Attestation Fabric', status: 'partial' },
      ],
    },
  });

  const summary = validateOscalDocument(payload, 'certified-ar.json');
  assert.equal(summary.schemaValid, true);
  assert.equal(summary.oscalVersion, '1.1.2');
  assert.equal(summary.totalControlsAnalyzed, 3);
  assert.equal(summary.compliantControlsCount, 2);
  assert.equal(summary.partialControlsCount, 1);
  assert.equal(summary.sspValidation.status, 'VALID');
  assert.match(summary.merkleRootHash, /^0x[0-9a-f]{64}$/);
  assert.equal(summary.pqcSignatureStatus, 'VERIFIED_ML_DSA_65');

  const formatted = formatOscalValidationJson(summary);
  const parsedBack = JSON.parse(formatted);
  assert.equal(parsedBack.sspStatus, 'VALID');
  assert.equal(parsedBack.merkleRootHash, summary.merkleRootHash);
});

test('marks SSP validation as INVALID (red) when OSCAL payload is malformed or has non-compliant controls', () => {
  const invalidSsp = JSON.stringify({
    'system-security-plan': {
      uuid: 'bad',
      metadata: {
        title: 'Broken SSP',
        'oscal-version': '1.0.0',
      },
      'control-implementation': {
        'implemented-requirements': [
          { 'control-id': 'CD-01', description: 'Core Control', status: 'not-satisfied' },
        ],
      },
    },
  });

  const summary = validateOscalDocument(invalidSsp, 'broken-ssp.json');
  assert.equal(summary.documentType, 'SYSTEM_SECURITY_PLAN');
  assert.equal(summary.schemaValid, false);
  assert.equal(summary.sspValidation.status, 'INVALID');
  assert.equal(summary.nonCompliantControlsCount, 1);
  assert.ok(summary.errors.length >= 1);

  const corrupt = validateOscalDocument('{not valid json', 'corrupt.json');
  assert.equal(corrupt.schemaValid, false);
  assert.equal(corrupt.sspValidation.status, 'INVALID');
});

test('computeEvidenceMerkleRoot produces identical deterministic hashes for identical leaves', () => {
  const leaves = ['0xaaa1', '0xbbb2', '0xccc3'];
  const rootA = computeEvidenceMerkleRoot(leaves, 'test-salt');
  const rootB = computeEvidenceMerkleRoot(leaves, 'test-salt');
  const rootC = computeEvidenceMerkleRoot(['0xaaa1', '0xbbb2', '0xddd4'], 'test-salt');
  assert.equal(rootA, rootB);
  assert.notEqual(rootA, rootC);
});
