import test from 'node:test';
import assert from 'node:assert/strict';
import {
  build24hRiskTrendWithEvents,
  build7dDriftVelocitySeries,
  summarize7dDriftVelocity,
} from './riskTrendAnalysis.ts';
import { RISK_INDICES_DATA } from '../data/mockData.ts';

test('build24hRiskTrendWithEvents returns 25 hourly points with overlayed governance event markers', () => {
  const { points, markers } = build24hRiskTrendWithEvents(RISK_INDICES_DATA);
  assert.equal(points.length, 25);
  assert.equal(markers.length, 5);

  const liveSSys = RISK_INDICES_DATA.find(i => i.id === 's_sys')?.value;
  assert.equal(points[24].sSys, liveSSys);

  const markedPoints = points.filter(p => Boolean(p.marker));
  assert.equal(markedPoints.length, 5);
  assert.ok(markedPoints.some(p => p.marker?.category === 'SYSTEM_INTERVENTION'));
  assert.ok(markedPoints.some(p => p.marker?.category === 'POLICY_CHANGE'));
  assert.ok(markedPoints.some(p => p.marker?.category === 'ZK_PROOF_VALIDATION'));
});

test('build7dDriftVelocitySeries returns 7 daily velocity points with guideline thresholds', () => {
  const series = build7dDriftVelocitySeries(RISK_INDICES_DATA);
  assert.equal(series.length, 7);

  for (const pt of series) {
    assert.ok(Number.isFinite(pt.sSysVelocityPerHour));
    assert.ok(Number.isFinite(pt.pDoomVelocityMicroPerHour));
    assert.ok(pt.sSysGuidelinePerHour > 0);
    assert.ok(pt.pDoomGuidelineMicroPerHour > 0);
  }

  const summary = summarize7dDriftVelocity(series);
  assert.ok(summary.elevatedDays >= 1);
  assert.ok(summary.maxSSysVel > 0);
});
