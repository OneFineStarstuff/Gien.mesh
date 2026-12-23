import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Webhook,
  XCircle,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  WebhookChannelProvider,
  WebhookSeverityTrigger,
} from '../../utils/webhookDispatcher.ts';
import { sanitizeExportWebhookUrl } from '../../utils/appConfigExport.ts';
import {
  WebhookTestEventType,
  buildWebhookTestPayload,
  computeHmacSha256Hex,
  buildCanonicalSignedMessage,
  verifyWebhookHmacSignature,
  type HmacVerificationResult,
} from '../../utils/webhookHmacVerifier.ts';
import { seededHex } from '../../utils/prng.ts';

export const WebhookIntegrationTab: React.FC = () => {
  const {
    webhookEndpoints,
    webhookDispatchLog,
    addWebhookEndpoint,
    toggleWebhookEndpoint,
    removeWebhookEndpoint,
    fireTestWebhook,
    clearWebhookDispatchLog,
    triggerExportToast,
    awardGovernanceActivity,
  } = useGovernance();

  const [name, setName] = useState('');
  const [officerRole, setOfficerRole] = useState('DevOps / Regulatory Watchdesk');
  const [provider, setProvider] = useState<WebhookChannelProvider>('CUSTOM_SIEM');
  const [url, setUrl] = useState('https://hooks.example.org/sentinel/compliance-alerts');
  const [severityTrigger, setSeverityTrigger] =
    useState<WebhookSeverityTrigger>('CRITICAL_AND_WARNING');
  const [liveHttpDispatch, setLiveHttpDispatch] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [dispatching, setDispatching] = useState(false);
  const [logFilter, setLogFilter] = useState<'ALL' | 'DELIVERED' | 'FAILED'>('ALL');
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(null);

  // Interactive Test Payload Builder & HMAC-SHA256 Verifier state (ephemeral, never persisted)
  const [builderEndpointId, setBuilderEndpointId] = useState<string>(
    () => webhookEndpoints[0]?.id || ''
  );
  const [builderEventType, setBuilderEventType] = useState<WebhookTestEventType>(
    'SYSTEMIC_RISK_THRESHOLD_BREACH'
  );
  const [builderSeverity, setBuilderSeverity] = useState<'CRITICAL' | 'WARNING'>('CRITICAL');
  const [builderRiskId, setBuilderRiskId] = useState('S_sys');
  const [builderMeasured, setBuilderMeasured] = useState('0.382');
  const [builderThreshold, setBuilderThreshold] = useState('0.350');
  const [builderSummary, setBuilderSummary] = useState(
    'Composite systemic risk breached statutory monitoring ceiling during supervisory drill.'
  );
  const [builderTimestamp, setBuilderTimestamp] = useState(() => new Date().toISOString());
  const [builderPayloadJson, setBuilderPayloadJson] = useState(() =>
    JSON.stringify(
      buildWebhookTestPayload({
        eventType: 'SYSTEMIC_RISK_THRESHOLD_BREACH',
        provider: webhookEndpoints[0]?.provider || 'CUSTOM_SIEM',
        endpointName: webhookEndpoints[0]?.name || 'Sandbox Target',
        severity: 'CRITICAL',
        riskId: 'S_sys',
        measuredValue: '0.382',
        thresholdLimit: '0.350',
        summaryMessage:
          'Composite systemic risk breached statutory monitoring ceiling during supervisory drill.',
        signingKeyId: webhookEndpoints[0]?.signingKeyId || 'ML-DSA-65-KEY-01',
        timestampUtc: new Date().toISOString(),
      }),
      null,
      2
    )
  );
  const [hmacTestSecret, setHmacTestSecret] = useState(
    () => `sandbox-${seededHex(12, 'gien-hmac-test-seed')}`
  );
  const [signatureToVerify, setSignatureToVerify] = useState('');
  const [hmacResult, setHmacResult] = useState<HmacVerificationResult | null>(null);

  const stats = useMemo(() => {
    const active = webhookEndpoints.filter(ep => ep.enabled).length;
    const delivered = webhookDispatchLog.filter(r => r.status === 'DELIVERED').length;
    const failed = webhookDispatchLog.filter(r => r.status === 'FAILED').length;
    return { active, totalEndpoints: webhookEndpoints.length, delivered, failed };
  }, [webhookEndpoints, webhookDispatchLog]);

  const filteredLog = useMemo(() => {
    if (logFilter === 'ALL') return webhookDispatchLog;
    return webhookDispatchLog.filter(r => r.status === logFilter);
  }, [webhookDispatchLog, logFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const res = addWebhookEndpoint({
      name,
      officerRole,
      provider,
      url,
      severityTrigger,
      liveHttpDispatch,
    });
    if (!res.ok) {
      setFormError(res.error || 'Please enter a valid endpoint name, role, and HTTPS URL.');
      return;
    }
    setFormError(null);
    setName('');
    setNotice('Webhook endpoint added to real-time security & compliance routing.');
    window.setTimeout(() => setNotice(null), 4000);
  };

  const handleTestBroadcast = async () => {
    setDispatching(true);
    try {
      const records = await fireTestWebhook();
      setNotice(
        records.length > 0
          ? `Dispatched ${records.length} signed alert payload(s) across matching enabled endpoints.`
          : 'No enabled endpoints matched the test alert severity.'
      );
      window.setTimeout(() => setNotice(null), 4500);
    } finally {
      setDispatching(false);
    }
  };

  const handleExportSanitizedConfig = () => {
    const payload = {
      schema: 'GIEN-WEBHOOK-CONFIG-v1.0',
      exportedAtUtc: new Date().toISOString(),
      endpoints: webhookEndpoints.map(ep => ({
        id: ep.id,
        name: ep.name,
        officerRole: ep.officerRole,
        provider: ep.provider,
        sanitizedUrl: sanitizeExportWebhookUrl(ep.url),
        enabled: ep.enabled,
        severityTrigger: ep.severityTrigger,
        liveHttpDispatch: ep.liveHttpDispatch,
        signingKeyId: ep.signingKeyId,
      })),
      recentDispatchCount: webhookDispatchLog.length,
    };
    const filename = `GIEN-Webhook-Integrations-${new Date().toISOString().slice(0, 10)}.json`;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(href);
    triggerExportToast('Webhook Integrations Config', 'JSON', filename);
  };

  const selectedBuilderEndpoint =
    webhookEndpoints.find(ep => ep.id === builderEndpointId) || webhookEndpoints[0];

  const handleRegenerateBuilderPayload = () => {
    const ts = new Date().toISOString();
    setBuilderTimestamp(ts);
    const built = buildWebhookTestPayload({
      eventType: builderEventType,
      provider: selectedBuilderEndpoint?.provider || 'CUSTOM_SIEM',
      endpointName: selectedBuilderEndpoint?.name || 'Sandbox Target',
      severity: builderSeverity,
      riskId: builderRiskId,
      measuredValue: builderMeasured,
      thresholdLimit: builderThreshold,
      summaryMessage: builderSummary,
      signingKeyId: selectedBuilderEndpoint?.signingKeyId || 'ML-DSA-65-KEY-01',
      timestampUtc: ts,
    });
    const json = JSON.stringify(built, null, 2);
    setBuilderPayloadJson(json);
    setHmacResult(null);
  };

  const handleSignBuilderPayload = () => {
    try {
      JSON.parse(builderPayloadJson);
    } catch {
      setHmacResult({
        valid: false,
        expectedSignatureHex: '',
        expectedHeader: '',
        providedSignatureHex: '',
        canonicalSignedMessage: '',
        reason: 'Payload JSON is invalid. Fix JSON syntax before signing.',
      });
      return;
    }
    const canonical = buildCanonicalSignedMessage(builderTimestamp.trim(), builderPayloadJson);
    const hex = computeHmacSha256Hex(hmacTestSecret, canonical);
    const header = `sha256=${hex}`;
    setSignatureToVerify(header);
    setHmacResult({
      valid: true,
      expectedSignatureHex: hex,
      expectedHeader: header,
      providedSignatureHex: hex,
      canonicalSignedMessage: canonical,
      reason: 'Generated RFC 2104 HMAC-SHA256 signature header. Try editing the JSON body or signature to test tamper detection.',
    });
  };

  const handleVerifyBuilderSignature = () => {
    const res = verifyWebhookHmacSignature({
      secret: hmacTestSecret,
      timestampUtc: builderTimestamp,
      rawJsonBody: builderPayloadJson,
      providedHeaderOrHex: signatureToVerify,
    });
    setHmacResult(res);
    if (res.valid) {
      awardGovernanceActivity({
        id: 'ACT_WEBHOOK_HMAC_VERIFIED',
        category: 'GOVERNANCE_REVIEW',
        label: 'Verified webhook payload HMAC-SHA256 signature',
        points: 50,
      });
    }
  };

  const handleDispatchCraftedPayload = async () => {
    setDispatching(true);
    try {
      const records = await fireTestWebhook();
      setNotice(
        `HMAC test verification completed (${
          hmacResult?.valid ? 'VALID SIGNATURE' : 'UNVERIFIED'
        }). Dispatched ${records.length} sandbox alert receipt(s).`
      );
      window.setTimeout(() => setNotice(null), 4500);
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div data-testid="webhook-integration-tab" className="space-y-6 font-sans">
      {/* Header & KPI Strip */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
              <Webhook size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">
                Webhook Integration &amp; Real-Time Alert Routing
              </h2>
              <p className="text-xs font-mono text-gray-400 mt-0.5">
                Configure Slack, PagerDuty, Teams, or custom SIEM/SOAR endpoints for automated security &amp; compliance breach alerts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 font-mono text-xs">
            <button
              type="button"
              onClick={handleExportSanitizedConfig}
              data-testid="webhook-tab-export-btn"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-200 border border-gray-700 transition-colors"
            >
              <Download size={13} />
              <span>Export Config (JSON)</span>
            </button>
            <button
              type="button"
              onClick={() => void handleTestBroadcast()}
              disabled={dispatching}
              data-testid="webhook-tab-test-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold transition-colors"
            >
              <Send size={13} />
              <span>{dispatching ? 'Broadcasting...' : 'Broadcast Test Alert'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Active Endpoints</span>
            <span className="text-xl font-bold text-emerald-300 tabular-nums">
              {stats.active} / {stats.totalEndpoints}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Total Dispatches</span>
            <span className="text-xl font-bold text-white tabular-nums">
              {webhookDispatchLog.length}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Delivered</span>
            <span className="text-xl font-bold text-cyan-300 tabular-nums">
              {stats.delivered}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Failed Deliveries</span>
            <span className="text-xl font-bold text-amber-300 tabular-nums">
              {stats.failed}
            </span>
          </div>
        </div>

        {notice && (
          <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
            <span>{notice}</span>
          </div>
        )}
      </div>

      {/* Main Split Grid: Endpoints + Add Form / Dispatch Log */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-6 space-y-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Configured Webhook Endpoints ({webhookEndpoints.length})
            </h3>
            <div className="space-y-2.5">
              {webhookEndpoints.map(ep => (
                <div
                  key={ep.id}
                  data-testid={`webhook-tab-endpoint-${ep.id}`}
                  className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-bold text-white">{ep.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {ep.provider}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-700">
                          {ep.severityTrigger === 'CRITICAL_ONLY' ? 'Critical Only' : 'Critical + Warn'}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
                          {ep.liveHttpDispatch ? 'Live HTTP' : 'Sandbox'}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-gray-400">
                        Role: {ep.officerRole} · Key ID: {ep.signingKeyId}
                      </p>
                      <p className="text-[11px] font-mono text-gray-500 truncate flex items-center gap-1">
                        <ExternalLink size={11} className="shrink-0" />
                        <span>{sanitizeExportWebhookUrl(ep.url)}</span>
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleWebhookEndpoint(ep.id)}
                        aria-pressed={ep.enabled}
                        className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-bold border transition-colors ${
                          ep.enabled
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-gray-900 text-gray-400 border-gray-700'
                        }`}
                      >
                        {ep.enabled ? 'ENABLED' : 'PAUSED'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeWebhookEndpoint(ep.id)}
                        aria-label={`Delete webhook ${ep.name}`}
                        className="p-1.5 rounded-md text-gray-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Add Endpoint Form */}
          <form
            onSubmit={handleAdd}
            className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-3.5 font-mono text-xs"
          >
            <h3 className="text-sm font-bold text-white flex items-center gap-2 font-sans">
              <Plus size={16} className="text-cyan-400" />
              <span>Register New Alert Webhook</span>
            </h3>

            {formError && (
              <div
                role="alert"
                className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-red-300 text-xs flex items-center gap-2"
              >
                <XCircle size={14} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="wh-tab-name" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Endpoint Name
                </label>
                <input
                  id="wh-tab-name"
                  type="text"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="e.g. BaFin Incident Gateway"
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="wh-tab-role" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Responsible Team / Officer
                </label>
                <input
                  id="wh-tab-role"
                  type="text"
                  value={officerRole}
                  onChange={e => setOfficerRole(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="wh-tab-provider" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Channel Provider
                </label>
                <select
                  id="wh-tab-provider"
                  value={provider}
                  onChange={e => setProvider(e.target.value as WebhookChannelProvider)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="SLACK">Slack Webhook</option>
                  <option value="PAGERDUTY">PagerDuty Events v2</option>
                  <option value="TEAMS">Microsoft Teams</option>
                  <option value="CUSTOM_SIEM">Custom SOAR / SIEM</option>
                </select>
              </div>
              <div>
                <label htmlFor="wh-tab-severity" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Alert Severity Filter
                </label>
                <select
                  id="wh-tab-severity"
                  value={severityTrigger}
                  onChange={e => setSeverityTrigger(e.target.value as WebhookSeverityTrigger)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="CRITICAL_ONLY">Critical Breaches Only</option>
                  <option value="CRITICAL_AND_WARNING">Critical + Warning Breaches</option>
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="wh-tab-url" className="text-[10px] text-gray-400 uppercase block mb-1">
                Destination URL (HTTPS recommended)
              </label>
              <input
                id="wh-tab-url"
                type="url"
                value={url}
                onChange={e => setUrl(e.target.value)}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <label className="flex items-start gap-2 text-[11px] text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={liveHttpDispatch}
                onChange={e => setLiveHttpDispatch(e.target.checked)}
                className="mt-0.5 rounded border-gray-700 bg-gray-950 text-cyan-500"
              />
              <span>
                Attempt live browser HTTP POST on alert trigger (leave unchecked for deterministic sandbox simulation without external network calls)
              </span>
            </label>

            <button
              type="submit"
              data-testid="webhook-tab-add-submit"
              className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors"
            >
              Save Webhook Endpoint
            </button>
          </form>
        </div>

        {/* Right: Delivery Audit Log */}
        <div className="xl:col-span-6 bg-gray-900 border border-gray-800 rounded-2xl p-5 flex flex-col space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
              Delivery Receipts &amp; Signature Log
            </h3>
            <div className="flex items-center gap-1.5 font-mono text-[11px]">
              {(['ALL', 'DELIVERED', 'FAILED'] as const).map(f => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setLogFilter(f)}
                  className={`px-2.5 py-1 rounded border transition-colors ${
                    logFilter === f
                      ? 'bg-indigo-600 text-white border-indigo-500 font-bold'
                      : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
              {webhookDispatchLog.length > 0 && (
                <button
                  type="button"
                  onClick={clearWebhookDispatchLog}
                  className="ml-2 text-gray-400 hover:text-red-300 underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div
            data-testid="webhook-tab-dispatch-log"
            className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1 font-mono text-xs"
          >
            {filteredLog.length === 0 ? (
              <div className="p-8 rounded-xl bg-gray-950 border border-gray-800 text-center space-y-2">
                <ShieldAlert size={24} className="mx-auto text-gray-500" />
                <p className="text-gray-300 font-semibold">No matching webhook deliveries yet.</p>
                <p className="text-[11px] text-gray-400">
                  Click &ldquo;Broadcast Test Alert&rdquo; or trigger a systemic risk threshold breach to inspect signed delivery receipts.
                </p>
              </div>
            ) : (
              filteredLog.map(rec => {
                const expanded = selectedRecordId === rec.id;
                return (
                  <div
                    key={rec.id}
                    className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`shrink-0 text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                            rec.status === 'DELIVERED'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                              : 'bg-red-500/15 text-red-300 border-red-500/35'
                          }`}
                        >
                          {rec.status} ({rec.httpStatus})
                        </span>
                        <span className="text-white font-bold truncate">{rec.endpointName}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 shrink-0 tabular-nums">
                        {rec.timestampUtc.slice(11, 19)} UTC
                      </span>
                    </div>
                    <p className="text-[11px] text-cyan-300">{rec.payloadSummary}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-400 pt-1 border-t border-gray-800/70">
                      <span>{rec.deliveryMode} · {rec.officerRole}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedRecordId(expanded ? null : rec.id)}
                        className="text-indigo-300 hover:text-indigo-200 underline"
                      >
                        {expanded ? 'Hide Signature' : 'Inspect Signature'}
                      </button>
                    </div>
                    {expanded && (
                      <div className="p-2 rounded bg-black border border-gray-800 text-[10px] text-emerald-300 break-all">
                        <div>Record ID: {rec.id}</div>
                        <div>Attestation: {rec.pqcSignatureTag}</div>
                        {rec.errorMessage && (
                          <div className="text-red-300 mt-1">Error: {rec.errorMessage}</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Interactive Test Payload Builder & HMAC-SHA256 Signature Verifier */}
      <div
        data-testid="webhook-hmac-verifier-panel"
        className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 font-mono text-xs"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-800 pb-3">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/35 text-indigo-400 shrink-0">
              <KeyRound size={18} />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white font-sans tracking-tight">
                Interactive Test Payload Builder &amp; HMAC-SHA256 Verifier
              </h3>
              <p className="text-xs text-gray-400 font-sans mt-0.5">
                Build a synthetic webhook alert, compute its <code className="text-cyan-300">X-GIEN-HMAC-SHA256</code> header, and verify tamper resistance before dispatching live events. Ephemeral test secret is never persisted.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRegenerateBuilderPayload}
              data-testid="webhook-builder-build-btn"
              className="px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-200 border border-gray-700 transition-colors"
            >
              Build JSON Payload
            </button>
            <button
              type="button"
              onClick={handleSignBuilderPayload}
              data-testid="webhook-hmac-sign-btn"
              className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors"
            >
              Sign HMAC-SHA256
            </button>
            <button
              type="button"
              onClick={handleVerifyBuilderSignature}
              data-testid="webhook-hmac-verify-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition-colors"
            >
              <ShieldCheck size={13} />
              <span>Verify Signature</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          {/* Left: Payload Config Controls */}
          <div className="xl:col-span-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="wh-build-endpoint" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Target Endpoint
                </label>
                <select
                  id="wh-build-endpoint"
                  value={builderEndpointId}
                  onChange={e => setBuilderEndpointId(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  {webhookEndpoints.map(ep => (
                    <option key={ep.id} value={ep.id}>
                      {ep.name} ({ep.provider})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="wh-build-event" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Event Type
                </label>
                <select
                  id="wh-build-event"
                  value={builderEventType}
                  onChange={e => setBuilderEventType(e.target.value as WebhookTestEventType)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="SYSTEMIC_RISK_THRESHOLD_BREACH">Systemic Risk Breach</option>
                  <option value="AGENT_DRIFT_CONTAINMENT">Agent Drift Containment</option>
                  <option value="COMPLIANCE_MATRIX_ALERT">Compliance Matrix Alert</option>
                  <option value="PQC_LEDGER_ANOMALY">PQC Ledger Anomaly</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label htmlFor="wh-build-sev" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Severity
                </label>
                <select
                  id="wh-build-sev"
                  value={builderSeverity}
                  onChange={e => setBuilderSeverity(e.target.value as 'CRITICAL' | 'WARNING')}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2 py-2 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="WARNING">WARNING</option>
                </select>
              </div>
              <div>
                <label htmlFor="wh-build-risk" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Risk ID
                </label>
                <input
                  id="wh-build-risk"
                  type="text"
                  value={builderRiskId}
                  onChange={e => setBuilderRiskId(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2 py-2 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label htmlFor="wh-build-measured" className="text-[10px] text-gray-400 uppercase block mb-1">
                  Value / Limit
                </label>
                <div className="flex items-center gap-1">
                  <input
                    id="wh-build-measured"
                    type="text"
                    value={builderMeasured}
                    onChange={e => setBuilderMeasured(e.target.value)}
                    aria-label="Measured value"
                    className="w-1/2 bg-gray-950 border border-gray-700 rounded-lg px-1.5 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    type="text"
                    value={builderThreshold}
                    onChange={e => setBuilderThreshold(e.target.value)}
                    aria-label="Threshold limit"
                    className="w-1/2 bg-gray-950 border border-gray-700 rounded-lg px-1.5 py-2 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label htmlFor="wh-build-summary" className="text-[10px] text-gray-400 uppercase block mb-1">
                Alert Summary Message
              </label>
              <input
                id="wh-build-summary"
                type="text"
                value={builderSummary}
                onChange={e => setBuilderSummary(e.target.value)}
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-2 text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label htmlFor="wh-hmac-secret" className="text-[10px] text-gray-400 uppercase block mb-1">
                Ephemeral Sandbox HMAC Test Secret (Not Stored)
              </label>
              <input
                id="wh-hmac-secret"
                data-testid="webhook-hmac-secret-input"
                type="text"
                value={hmacTestSecret}
                onChange={e => {
                  setHmacTestSecret(e.target.value);
                  setHmacResult(null);
                }}
                autoComplete="off"
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-2 text-amber-300 focus:outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label htmlFor="wh-hmac-header" className="text-[10px] text-gray-400 uppercase block mb-1">
                Signature Header to Verify (X-GIEN-HMAC-SHA256)
              </label>
              <input
                id="wh-hmac-header"
                data-testid="webhook-hmac-signature-input"
                type="text"
                value={signatureToVerify}
                onChange={e => setSignatureToVerify(e.target.value)}
                placeholder="Click Sign HMAC-SHA256 or paste sha256=..."
                className="w-full bg-gray-950 border border-gray-700 rounded-lg px-2.5 py-2 text-cyan-300 focus:outline-none focus:border-cyan-500"
              />
            </div>

            <button
              type="button"
              onClick={() => void handleDispatchCraftedPayload()}
              disabled={dispatching}
              data-testid="webhook-builder-dispatch-btn"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white font-bold transition-colors"
            >
              <Send size={13} />
              <span>Dispatch Verified Test Event</span>
            </button>
          </div>

          {/* Right: Canonical Editable JSON + Verification Status */}
          <div className="xl:col-span-7 flex flex-col space-y-3">
            <div className="flex items-center justify-between text-[10px] text-gray-400 uppercase">
              <span>Canonical JSON Body (Edit to Test Tamper Detection)</span>
              <span className="tabular-nums text-gray-300">Timestamp: {builderTimestamp}</span>
            </div>
            <textarea
              data-testid="webhook-builder-json-textarea"
              value={builderPayloadJson}
              onChange={e => {
                setBuilderPayloadJson(e.target.value);
                setHmacResult(null);
              }}
              rows={12}
              spellCheck={false}
              className="w-full flex-1 bg-black border border-gray-800 rounded-xl p-3 text-[11px] text-emerald-300 leading-relaxed focus:outline-none focus:border-indigo-500 resize-y"
            />

            {hmacResult && (
              <div
                data-testid="webhook-hmac-result"
                className={`p-3 rounded-xl border text-xs space-y-1 ${
                  hmacResult.valid
                    ? 'bg-emerald-950/40 border-emerald-500/45 text-emerald-200'
                    : 'bg-red-950/40 border-red-500/45 text-red-200'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {hmacResult.valid ? (
                    <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle size={15} className="text-red-400 shrink-0" />
                  )}
                  <span>
                    {hmacResult.valid ? 'SIGNATURE VALID (HMAC-SHA256 MATCH)' : 'SIGNATURE MISMATCH / INVALID'}
                  </span>
                </div>
                <p className="text-[11px] font-sans opacity-90">{hmacResult.reason}</p>
                {hmacResult.expectedHeader && (
                  <p className="text-[10px] break-all opacity-80">
                    Expected Header: {hmacResult.expectedHeader}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
