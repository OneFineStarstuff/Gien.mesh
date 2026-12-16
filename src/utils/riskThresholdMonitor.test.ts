import test from 'node:test';
import assert from 'node:assert/strict';
import { RISK_INDICES_DATA } from '../data/mockData.ts';
import {
  buildBreachSignature,
  computeThresholdTransitions,
  evaluateRiskThresholdBreaches,
} from './riskThresholdMonitor.ts';

test('baseline RISK_INDICES_DATA produces zero threshold breaches', () => {
  const breaches = evaluateRiskThresholdBreaches(RISK_INDICES_DATA);
  assert.equal(breaches.length, 0);
});

test('explicit boundary checks: S_sys === 0.35 and p(doom) === 0.001 do not breach; strictly greater values trigger CRITICAL breaches', () => {
  const boundaryIndices = RISK_INDICES_DATA.map((idx) => {
    if (idx.id === 's_sys') return { ...idx, value: 0.35 };
    if (idx.id === 'p_doom') return { ...idx, value: 0.001 };
    return idx;
  });
  assert.equal(evaluateRiskThresholdBreaches(boundaryIndices).length, 0);

  const breachedIndices = RISK_INDICES_DATA.map((idx) => {
    if (idx.id === 's_sys') return { ...idx, value: 0.351 };
    if (idx.id === 'p_doom') return { ...idx, value: 0.00105 };
    return idx;
  });

  const breaches = evaluateRiskThresholdBreaches(breachedIndices);
  assert.equal(breaches.length, 2);

  const riskIds = breaches.map((b) => b.riskId).sort();
  assert.deepEqual(riskIds, ['S_sys', 'p(doom)']);
  assert.ok(breaches.every((b) => b.severity === 'CRITICAL'));
});

test('secondary index mild overshoot yields WARNING and >=15% overshoot escalates to CRITICAL', () => {
  const mild = RISK_INDICES_DATA.map((idx) =>
    idx.id === 'c_sri' ? { ...idx, value: 0.32 } : idx
  );
  const mildBreaches = evaluateRiskThresholdBreaches(mild);
  assert.equal(mildBreaches.length, 1);
  assert.equal(mildBreaches[0].riskId, 'C-SRI');
  assert.equal(mildBreaches[0].severity, 'WARNING');

  const severe = RISK_INDICES_DATA.map((idx) =>
    idx.id === 'c_sri' ? { ...idx, value: 0.36 } : idx
  );
  const severeBreaches = evaluateRiskThresholdBreaches(severe);
  assert.equal(severeBreaches[0].severity, 'CRITICAL');

  const t1 = computeThresholdTransitions({}, mildBreaches);
  assert.equal(t1.triggered.length, 1);

  // Steady-state polling at same severity does not duplicate notifications
  const t2 = computeThresholdTransitions(t1.nextStates, mildBreaches);
  assert.equal(t2.triggered.length, 0);

  // Escalation from WARNING -> CRITICAL emits a new transition
  const t3 = computeThresholdTransitions(t2.nextStates, severeBreaches);
  assert.equal(t3.triggered.length, 1);
  assert.equal(t3.triggered[0].severity, 'CRITICAL');
  assert.equal(buildBreachSignature(severeBreaches), 'c_sri:CRITICAL');
});
