import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialGameState,
  applyChoiceAnswer,
  applySecretDiscovery,
  resetGameState,
  getOperatorRank,
} from './governanceGameEngine';

test('game score starts at 0 and increments cleanly on correct choices and streak bonuses', () => {
  const initial = createInitialGameState();
  assert.equal(initial.score, 0);
  assert.equal(initial.streak, 0);
  assert.equal(getOperatorRank(initial.score).title, 'Initiate Observer');

  const r1 = applyChoiceAnswer(initial, 'CH-01', 'A', '2026-12-15T10:00:00Z');
  assert.equal(r1.isCorrect, true);
  assert.equal(r1.pointsAwarded, 100);
  assert.equal(r1.nextState.score, 100);
  assert.equal(r1.nextState.streak, 1);

  const r2 = applyChoiceAnswer(r1.nextState, 'CH-02', 'B', '2026-12-15T10:01:00Z');
  assert.equal(r2.isCorrect, true);
  assert.equal(r2.pointsAwarded, 125); // 100 base + 25 streak bonus
  assert.equal(r2.nextState.score, 225);
  assert.equal(r2.nextState.streak, 2);

  // Wrong answer breaks streak without subtracting earned points
  const rWrong = applyChoiceAnswer(r2.nextState, 'CH-03', 'A', '2026-12-15T10:02:00Z');
  assert.equal(rWrong.isCorrect, false);
  assert.equal(rWrong.pointsAwarded, 0);
  assert.equal(rWrong.nextState.score, 225);
  assert.equal(rWrong.nextState.streak, 0);
});

test('discovering a secret awards points idempotently and reset returns score to 0', () => {
  const initial = createInitialGameState();
  const s1 = applySecretDiscovery(initial, 'SECRET_OMEGA_CIPHER', '2026-12-15T10:05:00Z');
  assert.equal(s1.newlyDiscovered, true);
  assert.equal(s1.pointsAwarded, 150);
  assert.equal(s1.nextState.score, 150);

  // Re-discovering same secret grants 0 additional points
  const s1Dup = applySecretDiscovery(s1.nextState, 'SECRET_OMEGA_CIPHER', '2026-12-15T10:06:00Z');
  assert.equal(s1Dup.newlyDiscovered, false);
  assert.equal(s1Dup.pointsAwarded, 0);
  assert.equal(s1Dup.nextState.score, 150);

  const reset = resetGameState('2026-12-15T10:10:00Z');
  assert.equal(reset.score, 0);
  assert.equal(reset.discoveredSecretIds.length, 0);
  assert.equal(reset.eventLog[0].kind, 'RESET');
});
