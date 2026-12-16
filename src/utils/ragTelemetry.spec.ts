import { describe, it, expect } from 'vitest';
import {
  INITIAL_RAG_SAMPLES,
  computeRagHealthMetrics,
  deriveAuditStatus,
  fetchRagProvenanceRecords,
  simulateHighLoadRagStress,
  stepRagRetrievalSamples,
} from './ragTelemetry.ts';

describe('ragTelemetry', () => {
  it('computes accurate health metrics for seed samples', () => {
    const summary = computeRagHealthMetrics(INITIAL_RAG_SAMPLES);
    expect(summary.totalSamples).toBe(INITIAL_RAG_SAMPLES.length);
    expect(summary.provenanceRatePct).toBeGreaterThan(60);
    expect(summary.meanPrecisionPct).toBeGreaterThan(85);
    expect(summary.flaggedCount).toBe(1);
  });

  it('derives PASS, REVIEW, and FLAGGED audit statuses appropriately', () => {
    expect(deriveAuditStatus('VERIFIED', 97, 1.0)).toBe('PASS');
    expect(deriveAuditStatus('STALE', 86, 6.4)).toBe('REVIEW');
    expect(deriveAuditStatus('UNVERIFIED', 76, 14.2)).toBe('FLAGGED');
  });

  it('steps retrieval telemetry within bounds and simulates high-load stress impact', () => {
    const stepped = stepRagRetrievalSamples(INITIAL_RAG_SAMPLES, 2, '09:05:00 UTC');
    expect(stepped).toHaveLength(INITIAL_RAG_SAMPLES.length);

    const stress = simulateHighLoadRagStress(INITIAL_RAG_SAMPLES, 2250, 0.242, 0.342);
    expect(stress.riskLevel).toBe('CRITICAL');
    expect(stress.projectedSSysTotal).toBeGreaterThan(0.35);

    const unverified = fetchRagProvenanceRecords(INITIAL_RAG_SAMPLES, 'UNVERIFIED');
    expect(unverified).toHaveLength(1);
  });
});
