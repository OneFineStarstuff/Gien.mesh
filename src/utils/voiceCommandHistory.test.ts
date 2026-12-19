import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createVoiceHistoryEntry,
  appendVoiceHistoryEntry,
  filterVoiceHistoryEntries,
} from './voiceCommandHistory';

test('createVoiceHistoryEntry records confirmation timestamp, status, action, and execution log', () => {
  const entryConfirmed = createVoiceHistoryEntry(
    {
      handled: true,
      transcript: 'Trigger Safeguard Mode',
      action: {
        kind: 'TRIGGER_SAFEGUARD',
        feedback: 'Safeguard Mode ENGAGED across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0.',
      },
      feedback: 'Safeguard Mode ENGAGED across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0.',
    },
    '2026-12-15T12:30:45Z',
    18
  );

  assert.equal(entryConfirmed.status, 'CONFIRMED');
  assert.equal(entryConfirmed.actionKind, 'TRIGGER_SAFEGUARD');
  assert.equal(entryConfirmed.confirmationTimestampUtc, '2026-12-15 12:30:45 UTC');
  assert.ok(entryConfirmed.pqcAuditDigest.startsWith('ML-DSA-65::0x'));

  const entryRejected = createVoiceHistoryEntry(
    {
      handled: false,
      transcript: 'unknown phrase',
      action: null,
      feedback: 'Heard: "unknown phrase".',
    },
    '2026-12-15T12:31:00Z',
    9
  );
  assert.equal(entryRejected.status, 'REJECTED');

  const combined = appendVoiceHistoryEntry([entryConfirmed], entryRejected);
  assert.equal(combined.length, 2);
  assert.equal(filterVoiceHistoryEntries(combined, 'CONFIRMED', '').length, 1);
  assert.equal(filterVoiceHistoryEntries(combined, 'ALL', 'safeguard').length, 1);
});
