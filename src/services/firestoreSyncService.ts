import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import * as firebaseClient from '../firebase.ts';
import { ClearanceLevel, Role } from '../types/index.ts';
import { GameScoreState } from '../utils/governanceGameEngine.ts';
import { TrajectoryThresholdConfig } from '../utils/riskTrajectoryMonitor.ts';
import {
  CloudAuditEventPayload,
  CloudAuditEventType,
  CloudAuditStatus,
  CloudGameScorePayload,
  CloudRiskThresholdPayload,
  CloudUserProfilePayload,
  sanitizeAuditEventPayload,
  sanitizeGameScorePayload,
  sanitizeRiskThresholdPayload,
  sanitizeUserProfilePayload,
  SyncThemeMode,
} from '../utils/firestorePayloads.ts';

export type CloudSyncState = 'SIGNED_OUT' | 'SYNCING' | 'SYNCED' | 'OFFLINE_CACHE' | 'ERROR';

export interface CloudAuditRecordWithTimestamp extends CloudAuditEventPayload {
  createdAtIso: string;
}

function getFirebaseClients() {
  const hasAuth = Object.prototype.hasOwnProperty.call(firebaseClient, 'auth');
  const hasDb = Object.prototype.hasOwnProperty.call(firebaseClient, 'db');
  const auth = hasAuth
    ? ((firebaseClient as Record<string, unknown>).auth as typeof firebaseClient.auth | undefined)
    : undefined;
  const db = hasDb
    ? ((firebaseClient as Record<string, unknown>).db as typeof firebaseClient.db | undefined)
    : undefined;
  const isInitialized = Boolean(
    auth &&
      db &&
      typeof auth === 'object' &&
      'app' in auth &&
      typeof db === 'object' &&
      'app' in db
  );
  return { isInitialized, auth, db };
}

function isNetworkPaused(): boolean {
  const fn = (firebaseClient as Record<string, unknown>).isFirestoreNetworkPaused;
  return typeof fn === 'function' ? Boolean((fn as () => boolean)()) : true;
}

async function safeEnsureOnline(): Promise<void> {
  const fn = (firebaseClient as Record<string, unknown>).ensureFirestoreOnline;
  if (typeof fn === 'function') {
    await (fn as () => Promise<void>)().catch(() => {});
  }
}

function safeReportError(err: unknown, op: 'get' | 'list' | 'create' | 'write', path: string): void {
  const fn = (firebaseClient as Record<string, unknown>).handleFirestoreError;
  if (typeof fn === 'function') {
    try {
      (fn as (e: unknown, o: string, p: string) => void)(err, op, path);
    } catch {
      // Non-fatal fallback
    }
  }
}

function isOfflineNetworkMessage(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err || '').toLowerCase();
  return (
    msg.includes('offline') ||
    msg.includes('unavailable') ||
    msg.includes('could not reach') ||
    msg.includes('network')
  );
}

function timestampToIso(ts: unknown): string {
  if (typeof ts === 'string' && ts.length > 0) return ts;
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
  }
  return new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
}

export function subscribeFirebaseAuthState(
  onChange: (state: { authReady: boolean; user: User | null }) => void
): () => void {
  const { isInitialized, auth } = getFirebaseClients();
  if (!isInitialized || !auth) {
    onChange({ authReady: true, user: null });
    return () => {};
  }

  try {
    return onAuthStateChanged(auth, currentUser => {
      onChange({ authReady: true, user: currentUser });
    });
  } catch {
    onChange({ authReady: true, user: null });
    return () => {};
  }
}

export async function triggerOperatorSignIn(): Promise<{
  user: User | null;
  errorMessage?: string;
}> {
  const { isInitialized } = getFirebaseClients();
  const signInFn = (firebaseClient as Record<string, unknown>).signInWithGooglePopup;
  if (!isInitialized || typeof signInFn !== 'function') {
    return {
      user: null,
      errorMessage: 'Firebase Auth is not initialized in this environment.',
    };
  }
  const result = await (signInFn as typeof firebaseClient.signInWithGooglePopup)();
  return { user: result.user, errorMessage: result.errorMessage };
}

export async function triggerOperatorSignOut(): Promise<void> {
  const { isInitialized, auth } = getFirebaseClients();
  if (!isInitialized || !auth) return;
  await signOut(auth).catch(() => {});
}

