import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_RAG_SAMPLES,
  computeRagHealthMetrics,
  deriveAuditStatus,
  fetchRagProvenanceRecords,
  simulateHighLoadRagStress,
  stepRagRetrievalSamples,
} from './ragTelemetry';

test('computeRagHealthMetrics computes bounded provenance, precision, hallucination risk, and latency', () => {
  const summary = computeRagHealthMetrics(INITIAL_RAG_SAMPLES);
  assert.equal(summary.totalSamples, INITIAL_RAG_SAMPLES.length);
  assert.ok(summary.provenanceRatePct > 0 && summary.provenanceRatePct <= 100);
  assert.ok(summary.meanPrecisionPct > 80 && summary.meanPrecisionPct <= 100);
  assert.ok(summary.hallucinationRiskPct >= 0 && summary.hallucinationRiskPct < 20);
  assert.ok(summary.meanLatencyMs > 10 && summary.meanLatencyMs < 200);
  assert.equal(summary.flaggedCount, 1);
});

test('deriveAuditStatus classifies VERIFIED, STALE, and UNVERIFIED samples accurately', () => {
  assert.equal(deriveAuditStatus('VERIFIED', 96.5, 1.2), 'PASS');
  assert.equal(deriveAuditStatus('STALE', 85.0, 6.0), 'REVIEW');
  assert.equal(deriveAuditStatus('UNVERIFIED', 75.0, 14.0), 'FLAGGED');
  assert.equal(deriveAuditStatus('VERIFIED', 78.0, 2.0), 'FLAGGED');
});

test('stepRagRetrievalSamples keeps metrics within valid physical bounds across ticks', () => {
  let samples = INITIAL_RAG_SAMPLES;
  for (let tick = 1; tick <= 8; tick++) {
    samples = stepRagRetrievalSamples(samples, tick, '09:00:00 UTC');
    for (const s of samples) {
      assert.ok(s.retrievalLatencyMs >= 14 && s.retrievalLatencyMs <= 155);
      assert.ok(s.confidenceScore >= 70 && s.confidenceScore <= 99.7);
      assert.ok(s.retrievalPrecision >= 68 && s.retrievalPrecision <= 99.5);
      assert.ok(s.hallucinationRisk >= 0.3 && s.hallucinationRisk <= 22.0);
      assert.equal(s.timestampUtc, '09:00:00 UTC');
    }
  }
});

test('simulateHighLoadRagStress models latency, precision degradation, and systemic risk impact', () => {
  const lowLoad = simulateHighLoadRagStress(INITIAL_RAG_SAMPLES, 250, 0.242, 0.342);
  const highLoad = simulateHighLoadRagStress(INITIAL_RAG_SAMPLES, 2250, 0.242, 0.342);

  assert.equal(lowLoad.riskLevel, 'NOMINAL');
  assert.equal(lowLoad.projectedSSysDelta, 0);
  assert.ok(highLoad.projectedMeanLatencyMs > lowLoad.projectedMeanLatencyMs);
  assert.ok(highLoad.projectedPrecisionPct < lowLoad.projectedPrecisionPct);
  assert.ok(highLoad.projectedSSysDelta > 0);
  assert.ok(highLoad.projectedSSysTotal > 0.35);
  assert.equal(highLoad.riskLevel, 'CRITICAL');
});

test('fetchRagProvenanceRecords filters provenance audit entries accurately', () => {
  const all = fetchRagProvenanceRecords(INITIAL_RAG_SAMPLES, 'ALL');
  const unverified = fetchRagProvenanceRecords(INITIAL_RAG_SAMPLES, 'UNVERIFIED');
  assert.equal(all.length, INITIAL_RAG_SAMPLES.length);
  assert.equal(unverified.length, 1);
  assert.equal(unverified[0].citationValid, false);
});
