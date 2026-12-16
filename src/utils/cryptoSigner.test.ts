import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInitialWormLogEntries,
  generateSignedWormManifest,
  generateSimulatedZkSnarkProof,
  signGovernanceAction,
  verifyWormLogSignature,
} from './cryptoSigner';

test('generateSimulatedZkSnarkProof creates valid deterministic Groth16 & PLONK proofs', () => {
  const proofA = generateSimulatedZkSnarkProof({
    eventId: 'EVT-108',
    actionTitle: 'Ratify SGR-028 Seal',
    actorRole: 'REGULATOR',
    signerName: 'Dr. Helena Vance-Holt',
    circuit: 'groth16-gien-audit-v2',
    timestampUtc: '2026-10-20 09:00:00 UTC',
    nonce: 1,
  });

  const proofB = generateSimulatedZkSnarkProof({
    eventId: 'EVT-108',
    actionTitle: 'Ratify SGR-028 Seal',
    actorRole: 'REGULATOR',
    signerName: 'Dr. Helena Vance-Holt',
    circuit: 'groth16-gien-audit-v2',
    timestampUtc: '2026-10-20 09:00:00 UTC',
    nonce: 1,
  });

  assert.equal(proofA.proofHash, proofB.proofHash);
  assert.equal(proofA.verified, true);
  assert.equal(proofA.protocol, 'Groth16 (BN254)');
  assert.equal(proofA.pi_a.length, 2);
  assert.equal(proofA.pi_b.length, 2);
  assert.equal(proofA.pi_c.length, 2);
  assert.equal(proofA.publicSignals[3], '1');
});

test('signGovernanceAction chains WORM block height & verifies via verifyWormLogSignature', () => {
  const initial = buildInitialWormLogEntries();
  assert.ok(initial.length >= 5);
  for (const entry of initial) {
    const check = verifyWormLogSignature(entry);
    assert.equal(check.valid, true, `Expected initial entry ${entry.id} to verify: ${check.reason}`);
    assert.equal(check.status, 'VERIFIED');
  }

  const latest = initial[0];
  const proof = generateSimulatedZkSnarkProof({
    eventId: 'EVT-104',
    actionTitle: 'Approve OPA-Rego Gate',
    actorRole: 'REGULATOR',
    signerName: 'Dr. Helena Vance-Holt',
    timestampUtc: '2026-10-20 09:10:00 UTC',
  });

  const signed = signGovernanceAction({
    eventId: 'EVT-104',
    actionTitle: 'Approve OPA-Rego Gate',
    actionCategory: 'POLICY_GATE',
    actorName: 'Dr. Helena Vance-Holt',
    actorRole: 'REGULATOR',
    pqcAlgorithm: 'ML-DSA-87',
    previousEntry: latest,
    zkProof: proof,
    timestampUtc: '2026-10-20 09:10:00 UTC',
  });

  assert.equal(signed.blockHeight, latest.blockHeight + 1);
  assert.equal(signed.parentRootHash, latest.merkleLeafHash);
  assert.equal(signed.wormLocked, true);
  assert.equal(verifyWormLogSignature(signed).valid, true);

  const tampered = { ...signed, actionTitle: 'Bypassed OPA-Rego Gate' };
  const tamperedResult = verifyWormLogSignature(tampered);
  assert.equal(tamperedResult.valid, false);
  assert.equal(tamperedResult.status, 'TAMPER_DETECTED');
});

test('generateSignedWormManifest creates regulator-ready signed cryptographic manifest', () => {
  const entries = buildInitialWormLogEntries();
  const manifest = generateSignedWormManifest(
    entries,
    'Dr. Helena Vance-Holt',
    'REGULATOR',
    '2026-10-20T09:15:00Z'
  );

  assert.equal(manifest.manifestType, 'GIEN_PQC_WORM_AUDIT_MANIFEST');
  assert.equal(manifest.entryCount, entries.length);
  assert.equal(manifest.verifiedCount, entries.length);
  assert.equal(manifest.pqcAlgorithm, 'ML-DSA-65');
  assert.ok(manifest.pqcManifestSignature.startsWith('ML-DSA-65::0x'));
  assert.equal(manifest.merkleChainHeadHash, entries[0].merkleLeafHash);
});
