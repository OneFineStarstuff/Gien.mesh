import test from 'node:test';
import assert from 'node:assert/strict';
import { RISK_INDICES_DATA } from '../data/mockData.ts';
import {
  applyTrajectoryVelocitySurge,
  computeTrajectoryTransitions,
  DEFAULT_TRAJECTORY_THRESHOLDS,
  evaluateRiskTrajectories,
  formatTrajectorySignedDelta,
  formatTrajectoryVelocity,
  resolveTrajectoryGuidelines,
  validateTrajectoryThresholds,
} from './riskTrajectoryMonitor.ts';

test('baseline 24-hour trajectories for S_sys and p(doom) remain NOMINAL without breaching velocity guidelines', () => {
  const evaluations = evaluateRiskTrajectories(RISK_INDICES_DATA);
  assert.equal(evaluations.length, 2);

  for (const item of evaluations) {
    assert.equal(item.exceedsSafetyGuideline, false);
    assert.equal(item.severity, 'NOMINAL');
    assert.ok(item.delta24h < 0);
  }

  const transitions = computeTrajectoryTransitions({}, evaluations);
  assert.equal(transitions.triggered.length, 0);
});

test('evaluateRiskTrajectories detects WARNING and CRITICAL 24h drift velocity breaches and tracks edge transitions', () => {
  const warningIndices = RISK_INDICES_DATA.map((item) => {
    if (item.id === 's_sys') {
      return {
        ...item,
        value: 0.365,
        trend: [0.31, 0.32, 0.33, 0.34, 0.35, 0.365], // +0.055 / 24h (> 0.050 max, < 0.075 critical)
      };
    }
    return item;
  });

  const warnEval = evaluateRiskTrajectories(warningIndices);
  const sSysWarn = warnEval.find((e) => e.indexId === 's_sys');
  assert.ok(sSysWarn);
  assert.equal(sSysWarn.exceedsSafetyGuideline, true);
  assert.equal(sSysWarn.severity, 'WARNING');

  const firstTransitions = computeTrajectoryTransitions({}, warnEval);
  assert.equal(firstTransitions.triggered.length, 1);
  assert.equal(firstTransitions.triggered[0].indexId, 's_sys');

  // Re-evaluating at steady WARNING does not re-trigger
  const steadyTransitions = computeTrajectoryTransitions(firstTransitions.nextStates, warnEval);
  assert.equal(steadyTransitions.triggered.length, 0);

  // Surging to CRITICAL escalates and re-triggers
  const surgedIndices = applyTrajectoryVelocitySurge(RISK_INDICES_DATA);
  const criticalEval = evaluateRiskTrajectories(surgedIndices);
  assert.equal(criticalEval.every((e) => e.exceedsSafetyGuideline && e.severity === 'CRITICAL'), true);

  const escalation = computeTrajectoryTransitions(firstTransitions.nextStates, criticalEval);
  assert.equal(escalation.triggered.length, 2);
});

test('custom trajectory thresholds override trigger limits and reject out-of-range values without silent fallback', () => {
  const validConfig = {
    s_sys: { maxDelta24h: 0.02, maxPctIncrease24h: 8 },
    p_doom: { maxDelta24h: 0.00005, maxPctIncrease24h: 10 },
  };
  assert.equal(validateTrajectoryThresholds(validConfig).valid, true);

  const invalidConfig = {
    s_sys: { maxDelta24h: -0.1, maxPctIncrease24h: 0 },
    p_doom: { maxDelta24h: 0.5, maxPctIncrease24h: 999 },
  };
  const invalidCheck = validateTrajectoryThresholds(invalidConfig);
  assert.equal(invalidCheck.valid, false);
  assert.ok(invalidCheck.errors.s_sys_delta);
  assert.ok(invalidCheck.errors.s_sys_pct);
  assert.ok(invalidCheck.errors.p_doom_delta);
  assert.ok(invalidCheck.errors.p_doom_pct);

  const resolved = resolveTrajectoryGuidelines(validConfig);
  assert.equal(resolved.s_sys.maxDelta24h, 0.02);
  assert.equal(resolved.p_doom.maxDelta24h, 0.00005);

  const mildUpwardIndices = RISK_INDICES_DATA.map((item) => {
    if (item.id === 's_sys') {
      return {
        ...item,
        value: 0.34,
        trend: [0.31, 0.315, 0.32, 0.325, 0.33, 0.34], // +0.030 (< default 0.050, > custom 0.020)
      };
    }
    return item;
  });

  const defaultEval = evaluateRiskTrajectories(mildUpwardIndices, DEFAULT_TRAJECTORY_THRESHOLDS);
  const customEval = evaluateRiskTrajectories(mildUpwardIndices, validConfig);
  assert.equal(defaultEval.find((e) => e.indexId === 's_sys')?.exceedsSafetyGuideline, false);
  assert.equal(customEval.find((e) => e.indexId === 's_sys')?.exceedsSafetyGuideline, true);
});

test('trajectory formatting helpers produce clean signed delta and hourly velocity labels', () => {
  assert.equal(formatTrajectorySignedDelta(0.088, 3), '+0.088');
  assert.equal(formatTrajectorySignedDelta(-0.068, 3), '-0.068');
  assert.equal(formatTrajectoryVelocity(0.00367, 3), '+0.0037/h');
});