export async function fetchUserProfileFromCloud(
  uid: string
): Promise<CloudUserProfilePayload | null> {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid) return null;
  if (isNetworkPaused()) return null;

  const docPath = `user_profiles/${uid}`;
  try {
    await safeEnsureOnline();
    const snap = await getDoc(doc(db, 'user_profiles', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudUserProfilePayload;
  } catch (error) {
    if (isOfflineNetworkMessage(error)) return null;
    safeReportError(error, 'get', docPath);
    return null;
  }
}

export async function saveUserProfileToCloud(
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
): Promise<{ ok: boolean; offline?: boolean }> {
  const { isInitialized, auth, db } = getFirebaseClients();
  if (!isInitialized || !auth || !db || !uid) return { ok: false, offline: true };
  if (!auth.currentUser?.emailVerified) return { ok: false };
  if (isNetworkPaused()) return { ok: false, offline: true };

  const sanitized = sanitizeUserProfilePayload(uid, input);
  const docRef = doc(db, 'user_profiles', sanitized.id);
  const docPath = `user_profiles/${sanitized.id}`;

  try {
    await safeEnsureOnline();
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        activeRole: sanitized.activeRole,
        clearanceLevel: sanitized.clearanceLevel,
        delegateName: sanitized.delegateName,
        organization: sanitized.organization,
        institutionCode: sanitized.institutionCode,
        sectoralAuthority: sanitized.sectoralAuthority,
        theme: sanitized.theme,
        simulationMode: sanitized.simulationMode,
        telemetryPolling: sanitized.telemetryPolling,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true };
  } catch (error) {
    if (isOfflineNetworkMessage(error)) {
      return { ok: false, offline: true };
    }
    safeReportError(error, 'write', docPath);
    return { ok: false };
  }
}

export async function fetchGameScoreFromCloud(
  uid: string
): Promise<CloudGameScorePayload | null> {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid) return null;
  if (isNetworkPaused()) return null;

  const docPath = `game_scores/${uid}`;
  try {
    await safeEnsureOnline();
    const snap = await getDoc(doc(db, 'game_scores', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudGameScorePayload;
  } catch (error) {
    if (isOfflineNetworkMessage(error)) return null;
    safeReportError(error, 'get', docPath);
    return null;
  }
}

export async function saveGameScoreToCloud(
  uid: string,
  scoreState: GameScoreState
): Promise<{ ok: boolean; offline?: boolean }> {
  const { isInitialized, auth, db } = getFirebaseClients();
  if (!isInitialized || !auth || !db || !uid) return { ok: false, offline: true };
  if (!auth.currentUser?.emailVerified) return { ok: false };
  if (isNetworkPaused()) return { ok: false, offline: true };

  const sanitized = sanitizeGameScorePayload(uid, scoreState);
  const docRef = doc(db, 'game_scores', sanitized.id);
  const docPath = `game_scores/${sanitized.id}`;

  try {
    await safeEnsureOnline();
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        score: sanitized.score,
        streak: sanitized.streak,
        bestStreak: sanitized.bestStreak,
        correctChoicesCount: sanitized.correctChoicesCount,
        incorrectChoicesCount: sanitized.incorrectChoicesCount,
        answeredQuestionIds: sanitized.answeredQuestionIds,
        correctQuestionIds: sanitized.correctQuestionIds,
        discoveredSecretIds: sanitized.discoveredSecretIds,
        rankTitle: sanitized.rankTitle,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true };
  } catch (error) {
    if (isOfflineNetworkMessage(error)) {
      return { ok: false, offline: true };
    }
    safeReportError(error, 'write', docPath);
    return { ok: false };
  }
}

export async function writeAuditEventToCloud(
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
): Promise<{ ok: boolean; id?: string; offline?: boolean }> {
  const { isInitialized, auth, db } = getFirebaseClients();
  if (!isInitialized || !auth || !db || !uid) return { ok: false, offline: true };
  if (!auth.currentUser?.emailVerified) return { ok: false };
  if (isNetworkPaused()) return { ok: false, offline: true };

  const payload = sanitizeAuditEventPayload(uid, input);
  const docPath = `audit_logs/${payload.id}`;

  try {
    await safeEnsureOnline();
    await setDoc(doc(db, 'audit_logs', payload.id), {
      ...payload,
      createdAt: serverTimestamp(),
    });
    return { ok: true, id: payload.id };
  } catch (error) {
    if (isOfflineNetworkMessage(error)) {
      return { ok: false, offline: true };
    }
    safeReportError(error, 'create', docPath);
    return { ok: false };
  }
}

export async function fetchRecentAuditEventsFromCloud(
  uid: string,
  maxRows = 30
): Promise<CloudAuditRecordWithTimestamp[]> {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid) return [];
  if (isNetworkPaused()) return [];

  const path = 'audit_logs';
  try {
    await safeEnsureOnline();
    const q = query(
      collection(db, path),
      where('ownerUid', '==', uid),
      limit(Math.max(1, Math.min(50, maxRows)))
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => {
      const raw = d.data() as CloudAuditEventPayload & { createdAt?: unknown };
      return {
        ...raw,
        id: d.id,
        createdAtIso: timestampToIso(raw.createdAt),
      };
    });
  } catch (error) {
    if (isOfflineNetworkMessage(error)) return [];
    safeReportError(error, 'list', path);
    return [];
  }
}

