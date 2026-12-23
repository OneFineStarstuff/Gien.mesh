import type { IncomingMessage, ServerResponse } from 'node:http';

export interface EndpointQuotaPolicy {
  endpoint: string;
  windowMs: number;
  maxRequestsPerWindow: number;
  dailyQuota: number;
}

export interface RateLimitConfig {
  defaultWindowMs: number;
  maxTrackedClients: number;
  maxBodyBytes: number;
  policies: Record<string, EndpointQuotaPolicy>;
}

export interface RateLimitDecision {
  allowed: boolean;
  reason?: 'RATE_LIMIT_EXCEEDED' | 'DAILY_QUOTA_EXCEEDED';
  statusCode: 200 | 429;
  retryAfterSeconds: number;
  policy: EndpointQuotaPolicy;
  windowRemaining: number;
  windowResetEpochSec: number;
  dailyRemaining: number;
  dailyResetEpochSec: number;
}

interface ClientCounterState {
  windowStartMs: number;
  windowCount: number;
  utcDayKey: string;
  dailyCount: number;
  lastSeenMs: number;
}

export const DEFAULT_MAX_BODY_BYTES = 128 * 1024;
export const DEFAULT_MAX_TRACKED_CLIENTS = 5000;

function parsePositiveInt(raw: string | undefined, fallback: number, min = 1, max = 10_000_000): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.min(max, parsed);
}

function parsePositiveFloat(raw: string | undefined, fallback: number, min = 0.1, max = 100): number {
  if (!raw) return fallback;
  const parsed = Number.parseFloat(raw);
  if (!Number.isFinite(parsed) || parsed < min) return fallback;
  return Math.min(max, parsed);
}

/**
 * Loads API rate-limiting and daily quota configuration from server-side environment variables
 * with safe production-friendly defaults.
 */
export function resolveRateLimitConfigFromEnv(
  env: Record<string, string | undefined> = process.env
): RateLimitConfig {
  const defaultWindowMs = parsePositiveInt(env.API_RATE_LIMIT_WINDOW_MS, 60_000, 1_000, 3_600_000);
  const windowMultiplier = parsePositiveFloat(env.API_RATE_LIMIT_MAX_MULTIPLIER, 1);
  const dailyMultiplier = parsePositiveFloat(env.API_DAILY_QUOTA_MULTIPLIER, 1);
  const maxBodyBytes = parsePositiveInt(env.API_MAX_JSON_BODY_BYTES, DEFAULT_MAX_BODY_BYTES, 1_024, 1_048_576);

  const scale = (base: number, mult: number) => Math.max(1, Math.round(base * mult));

  return {
    defaultWindowMs,
    maxTrackedClients: DEFAULT_MAX_TRACKED_CLIENTS,
    maxBodyBytes,
    policies: {
      '/api/search-grounding': {
        endpoint: '/api/search-grounding',
        windowMs: defaultWindowMs,
        maxRequestsPerWindow: scale(15, windowMultiplier),
        dailyQuota: scale(200, dailyMultiplier),
      },
      '/api/regulatory-insight': {
        endpoint: '/api/regulatory-insight',
        windowMs: defaultWindowMs,
        maxRequestsPerWindow: scale(12, windowMultiplier),
        dailyQuota: scale(150, dailyMultiplier),
      },
      '/api/scenario-recommendation': {
        endpoint: '/api/scenario-recommendation',
        windowMs: defaultWindowMs,
        maxRequestsPerWindow: scale(10, windowMultiplier),
        dailyQuota: scale(120, dailyMultiplier),
      },
      '/api/telemetry-snapshot': {
        endpoint: '/api/telemetry-snapshot',
        windowMs: defaultWindowMs,
        maxRequestsPerWindow: scale(60, windowMultiplier),
        dailyQuota: scale(5000, dailyMultiplier),
      },
      '/api/verify-gemini-key': {
        endpoint: '/api/verify-gemini-key',
        windowMs: defaultWindowMs,
        maxRequestsPerWindow: scale(10, windowMultiplier),
        dailyQuota: scale(100, dailyMultiplier),
      },
      '/api/telemetry-stream': {
        endpoint: '/api/telemetry-stream',
        windowMs: defaultWindowMs,
        maxRequestsPerWindow: scale(20, windowMultiplier),
        dailyQuota: scale(500, dailyMultiplier),
      },
    },
  };
}

function getUtcDayKey(nowMs: number): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function getNextUtcMidnightEpochSec(nowMs: number): number {
  const d = new Date(nowMs);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0, 0);
  return Math.ceil(next / 1000);
}

