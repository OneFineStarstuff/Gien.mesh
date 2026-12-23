import { ClearanceLevel, RegulatoryAuditEvent, Role } from '../types/index.ts';
import {
  GameScoreState,
  createInitialGameState,
  getOperatorRank,
} from './governanceGameEngine.ts';
import {
  DEFAULT_TRAJECTORY_THRESHOLDS,
  TrajectoryThresholdConfig,
  validateTrajectoryThresholds,
} from './riskTrajectoryMonitor.ts';
import { nextSequenceToken, seededHex } from './prng.ts';

export const ALLOWED_ROLES: readonly Role[] = [
  'REGULATOR',
  'FINANCIAL_INSTITUTION',
  'ENGINEER',
  'EXECUTIVE',
  'RESEARCHER',
];

export const ALLOWED_CLEARANCES: readonly ClearanceLevel[] = [
  'PUBLIC_SCRUTINY',
  'TIER1_GSIFI_OFFICER',
  'TS_COSMIC_CLEARANCE',
  'UNRESTRICTED_SUPERVISORY',
];

export const ALLOWED_THEMES = ['dark', 'light', 'system'] as const;
export type SyncThemeMode = (typeof ALLOWED_THEMES)[number];

export type CloudAuditEventType =
  | 'OSCAL_VALIDATION'
  | 'COMPLIANCE_SCAN'
  | 'STATUS_OVERRIDE'
  | 'REGO_GATE_PASS'
  | 'USER_ACTION'
  | 'PROFILE_MODIFICATION';

export type CloudAuditStatus =
  | 'COMPLIANT'
  | 'PARTIAL'
  | 'NON_COMPLIANT'
  | 'VERIFIED'
  | 'SEALED';

export interface CloudUserProfilePayload {
  id: string;
  ownerUid: string;
  activeRole: Role;
  clearanceLevel: ClearanceLevel;
  delegateName: string;
  organization: string;
  institutionCode: string;
  sectoralAuthority: string;
  theme: SyncThemeMode;
  simulationMode: boolean;
  telemetryPolling: boolean;
}

export interface CloudGameScorePayload {
  id: string;
  ownerUid: string;
  score: number;
  streak: number;
  bestStreak: number;
  correctChoicesCount: number;
  incorrectChoicesCount: number;
  answeredQuestionIds: string[];
  correctQuestionIds: string[];
  discoveredSecretIds: string[];
  rankTitle: string;
}

export interface CloudAuditEventPayload {
  id: string;
  ownerUid: string;
  eventType: CloudAuditEventType;
  controlDomainId: string;
  frameworkShortCode: string;
  status: CloudAuditStatus;
  operatorRole: string;
  rationale: string;
  pqcDigest: string;
}

export interface CloudRiskThresholdPayload {
  id: string;
  ownerUid: string;
  sSysMaxDelta24h: number;
  sSysMaxPctIncrease24h: number;
  pDoomMaxDelta24h: number;
  pDoomMaxPctIncrease24h: number;
}

