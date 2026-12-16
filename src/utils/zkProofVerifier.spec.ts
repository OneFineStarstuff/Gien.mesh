import { describe, it, expect } from 'vitest';
import { generateSimulatedZkSnarkProof } from './cryptoSigner.ts';
import { verifyRawZkSnarkArtifact } from './zkProofVerifier.ts';

const BASE_POLICY = {
  role: 'REGULATOR' as const,
  phase: 'Phase VI-δ',
  computeMode: 'BASELINE' as const,
  killSwitchArmed: false,
  thresholdSensitivity: 'STATUTORY_0_35' as const,
  merkleRoot: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
};

describe('zkProofVerifier', () => {
  it('verifies a valid zk-SNARK artifact against active GovernanceContext policy state', () => {
    const proof = generateSimulatedZkSnarkProof({
      eventId: 'EVT-SAFEGUARD-108',
      actionTitle: 'Verify Governance Invariants',
      actorRole: 'REGULATOR',
      signerName: 'Dr. Helena Vance-Holt',
      circuit: 'groth16-gien-audit-v2',
      nonce: 5,
    });

    const report = verifyRawZkSnarkArtifact(JSON.stringify(proof), BASE_POLICY);
    expect(report.valid).toBe(true);
    expect(report.overallStatus).toBe('VERIFIED');
    expect(report.checks.every(c => c.passed)).toBe(true);
  });

  it('flags INVALID_ARTIFACT when curve points or JSON are corrupted', () => {
    const proof = generateSimulatedZkSnarkProof({
      eventId: 'EVT-104',
      actionTitle: 'Test',
      actorRole: 'REGULATOR',
      signerName: 'Signer',
    });
    const bad = { ...proof, pi_a: ['0xBAD', proof.pi_a[1]] };
    const report = verifyRawZkSnarkArtifact(JSON.stringify(bad), BASE_POLICY);

    expect(report.valid).toBe(false);
    expect(report.overallStatus).toBe('INVALID_ARTIFACT');
  });

  it('flags POLICY_MISMATCH when GovernanceContext kill-switch is armed for non-containment proofs', () => {
    const proof = generateSimulatedZkSnarkProof({
      eventId: 'EVT-101',
      actionTitle: 'Routine Check',
      actorRole: 'REGULATOR',
      signerName: 'Dr. Helena Vance-Holt',
    });

    const report = verifyRawZkSnarkArtifact(JSON.stringify(proof), {
      ...BASE_POLICY,
      killSwitchArmed: true,
    });

    expect(report.valid).toBe(false);
    expect(report.overallStatus).toBe('POLICY_MISMATCH');
  });
});
