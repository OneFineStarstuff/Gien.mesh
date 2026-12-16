import test from 'node:test';
import assert from 'node:assert/strict';
import { pruneBreachCache } from './breachCache';

test('pruneBreachCache leaves cache untouched when size is within maxSize', () => {
  const cache = new Set<string>(['k1', 'k2', 'k3']);
  const removed = pruneBreachCache(cache, 50, 25);
  assert.equal(removed, 0);
  assert.equal(cache.size, 3);
});

test('pruneBreachCache evicts oldest keys in FIFO order and retains newest retainCount keys', () => {
  const cache = new Set<string>();
  for (let i = 1; i <= 60; i++) {
    cache.add(`breach-${i}`);
  }

  const removed = pruneBreachCache(cache, 50, 25);
  assert.equal(removed, 35);
  assert.equal(cache.size, 25);

  // Oldest 35 keys removed
  assert.equal(cache.has('breach-1'), false);
  assert.equal(cache.has('breach-35'), false);

  // Newest 25 active keys preserved so persistent breaches do not immediately re-alert
  assert.equal(cache.has('breach-36'), true);
  assert.equal(cache.has('breach-60'), true);
});
