import test from 'node:test';
import assert from 'node:assert/strict';
import { runOscalScan } from './oscalScanner.ts';
import {
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  MOCK_OPA_REGO_POLICY,
  scanOscal123WithRego,
} from './oscal123RegoScanner.ts';
import {
  aggregateExecutiveComplianceSummary,
  computeComplianceDonutGeometry,
} from './executiveComplianceSummary.ts';
import { buildExecutiveBoardReportPayload } from './executiveCompliancePdfExporter.ts';

test('aggregateExecutiveComplianceSummary combines OSCAL 1.1.2 and OSCAL 1.2.3 Verified vs Pending controls', () => {
  const oscalSummary = runOscalScan();
  const oscal123Report = scanOscal123WithRego(
    MOCK_OSCAL_123_ASSESSMENT_JSON,
    MOCK_OPA_REGO_POLICY
  );

  const metrics = aggregateExecutiveComplianceSummary(oscalSummary, oscal123Report);
  assert.equal(metrics.totalControls, 548);
  assert.equal(metrics.verifiedControls, 540);
  assert.equal(metrics.pendingControls, 8);
  assert.equal(metrics.criticalPending, 1);
  assert.equal(metrics.postureStatus, 'CRITICAL_GAPS');
  assert.ok(metrics.verifiedPct > 98 && metrics.verifiedPct < 100);
});

test('aggregateExecutiveComplianceSummary reports VERIFIED posture when zero controls are pending', () => {
  const oscalSummary = {
    ...runOscalScan(),
    deviationsCount: 0,
    criticalCount: 0,
    majorCount: 0,
    minorCount: 0,
    compliantControls: 542,
    overallComplianceRate: 100,
    deviations: [],
  };

  const metrics = aggregateExecutiveComplianceSummary(oscalSummary, null);
  assert.equal(metrics.verifiedControls, 542);
  assert.equal(metrics.pendingControls, 0);
  assert.equal(metrics.verifiedPct, 100);
  assert.equal(metrics.postureStatus, 'VERIFIED');
});

test('computeComplianceDonutGeometry yields complementary stroke lengths summing to circumference', () => {
  const geo = computeComplianceDonutGeometry(540, 8, 48);
  assert.ok(Math.abs(geo.verifiedLength + geo.pendingLength - geo.circumference) < 0.02);
  assert.ok(geo.verifiedLength > geo.pendingLength);
  assert.equal(geo.pendingDashoffset, Number((-geo.verifiedLength).toFixed(3)));
});

test('buildExecutiveBoardReportPayload structures board compliance stats and filename cleanly', () => {
  const metrics = aggregateExecutiveComplianceSummary(
    runOscalScan(),
    scanOscal123WithRego(MOCK_OSCAL_123_ASSESSMENT_JSON, MOCK_OPA_REGO_POLICY)
  );
  const payload = buildExecutiveBoardReportPayload(metrics, {
    governancePhase: 'Phase VII',
    evaluationWindow: '2026-12-10 09:00 UTC',
  });
  assert.match(payload.filename, /^GIEN-Board-Compliance-Summary-\d{4}-\d{2}-\d{2}\.pdf$/);
  assert.equal(payload.verifiedControls, 540);
  assert.equal(payload.pendingControls, 8);
  assert.equal(payload.governancePhase, 'Phase VII');
  assert.equal(payload.headlineStatus, '1 CRITICAL GAPS PENDING');
});

