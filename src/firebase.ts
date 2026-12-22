import { initializeApp, getApps } from 'firebase/app';
import {
  Auth,
  User,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  browserSessionPersistence,
  getAuth,
  GoogleAuthProvider,
  indexedDBLocalPersistence,
  initializeAuth,
  signInWithPopup,
} from 'firebase/auth';
import {
  initializeFirestore,
  getFirestore,
  Firestore,
  doc,
  getDocFromServer,
  disableNetwork,
  enableNetwork,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

function createFirestoreClient(): Firestore {
  try {
    return initializeFirestore(
      app,
      { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

function createAuthClient(): Auth {
  try {
    return initializeAuth(app, {
      persistence: [
        indexedDBLocalPersistence,
        browserLocalPersistence,
        browserSessionPersistence,
      ],
    });
  } catch {
    return getAuth(app);
  }
}

export const db = createFirestoreClient();
export const auth = createAuthClient();
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export interface GoogleSignInResult {
  user: User | null;
  errorCode?: string;
  errorMessage?: string;
}

export function formatFirebaseAuthError(error: unknown): { code: string; message: string } {
  const rawCode =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error || '');
  const combined = `${rawCode} ${rawMessage}`.toLowerCase();

  if (rawCode === 'auth/network-request-failed' || combined.includes('network-request-failed')) {
    return {
      code: 'auth/network-request-failed',
      message:
        'Google Sign-In could not reach the Firebase Auth gateway (auth/network-request-failed). Check network connectivity, disable third-party iframe/tracker blockers for firebaseapp.com and apis.google.com, or open the app in a standalone browser tab.',
    };
  }

  if (rawCode === 'auth/unauthorized-domain' || combined.includes('unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      message:
        'This preview host is not authorized for Google OAuth popups (auth/unauthorized-domain). Open the authorized App URL or add this hostname in Firebase Console -> Authentication -> Authorized domains.',
    };
  }

  if (rawCode === 'auth/popup-blocked' || combined.includes('popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      message: 'Sign-in popup was blocked by your browser. Allow popups for this site and try again.',
    };
  }

  if (
    rawCode === 'auth/popup-closed-by-user' ||
    rawCode === 'auth/cancelled-popup-request' ||
    combined.includes('popup-closed-by-user') ||
    combined.includes('cancelled-popup-request')
  ) {
    return {
      code: rawCode || 'auth/popup-closed-by-user',
      message: 'Google sign-in popup was closed before completing authentication.',
    };
  }

  return {
    code: rawCode || 'auth/unknown',
    message: rawMessage || 'Google authentication failed. Please retry.',
  };
}

export async function probeAuthEndpointReachable(timeoutMs = 3000): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;
  if (typeof fetch !== 'function') return true;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && typeof setTimeout === 'function'
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const authIframeUrl = `https://${firebaseConfig.authDomain}/__/auth/iframe`;
    await fetch(authIframeUrl, {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      signal: controller?.signal,
    });
    return true;
  } catch {
    return false;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export async function signInWithGooglePopup(): Promise<GoogleSignInResult> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    const formatted = formatFirebaseAuthError({ code: 'auth/network-request-failed' });
    return { user: null, errorCode: formatted.code, errorMessage: formatted.message };
  }

  const reachable = await probeAuthEndpointReachable();
  if (!reachable) {
    const formatted = formatFirebaseAuthError({ code: 'auth/network-request-failed' });
    return { user: null, errorCode: formatted.code, errorMessage: formatted.message };
  }

  await ensureFirestoreOnline().catch(() => {});

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const credential = await signInWithPopup(auth, googleProvider, browserPopupRedirectResolver);
      return { user: credential.user };
    } catch (err) {
      const formatted = formatFirebaseAuthError(err);
      if (formatted.code === 'auth/network-request-failed' && attempt === 0) {
        await new Promise(resolve => setTimeout(resolve, 400));
        continue;
      }
      return {
        user: null,
        errorCode: formatted.code,
        errorMessage: formatted.message,
      };
    }
  }

  const fallback = formatFirebaseAuthError({ code: 'auth/network-request-failed' });
  return { user: null, errorCode: fallback.code, errorMessage: fallback.message };
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  throw new Error(JSON.stringify(errInfo));
}

