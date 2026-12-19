import test from 'node:test';
import assert from 'node:assert/strict';
import { build24hRiskTrendWithEvents, buildHistoricalRiskTrendCsv } from './riskTrendAnalysis.ts';
import {
  buildRegoTelemetryInput,
  evaluateOpaRegoPolicy,
  OPA_REGO_PRESETS,
} from './opaRegoPolicyEngine.ts';
import {
  DEFAULT_CUSTOM_ALERT_RULES,
  evaluateCustomAlertRules,
  validateNewAlertRuleInput,
} from './alertRuleEngine.ts';
import { parseVoiceCommand } from './voiceCommander.ts';
import { CONTROL_DOMAINS, RISK_INDICES_DATA as RISK_INDICES, AUTONOMOUS_AGENTS } from '../data/mockData.ts';

test('buildHistoricalRiskTrendCsv outputs metadata header, columns, and escaped markers', () => {
  const { points } = build24hRiskTrendWithEvents(RISK_INDICES);
  const csv = buildHistoricalRiskTrendCsv(points, {
    exportedAtIso: '2026-12-19T12:00:00.000Z',
    regime: 'TEST_SERIES',
  });
  const lines = csv.trim().split('\n');
  assert.equal(lines[0], '# GIEN Sentinel v2.4 Historical Risk Trend Export');
  assert.ok(lines[3].startsWith('hour_label,hour_offset,timestamp_utc,s_sys,'));
  assert.equal(lines.length, 4 + points.length);
  assert.ok(csv.includes('MKR-05'));
});

test('evaluateOpaRegoPolicy evaluates deny/warn rules against live telemetry input', () => {
  const elevatedIndices = RISK_INDICES.map(i =>
    i.id === 's_sys' ? { ...i, value: 0.412 } : i
  );
  const input = buildRegoTelemetryInput(elevatedIndices, AUTONOMOUS_AGENTS, CONTROL_DOMAINS, {
    safeguardMode: false,
    pqcLedgerLocked: false,
    killSwitchArmed: true,
  });
  const res = evaluateOpaRegoPolicy(OPA_REGO_PRESETS[0].policyCode, input);
  assert.equal(res.valid, true);
  assert.equal(res.verdict, 'DENY');
  assert.equal(res.allow, false);
  assert.ok(res.findings.some(f => f.severity === 'DENY' && f.message.includes('S_sys')));
});

test('evaluateOpaRegoPolicy reports syntax errors for missing package or unbalanced braces', () => {
  const input = buildRegoTelemetryInput(RISK_INDICES, AUTONOMOUS_AGENTS, CONTROL_DOMAINS, {
    safeguardMode: false,
    pqcLedgerLocked: false,
    killSwitchArmed: true,
  });
  const missingPkg = evaluateOpaRegoPolicy('deny[msg] { input.metrics.s_sys > 0.1 }', input);
  assert.equal(missingPkg.valid, false);
  assert.equal(missingPkg.verdict, 'ERROR');

  const badBrace = evaluateOpaRegoPolicy('package gien.bad\ndeny[msg] { input.metrics.s_sys > 0.1', input);
  assert.equal(badBrace.valid, false);
  assert.ok(badBrace.errorMessage?.includes('Unbalanced'));
});

test('alertRuleEngine validates rules and detects breached thresholds', () => {
  const invalid = validateNewAlertRuleInput({ name: 'ab', indexId: 's_sys', thresholdRaw: '-1' });
  assert.equal(invalid.valid, false);

  const valid = validateNewAlertRuleInput({
    name: 'S_sys Critical Watch',
    indexId: 's_sys',
    thresholdRaw: '0.35',
  });
  assert.equal(valid.valid, true);
  assert.equal(valid.threshold, 0.35);

  const breachedIndices = RISK_INDICES.map(i =>
    i.id === 's_sys' ? { ...i, value: 0.38 } : i
  );
  const hits = evaluateCustomAlertRules(DEFAULT_CUSTOM_ALERT_RULES, breachedIndices);
  assert.ok(hits.some(h => h.rule.id === 'RULE-SSYS-CRIT'));
});

test('parseVoiceCommand recognizes hyphenated Trigger On-Chain Kill-Switch command', () => {
  const action = parseVoiceCommand('Trigger On-Chain Kill-Switch');
  assert.ok(action);
  assert.equal(action.kind, 'TRIGGER_SAFEGUARD');

  const activate = parseVoiceCommand('Activate Safeguard Mode');
  assert.ok(activate);
  assert.equal(activate.kind, 'TRIGGER_SAFEGUARD');
});
