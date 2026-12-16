import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CONSTELLATION_WALKTHROUGH_STEPS,
  clampWalkthroughStep,
} from './riskConstellationWalkthrough';

test('CONSTELLATION_WALKTHROUGH_STEPS defines 4 sequential steps covering topology, contagion, filtering/clustering, and inspector', () => {
  assert.equal(CONSTELLATION_WALKTHROUGH_STEPS.length, 4);
  assert.deepEqual(
    CONSTELLATION_WALKTHROUGH_STEPS.map(s => s.visualHint),
    ['TOPOLOGY', 'CONTAGION', 'CLUSTERING', 'INSPECTOR']
  );
  assert.ok(
    CONSTELLATION_WALKTHROUGH_STEPS.every(
      s => s.highlights.length >= 3 && s.action.label.length > 0
    )
  );
});

test('clampWalkthroughStep bounds step indices safely', () => {
  assert.equal(clampWalkthroughStep(-2), 0);
  assert.equal(clampWalkthroughStep(1), 1);
  assert.equal(clampWalkthroughStep(99), CONSTELLATION_WALKTHROUGH_STEPS.length - 1);
});
