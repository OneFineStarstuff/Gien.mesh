import { describe, it, expect } from 'vitest';
import {
  computeSimulatedMerkleRoot,
  calculateComplianceScore,
  evaluateSystemicRiskThreshold,
  formatPqcSignature,
  runOscalValidation,
} from './cryptoSim.ts';

describe('cryptoSim systemic risk & cryptographic utilities', () => {
  it('evaluates systemic risk thresholds accurately across NOMINAL, ELEVATED, and CRITICAL tiers', () => {
    expect(evaluateSystemicRiskThreshold(0.242, 0.185, 0.00004)).toEqual({
      isAlert: false,
      level: 'NOMINAL',
    });
    expect(evaluateSystemicRiskThreshold(0.38, 0.31, 0.00004)).toEqual({
      isAlert: true,
      level: 'ELEVATED',
    });
    expect(evaluateSystemicRiskThreshold(0.55, 0.31, 0.00004)).toEqual({
      isAlert: true,
      level: 'CRITICAL',
    });
    expect(evaluateSystemicRiskThreshold(0.2, 0.2, 0.00012)).toEqual({
      isAlert: true,
      level: 'CRITICAL',
    });
  });

  it('computes deterministic Merkle roots and compliance scores', () => {
    const empty = computeSimulatedMerkleRoot([]);
    expect(empty).toHaveLength(66);
    expect(empty.startsWith('0x0')).toBe(true);

    const root = computeSimulatedMerkleRoot([
      '0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
      '0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
    ]);
    expect(root).toHaveLength(66);
    expect(root.startsWith('0x')).toBe(true);

    expect(calculateComplianceScore(8, 2, 10)).toBe(90);
    expect(calculateComplianceScore(0, 0, 0)).toBe(100);
  });

  it('formats PQC signatures and validates OSCAL documents', () => {
    const formatted = formatPqcSignature('0x1234567890abcdef1234567890abcdef12345678', 8);
    expect(formatted).toContain('...');
    expect(formatted.startsWith('0x123456')).toBe(true);

    expect(
      runOscalValidation({
        metadata: { title: 'GIEN SSP' },
        controls: [{ id: 'CD-01' }],
      }).isValid
    ).toBe(true);

    expect(runOscalValidation({ metadata: {}, controls: [] }).isValid).toBe(false);
  });
});
