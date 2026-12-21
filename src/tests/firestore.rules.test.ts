import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { sanitizeRiskHistoryPoint, generateDeterministicRiskHistory } from '../utils/riskHistoryEngine.ts';

interface MockAuthContext {
  uid: string;
  emailVerified: boolean;
}

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;
const DATE_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const SERVER_TIME_SENTINEL = '__SERVER_TIME__';

function evaluateAuditLogCreate(
  auth: MockAuthContext | null,
  docId: string,
  data: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.emailVerified) return 'PERMISSION_DENIED';
  if (!VALID_ID_RE.test(docId) || docId.length < 1 || docId.length > 128) return 'PERMISSION_DENIED';

  const required = [
    'id',
    'ownerUid',
    'eventType',
    'controlDomainId',
    'frameworkShortCode',
    'status',
    'operatorRole',
    'rationale',
    'pqcDigest',
    'createdAt',
  ];
  const keys = Object.keys(data);
  if (!required.every(k => keys.includes(k))) return 'PERMISSION_DENIED';
  if (!keys.every(k => required.includes(k))) return 'PERMISSION_DENIED';
  if (data.id !== docId || data.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
  if (data.createdAt !== SERVER_TIME_SENTINEL) return 'PERMISSION_DENIED';
  return 'ALLOW';
}

function evaluateRiskHistoryCreate(
  auth: MockAuthContext | null,
  docId: string,
  data: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.emailVerified) return 'PERMISSION_DENIED';
  if (!VALID_ID_RE.test(docId) || docId.length < 1 || docId.length > 128) return 'PERMISSION_DENIED';

  const required = [
    'id',
    'ownerUid',
    'dateLabel',
    'dayIndex',
    'gSri',
    'pDoom',
    'sSys',
    'sourceTag',
    'createdAt',
  ];
  const keys = Object.keys(data);
  if (!required.every(k => keys.includes(k))) return 'PERMISSION_DENIED';
  if (!keys.every(k => required.includes(k))) return 'PERMISSION_DENIED';
  if (data.id !== docId || data.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
  if (typeof data.dateLabel !== 'string' || !DATE_RE.test(data.dateLabel)) return 'PERMISSION_DENIED';
  if (
    typeof data.dayIndex !== 'number' ||
    !Number.isInteger(data.dayIndex) ||
    data.dayIndex < 0 ||
    data.dayIndex > 365
  ) {
    return 'PERMISSION_DENIED';
  }
  for (const field of ['gSri', 'pDoom', 'sSys'] as const) {
    const v = data[field];
    if (typeof v !== 'number' || v < 0 || v > 1) return 'PERMISSION_DENIED';
  }
  if (data.sourceTag !== 'SIMULATED_BASELINE' && data.sourceTag !== 'TELEMETRY_SYNC') {
    return 'PERMISSION_DENIED';
  }
  if (data.createdAt !== SERVER_TIME_SENTINEL) return 'PERMISSION_DENIED';
  return 'ALLOW';
}