const VALID_ID_RE = /^[a-zA-Z0-9_\-]+$/;

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'ID'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  if (cleaned.length >= 1 && VALID_ID_RE.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${seededHex(8, raw || fallbackPrefix)}`;
}

function clampStr(raw: string | undefined, fallback: string, maxLen: number): string {
  const trimmed = (raw || '').trim();
  const nonEmpty = trimmed.length > 0 ? trimmed : fallback;
  return nonEmpty.slice(0, maxLen);
}

export function sanitizeUserProfilePayload(
  uid: string,
  input: {
    activeRole: Role;
    clearanceLevel: ClearanceLevel;
    delegateName: string;
    organization: string;
    institutionCode: string;
    sectoralAuthority: string;
    theme: SyncThemeMode;
    simulationMode: boolean;
    telemetryPolling: boolean;
  }
): CloudUserProfilePayload {
  const safeUid = sanitizeFirestoreId(uid, 'USR');
  const activeRole: Role = ALLOWED_ROLES.includes(input.activeRole)
    ? input.activeRole
    : 'REGULATOR';
  const clearanceLevel: ClearanceLevel = ALLOWED_CLEARANCES.includes(input.clearanceLevel)
    ? input.clearanceLevel
    : 'UNRESTRICTED_SUPERVISORY';
  const theme: SyncThemeMode = ALLOWED_THEMES.includes(input.theme) ? input.theme : 'dark';

  return {
    id: safeUid,
    ownerUid: uid,
    activeRole,
    clearanceLevel,
    delegateName: clampStr(input.delegateName, 'Supervisory Operator', 80),
    organization: clampStr(input.organization, 'GIEN Supervisory Node', 120),
    institutionCode: clampStr(input.institutionCode, 'GIEN-CORE-01', 64),
    sectoralAuthority: clampStr(
      input.sectoralAuthority,
      'Global Prudential & Systemic AI Directorate',
      140
    ),
    theme,
    simulationMode: Boolean(input.simulationMode),
    telemetryPolling: Boolean(input.telemetryPolling),
  };
}

function sanitizeBoundedIdArray(ids: string[], maxItems: number, maxLen: number): string[] {
  const unique: string[] = [];
  for (const item of ids) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, maxLen);
    if (trimmed.length >= 1 && !unique.includes(trimmed)) {
      unique.push(trimmed);
      if (unique.length >= maxItems) break;
    }
  }
  return unique;
}

export function sanitizeGameScorePayload(
  uid: string,
  state: GameScoreState
): CloudGameScorePayload {
  const safeUid = sanitizeFirestoreId(uid, 'USR');
  const score = Math.max(0, Math.min(5000, Math.round(state.score)));
  const rank = getOperatorRank(score);

  return {
    id: safeUid,
    ownerUid: uid,
    score,
    streak: Math.max(0, Math.min(50, Math.round(state.streak))),
    bestStreak: Math.max(0, Math.min(50, Math.round(state.bestStreak))),
    correctChoicesCount: Math.max(0, Math.min(500, Math.round(state.correctChoicesCount))),
    incorrectChoicesCount: Math.max(0, Math.min(500, Math.round(state.incorrectChoicesCount))),
    answeredQuestionIds: sanitizeBoundedIdArray(state.answeredQuestionIds, 20, 32),
    correctQuestionIds: sanitizeBoundedIdArray(state.correctQuestionIds, 20, 32),
    discoveredSecretIds: sanitizeBoundedIdArray(state.discoveredSecretIds, 20, 48),
    rankTitle: clampStr(rank.title, 'Initiate Observer', 64),
  };
}

export function mergeCloudAndLocalGameScore(
  local: GameScoreState,
  cloud: Partial<CloudGameScorePayload> | null | undefined
): GameScoreState {
  if (!cloud || typeof cloud.score !== 'number') {
    return local;
  }

  // If cloud score is strictly higher or local hasn't started yet, adopt union preferring cloud progress
  if (cloud.score >= local.score) {
    const answered = sanitizeBoundedIdArray(
      [...(cloud.answeredQuestionIds || []), ...local.answeredQuestionIds],
      20,
      32
    );
    const correct = sanitizeBoundedIdArray(
      [...(cloud.correctQuestionIds || []), ...local.correctQuestionIds],
      20,
      32
    );
    const secrets = sanitizeBoundedIdArray(
      [...(cloud.discoveredSecretIds || []), ...local.discoveredSecretIds],
      20,
      48
    );

    return {
      ...createInitialGameState(),
      score: Math.max(0, Math.min(5000, Math.round(cloud.score))),
      streak: Math.max(0, Math.round(cloud.streak ?? local.streak)),
      bestStreak: Math.max(local.bestStreak, Math.round(cloud.bestStreak ?? 0)),
      correctChoicesCount: Math.max(
        local.correctChoicesCount,
        Math.round(cloud.correctChoicesCount ?? 0)
      ),
      incorrectChoicesCount: Math.max(
        local.incorrectChoicesCount,
        Math.round(cloud.incorrectChoicesCount ?? 0)
      ),
      answeredQuestionIds: answered,
      correctQuestionIds: correct,
      discoveredSecretIds: secrets,
      completedActivityIds: Array.isArray(local.completedActivityIds)
        ? local.completedActivityIds
        : [],
      eventLog: local.eventLog,
    };
  }

  return local;
}

export function sanitizeAuditEventPayload(
  uid: string,
  input: {
    id?: string;
    eventType: CloudAuditEventType;
    controlDomainId: string;
    frameworkShortCode: string;
    status: CloudAuditStatus;
    operatorRole: string;
    rationale: string;
    pqcDigest?: string;
  }
): CloudAuditEventPayload {
  const safeId = sanitizeFirestoreId(input.id || nextSequenceToken('AUD'), 'AUD');
  const rawDigest =
    input.pqcDigest ||
    `ML-DSA-65::0x${seededHex(40, `${safeId}-${input.eventType}-${input.controlDomainId}`)}`;
  const pqcDigest =
    rawDigest.length >= 10
      ? rawDigest.slice(0, 128)
      : `ML-DSA-65::${seededHex(24, safeId)}`.slice(0, 128);

  return {
    id: safeId,
    ownerUid: uid,
    eventType: input.eventType,
    controlDomainId: clampStr(input.controlDomainId, 'CD-01', 32),
    frameworkShortCode: clampStr(input.frameworkShortCode, 'Protocol SGR-028', 64),
    status: input.status,
    operatorRole: clampStr(input.operatorRole, 'REGULATOR', 40),
    rationale: clampStr(input.rationale, 'Supervisory attestation recorded.', 1000),
    pqcDigest,
  };
}

export function mapCloudAuditToRegulatoryEvent(
  docData: CloudAuditEventPayload & { createdAtIso?: string },
  delegateName = 'Authenticated Operator',
  institutionCode = 'CLOUD-FIRESTORE'
): RegulatoryAuditEvent {
  const actorRole: Role = ALLOWED_ROLES.includes(docData.operatorRole as Role)
    ? (docData.operatorRole as Role)
    : 'REGULATOR';

  const actionMap: Record<CloudAuditEventType, RegulatoryAuditEvent['action']> = {
    OSCAL_VALIDATION: 'OSCAL_FULL_SCAN',
    COMPLIANCE_SCAN: 'OSCAL_REMEDIATION',
    STATUS_OVERRIDE: 'MATRIX_FILTER',
    REGO_GATE_PASS: 'REGO_EVALUATION',
    USER_ACTION: 'POLICY_CHANGE',
    PROFILE_MODIFICATION: 'POLICY_CHANGE',
  };

  const sourceMap: Record<CloudAuditEventType, RegulatoryAuditEvent['source']> = {
    OSCAL_VALIDATION: 'OSCAL_SCANNER',
    COMPLIANCE_SCAN: 'OSCAL_SCANNER',
    STATUS_OVERRIDE: 'COMPLIANCE_MATRIX',
    REGO_GATE_PASS: 'IAC_REGO_SCANNER',
    USER_ACTION: 'SYSTEMIC_RISK',
    PROFILE_MODIFICATION: 'SYSTEMIC_RISK',
  };

  const outcomeMap: Record<CloudAuditStatus, RegulatoryAuditEvent['outcome']> = {
    COMPLIANT: 'PASSED',
    VERIFIED: 'PASSED',
    SEALED: 'PASSED',
    PARTIAL: 'WARNING',
    NON_COMPLIANT: 'FAILED',
  };

  return {
    id: docData.id,
    timestamp: docData.createdAtIso || new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
    actorRole,
    delegateName,
    institutionCode,
    source: sourceMap[docData.eventType],
    action: actionMap[docData.eventType],
    target: `${docData.controlDomainId} :: ${docData.frameworkShortCode}`,
    outcome: outcomeMap[docData.status],
    summary: docData.rationale,
    merkleDigest: docData.pqcDigest,
  };
}

export function sanitizeRiskThresholdPayload(
  uid: string,
  config: TrajectoryThresholdConfig
): CloudRiskThresholdPayload {
  const safeUid = sanitizeFirestoreId(uid, 'USR');
  const candidate = validateTrajectoryThresholds(config).valid
    ? config
    : DEFAULT_TRAJECTORY_THRESHOLDS;

  const clampNum = (v: number, min: number, max: number, fallback: number): number => {
    if (!Number.isFinite(v) || v <= 0) return fallback;
    return Math.max(min, Math.min(max, v));
  };

  return {
    id: safeUid,
    ownerUid: uid,
    sSysMaxDelta24h: Number(
      clampNum(
        candidate.s_sys.maxDelta24h,
        0.001,
        0.5,
        DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h
      ).toFixed(4)
    ),
    sSysMaxPctIncrease24h: Number(
      clampNum(
        candidate.s_sys.maxPctIncrease24h,
        1,
        500,
        DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxPctIncrease24h
      ).toFixed(2)
    ),
    pDoomMaxDelta24h: Number(
      clampNum(
        candidate.p_doom.maxDelta24h,
        0.000001,
        0.01,
        DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h
      ).toFixed(6)
    ),
    pDoomMaxPctIncrease24h: Number(
      clampNum(
        candidate.p_doom.maxPctIncrease24h,
        1,
        500,
        DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxPctIncrease24h
      ).toFixed(2)
    ),
  };
}

export function cloudPayloadToTrajectoryThresholds(
  payload: Partial<CloudRiskThresholdPayload> | null | undefined
): TrajectoryThresholdConfig | null {
  if (!payload) return null;
  const candidate: TrajectoryThresholdConfig = {
    s_sys: {
      maxDelta24h: Number(payload.sSysMaxDelta24h),
      maxPctIncrease24h: Number(payload.sSysMaxPctIncrease24h),
    },
    p_doom: {
      maxDelta24h: Number(payload.pDoomMaxDelta24h),
      maxPctIncrease24h: Number(payload.pDoomMaxPctIncrease24h),
    },
  };
  return validateTrajectoryThresholds(candidate).valid ? candidate : null;
}
