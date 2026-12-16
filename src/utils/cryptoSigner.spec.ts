import { describe, it, expect } from 'vitest';
import {
  buildInitialWormLogEntries,
  generateSignedWormManifest,
  generateSimulatedZkSnarkProof,
  signGovernanceAction,
  verifyWormLogSignature,
} from './cryptoSigner.ts';

describe('cryptoSigner', () => {
  it('generates deterministic Groth16 and PLONK zk-SNARK proofs', () => {
    const proof = generateSimulatedZkSnarkProof({
      eventId: 'EVT-108',
      actionTitle: 'Ratify SGR-028 Seal',
      actorRole: 'REGULATOR',
      signerName: 'Dr. Helena Vance-Holt',
      circuit: 'plonk-cfe-compliance-v1',
      timestampUtc: '2026-10-20 09:00:00 UTC',
    });

    expect(proof.verified).toBe(true);
    expect(proof.protocol).toBe('PLONK (BLS12-381)');
    expect(proof.publicSignals[3]).toBe('1');
  });

  it('seals WORM entries, detects tampering, and produces signed manifest', () => {
    const initial = buildInitialWormLogEntries();
    initial.forEach(entry => {
      expect(verifyWormLogSignature(entry).valid).toBe(true);
    });

    const signed = signGovernanceAction({
      eventId: 'EVT-104',
      actionTitle: 'Approve OPA-Rego Cross-Border Gate',
      actorName: 'Dr. Helena Vance-Holt',
      actorRole: 'REGULATOR',
      pqcAlgorithm: 'ML-DSA-65',
      previousEntry: initial[0],
      timestampUtc: '2026-10-20 09:12:00 UTC',
    });

    expect(signed.blockHeight).toBe(initial[0].blockHeight + 1);
    expect(verifyWormLogSignature(signed).valid).toBe(true);
    expect(verifyWormLogSignature({ ...signed, actorName: 'Tampered' }).status).toBe('TAMPER_DETECTED');

    const manifest = generateSignedWormManifest([signed, ...initial], 'Dr. Helena Vance-Holt', 'REGULATOR');
    expect(manifest.entryCount).toBe(initial.length + 1);
    expect(manifest.verifiedCount).toBe(initial.length + 1);
    expect(manifest.pqcManifestSignature.startsWith('ML-DSA-65::0x')).toBe(true);
  });
});