export async function fetchRiskThresholdsFromCloud(
  uid: string
): Promise<CloudRiskThresholdPayload | null> {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid) return null;
  if (isNetworkPaused()) return null;

  const docPath = `risk_thresholds/${uid}`;
  try {
    await safeEnsureOnline();
    const snap = await getDoc(doc(db, 'risk_thresholds', uid));
    if (!snap.exists()) return null;
    return snap.data() as CloudRiskThresholdPayload;
  } catch (error) {
    if (isOfflineNetworkMessage(error)) return null;
    safeReportError(error, 'get', docPath);
    return null;
  }
}

export async function saveRiskThresholdsToCloud(
  uid: string,
  config: TrajectoryThresholdConfig
): Promise<{ ok: boolean; offline?: boolean }> {
  const { isInitialized, auth, db } = getFirebaseClients();
  if (!isInitialized || !auth || !db || !uid) return { ok: false, offline: true };
  if (!auth.currentUser?.emailVerified) return { ok: false };
  if (isNetworkPaused()) return { ok: false, offline: true };

  const sanitized = sanitizeRiskThresholdPayload(uid, config);
  const docRef = doc(db, 'risk_thresholds', sanitized.id);
  const docPath = `risk_thresholds/${sanitized.id}`;

  try {
    await safeEnsureOnline();
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      await updateDoc(docRef, {
        sSysMaxDelta24h: sanitized.sSysMaxDelta24h,
        sSysMaxPctIncrease24h: sanitized.sSysMaxPctIncrease24h,
        pDoomMaxDelta24h: sanitized.pDoomMaxDelta24h,
        pDoomMaxPctIncrease24h: sanitized.pDoomMaxPctIncrease24h,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ok: true };
  } catch (error) {
    if (isOfflineNetworkMessage(error)) {
      return { ok: false, offline: true };
    }
    safeReportError(error, 'write', docPath);
    return { ok: false };
  }
}

/**
 * Real-time Firestore listener for player game score (/game_scores/{uid}).
 * Gated on initialized client and active UID; never writes back inside onSnapshot.
 */
export function subscribeGameScoreFromCloud(
  uid: string,
  onUpdate: (data: CloudGameScorePayload) => void,
  onError?: (err: unknown) => void
): () => void {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid || isNetworkPaused()) {
    return () => {};
  }

  const docPath = `game_scores/${uid}`;
  try {
    return onSnapshot(
      doc(db, 'game_scores', uid),
      snap => {
        if (snap.exists()) {
          onUpdate(snap.data() as CloudGameScorePayload);
        }
      },
      err => {
        if (!isOfflineNetworkMessage(err)) {
          safeReportError(err, 'get', docPath);
        }
        onError?.(err);
      }
    );
  } catch (err) {
    onError?.(err);
    return () => {};
  }
}

/**
 * Real-time Firestore listener for compliance audit logs (/audit_logs) scoped to ownerUid.
 * Always bounded with limit(maxRows <= 50) for quota protection.
 */
export function subscribeRecentAuditEventsFromCloud(
  uid: string,
  onUpdate: (records: CloudAuditRecordWithTimestamp[]) => void,
  maxRows = 30,
  onError?: (err: unknown) => void
): () => void {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid || isNetworkPaused()) {
    return () => {};
  }

  const path = 'audit_logs';
  const boundedLimit = Math.max(1, Math.min(50, maxRows));
  try {
    const q = query(
      collection(db, path),
      where('ownerUid', '==', uid),
      limit(boundedLimit)
    );
    return onSnapshot(
      q,
      snap => {
        const records = snap.docs.map(d => {
          const raw = d.data() as CloudAuditEventPayload & { createdAt?: unknown };
          return {
            ...raw,
            id: d.id,
            createdAtIso: timestampToIso(raw.createdAt),
          };
        });
        onUpdate(records);
      },
      err => {
        if (!isOfflineNetworkMessage(err)) {
          safeReportError(err, 'list', path);
        }
        onError?.(err);
      }
    );
  } catch (err) {
    onError?.(err);
    return () => {};
  }
}

/**
 * Real-time Firestore listener for custom risk thresholds (/risk_thresholds/{uid}).
 */
export function subscribeRiskThresholdsFromCloud(
  uid: string,
  onUpdate: (data: CloudRiskThresholdPayload) => void,
  onError?: (err: unknown) => void
): () => void {
  const { isInitialized, db } = getFirebaseClients();
  if (!isInitialized || !db || !uid || isNetworkPaused()) {
    return () => {};
  }

  const docPath = `risk_thresholds/${uid}`;
  try {
    return onSnapshot(
      doc(db, 'risk_thresholds', uid),
      snap => {
        if (snap.exists()) {
          onUpdate(snap.data() as CloudRiskThresholdPayload);
        }
      },
      err => {
        if (!isOfflineNetworkMessage(err)) {
          safeReportError(err, 'get', docPath);
        }
        onError?.(err);
      }
    );
  } catch (err) {
    onError?.(err);
    return () => {};
  }
}
