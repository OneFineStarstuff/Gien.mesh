import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_WEBHOOK_ENDPOINTS,
  buildSignedWebhookPayload,
  dispatchBreachesToWebhooks,
  endpointMatchesSeverity,
  validateWebhookEndpointInput,
} from './webhookDispatcher.ts';
import { RiskThresholdBreach } from './riskThresholdMonitor.ts';

const sampleCriticalBreach: RiskThresholdBreach = {
  indexId: 's_sys',
  riskId: 'S_sys',
  name: 'Composite Systemic Risk Index',
  value: 0.412,
  threshold: 0.35,
  exceedanceRatio: 1.177,
  severity: 'CRITICAL',
  decimals: 3,
  citation: 'Protocol SGR-028 §3.1',
  mitigationAction: 'Engage automated liquidity & compute throttles.',
};

const sampleWarningBreach: RiskThresholdBreach = {
  indexId: 'a_sri',
  riskId: 'A-SRI',
  name: 'Agentic Systemic Risk Index',
  value: 0.47,
  threshold: 0.45,
  exceedanceRatio: 1.044,
  severity: 'WARNING',
  decimals: 3,
  citation: 'EU AI Act Art. 14',
  mitigationAction: 'Tighten containment bounds.',
};

test('validateWebhookEndpointInput rejects invalid inputs and accepts HTTPS URLs', () => {
  assert.equal(validateWebhookEndpointInput({ name: '', officerRole: 'CISO', url: 'https://x.io' }).valid, false);
  assert.equal(validateWebhookEndpointInput({ name: 'Slack', officerRole: 'CISO', url: 'ftp://invalid' }).valid, false);
  assert.equal(validateWebhookEndpointInput({ name: 'Slack', officerRole: 'CISO', url: 'https://hooks.slack.com/x' }).valid, true);
});

test('endpointMatchesSeverity respects enabled and severityTrigger filters', () => {
  const ciso = DEFAULT_WEBHOOK_ENDPOINTS[0]; // enabled, CRITICAL_ONLY
  const slack = DEFAULT_WEBHOOK_ENDPOINTS[1]; // enabled, CRITICAL_AND_WARNING
  const disabled = DEFAULT_WEBHOOK_ENDPOINTS[2]; // disabled

  assert.equal(endpointMatchesSeverity(ciso, 'CRITICAL'), true);
  assert.equal(endpointMatchesSeverity(ciso, 'WARNING'), false);
  assert.equal(endpointMatchesSeverity(slack, 'WARNING'), true);
  assert.equal(endpointMatchesSeverity(disabled, 'CRITICAL'), false);
});

test('buildSignedWebhookPayload produces deterministic ML-DSA-65 signature tag', () => {
  const ep = DEFAULT_WEBHOOK_ENDPOINTS[0];
  const a = buildSignedWebhookPayload(ep, sampleCriticalBreach, '2026-10-20T09:00:00Z');
  const b = buildSignedWebhookPayload(ep, sampleCriticalBreach, '2026-10-20T09:00:00Z');
  assert.equal(a.pqcSignatureTag, b.pqcSignatureTag);
  assert.ok(a.pqcSignatureTag.startsWith('ML-DSA-65:'));
});

test('dispatchBreachesToWebhooks dispatches critical breach to matching active endpoints', async () => {
  const records = await dispatchBreachesToWebhooks(
    DEFAULT_WEBHOOK_ENDPOINTS,
    [sampleCriticalBreach, sampleWarningBreach]
  );

  // Critical hits both CISO + Slack (2); Warning hits only Slack (1) => 3 total deliveries
  assert.equal(records.length, 3);
  assert.ok(records.every(r => r.status === 'DELIVERED'));
  assert.equal(records[0].deliveryMode, 'SANDBOX_SIMULATED');
});
