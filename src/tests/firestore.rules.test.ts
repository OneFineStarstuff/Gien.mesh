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

  it('verifies firestore.rules contains default-deny, both collections, email_verified, and WORM immutability', () => {
    const rulesSrc = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
    expect(rulesSrc).toContain("rules_version = '2';");
    expect(rulesSrc).toContain('match /{document=**} {\n      allow read, write: if false;');
    expect(rulesSrc).toContain('match /audit_logs/{eventId}');
    expect(rulesSrc).toContain('match /systemic_risk_history/{pointId}');
    expect(rulesSrc).toContain('isValidAuditLogEvent');
    expect(rulesSrc).toContain('isValidRiskHistoryPoint');
    expect(rulesSrc).toContain('request.auth.token.email_verified == true');
    expect(rulesSrc).toContain('allow update, delete: if false;');
    expect(rulesSrc).toContain('resource.data.ownerUid == request.auth.uid');
  });

  it('rejects all Dirty Dozen adversarial payloads with PERMISSION_DENIED', () => {
    expect(evaluateAuditLogCreate(verifiedAuth, 'AUD-001', { ...validAuditPayload, isAdminOverride: true })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, verifiedByAdmin: true })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateAuditLogCreate(verifiedAuth, 'AUD-001', { ...validAuditPayload, ownerUid: 'uid-B' })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateRiskHistoryCreate(unverifiedAuth, 'SRH-001', validRiskPayload)).toBe('PERMISSION_DENIED');
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'X'.repeat(160), validRiskPayload)).toBe('PERMISSION_DENIED');
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-003', validRiskPayload)).toBe('PERMISSION_DENIED');
    expect(
      evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, createdAt: '2026-11-25T00:00:00Z' })
    ).toBe('PERMISSION_DENIED');
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, gSri: 4.5 })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, pDoom: -0.01 })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, dayIndex: '5' })).toBe(
      'PERMISSION_DENIED'
    );
    expect(evaluateRiskHistoryCreate(verifiedAuth, 'SRH-001', { ...validRiskPayload, dateLabel: '11/24/2026' })).toBe(
      'PERMISSION_DENIED'
    );
    const sample = generateDeterministicRiskHistory(30)[0];
    const sanitized = sanitizeRiskHistoryPoint({
      ...sample,
      id: 'SRH-VALID-0',
      ownerUid: 'operator-01',
    });
    expect(
      evaluateRiskHistoryCreate(verifiedAuth, 'SRH-VALID-0', { ...sanitized, createdAt: SERVER_TIME_SENTINEL })
    ).toBe('ALLOW');
  });
});
