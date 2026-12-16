import test from 'node:test';
import assert from 'node:assert/strict';
import {
  appendRealtimeSample,
  computeRealtimeYDomain,
  extractRealtimeSampleFromIndices,
  getPlottedSeriesValue,
  seedInitialRealtimeBuffer,
  STATUTORY_CEILING_S_SYS,
} from './realtimeD3TelemetryBuffer.ts';
import { RISK_INDICES_DATA } from '../data/mockData.ts';
import { applySystemShock } from './telemetrySimulationEngine.ts';

test('seedInitialRealtimeBuffer and appendRealtimeSample maintain monotonic ring buffer bounds', () => {
  const initial = seedInitialRealtimeBuffer(RISK_INDICES_DATA, 1_760_000_000_000, 5000);
  assert.ok(initial.length >= 5);
  for (let i = 1; i < initial.length; i++) {
    assert.ok(initial[i].timestampMs > initial[i - 1].timestampMs);
  }

  let buffer = initial;
  for (let tick = 0; tick < 40; tick++) {
    buffer = appendRealtimeSample(buffer, RISK_INDICES_DATA, 24, 1_760_000_000_000 + tick * 1000);
  }
  assert.equal(buffer.length, 24);
  assert.ok(buffer[buffer.length - 1].seq > initial[initial.length - 1].seq);
});

test('extractRealtimeSampleFromIndices detects ceiling breach when system shock occurs', () => {
  const shocked = applySystemShock(RISK_INDICES_DATA);
  const sample = extractRealtimeSampleFromIndices(shocked, 99, 1_760_000_010_000);

  assert.ok(sample.sSys >= STATUTORY_CEILING_S_SYS || sample.deltaDrift >= 0.04);
  assert.equal(sample.breachDetected, true);

  const [minY, maxY] = computeRealtimeYDomain([sample], ['sSys', 'deltaDriftScaled', 'pDoomScaled']);
  assert.equal(minY, 0);
  assert.ok(maxY >= 0.42);
  assert.equal(getPlottedSeriesValue(sample, 'deltaDriftScaled'), Number((sample.deltaDrift * 5).toFixed(4)));
});
