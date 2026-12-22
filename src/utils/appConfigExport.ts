import { GovernanceState, HotkeyConfig, PersonaMetadata, Role } from '../types/index.ts';
import { TrajectoryThresholdConfig } from './riskTrajectoryMonitor.ts';
import { SecurityWebhookEndpoint } from './webhookDispatcher.ts';

export interface AppConfigExportInput {
  state: Pick<GovernanceState, 'role' | 'phase' | 'computeMode' | 'evaluationWindow'>;
  theme: 'dark' | 'light' | 'system';
  resolvedTheme: 'dark' | 'light';
  simulationMode: boolean;
  isPollingEnabled: boolean;
  isStreaming: boolean;
  streamingSpeedMs: number;
  safeguardMode: boolean;
  pqcLedgerLocked: boolean;
  agentDriftHalted: boolean;
  trajectoryThresholds: TrajectoryThresholdConfig;
  hotkeyConfig: HotkeyConfig;
  personaMetadata: Partial<Record<Role, PersonaMetadata>>;
  webhookEndpoints: SecurityWebhookEndpoint[];
  cloudSync: {
    connected: boolean;
    status: string;
    firebaseProjectId?: string;
    firestoreDatabaseId?: string;
  };
  rateLimitPolicy?: unknown;
  environment?: {
    mode?: string;
    baseUrl?: string;
    isDev?: boolean;
    isProd?: boolean;
    locale?: string;
    timezone?: string;
    online?: boolean;
  };
}

const SENSITIVE_KEY_PATTERN = /(api[-_]?key|secret|token|password|credential|private[-_]?key|authorization)/i;

/**
 * Recursively redacts any property whose key looks like a credential or secret
 * so exported configuration snapshots can safely be shared in audit packets.
 */
export function redactSensitiveKeys<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(item => redactSensitiveKeys(item)) as unknown as T;
  }
  const output: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEY_PATTERN.test(k) && !(typeof v === 'boolean' && /Included$/i.test(k))) {
      output[k] = '[REDACTED]';
    } else {
      output[k] = redactSensitiveKeys(v);
    }
  }
  return output as T;
}

/**
 * Strips query parameters, hashes, and embedded userinfo from webhook URLs before export.
 */
export function sanitizeExportWebhookUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    const hasQuery = parsed.search.length > 0;
    return `${parsed.protocol}//${parsed.host}${parsed.pathname}${hasQuery ? '?[REDACTED]' : ''}`;
  } catch {
    return '[INVALID_OR_REDACTED_URL]';
  }
}

export function buildSanitizedAppConfigSnapshot(input: AppConfigExportInput) {
  const env = input.environment || {};
  const resolvedTz =
    env.timezone ||
    (typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : 'UTC');
  const resolvedLocale =
    env.locale || (typeof navigator !== 'undefined' ? navigator.language : 'en-US');
  const resolvedOnline =
    typeof env.online === 'boolean'
      ? env.online
      : typeof navigator !== 'undefined'
      ? navigator.onLine
      : true;

  const safePayload = {
    schema: 'GIEN-APP-CONFIG-SNAPSHOT-v1.0',
    exportedAtUtc: new Date().toISOString(),
    redactionPolicy: 'SECRETS_AND_QUERY_TOKENS_STRIPPED',
    governanceSettings: {
      activeRole: input.state.role,
      governancePhase: input.state.phase,
      computeMode: input.state.computeMode,
      evaluationWindow: input.state.evaluationWindow,
      simulationMode: input.simulationMode,
      telemetryPollingEnabled: input.isPollingEnabled,
      telemetryStreamingEnabled: input.isStreaming,
      telemetryStreamingSpeedMs: input.streamingSpeedMs,
      safeguardMode: input.safeguardMode,
      pqcLedgerLocked: input.pqcLedgerLocked,
      agentDriftHalted: input.agentDriftHalted,
    },
    appearanceAndControls: {
      themePreference: input.theme,
      resolvedTheme: input.resolvedTheme,
      hotkeyBindings: input.hotkeyConfig,
      trajectoryThresholds: input.trajectoryThresholds,
    },
    activePersonaProfiles: Object.entries(input.personaMetadata).map(([roleKey, meta]) => ({
      role: roleKey,
      delegateName: meta?.delegateName || '',
      organization: meta?.organization || '',
      institutionCode: meta?.institutionCode || '',
      sectoralAuthority: meta?.sectoralAuthority || '',
      clearanceLevel: meta?.clearanceLevel || '',
    })),
    webhookRouting: input.webhookEndpoints.map(ep => ({
      id: ep.id,
      name: ep.name,
      enabled: ep.enabled,
      severityTrigger: ep.severityTrigger,
      sanitizedUrl: sanitizeExportWebhookUrl(ep.url),
      liveHttpDispatch: Boolean(ep.liveHttpDispatch),
    })),
    cloudPersistence: {
      connected: input.cloudSync.connected,
      status: input.cloudSync.status,
      firebaseProjectId: input.cloudSync.firebaseProjectId || null,
      firestoreDatabaseId: input.cloudSync.firestoreDatabaseId || null,
      authSecretsIncluded: false,
    },
    environmentSettings: (() => {
      const metaEnv = (import.meta as unknown as { env?: Record<string, unknown> }).env;
      return {
        mode: env.mode || String(metaEnv?.MODE || 'production'),
        baseUrl: env.baseUrl || String(metaEnv?.BASE_URL || './'),
        isDev: Boolean(env.isDev ?? metaEnv?.DEV ?? false),
        isProd: Boolean(env.isProd ?? metaEnv?.PROD ?? true),
        locale: resolvedLocale,
        timezone: resolvedTz,
        online: resolvedOnline,
        serverApiKeysIncluded: false,
      };
    })(),
    apiRateLimitPolicy: input.rateLimitPolicy || {
      status: 'UNAVAILABLE_OFFLINE_OR_STATIC',
      note: 'Server-side /api/rate-limit-status enforces per-client burst and daily UTC quotas.',
    },
  };

  return redactSensitiveKeys(safePayload);
}

export async function fetchServerRateLimitPolicy(): Promise<unknown | null> {
  try {
    const res = await fetch('/api/rate-limit-status', { method: 'GET' });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export function triggerAppConfigJsonDownload(snapshot: Record<string, unknown>): string {
  const dateSlug = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
  const filename = `GIEN-App-Config-${dateSlug}.json`;
  const blob = new Blob([JSON.stringify(snapshot, null, 2)], {
    type: 'application/json;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}
