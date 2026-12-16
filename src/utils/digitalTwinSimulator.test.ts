import test from 'node:test';
import assert from 'node:assert/strict';
import { simulateDigitalTwinScenario } from './digitalTwinSimulator.ts';

test('simulateDigitalTwinScenario produces panel-specific trajectories and recovery milestones', () => {
  const p13 = simulateDigitalTwinScenario({
    panelId: 'panel-13',
    preset: 'NOMINAL_REPLAY',
    shockIntensity: 1.0,
    circuitBreakerEnabled: true,
  });
  assert.equal(p13.panelNumber, 13);
  assert.equal(p13.secondaryLabel, 'C-SRI');
  assert.equal(p13.sSysTrajectory.length, 9);
  assert.ok(p13.peakS_sys > 0.45);
  assert.ok(p13.recoveryStepIndex !== null);
  assert.equal(p13.containmentStatus, 'ELEVATED_RECOVERY');

  const p14 = simulateDigitalTwinScenario({
    panelId: 'panel-14',
    preset: 'NOMINAL_REPLAY',
    shockIntensity: 1.0,
    circuitBreakerEnabled: true,
  });
  assert.equal(p14.panelNumber, 14);
  assert.equal(p14.secondaryLabel, 'A-SRI');

  const p15 = simulateDigitalTwinScenario({
    panelId: 'panel-15',
    preset: 'NOMINAL_REPLAY',
    shockIntensity: 1.0,
    circuitBreakerEnabled: true,
  });
  assert.equal(p15.panelNumber, 15);
  assert.equal(p15.secondaryLabel, 'P-SRI');
  assert.equal(p15.containmentStatus, 'CONTAINED');
});

test('bypassing circuit breaker with severe shock escalates to unrecovered breach state', () => {
  const unrecovered = simulateDigitalTwinScenario({
    panelId: 'panel-13',
    preset: 'COMPOUND_CASCADE',
    shockIntensity: 1.6,
    circuitBreakerEnabled: false,
  });
  assert.equal(unrecovered.recoveryStepIndex, null);
  assert.equal(unrecovered.containmentStatus, 'BREACH_ESCALATED');
  assert.ok(unrecovered.recoveryTimeLabel.includes('Unrecovered'));
  assert.ok(unrecovered.contractLogs.some((l) => l.includes('FIREBREAK_BYPASSED')));
});
