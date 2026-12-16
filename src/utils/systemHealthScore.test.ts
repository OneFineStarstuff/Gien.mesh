import test from 'node:test';
import assert from 'node:assert/strict';
import { computeSystemHealthScore } from './systemHealthScore.ts';

test('computeSystemHealthScore yields NOMINAL score under baseline GIEN metrics', () => {
  const result = computeSystemHealthScore({
    sSys: 0.242,
    pDoom: 0.000042,
    deltaDrift: 0.018,
    pqcIntegrityPct: 100,
  });
  assert.equal(result.status, 'NOMINAL');
  assert.ok(result.scorePct >= 88 && result.scorePct <= 95);
});

test('computeSystemHealthScore escalates to CRITICAL when statutory thresholds breach', () => {
  const result = computeSystemHealthScore({
    sSys: 0.41,
    pDoom: 0.0012,
    deltaDrift: 0.055,
    pqcIntegrityPct: 98.5,
  });
  assert.equal(result.status, 'CRITICAL');
  assert.ok(result.scorePct < 70);
});
