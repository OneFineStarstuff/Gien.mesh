import { describe, it, expect } from 'vitest';
import { Readable } from 'node:stream';
import type { IncomingMessage } from 'node:http';
import {
  ApiRateLimitQuotaStore,
  extractClientKey,
  readBoundedJsonBody,
  resolveRateLimitConfigFromEnv,
} from '../server/rateLimitMiddleware.ts';
import {
  buildSanitizedAppConfigSnapshot,
  redactSensitiveKeys,
  sanitizeExportWebhookUrl,
} from '../utils/appConfigExport.ts';
import { DEFAULT_TRAJECTORY_THRESHOLDS } from '../utils/riskTrajectoryMonitor.ts';

function makeFakeReq(body: string): IncomingMessage {
  const stream = Readable.from([Buffer.from(body, 'utf8')]) as unknown as IncomingMessage;
  stream.destroy = () => stream;
  return stream;
}

describe('API Rate Limiting & Quota Middleware', () => {
  it('resolves env overrides safely and enforces burst window limits + resets', () => {
    const cfg = resolveRateLimitConfigFromEnv({
      API_RATE_LIMIT_WINDOW_MS: '5000',
      API_RATE_LIMIT_MAX_MULTIPLIER: '1',
      API_DAILY_QUOTA_MULTIPLIER: '1',
    });
    expect(cfg.defaultWindowMs).toBe(5000);

    const store = new ApiRateLimitQuotaStore({
      defaultWindowMs: 1000,
      maxTrackedClients: 2,
      maxBodyBytes: 1024,
      policies: {
        '/api/search-grounding': {
          endpoint: '/api/search-grounding',
          windowMs: 1000,
          maxRequestsPerWindow: 2,
          dailyQuota: 3,
        },
      },
    });

    const t0 = Date.UTC(2026, 11, 21, 12, 0, 0);
    expect(store.consume('/api/search-grounding', '10.0.0.1', t0).allowed).toBe(true);
    expect(store.consume('/api/search-grounding', '10.0.0.1', t0 + 100).allowed).toBe(true);

    const blocked = store.consume('/api/search-grounding', '10.0.0.1', t0 + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe('RATE_LIMIT_EXCEEDED');
    expect(blocked.statusCode).toBe(429);

    // After burst window expires, 3rd daily request passes, 4th hits daily quota
    expect(store.consume('/api/search-grounding', '10.0.0.1', t0 + 1200).allowed).toBe(true);
    const dailyBlocked = store.consume('/api/search-grounding', '10.0.0.1', t0 + 1300);
    expect(dailyBlocked.allowed).toBe(false);
    expect(dailyBlocked.reason).toBe('DAILY_QUOTA_EXCEEDED');
    expect(dailyBlocked.dailyRemaining).toBe(0);

    // Next UTC day resets daily quota
    const nextDay = t0 + 24 * 60 * 60 * 1000;
    expect(store.consume('/api/search-grounding', '10.0.0.1', nextDay).allowed).toBe(true);
  });

  it('sanitizes client keys and enforces bounded JSON body parsing', async () => {
    const key = extractClientKey({
      headers: { 'x-forwarded-for': '203.0.113.5, 10.0.0.1' },
      socket: { remoteAddress: '127.0.0.1' },
    } as unknown as IncomingMessage);
    expect(key).toBe('203.0.113.5');

    const okRes = await readBoundedJsonBody(makeFakeReq('{"query":"NIST AI RMF"}'), 1024);
    expect(okRes.ok).toBe(true);

    const bigRes = await readBoundedJsonBody(makeFakeReq(`{"x":"${'a'.repeat(2048)}"}`), 512);
    expect(bigRes.ok).toBe(false);
    if (!bigRes.ok) expect(bigRes.statusCode).toBe(413);

    const badJson = await readBoundedJsonBody(makeFakeReq('{invalid'), 1024);
    expect(badJson.ok).toBe(false);
    if (!badJson.ok) expect(badJson.statusCode).toBe(400);
  });
});

describe('Sanitized App Configuration JSON Export', () => {
  it('redacts sensitive keys and strips webhook query parameters', () => {
    const redacted = redactSensitiveKeys({
      safeKey: 'hello',
      apiKey: 'secret-value',
      nested: { authToken: 'tok-123', label: 'ok' },
    });
    expect(redacted.safeKey).toBe('hello');
    expect(redacted.apiKey).toBe('[REDACTED]');
    expect(redacted.nested.authToken).toBe('[REDACTED]');
    expect(redacted.nested.label).toBe('ok');

    expect(sanitizeExportWebhookUrl('https://hooks.example.com/notify?token=abc&sig=123')).toBe(
      'https://hooks.example.com/notify?[REDACTED]'
    );

    const snapshot = buildSanitizedAppConfigSnapshot({
      state: {
        role: 'REGULATOR',
        phase: 'Phase VI-δ',
        computeMode: 'BASELINE',
        evaluationWindow: '24h',
      },
      theme: 'dark',
      resolvedTheme: 'dark',
      simulationMode: true,
      isPollingEnabled: false,
      isStreaming: true,
      streamingSpeedMs: 5000,
      safeguardMode: false,
      pqcLedgerLocked: false,
      agentDriftHalted: false,
      trajectoryThresholds: DEFAULT_TRAJECTORY_THRESHOLDS,
      hotkeyConfig: {} as never,
      personaMetadata: {},
      webhookEndpoints: [
        {
          id: 'wh-1',
          name: 'SOC Hook',
          officerRole: 'CISO',
          provider: 'GENERIC_WEBHOOK',
          url: 'https://soc.example.org/hook?secret=xyz',
          enabled: true,
          severityTrigger: 'CRITICAL_ONLY',
          liveHttpDispatch: false,
          signingKeyId: 'KEY-1',
          createdAtUtc: '2026-12-21T00:00:00Z',
        },
      ],
      cloudSync: {
        connected: false,
        status: 'SIGNED_OUT',
        firebaseProjectId: 'demo-proj',
      },
      environment: {
        mode: 'test',
        baseUrl: './',
        isDev: true,
        isProd: false,
        locale: 'en-US',
        timezone: 'UTC',
        online: true,
      },
    });

    expect(snapshot.schema).toBe('GIEN-APP-CONFIG-SNAPSHOT-v1.0');
    expect(snapshot.webhookRouting[0].sanitizedUrl).toBe('https://soc.example.org/hook?[REDACTED]');
    expect(snapshot.environmentSettings.serverApiKeysIncluded).toBe(false);
    expect(snapshot.cloudPersistence.authSecretsIncluded).toBe(false);
  });
});
