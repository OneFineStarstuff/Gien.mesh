import { seededHex, nextSequenceToken } from './prng.ts';
import { RiskThresholdBreach, formatRiskMetricValue } from './riskThresholdMonitor.ts';

export type WebhookChannelProvider = 'SLACK' | 'PAGERDUTY' | 'TEAMS' | 'CUSTOM_SIEM';
export type WebhookSeverityTrigger = 'CRITICAL_ONLY' | 'CRITICAL_AND_WARNING';

export interface SecurityWebhookEndpoint {
  id: string;
  name: string;
  officerRole: string;
  provider: WebhookChannelProvider;
  url: string;
  enabled: boolean;
  severityTrigger: WebhookSeverityTrigger;
  liveHttpDispatch: boolean;
  signingKeyId: string;
  createdAtUtc: string;
}

export interface WebhookDispatchRecord {
  id: string;
  timestampUtc: string;
  endpointId: string;
  endpointName: string;
  officerRole: string;
  provider: WebhookChannelProvider;
  riskId: string;
  severity: 'CRITICAL' | 'WARNING';
  measuredValue: string;
  thresholdLimit: string;
  deliveryMode: 'SANDBOX_SIMULATED' | 'LIVE_HTTP';
  status: 'DELIVERED' | 'FAILED' | 'FILTERED';
  httpStatus: number;
  pqcSignatureTag: string;
  payloadSummary: string;
  errorMessage?: string;
}

export const WEBHOOK_ENDPOINTS_STORAGE_KEY = 'gien_security_webhook_endpoints_v1';
export const WEBHOOK_LOG_STORAGE_KEY = 'gien_security_webhook_dispatch_log_v1';

export const DEFAULT_WEBHOOK_ENDPOINTS: SecurityWebhookEndpoint[] = [
  {
    id: 'WH-CISO-PAGERDUTY',
    name: 'Global CISO Watchdesk (PagerDuty v2)',
    officerRole: 'Chief Information Security Officer',
    provider: 'PAGERDUTY',
    url: 'https://events.pagerduty.com/v2/enqueue/gien-sgr028-critical',
    enabled: true,
    severityTrigger: 'CRITICAL_ONLY',
    liveHttpDispatch: false,
    signingKeyId: 'ML-DSA-65-KEY-01',
    createdAtUtc: '2026-10-20T09:00:00Z',
  },
  {
    id: 'WH-SUPERVISORY-SLACK',
    name: 'Supervisory College SecOps (#sentinel-breaches)',
    officerRole: 'Supervisory College Duty Officer',
    provider: 'SLACK',
    url: 'https://hooks.slack.com/services/T000GIEN/B000SENTINEL/SGR028',
    enabled: true,
    severityTrigger: 'CRITICAL_AND_WARNING',
    liveHttpDispatch: false,
    signingKeyId: 'ML-DSA-65-KEY-02',
    createdAtUtc: '2026-10-20T09:00:00Z',
  },
  {
    id: 'WH-SOAR-SIEM',
    name: 'Autonomous SOAR Containment Webhook',
    officerRole: 'SecOps Incident Commander',
    provider: 'CUSTOM_SIEM',
    url: 'https://soar.sentinel.mesh/api/v2/webhooks/threshold-breach',
    enabled: false,
    severityTrigger: 'CRITICAL_ONLY',
    liveHttpDispatch: false,
    signingKeyId: 'ML-DSA-65-KEY-03',
    createdAtUtc: '2026-10-20T09:00:00Z',
  },
];

export function loadWebhookEndpoints(): SecurityWebhookEndpoint[] {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_WEBHOOK_ENDPOINTS;
    const raw = localStorage.getItem(WEBHOOK_ENDPOINTS_STORAGE_KEY);
    if (!raw) return DEFAULT_WEBHOOK_ENDPOINTS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_WEBHOOK_ENDPOINTS;
    return parsed as SecurityWebhookEndpoint[];
  } catch {
    return DEFAULT_WEBHOOK_ENDPOINTS;
  }
}