export function extractClientKey(req: Pick<IncomingMessage, 'headers' | 'socket'>): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  let raw = '';
  if (typeof forwarded === 'string' && forwarded.trim().length > 0) {
    raw = forwarded.split(',')[0].trim();
  } else if (Array.isArray(forwarded) && forwarded.length > 0) {
    raw = String(forwarded[0]).split(',')[0].trim();
  } else if (req.socket && typeof req.socket.remoteAddress === 'string') {
    raw = req.socket.remoteAddress.trim();
  }
  // Keep only safe IP/identifier characters and cap length
  const sanitized = raw.replace(/[^a-zA-Z0-9.:_-]/g, '').slice(0, 64);
  return sanitized || 'local';
}

export class ApiRateLimitQuotaStore {
  private readonly buckets = new Map<string, ClientCounterState>();
  private readonly config: RateLimitConfig;

  constructor(config: RateLimitConfig) {
    this.config = config;
  }

  public getConfig(): RateLimitConfig {
    return this.config;
  }

  private getPolicy(endpoint: string): EndpointQuotaPolicy {
    return (
      this.config.policies[endpoint] || {
        endpoint,
        windowMs: this.config.defaultWindowMs,
        maxRequestsPerWindow: 30,
        dailyQuota: 500,
      }
    );
  }

  private evictIfNeeded(): void {
    if (this.buckets.size < this.config.maxTrackedClients) return;
    let oldestKey: string | null = null;
    let oldestSeen = Number.POSITIVE_INFINITY;
    for (const [key, state] of this.buckets.entries()) {
      if (state.lastSeenMs < oldestSeen) {
        oldestSeen = state.lastSeenMs;
        oldestKey = key;
      }
    }
    if (oldestKey) {
      this.buckets.delete(oldestKey);
    }
  }

  public consume(endpoint: string, clientKey: string, nowMs = Date.now()): RateLimitDecision {
    const policy = this.getPolicy(endpoint);
    const bucketKey = `${endpoint}::${clientKey}`;
    const todayKey = getUtcDayKey(nowMs);
    const dailyResetEpochSec = getNextUtcMidnightEpochSec(nowMs);

    let state = this.buckets.get(bucketKey);
    if (!state) {
      this.evictIfNeeded();
      state = {
        windowStartMs: nowMs,
        windowCount: 0,
        utcDayKey: todayKey,
        dailyCount: 0,
        lastSeenMs: nowMs,
      };
      this.buckets.set(bucketKey, state);
    }

    // Reset short burst window when expired
    if (nowMs - state.windowStartMs >= policy.windowMs) {
      state.windowStartMs = nowMs;
      state.windowCount = 0;
    }

    // Reset daily quota at UTC midnight
    if (state.utcDayKey !== todayKey) {
      state.utcDayKey = todayKey;
      state.dailyCount = 0;
    }

    state.lastSeenMs = nowMs;

    const windowResetMs = state.windowStartMs + policy.windowMs;
    const windowResetEpochSec = Math.ceil(windowResetMs / 1000);

    // Check daily quota first
    if (state.dailyCount >= policy.dailyQuota) {
      return {
        allowed: false,
        reason: 'DAILY_QUOTA_EXCEEDED',
        statusCode: 429,
        retryAfterSeconds: Math.max(1, dailyResetEpochSec - Math.floor(nowMs / 1000)),
        policy,
        windowRemaining: Math.max(0, policy.maxRequestsPerWindow - state.windowCount),
        windowResetEpochSec,
        dailyRemaining: 0,
        dailyResetEpochSec,
      };
    }

    // Check burst rate window
    if (state.windowCount >= policy.maxRequestsPerWindow) {
      return {
        allowed: false,
        reason: 'RATE_LIMIT_EXCEEDED',
        statusCode: 429,
        retryAfterSeconds: Math.max(1, Math.ceil((windowResetMs - nowMs) / 1000)),
        policy,
        windowRemaining: 0,
        windowResetEpochSec,
        dailyRemaining: Math.max(0, policy.dailyQuota - state.dailyCount),
        dailyResetEpochSec,
      };
    }

    state.windowCount += 1;
    state.dailyCount += 1;

    return {
      allowed: true,
      statusCode: 200,
      retryAfterSeconds: 0,
      policy,
      windowRemaining: Math.max(0, policy.maxRequestsPerWindow - state.windowCount),
      windowResetEpochSec,
      dailyRemaining: Math.max(0, policy.dailyQuota - state.dailyCount),
      dailyResetEpochSec,
    };
  }

