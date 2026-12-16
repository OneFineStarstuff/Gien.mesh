import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const mockDisableNetwork = vi.fn().mockResolvedValue(undefined);
const mockEnableNetwork = vi.fn().mockResolvedValue(undefined);
const mockGetDocFromServer = vi.fn();
const mockSignInWithPopup = vi.fn();

vi.mock('firebase/auth', async importOriginal => {
  const actual = await importOriginal<typeof import('firebase/auth')>();
  return {
    ...actual,
    signInWithPopup: mockSignInWithPopup,
  };
});

vi.mock('firebase/firestore', async importOriginal => {
  const actual = await importOriginal<typeof import('firebase/firestore')>();
  return {
    ...actual,
    disableNetwork: mockDisableNetwork,
    enableNetwork: mockEnableNetwork,
    getDocFromServer: mockGetDocFromServer,
  };
});

describe('Firebase Firestore connectivity & Auth network resilience', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('aborts startup Watch check gracefully when REST preflight probe is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Network unreachable'));
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    const { testConnection, isFirestoreNetworkPaused, ensureFirestoreOnline } = await import(
      '../firebase.ts'
    );

    const ok = await testConnection(true);
    expect(ok).toBe(false);
    expect(mockGetDocFromServer).not.toHaveBeenCalled();
    expect(mockDisableNetwork).toHaveBeenCalledTimes(1);
    expect(isFirestoreNetworkPaused()).toBe(true);

    await ensureFirestoreOnline();
    expect(mockEnableNetwork).toHaveBeenCalledTimes(1);
    expect(isFirestoreNetworkPaused()).toBe(false);
  });

  it('pauses Firestore network at 6s if Watch stream stalls so 10s backend error never triggers', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 403 }));
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    // Simulate Watch stream hanging forever
    mockGetDocFromServer.mockImplementation(() => new Promise(() => {}));

    const { testConnection, isFirestoreNetworkPaused } = await import('../firebase.ts');
    void testConnection(true);

    // Flush authStateReady + fetch preflight microtasks
    await vi.advanceTimersByTimeAsync(100);
    expect(mockGetDocFromServer).toHaveBeenCalledTimes(1);
    expect(isFirestoreNetworkPaused()).toBe(false);

    // Advance past 6000ms Watch guard (well before Firestore's 10000ms OnlineStateTracker error)
    await vi.advanceTimersByTimeAsync(6100);
    expect(mockDisableNetwork).toHaveBeenCalled();
    expect(isFirestoreNetworkPaused()).toBe(true);
  });

  it('returns true cleanly without disabling network when backend responds promptly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 403 }));
    mockGetDocFromServer.mockRejectedValue(new Error('Missing or insufficient permissions.'));

    const { testConnection } = await import('../firebase.ts');
    const result = await testConnection(true);
    expect(result).toBe(true);
    expect(mockDisableNetwork).not.toHaveBeenCalled();
  });

  it('fails fast without throwing when Auth iframe preflight probe fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    const { signInWithGooglePopup } = await import('../firebase.ts');
    const res = await signInWithGooglePopup();

    expect(mockSignInWithPopup).not.toHaveBeenCalled();
    expect(res.user).toBeNull();
    expect(res.errorCode).toBe('auth/network-request-failed');
    expect(res.errorMessage).toContain('auth/network-request-failed');
  });

  it('retries once on transient auth/network-request-failed and succeeds cleanly', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 200 }));
    const fakeUser = { uid: 'op-123', email: 'regulator@gien.mesh' };
    mockSignInWithPopup
      .mockRejectedValueOnce({ code: 'auth/network-request-failed', message: 'Firebase: Error (auth/network-request-failed).' })
      .mockResolvedValueOnce({ user: fakeUser });

    const { signInWithGooglePopup } = await import('../firebase.ts');
    const pending = signInWithGooglePopup();

    await vi.advanceTimersByTimeAsync(500);
    const res = await pending;

    expect(mockSignInWithPopup).toHaveBeenCalledTimes(2);
    expect(res.user).toEqual(fakeUser);
    expect(res.errorMessage).toBeUndefined();
  });

  it('formats auth/unauthorized-domain and auth/network-request-failed errors cleanly', async () => {
    const { formatFirebaseAuthError } = await import('../firebase.ts');

    const netErr = formatFirebaseAuthError(new Error('Firebase: Error (auth/network-request-failed).'));
    expect(netErr.code).toBe('auth/network-request-failed');
    expect(netErr.message).toContain('firebaseapp.com');

    const domErr = formatFirebaseAuthError({ code: 'auth/unauthorized-domain' });
    expect(domErr.code).toBe('auth/unauthorized-domain');
    expect(domErr.message).toContain('Authorized domains');
  });
});
