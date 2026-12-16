import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeScenarioSimulation,
  buildDeterministicScenarioRecommendation,
  ScenarioSimulationConfig,
} from './scenarioPlannerEngine';

const baseConfig: ScenarioSimulationConfig = {
  scenarioType: 'PHASE_TRANSITION',
  sourcePhase: 'VI-δ',
  targetPhase: 'VII',
  invariantMode: 'STRICT',
  continuityMode: 'FULL',
  timelineMonths: 24,
  activePillars: [true, true, true, false, true, false, false],
  dissolutionTrigger: 'TREATY-MANDATED',
  dissolutionEpoch: '2085',
  epitaphActive: true,
  invocationActive: true,
  codexSealed: true,
  beaconSignature: 'INTERSTELLAR',
  eternalCorpusStatus: 'MULTI_BEACON_SYNC',
};

test('STRICT FULL phase transition keeps peakRisk below 0.350 and preserves invariants', () => {
  const outcome = computeScenarioSimulation(baseConfig);
  assert.equal(outcome.steps.length, 5);
  assert.equal(outcome.sSysTrajectory.length, 5);
  assert.equal(outcome.invariantsMaintained, true);
  assert.ok(outcome.peakRisk < 0.35, `Expected peakRisk < 0.35, got ${outcome.peakRisk}`);
  assert.ok(outcome.complianceImpactScore > 90);
});

test('EMERGENCY invariant mode increases systemic risk and flags invariantsMaintained false', () => {
  const outcome = computeScenarioSimulation({
    ...baseConfig,
    invariantMode: 'EMERGENCY',
    continuityMode: 'RESET',
  });
  assert.equal(outcome.invariantsMaintained, false);
  assert.ok(outcome.peakRisk > 0.45);
});

test('OMEGA_GAR_DISSOLUTION includes Eternal Corpus Protocol status and validates sealed instruments', () => {
  const outcome = computeScenarioSimulation({
    ...baseConfig,
    scenarioType: 'OMEGA_GAR_DISSOLUTION',
    eternalCorpusStatus: 'ACTIVE_BROADCAST',
  });
  assert.match(outcome.recommendation, /Eternal Corpus Protocol: ACTIVE BROADCAST/);
  assert.match(outcome.recommendation, /3\/3 sealed WORM instruments/);

  const aiRec = buildDeterministicScenarioRecommendation(
    {
      ...baseConfig,
      scenarioType: 'OMEGA_GAR_DISSOLUTION',
      codexSealed: false,
    },
    computeScenarioSimulation({
      ...baseConfig,
      scenarioType: 'OMEGA_GAR_DISSOLUTION',
      codexSealed: false,
    })
  );
  assert.equal(aiRec.strategicActions.length, 3);
  assert.match(aiRec.strategicActions[1], /Seal GIEN-UNIFIED-CODEX-OMEGA/i);
});

test('OMEGA_GAR_DISSOLUTION trajectories react to invariantMode, timelineMonths, and activePillars', () => {
  const strictAllPillars = computeScenarioSimulation({
    ...baseConfig,
    scenarioType: 'OMEGA_GAR_DISSOLUTION',
    invariantMode: 'STRICT',
    timelineMonths: 60,
    activePillars: [true, true, true, true, true, true, true],
  });
  const emergencyNoPillars = computeScenarioSimulation({
    ...baseConfig,
    scenarioType: 'OMEGA_GAR_DISSOLUTION',
    invariantMode: 'EMERGENCY',
    timelineMonths: 6,
    activePillars: [false, false, false, false, false, false, false],
  });

  assert.equal(strictAllPillars.invariantsMaintained, true);
  assert.equal(emergencyNoPillars.invariantsMaintained, false);
  assert.ok(emergencyNoPillars.peakRisk > strictAllPillars.peakRisk + 0.1);
});

