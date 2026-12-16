import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countDashboardCards,
  getVisibleDashboardSections,
  shouldShowDashboardNavigator,
} from './dashboardNavigator.ts';

test('shouldShowDashboardNavigator toggles based on card density threshold', () => {
  assert.equal(shouldShowDashboardNavigator(13, 15), false);
  assert.equal(shouldShowDashboardNavigator(15, 15), true);
  assert.equal(shouldShowDashboardNavigator(28, 15), true);
});

test('FULL mode exposes all 9 sections and exceeds threshold while SIMPLIFIED stays below threshold', () => {
  const fullSections = getVisibleDashboardSections('FULL');
  const simplifiedSections = getVisibleDashboardSections('SIMPLIFIED');
  assert.equal(fullSections.length, 9);
  assert.ok(shouldShowDashboardNavigator(countDashboardCards('FULL')));
  assert.equal(shouldShowDashboardNavigator(countDashboardCards('SIMPLIFIED')), false);
  assert.ok(simplifiedSections.length < fullSections.length);
});