function evaluateUserProfileWrite(
  auth: MockAuthContext | null,
  uidPath: string,
  data: Record<string, unknown>,
  existingData?: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.emailVerified) return 'PERMISSION_DENIED';
  if (!VALID_ID_RE.test(uidPath) || uidPath !== auth.uid) return 'PERMISSION_DENIED';
  const required = [
    'id',
    'ownerUid',
    'activeRole',
    'clearanceLevel',
    'delegateName',
    'organization',
    'institutionCode',
    'sectoralAuthority',
    'theme',
    'simulationMode',
    'telemetryPolling',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every(k => keys.includes(k)) || !keys.every(k => required.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (data.id !== uidPath || data.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
  if (data.updatedAt !== SERVER_TIME_SENTINEL) return 'PERMISSION_DENIED';
  if (!existingData && data.createdAt !== SERVER_TIME_SENTINEL) return 'PERMISSION_DENIED';
  if (existingData && data.createdAt !== existingData.createdAt) return 'PERMISSION_DENIED';
  return 'ALLOW';
}

function evaluateGameScoreWrite(
  auth: MockAuthContext | null,
  uidPath: string,
  data: Record<string, unknown>,
  existingData?: Record<string, unknown>
): 'ALLOW' | 'PERMISSION_DENIED' {
  if (!auth || !auth.emailVerified) return 'PERMISSION_DENIED';
  if (!VALID_ID_RE.test(uidPath) || uidPath !== auth.uid) return 'PERMISSION_DENIED';
  const required = [
    'id',
    'ownerUid',
    'score',
    'streak',
    'bestStreak',
    'correctChoicesCount',
    'incorrectChoicesCount',
    'answeredQuestionIds',
    'correctQuestionIds',
    'discoveredSecretIds',
    'rankTitle',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!required.every(k => keys.includes(k)) || !keys.every(k => required.includes(k))) {
    return 'PERMISSION_DENIED';
  }
  if (data.id !== uidPath || data.ownerUid !== auth.uid) return 'PERMISSION_DENIED';
  if (typeof data.score !== 'number' || !Number.isInteger(data.score) || data.score < 0 || data.score > 5000) {
    return 'PERMISSION_DENIED';
  }
  if (
    !Array.isArray(data.discoveredSecretIds) ||
    data.discoveredSecretIds.length > 20 ||
    !Array.isArray(data.correctQuestionIds) ||
    data.correctQuestionIds.length > 20
  ) {
    return 'PERMISSION_DENIED';
  }
  if (data.updatedAt !== SERVER_TIME_SENTINEL) return 'PERMISSION_DENIED';
  if (!existingData && data.createdAt !== SERVER_TIME_SENTINEL) return 'PERMISSION_DENIED';
  if (existingData) {
    if (data.createdAt !== existingData.createdAt) return 'PERMISSION_DENIED';
    const prevScore = existingData.score as number;
    const isReset =
      data.score === 0 &&
      data.streak === 0 &&
      data.correctQuestionIds.length === 0 &&
      data.discoveredSecretIds.length === 0;
    if (data.score < prevScore && !isReset) return 'PERMISSION_DENIED';
  }
  return 'ALLOW';
}

describe('Firestore Security Rules Blueprint & Dirty Dozen Verification', () => {
  const verifiedAuth: MockAuthContext = { uid: 'operator-01', emailVerified: true };
  const unverifiedAuth: MockAuthContext = { uid: 'operator-01', emailVerified: false };

  const validAuditPayload: Record<string, unknown> = {
    id: 'AUD-001',
    ownerUid: 'operator-01',
    eventType: 'OSCAL_VALIDATION',
    controlDomainId: 'CD-01',
    frameworkShortCode: 'EU AI Act',
    status: 'VERIFIED',
    operatorRole: 'REGULATOR',
    rationale: 'Verified compliance control assertion',
    pqcDigest: 'ML-DSA-65::0xabcdef123456',
    createdAt: SERVER_TIME_SENTINEL,
  };

  const validRiskPayload: Record<string, unknown> = {
    id: 'SRH-001',
    ownerUid: 'operator-01',
    dateLabel: '2026-11-25',
    dayIndex: 29,
    gSri: 0.312,
    pDoom: 0.00072,
    sSys: 0.242,
    sourceTag: 'TELEMETRY_SYNC',
    createdAt: SERVER_TIME_SENTINEL,
  };

  const validProfilePayload: Record<string, unknown> = {
    id: 'operator-01',
    ownerUid: 'operator-01',
    activeRole: 'REGULATOR',
    clearanceLevel: 'UNRESTRICTED_SUPERVISORY',
    delegateName: 'Dr. Helena Vance-Holt',
    organization: 'European Supervisory College',
    institutionCode: 'ECB-PRA-FINMA-COLLEGE-01',
    sectoralAuthority: 'Global Prudential AI Directorate',
    theme: 'dark',
    simulationMode: true,
    telemetryPolling: true,
    createdAt: SERVER_TIME_SENTINEL,
    updatedAt: SERVER_TIME_SENTINEL,
  };

  const validGameScorePayload: Record<string, unknown> = {
    id: 'operator-01',
    ownerUid: 'operator-01',
    score: 250,
    streak: 1,
    bestStreak: 1,
    correctChoicesCount: 1,
    incorrectChoicesCount: 0,
    answeredQuestionIds: ['CH-01'],
    correctQuestionIds: ['CH-01'],
    discoveredSecretIds: ['SECRET_OMEGA_CIPHER'],
    rankTitle: 'Senior Risk Supervisor',
    createdAt: SERVER_TIME_SENTINEL,
    updatedAt: SERVER_TIME_SENTINEL,
  };

  it('verifies firestore.rules contains default-deny, all 4 collections, email_verified, and isolation guards', () => {
    const rulesSrc = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    expect(rulesSrc).toContain("rules_version = '2';");
    expect(rulesSrc).toContain('match /{document=**} {\n      allow read, write: if false;');
    expect(rulesSrc).toContain('match /audit_logs/{eventId}');
    expect(rulesSrc).toContain('match /systemic_risk_history/{pointId}');
    expect(rulesSrc).toContain('match /user_profiles/{uid}');
    expect(rulesSrc).toContain('match /game_scores/{uid}');
    expect(rulesSrc).toContain('isValidAuditLogEvent');
    expect(rulesSrc).toContain('isValidRiskHistoryPoint');
    expect(rulesSrc).toContain('isValidUserProfileDoc');
    expect(rulesSrc).toContain('isValidGameScoreDoc');
    expect(rulesSrc).toContain('request.auth.token.email_verified == true');
    expect(rulesSrc).toContain('allow list: if false;');
    expect(rulesSrc).toContain('resource.data.ownerUid == request.auth.uid');
  });

  it('rejects all Dirty Dozen adversarial payloads across all 4 collections with PERMISSION_DENIED', () => {
    // 1. Shadow field injection on audit_logs & user_profiles
    expect(evaluateAuditLogCreate(verifiedAuth, 'AUD-001', { ...validAuditPayload, isAdminOverride: true })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateUserProfileWrite(verifiedAuth, 'operator-01', { ...validProfilePayload, isSuperAdmin: true })).toBe(
      'PERMISSION_DENIED'
    );
    // 2. Cross-owner spoofing
    expect(evaluateAuditLogCreate(verifiedAuth, 'AUD-001', { ...validAuditPayload, ownerUid: 'uid-B' })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateUserProfileWrite(verifiedAuth, 'operator-02', { ...validProfilePayload, id: 'operator-02' })).toBe(
      'PERMISSION_DENIED'
    );
    // 3. Unverified email spoof
    expect(evaluateGameScoreWrite(unverifiedAuth, 'operator-01', validGameScorePayload)).toBe('PERMISSION_DENIED');
    // 4. Oversized ID & path mismatch
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'X'.repeat(160), validRiskPayload)).toBe('PERMISSION_DENIED');
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-003', validRiskPayload)).toBe('PERMISSION_DENIED');
    // 5. Forged client timestamp
    expect(
      evaluateUserProfileWrite(verifiedAuth, 'operator-01', { ...validProfilePayload, createdAt: '2026-11-25T00:00:00Z' })
    ).toBe('PERMISSION_DENIED');
    // 6. Out-of-bounds risk or game score
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, gSri: 4.5 })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateGameScoreWrite(verifiedAuth, 'operator-01', { ...validGameScorePayload, score: 999999 })).toBe(
      'PERMISSION_DENIED'
    );
    // 7. Score backsliding without full reset
    expect(
      evaluateGameScoreWrite(
        verifiedAuth,
        'operator-01',
        { ...validGameScorePayload, score: 50 },
        { ...validGameScorePayload, createdAt: SERVER_TIME_SENTINEL }
      )
    ).toBe('PERMISSION_DENIED');
    // 8. Immortal createdAt tamper on update
    expect(
      evaluateUserProfileWrite(
        verifiedAuth,
        'operator-01',
        { ...validProfilePayload, createdAt: 'tampered' },
        validProfilePayload
      )
    ).toBe('PERMISSION_DENIED');

    // Valid operations succeed
    const sample = generateDeterministicRiskHistory(30)[0];
    const sanitized = sanitizeRiskHistoryPoint({
      ...sample,
      id: 'SRH-VALID-0',
      ownerUid: 'operator-01',
    });
    expect(
      evaluateRiskHistoryCreate(verifiedAuth, 'SRH-VALID-0', { ...sanitized, createdAt: SERVER_TIME_SENTINEL })
    ).toBe('ALLOW');
    expect(evaluateUserProfileWrite(verifiedAuth, 'operator-01', validProfilePayload)).toBe('ALLOW');
    expect(evaluateGameScoreWrite(verifiedAuth, 'operator-01', validGameScorePayload)).toBe('ALLOW');
  });

  it('synchronizes /risk_thresholds/{uid} across blueprint and firestore.rules with strict numeric bounds', () => {
    const blueprintRaw = fs.readFileSync(path.resolve('firebase-blueprint.json'), 'utf8');
    const rulesRaw = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
    expect(blueprintRaw).toContain('"/risk_thresholds/{uid}"');
    expect(blueprintRaw).toContain('"RiskThresholdConfigDoc"');
    expect(rulesRaw).toContain('match /risk_thresholds/{uid}');
    expect(rulesRaw).toContain('function isValidRiskThresholdDoc(data)');
    expect(rulesRaw).toContain('data.sSysMaxDelta24h <= 0.5');
    expect(rulesRaw).toContain('data.pDoomMaxDelta24h <= 0.01');
  });
});
