import test from 'node:test';
import assert from 'node:assert/strict';
import { RISK_INDICES_DATA } from '../data/mockData';
import { evaluateRadarStatusRings, getIndexBreachSeverity, normalizeRiskValue } from './riskRadarStatus';
import {
  buildSignedSgr028Filing,
  getDefaultSelectedArtifactIds,
  verifySignedSgr028Filing,
} from './sgr028PackageBuilder';

test('evaluateRadarStatusRings classifies nominal vs elevated vs critical threshold breaches across all 12 indices', () => {
  assert.equal(RISK_INDICES_DATA.length, 12);
  const baseline = evaluateRadarStatusRings(RISK_INDICES_DATA);
  assert.equal(baseline.concentricRings.length, 4);

  const allNominal = RISK_INDICES_DATA.map((item) => ({
    ...item,
    value: item.threshold * 0.4,
    status: 'NOMINAL' as const,
  }));
  const nomEval = evaluateRadarStatusRings(allNominal);
  assert.equal(nomEval.overallSeverity, 'NOMINAL');
  assert.equal(nomEval.breachedCount, 0);
  assert.equal(nomEval.concentricRings[3].stroke, '#10b981');

  const withBreach = allNominal.map((item, idx) =>
    idx === 0
      ? { ...item, value: item.threshold * 1.15, status: 'CRITICAL' as const }
      : item
  );
  const breachEval = evaluateRadarStatusRings(withBreach);
  assert.equal(breachEval.overallSeverity, 'CRITICAL');
  assert.equal(breachEval.breachedCount, 1);
  assert.deepEqual(breachEval.breachedSymbols, ['S_sys']);
  assert.equal(breachEval.concentricRings[2].severity, 'CRITICAL');
  assert.equal(breachEval.concentricRings[3].stroke, '#ef4444');
  assert.equal(getIndexBreachSeverity(withBreach[0]), 'CRITICAL');
  assert.ok(normalizeRiskValue(withBreach[0].value, withBreach[0].threshold) > 0.625);
});

test('buildSignedSgr028Filing deterministically seals selected OSCAL, Merkle, and proof artefacts and detects tampering', () => {
  const defaults = getDefaultSelectedArtifactIds();
  const fullFiling = buildSignedSgr028Filing({
    selectedOscalIds: defaults.oscalIds,
    selectedMerkleIds: defaults.merkleIds,
    selectedProofIds: defaults.proofIds,
    pqcAlgorithm: 'ML-DSA-65',
  });

  const fullVerify = verifySignedSgr028Filing(fullFiling);
  assert.equal(fullVerify.valid, true);
  assert.equal(fullVerify.status, 'VERIFIED');
  assert.equal(
    fullFiling.cryptographicSeal.selectedArtifactCount,
    defaults.oscalIds.length + defaults.merkleIds.length + defaults.proofIds.length
  );

  // Removing one OSCAL item must deterministically change Merkle root and signature
  const subsetFiling = buildSignedSgr028Filing({
    selectedOscalIds: defaults.oscalIds.slice(0, 2),
    selectedMerkleIds: defaults.merkleIds.slice(0, 2),
    selectedProofIds: defaults.proofIds.slice(0, 2),
    pqcAlgorithm: 'ML-DSA-87',
  });

  assert.equal(subsetFiling.cryptographicSeal.selectedArtifactCount, 6);
  assert.notEqual(
    subsetFiling.cryptographicSeal.merkleRootSha3,
    fullFiling.cryptographicSeal.merkleRootSha3
  );
  assert.ok(subsetFiling.cryptographicSeal.pqcSignature.startsWith('ML-DSA-87::0x'));
  assert.equal(verifySignedSgr028Filing(subsetFiling).valid, true);

  // Tampering with an included proof must invalidate verification
  const tampered = structuredClone(subsetFiling);
  tampered.architecturalProofs.items[0].commitmentHash = '0xdeadbeef';
  const tamperCheck = verifySignedSgr028Filing(tampered);
  assert.equal(tamperCheck.valid, false);
  assert.equal(tamperCheck.status, 'TAMPER_DETECTED');

  // Empty artefact selection must fail validation
  const emptyFiling = buildSignedSgr028Filing({
    selectedOscalIds: [],
    selectedMerkleIds: [],
    selectedProofIds: [],
  });
  assert.equal(verifySignedSgr028Filing(emptyFiling).valid, false);
});
