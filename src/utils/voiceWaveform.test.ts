import test from 'node:test';
import assert from 'node:assert/strict';
import { computeWaveformBars, mapVoiceCommandToToastPayload } from './voiceWaveform';
import { parseVoiceCommand } from './voiceCommander';

test('computeWaveformBars returns deterministic normalized bar heights across modes', () => {
  const idleA = computeWaveformBars('IDLE', 4, 16);
  const idleB = computeWaveformBars('IDLE', 4, 16);
  assert.deepEqual(idleA, idleB);
  assert.equal(idleA.length, 16);
  assert.ok(idleA.every(v => v >= 0.08 && v <= 0.28));

  const burst = computeWaveformBars('COMMAND_BURST', 12, 20);
  assert.equal(burst.length, 20);
  const idleMean = idleA.reduce((a, b) => a + b, 0) / idleA.length;
  const burstMean = burst.reduce((a, b) => a + b, 0) / burst.length;
  assert.ok(burstMean > idleMean, 'Active command burst should exceed idle waveform amplitude');
});

test('mapVoiceCommandToToastPayload produces CRITICAL confirmation toast for Trigger Safeguard Mode', () => {
  const action = parseVoiceCommand('Trigger Safeguard Mode');
  assert.ok(action);
  const toast = mapVoiceCommandToToastPayload({
    handled: true,
    transcript: 'Trigger Safeguard Mode',
    action,
    feedback: action.feedback,
  });

  assert.equal(toast.severity, 'CRITICAL');
  assert.equal(toast.metricKey, 'VOICE-CMD');
  assert.equal(toast.source, 'AGENT_CONTAINMENT');
  assert.match(toast.title, /Voice Command Confirmed: Trigger Safeguard Mode/);
  assert.match(toast.message, /Safeguard Mode ENGAGED/);
});

test('mapVoiceCommandToToastPayload produces SUCCESS toast for Export OSCAL and WARNING for unrecognized input', () => {
  const oscalAction = parseVoiceCommand('Export OSCAL');
  assert.ok(oscalAction);
  const oscalToast = mapVoiceCommandToToastPayload({
    handled: true,
    transcript: 'Export OSCAL',
    action: oscalAction,
    feedback: oscalAction.feedback,
  });
  assert.equal(oscalToast.severity, 'SUCCESS');
  assert.equal(oscalToast.source, 'SUBMISSION_PACKAGE');

  const unknownToast = mapVoiceCommandToToastPayload({
    handled: false,
    transcript: 'unrecognized coffee order',
    action: null,
    feedback: 'Heard: "unrecognized coffee order". Say "Help" for list of commands.',
  });
  assert.equal(unknownToast.severity, 'WARNING');
  assert.equal(unknownToast.title, 'Voice Command Unrecognized');
});
