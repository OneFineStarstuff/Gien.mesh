import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  sanitizeFirestoreId,
  sanitizeUserProfilePayload,
  sanitizeGameScorePayload,
  mergeCloudAndLocalGameScore,
  sanitizeAuditEventPayload,
  mapCloudAuditToRegulatoryEvent,
} from './firestorePayloads.ts';
import { createInitialGameState } from './governanceGameEngine.ts';

describe('firestorePayloads sanitizers & blueprint parity', () => {
  it('sanitizes document IDs to match ^[a-zA-Z0-9_-]+$ within 128 chars', () => {
    const clean = sanitizeFirestoreId('AUD 2026/01$special!'.repeat(10), 'AUD');
    assert.ok(clean.length <= 128 && clean.length >= 1);
    assert.match(clean, /^[a-zA-Z0-9_\-]+$/);
  });

  it('sanitizes UserProfileDoc respecting enum allowlists and maxLength constraints', () => {
    const payload = sanitizeUserProfilePayload('uid-123', {
      activeRole: 'ENGINEER',
      clearanceLevel: 'TS_COSMIC_CLEARANCE',
      delegateName: 'A'.repeat(200),
      organization: '   ',
      institutionCode: 'GIEN-LABS',
      sectoralAuthority: 'Enclave Security',
      theme: 'light',
      simulationMode: false,
      telemetryPolling: true,
    });

    assert.equal(payload.id, 'uid-123');
    assert.equal(payload.ownerUid, 'uid-123');
    assert.equal(payload.activeRole, 'ENGINEER');
    assert.equal(payload.clearanceLevel, 'TS_COSMIC_CLEARANCE');
    assert.equal(payload.delegateName.length, 80);
    assert.equal(payload.organization, 'GIEN Supervisory Node');
    assert.equal(payload.theme, 'light');
  });

  it('sanitizes GameScoreDoc with bounded arrays (<=20) and clamps score in [0, 5000]', () => {
    const state = {
      ...createInitialGameState(),
      score: 9999,
      streak: 2,
      bestStreak: 3,
      answeredQuestionIds: Array.from({ length: 30 }, (_, i) => `CH-${i}`),
      correctQuestionIds: ['CH-01', 'CH-01', 'CH-02'],
      discoveredSecretIds: ['SECRET_OMEGA_CIPHER'],
    };

    const docPayload = sanitizeGameScorePayload('uid-999', state);
    assert.equal(docPayload.score, 5000);
    assert.equal(docPayload.answeredQuestionIds.length, 20);
    assert.deepEqual(docPayload.correctQuestionIds, ['CH-01', 'CH-02']);
    assert.equal(docPayload.rankTitle, 'Grand Treaty Architect');
  });

  it('merges cloud higher score with local discoveries without duplicates', () => {
    const local = {
      ...createInitialGameState(),
      score: 100,
      bestStreak: 1,
      answeredQuestionIds: ['CH-01'],
      correctQuestionIds: ['CH-01'],
      discoveredSecretIds: ['SECRET_LUNAR_BEACON'],
    };
    const merged = mergeCloudAndLocalGameScore(local, {
      score: 250,
      streak: 2,
      bestStreak: 2,
      correctChoicesCount: 2,
      incorrectChoicesCount: 0,
      answeredQuestionIds: ['CH-01', 'CH-02'],
      correctQuestionIds: ['CH-01', 'CH-02'],
      discoveredSecretIds: ['SECRET_OMEGA_CIPHER'],
    });
    assert.equal(merged.score, 250);
    assert.deepEqual(merged.discoveredSecretIds, ['SECRET_OMEGA_CIPHER', 'SECRET_LUNAR_BEACON']);
  });

  it('sanitizes ComplianceAuditEvent and maps cloud records into RegulatoryAuditEvent', () => {
    const audit = sanitizeAuditEventPayload('uid-123', {
      eventType: 'OSCAL_VALIDATION',
      controlDomainId: 'CD-05',
      frameworkShortCode: 'EU AI Act',
      status: 'SEALED',
      operatorRole: 'REGULATOR',
      rationale: 'Breach remediated and OSCAL 1.2.3 dossier sealed.',
    });
    assert.ok(audit.pqcDigest.length >= 10 && audit.pqcDigest.length <= 128);
    const mapped = mapCloudAuditToRegulatoryEvent({
      ...audit,
      createdAtIso: '2026-12-18 08:00:00 UTC',
    });
    assert.equal(mapped.outcome, 'PASSED');
    assert.equal(mapped.source, 'OSCAL_SCANNER');
  });
});