  /**
   * Returns a safe, read-only snapshot of endpoint quota policies and the caller's remaining counts
   * (never exposes other callers' keys or server secrets).
   */
  public getClientStatus(clientKey: string, nowMs = Date.now()) {
    const todayKey = getUtcDayKey(nowMs);
    const dailyResetEpochSec = getNextUtcMidnightEpochSec(nowMs);
    const endpoints = Object.values(this.config.policies).map(policy => {
      const state = this.buckets.get(`${policy.endpoint}::${clientKey}`);
      const windowActive = state && nowMs - state.windowStartMs < policy.windowMs;
      const dayActive = state && state.utcDayKey === todayKey;
      const windowUsed = windowActive ? state.windowCount : 0;
      const dailyUsed = dayActive ? state.dailyCount : 0;
      return {
        endpoint: policy.endpoint,
        windowMs: policy.windowMs,
        maxRequestsPerWindow: policy.maxRequestsPerWindow,
        windowRemaining: Math.max(0, policy.maxRequestsPerWindow - windowUsed),
        dailyQuota: policy.dailyQuota,
        dailyRemaining: Math.max(0, policy.dailyQuota - dailyUsed),
        dailyResetUtc: new Date(dailyResetEpochSec * 1000).toISOString(),
      };
    });

    return {
      timestampUtc: new Date(nowMs).toISOString(),
      maxBodyBytes: this.config.maxBodyBytes,
      maxTrackedClients: this.config.maxTrackedClients,
      endpoints,
    };
  }
}

export function applyRateLimitHeaders(res: ServerResponse, decision: RateLimitDecision): void {
  res.setHeader('X-RateLimit-Limit', String(decision.policy.maxRequestsPerWindow));
  res.setHeader('X-RateLimit-Remaining', String(decision.windowRemaining));
  res.setHeader('X-RateLimit-Reset', String(decision.windowResetEpochSec));
  res.setHeader('X-Quota-Daily-Limit', String(decision.policy.dailyQuota));
  res.setHeader('X-Quota-Daily-Remaining', String(decision.dailyRemaining));
  res.setHeader('X-Quota-Daily-Reset', String(decision.dailyResetEpochSec));
  if (!decision.allowed) {
    res.setHeader('Retry-After', String(decision.retryAfterSeconds));
  }
}

export function enforceRateLimitAndQuota(
  store: ApiRateLimitQuotaStore,
  endpoint: string,
  req: IncomingMessage,
  res: ServerResponse
): boolean {
  const clientKey = extractClientKey(req);
  const decision = store.consume(endpoint, clientKey);
  applyRateLimitHeaders(res, decision);

  if (!decision.allowed) {
    res.statusCode = 429;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error:
          decision.reason === 'DAILY_QUOTA_EXCEEDED'
            ? `Daily API quota exceeded for ${endpoint}. Please retry after UTC midnight reset.`
            : `Rate limit exceeded for ${endpoint}. Please slow down and retry shortly.`,
        code: decision.reason,
        endpoint,
        retryAfterSeconds: decision.retryAfterSeconds,
        windowLimit: decision.policy.maxRequestsPerWindow,
        dailyLimit: decision.policy.dailyQuota,
      })
    );
    return false;
  }

  return true;
}

/**
 * Reads a request body safely with an upper byte limit to protect against oversized payloads.
 */
export function readBoundedJsonBody(
  req: IncomingMessage,
  maxBytes: number
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; statusCode: 400 | 413; error: string }> {
  return new Promise(resolve => {
    let totalBytes = 0;
    const chunks: Buffer[] = [];
    let settled = false;

    const finish = (
      result:
        | { ok: true; data: Record<string, unknown> }
        | { ok: false; statusCode: 400 | 413; error: string }
    ) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    req.on('data', (chunk: Buffer | string) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
      totalBytes += buf.length;
      if (totalBytes > maxBytes) {
        req.destroy();
        finish({
          ok: false,
          statusCode: 413,
          error: `Request body exceeds maximum allowed size of ${maxBytes} bytes.`,
        });
        return;
      }
      chunks.push(buf);
    });

    req.on('end', () => {
      if (settled) return;
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        finish({ ok: true, data: {} });
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          finish({ ok: false, statusCode: 400, error: 'JSON request body must be an object.' });
          return;
        }
        finish({ ok: true, data: parsed as Record<string, unknown> });
      } catch {
        finish({ ok: false, statusCode: 400, error: 'Invalid JSON request body.' });
      }
    });

    req.on('error', () => {
      finish({ ok: false, statusCode: 400, error: 'Failed to read request body.' });
    });
  });
}