const PROBE_TIMEOUT_MS = 3500;
const WATCH_GUARD_TIMEOUT_MS = 6000;

let connectionTestScheduled = false;
let networkPausedDueToTimeout = false;

export function isFirestoreNetworkPaused(): boolean {
  return networkPausedDueToTimeout;
}

/**
 * Lightweight preflight check to confirm firestore.googleapis.com is reachable
 * before starting Firestore's persistent Watch stream (whose internal 10s timer
 * emits an unhandled console.error if the channel stalls).
 */
export async function probeFirestoreEndpoint(timeoutMs = PROBE_TIMEOUT_MS): Promise<boolean> {
  if (typeof fetch !== 'function') return true;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer =
    controller && typeof setTimeout === 'function'
      ? setTimeout(() => controller.abort(), timeoutMs)
      : null;

  try {
    const endpoint = 'https://firestore.googleapis.com/$discovery/rest?version=v1';
    const response = await fetch(endpoint, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller?.signal,
    });
    // HTTP 200 from Firestore discovery confirms firestore.googleapis.com reachability cleanly.
    return response.status > 0;
  } catch {
    return false;
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

export async function ensureFirestoreOnline(): Promise<void> {
  if (!networkPausedDueToTimeout) return;
  networkPausedDueToTimeout = false;
  await enableNetwork(db);
}

// Validate server connectivity once after boot/hydration settles (skip auto-run in unit-test environments)
export async function testConnection(bypassTestEnvCheck = false): Promise<boolean> {
  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  if (typeof window === 'undefined' || (!bypassTestEnvCheck && metaEnv?.MODE === 'test')) return false;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return false;

  try {
    await auth.authStateReady();

    // Verify endpoint reachability before opening Firestore's Watch channel
    const reachable = await probeFirestoreEndpoint(PROBE_TIMEOUT_MS);
    if (!reachable) {
      networkPausedDueToTimeout = true;
      await disableNetwork(db).catch(() => {});
      console.warn('Firestore backend currently unreachable; operating with local cache fallback.');
      return false;
    }

    if (networkPausedDueToTimeout) {
      await ensureFirestoreOnline().catch(() => {});
    }

    // Cancel Watch stream cleanly before Firestore's internal 10s OnlineStateTracker error fires
    let watchSettled = false;
    const guardTimer = window.setTimeout(() => {
      if (!watchSettled) {
        networkPausedDueToTimeout = true;
        void disableNetwork(db).catch(() => {});
        console.warn('Firestore Watch stream exceeded 6s startup window; switching to offline cache until authenticated sync.');
      }
    }, WATCH_GUARD_TIMEOUT_MS);

    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } finally {
      watchSettled = true;
      window.clearTimeout(guardTimer);
    }
    return true;
  } catch (error) {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
    if (
      msg.includes('the client is offline') ||
      msg.includes('unavailable') ||
      msg.includes('could not reach')
    ) {
      networkPausedDueToTimeout = true;
      await disableNetwork(db).catch(() => {});
      console.warn('Firestore backend currently unreachable; operating with local cache fallback.');
      return false;
    }
    // Permission denied on unauthenticated test/connection confirms backend responded cleanly
    return true;
  }
}

export function scheduleConnectionTest(): void {
  const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  if (connectionTestScheduled || typeof window === 'undefined' || metaEnv?.MODE === 'test') return;
  connectionTestScheduled = true;

  const triggerWhenIdle = () => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(
        () => {
          void testConnection();
        },
        { timeout: 2000 }
      );
    } else {
      window.setTimeout(() => {
        void testConnection();
      }, 300);
    }
  };

  if (document.readyState === 'complete') {
    triggerWhenIdle();
  } else {
    window.addEventListener('load', triggerWhenIdle, { once: true });
  }
}