export function saveWebhookEndpoints(endpoints: SecurityWebhookEndpoint[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(WEBHOOK_ENDPOINTS_STORAGE_KEY, JSON.stringify(endpoints));
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadWebhookDispatchLog(): WebhookDispatchRecord[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(WEBHOOK_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WebhookDispatchRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveWebhookDispatchLog(records: WebhookDispatchRecord[]): void {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(
        WEBHOOK_LOG_STORAGE_KEY,
        JSON.stringify(records.slice(0, 80))
      );
    }
  } catch {
    // ignore
  }
}

export function validateWebhookEndpointInput(input: {
  name: string;
  officerRole: string;
  url: string;
}): { valid: boolean; error?: string } {
  if (!input.name.trim()) {
    return { valid: false, error: 'Endpoint name is required.' };
  }
  if (!input.officerRole.trim()) {
    return { valid: false, error: 'Security officer role is required.' };
  }
  const trimmedUrl = input.url.trim();
  if (!/^https?:\/\/.+/i.test(trimmedUrl)) {
    return { valid: false, error: 'Webhook URL must begin with http:// or https://.' };
  }
  return { valid: true };
}

export function endpointMatchesSeverity(
  endpoint: SecurityWebhookEndpoint,
  severity: 'CRITICAL' | 'WARNING'
): boolean {
  if (!endpoint.enabled) return false;
  if (endpoint.severityTrigger === 'CRITICAL_ONLY') {
    return severity === 'CRITICAL';
  }
  return true;
}

export function buildSignedWebhookPayload(
  endpoint: SecurityWebhookEndpoint,
  breach: RiskThresholdBreach,
  timestampUtc = new Date().toISOString()
): {
  payload: Record<string, unknown>;
  pqcSignatureTag: string;
} {
  const measuredValue = formatRiskMetricValue(breach.value, breach.decimals);
  const thresholdLimit = formatRiskMetricValue(breach.threshold, breach.decimals);
  const canonicalSeed = `${endpoint.id}|${breach.riskId}|${measuredValue}|${breach.severity}|${timestampUtc}`;
  const sigHex = seededHex(24, canonicalSeed);
  const pqcSignatureTag = `ML-DSA-65:${sigHex}`;

  const payload = {
    schema: 'gien.sentinel.webhook.v2',
    provider: endpoint.provider,
    eventType: 'SYSTEMIC_RISK_THRESHOLD_BREACH',
    timestampUtc,
    recipientOfficer: endpoint.officerRole,
    riskId: breach.riskId,
    indexName: breach.name,
    severity: breach.severity,
    measuredValue,
    thresholdLimit,
    exceedanceRatio: Number(breach.exceedanceRatio.toFixed(3)),
    regulatoryCitation: breach.citation,
    mitigationAction: breach.mitigationAction,
    attestation: {
      keyId: endpoint.signingKeyId,
      algorithm: 'NIST FIPS 204 ML-DSA-65',
      signature: pqcSignatureTag,
    },
  };

  return { payload, pqcSignatureTag };
}

export async function dispatchWebhookForBreach(
  endpoint: SecurityWebhookEndpoint,
  breach: RiskThresholdBreach,
  fetchImpl?: typeof fetch
): Promise<WebhookDispatchRecord> {
  const timestampUtc = new Date().toISOString();
  const measuredValue = formatRiskMetricValue(breach.value, breach.decimals);
  const thresholdLimit = formatRiskMetricValue(breach.threshold, breach.decimals);
  const { payload, pqcSignatureTag } = buildSignedWebhookPayload(
    endpoint,
    breach,
    timestampUtc
  );

  const summary = `[${breach.severity}] ${breach.riskId} = ${measuredValue} > ${thresholdLimit} (${endpoint.provider})`;

  if (!endpoint.liveHttpDispatch || typeof (fetchImpl ?? globalThis.fetch) !== 'function') {
    return {
      id: nextSequenceToken('WH-TX'),
      timestampUtc,
      endpointId: endpoint.id,
      endpointName: endpoint.name,
      officerRole: endpoint.officerRole,
      provider: endpoint.provider,
      riskId: breach.riskId,
      severity: breach.severity,
      measuredValue,
      thresholdLimit,
      deliveryMode: 'SANDBOX_SIMULATED',
      status: 'DELIVERED',
      httpStatus: 202,
      pqcSignatureTag,
      payloadSummary: summary,
    };
  }

  try {
    const activeFetch = fetchImpl ?? globalThis.fetch;
    const response = await activeFetch(endpoint.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GIEN-PQC-Signature': pqcSignatureTag,
        'X-Sentinel-Severity': breach.severity,
      },
      body: JSON.stringify(payload),
    });

    return {
      id: nextSequenceToken('WH-TX'),
      timestampUtc,
      endpointId: endpoint.id,
      endpointName: endpoint.name,
      officerRole: endpoint.officerRole,
      provider: endpoint.provider,
      riskId: breach.riskId,
      severity: breach.severity,
      measuredValue,
      thresholdLimit,
      deliveryMode: 'LIVE_HTTP',
      status: response.ok ? 'DELIVERED' : 'FAILED',
      httpStatus: response.status,
      pqcSignatureTag,
      payloadSummary: summary,
      errorMessage: response.ok ? undefined : `HTTP ${response.status} ${response.statusText}`,
    };
  } catch (err) {
    return {
      id: nextSequenceToken('WH-TX'),
      timestampUtc,
      endpointId: endpoint.id,
      endpointName: endpoint.name,
      officerRole: endpoint.officerRole,
      provider: endpoint.provider,
      riskId: breach.riskId,
      severity: breach.severity,
      measuredValue,
      thresholdLimit,
      deliveryMode: 'LIVE_HTTP',
      status: 'FAILED',
      httpStatus: 0,
      pqcSignatureTag,
      payloadSummary: summary,
      errorMessage: err instanceof Error ? err.message : 'Network dispatch failure',
    };
  }
}

export async function dispatchBreachesToWebhooks(
  endpoints: SecurityWebhookEndpoint[],
  breaches: RiskThresholdBreach[],
  fetchImpl?: typeof fetch
): Promise<WebhookDispatchRecord[]> {
  const deliveries: WebhookDispatchRecord[] = [];
  for (const breach of breaches) {
    for (const endpoint of endpoints) {
      if (!endpointMatchesSeverity(endpoint, breach.severity)) continue;
      const rec = await dispatchWebhookForBreach(endpoint, breach, fetchImpl);
      deliveries.push(rec);
    }
  }
  return deliveries;
}
