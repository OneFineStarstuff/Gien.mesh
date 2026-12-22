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
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  WebhookChannelProvider,
  WebhookSeverityTrigger,
} from '../../utils/webhookDispatcher.ts';
import { sanitizeExportWebhookUrl } from '../../utils/appConfigExport.ts';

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
    </div>
  );
};
