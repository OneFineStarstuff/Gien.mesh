import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildForensicAuditTrail,
  filterForensicAuditTrail,
  summarizeForensicTrail,
  verifyForensicRecord,
  buildSignedForensicManifestJson,
  buildSignedForensicCsv,
} from './forensicAuditTrail.ts';
import { buildInitialWormLogEntries } from './cryptoSigner.ts';

test('buildForensicAuditTrail produces chronological feed across interventions, policy changes, and zk-proof validations', () => {
  const trail = buildForensicAuditTrail({
    wormLogEntries: buildInitialWormLogEntries(),
    regulatoryAuditLog: [
      {
        id: 'REG-TEST-1',
        timestamp: '2026-10-20 08:55:00 UTC',
        actorRole: 'REGULATOR',
        delegateName: 'Dr. Helena Vance-Holt',
        institutionCode: 'ECB-01',
        source: 'COMPLIANCE_MATRIX',
        action: 'REGO_EVALUATION',
        target: 'CD-02 :: EU_AI_ACT',
        outcome: 'PASSED',
        summary: 'Validated EU AI Act Art. 14 Rego gate.',
        merkleDigest: 'ML-DSA-65::0xabc',
      },
    ],
    alertHistory: [],
  });

  assert.ok(trail.length >= 6);
  const summary = summarizeForensicTrail(trail);
  assert.ok(summary.interventions >= 1);
  assert.ok(summary.policyChanges >= 1);
  assert.ok(summary.zkProofs >= 1);
  assert.equal(summary.verifiedSignatures, summary.total);

  // Verify chronological ordering descending
  for (let i = 1; i < trail.length; i++) {
    assert.ok(trail[i - 1].timestampUtc >= trail[i].timestampUtc);
  }

  // Verify cryptographic parity check on every record
  for (const record of trail) {
    const check = verifyForensicRecord(record);
    assert.equal(check.valid, true);
  }
});

test('filterForensicAuditTrail filters by category, severity, and search query', () => {
  const trail = buildForensicAuditTrail({
    wormLogEntries: buildInitialWormLogEntries(),
    regulatoryAuditLog: [],
    alertHistory: [],
  });

  const zkOnly = filterForensicAuditTrail(trail, 'ZK_PROOF_VALIDATION', 'ALL', '');
  assert.ok(zkOnly.length >= 2);
  assert.ok(zkOnly.every(r => r.category === 'ZK_PROOF_VALIDATION'));

  const criticalInterventions = filterForensicAuditTrail(
    trail,
    'SYSTEM_INTERVENTION',
    'CRITICAL',
    'ASA-12'
  );
  assert.equal(criticalInterventions.length, 1);
  assert.equal(criticalInterventions[0].id, 'FOR-2026-0900-INT01');
});

test('signed JSON manifest and CSV exports include ML-DSA-65 manifest signature', () => {
  const trail = buildForensicAuditTrail({
    wormLogEntries: buildInitialWormLogEntries(),
    regulatoryAuditLog: [],
    alertHistory: [],
  });

  const manifest = buildSignedForensicManifestJson(
    trail,
    'Dr. Helena Vance-Holt',
    'REGULATOR',
    '2026-10-20T09:00:00Z'
  );
  assert.equal(manifest.pqcAlgorithm, 'ML-DSA-65');
  assert.ok(manifest.pqcManifestSignature.startsWith('ML-DSA-65::0x'));
  assert.equal(manifest.verifiedSignatureCount, trail.length);

  const csvResult = buildSignedForensicCsv(
    trail,
    'Dr. Helena Vance-Holt',
    'REGULATOR',
    '2026-10-20T09:00:00Z'
  );
  assert.ok(csvResult.csvText.includes('PQC_MANIFEST_SIGNATURE=ML-DSA-65::0x'));
  assert.ok(csvResult.csvText.includes('SYSTEM_INTERVENTION'));
  assert.ok(csvResult.csvText.includes('ZK_PROOF_VALIDATION'));
});
