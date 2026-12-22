import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  KeyRound,
  RefreshCw,
  Server,
  ShieldCheck,
  X,
} from 'lucide-react';

interface ApiKeySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ServerKeyStatus {
  configured: boolean;
  verified: boolean;
  mode: 'STATUS_ONLY' | 'LIVE_VERIFICATION';
  status:
    | 'VERIFIED'
    | 'CONFIGURED_UNCHECKED'
    | 'NOT_CONFIGURED'
    | 'QUOTA_COOLDOWN'
    | 'VERIFICATION_FAILED';
  model: string;
  latencyMs: number;
  cooldownActive: boolean;
  cooldownRemainingSec: number;
  message: string;
  checkedAtUtc: string;
}

interface RateLimitEndpointStatus {
  endpoint: string;
  windowRemaining: number;
  maxRequestsPerWindow: number;
  dailyRemaining: number;
  dailyQuota: number;
}

interface RateLimitPolicyResponse {
  clientKey?: string;
  utcDay?: string;
  endpoints?: Record<string, RateLimitEndpointStatus> | RateLimitEndpointStatus[];
}

export const ApiKeySettingsModal: React.FC<ApiKeySettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [statusLoading, setStatusLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [keyStatus, setKeyStatus] = useState<ServerKeyStatus | null>(null);
  const [rateLimits, setRateLimits] = useState<RateLimitEndpointStatus[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const loadStatus = useCallback(async () => {
    setStatusLoading(true);
    setFetchError(null);
    try {
      const [keyRes, quotaRes] = await Promise.all([
        fetch('/api/verify-gemini-key', { method: 'GET' }),
        fetch('/api/rate-limit-status', { method: 'GET' }),
      ]);

      if (keyRes.ok) {
        const data = (await keyRes.json()) as ServerKeyStatus;
        setKeyStatus(data);
      } else if (keyRes.status === 429) {
        setFetchError('Rate limit reached for status checks. Please retry shortly.');
      } else {
        setFetchError(`Server verification endpoint returned HTTP ${keyRes.status}.`);
      }

      if (quotaRes.ok) {
        const quotaData = (await quotaRes.json()) as RateLimitPolicyResponse;
        const eps = quotaData.endpoints;
        if (Array.isArray(eps)) {
          setRateLimits(eps);
        } else if (eps && typeof eps === 'object') {
          setRateLimits(Object.values(eps));
        }
      }
    } catch {
      setFetchError(
        'Could not reach /api/verify-gemini-key. Confirm the backend server middleware is running.'
      );
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    void loadStatus();
  }, [isOpen, loadStatus]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleRunLiveVerification = async () => {
    setVerifying(true);
    setFetchError(null);
    try {
      const res = await fetch('/api/verify-gemini-key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ runLiveTest: true }),
      });

      if (res.status === 429) {
        setFetchError('Verification rate limit reached. Wait a moment before retrying.');
        return;
      }

      if (!res.ok) {
        setFetchError(`Live verification returned HTTP ${res.status}.`);
        return;
      }

      const data = (await res.json()) as ServerKeyStatus;
      setKeyStatus(data);

      const quotaRes = await fetch('/api/rate-limit-status', { method: 'GET' });
      if (quotaRes.ok) {
        const quotaData = (await quotaRes.json()) as RateLimitPolicyResponse;
        const eps = quotaData.endpoints;
        if (Array.isArray(eps)) {
          setRateLimits(eps);
        } else if (eps && typeof eps === 'object') {
          setRateLimits(Object.values(eps));
        }
      }
    } catch {
      setFetchError('Network error while contacting server-side verification route.');
    } finally {
      setVerifying(false);
    }
  };

  const statusTone = (() => {
    switch (keyStatus?.status) {
      case 'VERIFIED':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';
      case 'CONFIGURED_UNCHECKED':
        return 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40';
      case 'QUOTA_COOLDOWN':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/40';
      case 'VERIFICATION_FAILED':
      case 'NOT_CONFIGURED':
      default:
        return 'bg-red-500/15 text-red-300 border-red-500/40';
    }
  })();

  return (
    <div
      className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="api-key-settings-title"
      data-testid="api-key-settings-modal"
    >
      <div className="w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-4 bg-gray-900 border-b border-gray-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shrink-0">
              <KeyRound size={18} />
            </div>
            <div>
              <h2
                id="api-key-settings-title"
                className="text-base font-bold text-white tracking-tight"
              >
                Server-Side AI Key Verification &amp; Quota Settings
              </h2>
              <p className="text-xs font-mono text-gray-400">
                Verify server-managed GEMINI_API_KEY configuration without exposing credentials to the browser
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            data-testid="close-api-key-settings-btn"
            aria-label="Close AI Key Settings modal"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[76vh] overflow-y-auto">
          {/* Security boundary notice */}
          <div className="p-4 rounded-xl bg-indigo-950/35 border border-indigo-500/35 flex items-start gap-3">
            <ShieldCheck size={18} className="text-indigo-400 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs leading-relaxed text-gray-200">
              <div className="font-bold text-white">
                Keys stay strictly on the server
              </div>
              <p className="text-gray-300">
                For safety, this application never provides browser input fields for API keys and never stores secrets in <code className="font-mono text-indigo-300">localStorage</code> or client bundles. Configure or rotate <code className="font-mono text-cyan-300">GEMINI_API_KEY</code> in your server environment (Settings → Secrets or <code className="font-mono text-cyan-300">.env</code>), then run the verification check below.
              </p>
            </div>
          </div>

          {fetchError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-amber-950/35 border border-amber-500/40 text-amber-200 text-xs font-mono flex items-center gap-2"
            >
              <AlertTriangle size={15} className="shrink-0 text-amber-400" />
              <span>{fetchError}</span>
            </div>
          )}

          {/* Server Verification Status Card */}
          <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-3 font-mono text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-white font-bold">
                <Server size={15} className="text-cyan-400" />
                <span>Runtime Verification Status</span>
              </div>
              <span
                data-testid="api-key-status-badge"
                className={`px-2 py-0.5 rounded border text-[10px] font-bold ${statusTone}`}
              >
                {statusLoading ? 'CHECKING...' : keyStatus?.status || 'UNKNOWN'}
              </span>
            </div>

            {keyStatus ? (
              <div className="space-y-2.5">
                <p className="text-xs font-sans text-gray-300 leading-relaxed">
                  {keyStatus.message}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-gray-800 text-[11px]">
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-gray-400 block text-[10px]">Env Present</span>
                    <span className={keyStatus.configured ? 'text-emerald-300 font-bold' : 'text-red-300 font-bold'}>
                      {keyStatus.configured ? 'YES' : 'NO'}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-gray-400 block text-[10px]">Live Verified</span>
                    <span className={keyStatus.verified ? 'text-emerald-300 font-bold' : 'text-gray-300 font-bold'}>
                      {keyStatus.verified ? 'PASS' : 'PENDING'}
                    </span>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-gray-400 block text-[10px]">Model Target</span>
                    <span className="text-indigo-300 font-bold truncate block">{keyStatus.model}</span>
                  </div>
                  <div className="p-2 rounded-lg bg-gray-950 border border-gray-800">
                    <span className="text-gray-400 block text-[10px]">Check Latency</span>
                    <span className="text-cyan-300 font-bold tabular-nums">{keyStatus.latencyMs} ms</span>
                  </div>
                </div>
                <div className="text-[10px] text-gray-400">
                  Last checked: {keyStatus.checkedAtUtc} · Mode: {keyStatus.mode}
                  {keyStatus.cooldownActive ? ` · Cooldown: ${keyStatus.cooldownRemainingSec}s` : ''}
                </div>
              </div>
            ) : (
              <p className="text-gray-400 text-xs">
                {statusLoading ? 'Querying /api/verify-gemini-key...' : 'No verification status available yet.'}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-800">
              <button
                type="button"
                data-testid="verify-server-key-btn"
                disabled={verifying}
                onClick={() => void handleRunLiveVerification()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold transition-colors"
              >
                <CheckCircle2 size={14} />
                <span>{verifying ? 'Verifying on Server...' : 'Run Server Verification Test'}</span>
              </button>
              <button
                type="button"
                disabled={statusLoading}
                onClick={() => void loadStatus()}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-200 border border-gray-700 transition-colors"
              >
                <RefreshCw size={13} className={statusLoading ? 'animate-spin' : ''} />
                <span>Refresh Status</span>
              </button>
            </div>
          </div>

          {/* Live Server Quota Snapshot */}
          <div className="space-y-2 font-mono text-xs">
            <div className="flex items-center gap-1.5 text-gray-300 font-bold uppercase tracking-wider text-[11px]">
              <Activity size={13} className="text-emerald-400" />
              <span>Active Server Endpoint Quotas</span>
            </div>
            {rateLimits.length === 0 ? (
              <div className="p-3 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 text-[11px]">
                Rate-limit quota telemetry is unavailable while offline or on static builds.
              </div>
            ) : (
              <div className="rounded-xl border border-gray-800 overflow-hidden bg-gray-900">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-gray-950 text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="px-3 py-2">Endpoint</th>
                      <th className="px-3 py-2 text-right">Window Left</th>
                      <th className="px-3 py-2 text-right">Daily Left</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/70">
                    {rateLimits.map((ep) => (
                      <tr key={ep.endpoint} className="hover:bg-gray-800/40">
                        <td className="px-3 py-1.5 text-cyan-300">{ep.endpoint}</td>
                        <td className="px-3 py-1.5 text-right text-gray-200 tabular-nums">
                          {ep.windowRemaining} / {ep.maxRequestsPerWindow}
                        </td>
                        <td className="px-3 py-1.5 text-right text-emerald-300 tabular-nums">
                          {ep.dailyRemaining} / {ep.dailyQuota}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-gray-900 border-t border-gray-800 flex items-center justify-between text-xs font-mono">
          <span className="text-gray-400">
            Env variable: <span className="text-cyan-300">GEMINI_API_KEY</span> (server-only)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
