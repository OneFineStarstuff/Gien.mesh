import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Plus,
  Send,
  ShieldAlert,
  Trash2,
  Webhook,
  X,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  WebhookChannelProvider,
  WebhookSeverityTrigger,
} from '../../utils/webhookDispatcher.ts';

export const WebhookDispatchModal: React.FC = () => {
  const {
    webhookModalOpen,
    setWebhookModalOpen,
    webhookEndpoints,
    webhookDispatchLog,
    addWebhookEndpoint,
    toggleWebhookEndpoint,
    removeWebhookEndpoint,
    fireTestWebhook,
    clearWebhookDispatchLog,
  } = useGovernance();

  const [name, setName] = useState('');
  const [officerRole, setOfficerRole] = useState('Deputy CISO');
  const [provider, setProvider] = useState<WebhookChannelProvider>('SLACK');
  const [url, setUrl] = useState('https://hooks.slack.com/services/GIEN/SENTINEL/ALERT');
  const [severityTrigger, setSeverityTrigger] =
    useState<WebhookSeverityTrigger>('CRITICAL_ONLY');
  const [liveHttpDispatch, setLiveHttpDispatch] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [dispatching, setDispatching] = useState(false);

  useEffect(() => {
    if (!webhookModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWebhookModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [webhookModalOpen, setWebhookModalOpen]);

  if (!webhookModalOpen) return null;

  const handleAddEndpoint = (e: React.FormEvent) => {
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
      setFormError(res.error || 'Invalid webhook configuration.');
      return;
    }
    setFormError(null);
    setName('');
    setDispatchNotice('Security officer webhook endpoint registered.');
    window.setTimeout(() => setDispatchNotice(null), 4000);
  };

  const handleTestFire = async () => {
    setDispatching(true);
    try {
      const records = await fireTestWebhook();
      setDispatchNotice(
        records.length > 0
          ? `Dispatched ${records.length} signed alert payload(s) to enabled officer channels.`
          : 'No enabled endpoints matched the alert severity.'
      );
      window.setTimeout(() => setDispatchNotice(null), 4500);
    } finally {
      setDispatching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="webhook-dispatch-modal-title"
      data-testid="webhook-dispatch-modal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-5 font-sans"
      >
        {/* Modal Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
              <Webhook size={20} />
            </div>
            <div>
              <h2
                id="webhook-dispatch-modal-title"
                className="text-lg font-bold text-white tracking-tight"
              >
                Automated Security Officer Webhook Dispatch
              </h2>
              <p className="text-xs font-mono text-gray-400 mt-0.5">
                Auto-triggers signed ML-DSA-65 payloads when systemic risk indices cross critical thresholds
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="webhook-test-fire-btn"
              onClick={() => void handleTestFire()}
              disabled={dispatching}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-mono font-bold transition-colors disabled:opacity-50 whitespace-nowrap"
            >
              <Send size={13} />
              <span>{dispatching ? 'Dispatching...' : 'Send Test Alert'}</span>
            </button>
            <button
              type="button"
              data-testid="close-webhook-modal-btn"
              onClick={() => setWebhookModalOpen(false)}
              aria-label="Close webhook dispatch modal"
              className="p-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {dispatchNotice && (
          <div className="p-2.5 rounded-lg bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 text-xs font-mono flex items-center gap-2">
            <CheckCircle2 size={14} className="shrink-0 text-emerald-400" />
            <span>{dispatchNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Endpoints & Registration Form */}
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-white uppercase tracking-wider">
                Security Officer Channels ({webhookEndpoints.filter(e => e.enabled).length} Active)
              </span>
            </div>

            <div className="space-y-2.5">
              {webhookEndpoints.map(ep => (
                <div
                  key={ep.id}
                  data-testid={`webhook-endpoint-${ep.id}`}
                  className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs font-bold text-white">{ep.name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                          {ep.provider}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-700">
                          {ep.severityTrigger === 'CRITICAL_ONLY' ? 'Critical Only' : 'Critical + Warn'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-gray-400 mt-0.5">
                        Officer: {ep.officerRole}
                      </p>
                      <p className="text-[10px] font-mono text-gray-500 truncate mt-0.5">
                        {ep.url}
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
                        aria-label={`Remove webhook ${ep.name}`}
                        className="p-1 rounded-md text-gray-400 hover:text-red-300 hover:bg-red-500/10 transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Add Webhook Form */}
            <form
              onSubmit={handleAddEndpoint}
              className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-3 font-mono text-xs"
            >
              <div className="font-bold text-gray-200 flex items-center gap-1.5">
                <Plus size={14} className="text-cyan-400" />
                <span>Register Security Officer Endpoint</span>
              </div>

              {formError && (
                <div className="p-2 rounded bg-red-950/40 border border-red-500/40 text-red-300 text-[11px]">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="wh-name" className="text-[10px] text-gray-400 block mb-1">
                    Channel Name
                  </label>
                  <input
                    id="wh-name"
                    type="text"
                    value={name}
                    onChange={e => setName(e.target.value)}
                    placeholder="e.g. EU Supervisory SecOps"
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div>
                  <label htmlFor="wh-officer" className="text-[10px] text-gray-400 block mb-1">
                    Officer Role
                  </label>
                  <input
                    id="wh-officer"
                    type="text"
                    value={officerRole}
                    onChange={e => setOfficerRole(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="wh-provider" className="text-[10px] text-gray-400 block mb-1">
                    Provider
                  </label>
                  <select
                    id="wh-provider"
                    value={provider}
                    onChange={e => setProvider(e.target.value as WebhookChannelProvider)}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="SLACK">Slack Webhook</option>
                    <option value="PAGERDUTY">PagerDuty Events v2</option>
                    <option value="TEAMS">Microsoft Teams</option>
                    <option value="CUSTOM_SIEM">Custom SOAR / SIEM</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="wh-trigger" className="text-[10px] text-gray-400 block mb-1">
                    Threshold Filter
                  </label>
                  <select
                    id="wh-trigger"
                    value={severityTrigger}
                    onChange={e => setSeverityTrigger(e.target.value as WebhookSeverityTrigger)}
                    className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
                  >
                    <option value="CRITICAL_ONLY">Critical Breaches Only</option>
                    <option value="CRITICAL_AND_WARNING">Critical + Warning Breaches</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="wh-url" className="text-[10px] text-gray-400 block mb-1">
                  Endpoint HTTPS URL
                </label>
                <input
                  id="wh-url"
                  type="url"
                  value={url}
                  onChange={e => setUrl(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <label className="flex items-center gap-2 text-[11px] text-gray-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={liveHttpDispatch}
                  onChange={e => setLiveHttpDispatch(e.target.checked)}
                  className="rounded border-gray-700 bg-gray-900 text-cyan-500"
                />
                <span>Attempt live browser HTTP POST (leave unchecked for deterministic sandbox delivery)</span>
              </label>

              <button
                type="submit"
                data-testid="webhook-add-submit-btn"
                className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors"
              >
                Add Security Webhook
              </button>
            </form>
          </div>

          {/* Right: Delivery Receipts Audit Log */}
          <div className="lg:col-span-6 space-y-3 flex flex-col">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="font-bold text-white uppercase tracking-wider">
                Automated Dispatch Log ({webhookDispatchLog.length})
              </span>
              {webhookDispatchLog.length > 0 && (
                <button
                  type="button"
                  onClick={clearWebhookDispatchLog}
                  className="text-[11px] text-gray-400 hover:text-red-300 underline"
                >
                  Clear Log
                </button>
              )}
            </div>

            <div
              data-testid="webhook-dispatch-log-list"
              className="flex-1 max-h-[460px] overflow-y-auto space-y-2 pr-1 font-mono text-xs"
            >
              {webhookDispatchLog.length === 0 ? (
                <div className="p-6 rounded-xl bg-gray-950 border border-gray-800 text-center space-y-2">
                  <ShieldAlert size={20} className="mx-auto text-gray-500" />
                  <p className="text-gray-300 font-semibold">No webhook dispatches recorded yet.</p>
                  <p className="text-[11px] text-gray-400">
                    Systemic risk threshold breaches automatically dispatch alerts here, or click &ldquo;Send Test Alert&rdquo; above.
                  </p>
                </div>
              ) : (
                webhookDispatchLog.map(rec => (
                  <div
                    key={rec.id}
                    data-testid="webhook-dispatch-record"
                    className="p-3 rounded-xl bg-gray-950 border border-gray-800 space-y-1.5 tabular-nums"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`shrink-0 whitespace-nowrap text-[10px] px-1.5 py-0.5 rounded font-bold border ${
                            rec.status === 'DELIVERED'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                              : 'bg-red-500/15 text-red-300 border-red-500/35'
                          }`}
                        >
                          {rec.status} ({rec.httpStatus})
                        </span>
                        <span className="text-white font-bold truncate">{rec.endpointName}</span>
                      </div>
                      <span className="text-[10px] text-gray-400 shrink-0">
                        {rec.timestampUtc.slice(11, 19)} UTC
                      </span>
                    </div>
                    <div className="text-[11px] text-cyan-300">{rec.payloadSummary}</div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-400 pt-1 border-t border-gray-800/70">
                      <span>Officer: {rec.officerRole}</span>
                      <span className="text-indigo-300 truncate max-w-[230px]">
                        {rec.pqcSignatureTag}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};
