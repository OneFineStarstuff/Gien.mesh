import test from 'node:test';
import assert from 'node:assert/strict';
import { VoiceCommander, parseVoiceCommand } from './voiceCommander';

test('parseVoiceCommand recognizes Trigger Safeguard Mode, Run Simulation, and Export OSCAL', () => {
  const safeguard = parseVoiceCommand('Trigger Safeguard Mode immediately');
  assert.equal(safeguard?.kind, 'TRIGGER_SAFEGUARD');

  const simulation = parseVoiceCommand('Please Run Simulation now');
  assert.equal(simulation?.kind, 'RUN_SIMULATION');

  const exportOscal = parseVoiceCommand('Export OSCAL assessment');
  assert.equal(exportOscal?.kind, 'EXPORT_OSCAL');

  const navConstellation = parseVoiceCommand('Open Risk Constellation');
  assert.equal(navConstellation?.kind, 'NAVIGATE');
  assert.equal(navConstellation?.route, '/risk-indices');
});

test('VoiceCommander executeTranscript dispatches registered operational callbacks', () => {
  const calls: string[] = [];
  const commander = new VoiceCommander({
    engageSafeguardMode: (reason, source) => calls.push(`safeguard:${source}:${reason}`),
    disarmSafeguardMode: () => calls.push('disarm'),
    runSimulation: () => calls.push('simulate'),
    exportOscal: () => calls.push('export_oscal'),
    navigate: (route) => calls.push(`nav:${route}`),
    setRole: (role) => calls.push(`role:${role}`),
    setCommandPaletteOpen: () => calls.push('search'),
    toggleComputeMode: () => calls.push('compute'),
    startVoiceBriefing: () => calls.push('audio_start'),
    stopVoiceBriefing: () => calls.push('audio_stop'),
    setVoiceRefModalOpen: () => calls.push('help'),
  });

  const res1 = commander.executeTranscript('Trigger Safeguard Mode');
  assert.equal(res1.handled, true);
  const res2 = commander.executeTranscript('Run Simulation');
  assert.equal(res2.handled, true);
  const res3 = commander.executeTranscript('Export OSCAL');
  assert.equal(res3.handled, true);
  const res4 = commander.executeTranscript('Switch to Engineer');
  assert.equal(res4.handled, true);

  assert.deepEqual(calls, [
    'safeguard:VOICE_COMMAND:Voice Command: "Trigger Safeguard Mode"',
    'simulate',
    'export_oscal',
    'role:ENGINEER',
  ]);

  const unknown = commander.executeTranscript('unrecognized coffee order phrase');
  assert.equal(unknown.handled, false);
  assert.equal(unknown.action, null);
});
