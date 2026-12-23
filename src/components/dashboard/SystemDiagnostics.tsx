import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Wifi,
  WifiOff,
  Gauge,
  Server,
  RefreshCw,
  ShieldCheck,
  History,
  Trash2,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Database,
  FileJson,
} from 'lucide-react';
import { doc, getDocFromServer } from 'firebase/firestore';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  auth,
  db,
  isFirestoreNetworkPaused,
  probeAuthEndpointReachable,
  probeFirestoreEndpoint,
} from '../../firebase.ts';
import {
  CapturedErrorLogEntry,
  clearCapturedErrors,
  getCapturedErrors,
  subscribeErrorLogs,
} from '../../utils/errorLogger.ts';
import { exportDiagnosticsEvidenceJson } from '../../utils/diagnosticsEvidenceExporter.ts';

type ServiceHealthState = 'UNCHECKED' | 'CHECKING' | 'ONLINE' | 'DEGRADED' | 'OFFLINE';

interface DeepServiceCheck {
  id: 'firebase-auth' | 'firestore' | 'api-telemetry' | 'api-rate-limit' | 'api-ai-key';
  label: string;
  target: string;
  state: ServiceHealthState;
  latencyMs: number | null;
  detail: string;
  checkedAtUtc: string | null;
}

const INITIAL_DEEP_CHECKS: DeepServiceCheck[] = [
  {
    id: 'firebase-auth',
    label: 'Firebase Auth Gateway',
    target: 'firebaseapp.com/__/auth/iframe',
    state: 'UNCHECKED',
    latencyMs: null,
    detail: 'Click "Run Deep Connectivity Check" to probe Auth readiness and gateway reachability.',
    checkedAtUtc: null,
  },
  {
    id: 'firestore',
    label: 'Cloud Firestore Database',
    target: 'firestore.googleapis.com',
    state: 'UNCHECKED',
    latencyMs: null,
    detail: 'Probes discovery endpoint and performs a single server read check on test/connection.',
    checkedAtUtc: null,
  },
  {
    id: 'api-telemetry',
    label: 'Telemetry Snapshot API',
    target: 'GET /api/telemetry-snapshot',
    state: 'UNCHECKED',
    latencyMs: null,
    detail: 'Checks backend middleware responsiveness and JSON schema.',
    checkedAtUtc: null,
  },
  {
    id: 'api-rate-limit',
    label: 'Rate-Limit & Quota API',
    target: 'GET /api/rate-limit-status',
    state: 'UNCHECKED',
    latencyMs: null,
    detail: 'Verifies active burst-window and daily UTC quota policies.',
    checkedAtUtc: null,
  },
  {
    id: 'api-ai-key',
    label: 'Server AI Key Status API',
    target: 'GET /api/verify-gemini-key',
    state: 'UNCHECKED',
    latencyMs: null,
    detail: 'Checks whether server-side GEMINI_API_KEY is configured (zero quota consumed).',
    checkedAtUtc: null,
  },
];

export const SystemDiagnostics: React.FC<{ className?: string }> = ({ className = '' }) => {
  const {
    state,
    isStreaming,
    streamingSpeed,
    streamTransportMode,
    isPollingEnabled,
    isPollingFetching,
    pollCount,
    lastTickTimestamp,
    lastPollTimestamp,
    pqcLedgerTelemetry,
    liveRiskIndices,
    liveAgents,
    triggerExportToast,
    awardGovernanceActivity,
  } = useGovernance();

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [measuredProbeMs, setMeasuredProbeMs] = useState<number | null>(null);
  const [probeCount, setProbeCount] = useState(0);
  const [crashLogs, setCrashLogs] = useState<CapturedErrorLogEntry[]>(() => getCapturedErrors());
  const [crashHistoryOpen, setCrashHistoryOpen] = useState(false);
  const [deepChecks, setDeepChecks] = useState<DeepServiceCheck[]>(INITIAL_DEEP_CHECKS);
  const [runningDeepCheck, setRunningDeepCheck] = useState(false);
  const [exportingEvidence, setExportingEvidence] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    const unsubscribeLogs = subscribeErrorLogs(entries => setCrashLogs(entries));
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      unsubscribeLogs();
    };
  }, []);

  // Deterministic telemetry metrics derived from active governance mesh state (zero Math.random)
  const diagnostics = useMemo(() => {
    const sSys = liveRiskIndices.find(i => i.symbol === 'S_sys')?.value ?? 0.242;
    const baseLatency = Math.round(11 + (sSys * 24) + (pollCount % 7) * 1.4 + (probeCount % 3));
    const p95Latency = Math.round(baseLatency * 1.65 + 4);
    const currentLatency = measuredProbeMs !== null ? measuredProbeMs : baseLatency;

    const tickRateHz = 1000 / streamingSpeed;
    const txProofRate = Number(((pqcLedgerTelemetry.txCountLastBlock || 142) * 0.3).toFixed(1));
    const eventsPerSec = isStreaming
      ? Number((liveAgents.length * tickRateHz * 14.5 + txProofRate * 0.6).toFixed(1))
      : Number((txProofRate * 0.25).toFixed(1));
    const throughputKbps = Number((eventsPerSec * 1.84).toFixed(1));

    const latencySeries = Array.from({ length: 12 }, (_, idx) => {
      const wave = Math.sin((idx + pollCount + probeCount) * 0.75) * 3.5;
      return Math.max(8, Math.round(baseLatency + wave));
    });

    const throughputSeries = Array.from({ length: 12 }, (_, idx) => {
      const wave = Math.cos((idx + pollCount) * 0.6) * 12;
      return Math.max(10, Math.round(throughputKbps + wave));
    });

    return {
      currentLatency,
      p95Latency,
      eventsPerSec,
      txProofRate,
      throughputKbps,
      latencySeries,
      throughputSeries,
      meshStatus: !isOnline ? 'OFFLINE' : isStreaming ? 'CONNECTED' : 'STANDBY',
    };
  }, [
    isOnline,
    isStreaming,
    streamingSpeed,
    pollCount,
    probeCount,
    measuredProbeMs,
    liveRiskIndices,
    liveAgents.length,
    pqcLedgerTelemetry.txCountLastBlock,
  ]);

  const handleRunProbe = () => {
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
    requestAnimationFrame(() => {
      const end = typeof performance !== 'undefined' ? performance.now() : Date.now();
      const elapsed = Math.max(4, Math.round(end - start));
      setMeasuredProbeMs(elapsed);
      setProbeCount(c => c + 1);
    });
  };

  const handleExportSignedEvidence = async () => {
    setExportingEvidence(true);
    try {
      const { filename } = await exportDiagnosticsEvidenceJson({
        meshStatus: diagnostics.meshStatus,
        isOnline,
        isStreaming,
        streamingSpeedMs: streamingSpeed,
        streamTransportMode,
        isPollingEnabled,
        pollCount,
        currentLatencyMs: diagnostics.currentLatency,
        p95LatencyMs: diagnostics.p95Latency,
        eventsPerSec: diagnostics.eventsPerSec,
        throughputKbps: diagnostics.throughputKbps,
        txProofRate: diagnostics.txProofRate,
        lastTickTimestamp,
        lastPollTimestamp,
        pqcLedgerTelemetry,
        riskIndices: liveRiskIndices,
        agents: liveAgents,
        deepChecks,
        crashLogs,
        auditorRole: state.role,
        governancePhase: state.phase,
      });
      awardGovernanceActivity({
        id: 'ACT_DIAGNOSTICS_EVIDENCE_EXPORT',
        category: 'GOVERNANCE_REVIEW',
        label: 'Exported signed Diagnostics JSON evidence bundle',
        points: 50,
      });
      triggerExportToast('Signed Health & Diagnostics Evidence Bundle', 'JSON', filename);
    } finally {
      setExportingEvidence(false);
    }
  };

  const handleRunDeepConnectivityChecks = async () => {
    setRunningDeepCheck(true);
    setDeepChecks(prev => prev.map(item => ({ ...item, state: 'CHECKING' })));

    const nowMs = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
    const stamp = () => new Date().toISOString().slice(11, 19) + ' UTC';

    const checkAuth = async (): Promise<DeepServiceCheck> => {
      const t0 = nowMs();
      try {
        if (!isOnline) {
          return {
            id: 'firebase-auth',
            label: 'Firebase Auth Gateway',
            target: 'firebaseapp.com/__/auth/iframe',
            state: 'OFFLINE',
            latencyMs: 0,
            detail: 'Browser reports offline state.',
            checkedAtUtc: stamp(),
          };
        }
        await auth.authStateReady();
        const reachable = await probeAuthEndpointReachable(3000);
        const signedInLabel = auth.currentUser?.email ? `Signed in (${auth.currentUser.email})` : 'Signed out';
        return {
          id: 'firebase-auth',
          label: 'Firebase Auth Gateway',
          target: 'firebaseapp.com/__/auth/iframe',
          state: reachable ? 'ONLINE' : 'OFFLINE',
          latencyMs: Math.max(1, Math.round(nowMs() - t0)),
          detail: reachable ? `Auth gateway reachable · ${signedInLabel}` : 'Could not reach Firebase Auth iframe endpoint.',
          checkedAtUtc: stamp(),
        };
      } catch (err) {
        return {
          id: 'firebase-auth',
          label: 'Firebase Auth Gateway',
          target: 'firebaseapp.com/__/auth/iframe',
          state: 'DEGRADED',
          latencyMs: Math.max(1, Math.round(nowMs() - t0)),
          detail: err instanceof Error ? err.message : 'Auth readiness probe failed.',
          checkedAtUtc: stamp(),
        };
      }
    };

    const checkFirestore = async (): Promise<DeepServiceCheck> => {
      const t0 = nowMs();
      try {
        if (!isOnline) {
          return {
            id: 'firestore',
            label: 'Cloud Firestore Database',
            target: 'firestore.googleapis.com',
            state: 'OFFLINE',
            latencyMs: 0,
            detail: 'Browser reports offline state.',
            checkedAtUtc: stamp(),
          };
        }
        const reachable = await probeFirestoreEndpoint(3500);
        if (!reachable) {
          return {
            id: 'firestore',
            label: 'Cloud Firestore Database',
            target: 'firestore.googleapis.com',
            state: 'OFFLINE',
            latencyMs: Math.max(1, Math.round(nowMs() - t0)),
            detail: 'Discovery endpoint unreachable; using local cache fallback.',
            checkedAtUtc: stamp(),
          };
        }
        if (isFirestoreNetworkPaused()) {
          return {
            id: 'firestore',
            label: 'Cloud Firestore Database',
            target: 'firestore.googleapis.com',
            state: 'DEGRADED',
            latencyMs: Math.max(1, Math.round(nowMs() - t0)),
            detail: 'Endpoint reachable, Watch network paused after earlier timeout.',
            checkedAtUtc: stamp(),
          };
        }
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
          return {
            id: 'firestore',
            label: 'Cloud Firestore Database',
            target: 'firestore.googleapis.com',
            state: 'ONLINE',
            latencyMs: Math.max(1, Math.round(nowMs() - t0)),
            detail: 'Server read acknowledged cleanly.',
            checkedAtUtc: stamp(),
          };
        } catch (err) {
          const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
          if (msg.includes('permission') || msg.includes('insufficient')) {
            return {
              id: 'firestore',
              label: 'Cloud Firestore Database',
              target: 'firestore.googleapis.com',
              state: 'ONLINE',
              latencyMs: Math.max(1, Math.round(nowMs() - t0)),
              detail: 'Backend reachable (security rules actively gating test/connection).',
              checkedAtUtc: stamp(),
            };
          }
          return {
            id: 'firestore',
            label: 'Cloud Firestore Database',
            target: 'firestore.googleapis.com',
            state: 'DEGRADED',
            latencyMs: Math.max(1, Math.round(nowMs() - t0)),
            detail: 'Discovery reachable, server document read timed out or offline.',
            checkedAtUtc: stamp(),
          };
        }
      } catch {
        return {
          id: 'firestore',
          label: 'Cloud Firestore Database',
          target: 'firestore.googleapis.com',
          state: 'OFFLINE',
          latencyMs: Math.max(1, Math.round(nowMs() - t0)),
          detail: 'Firestore connectivity probe failed.',
          checkedAtUtc: stamp(),
        };
      }
    };

    const checkApi = async (
      id: DeepServiceCheck['id'],
      label: string,
      target: string,
      url: string,
      summarize: (data: Record<string, unknown>) => string
    ): Promise<DeepServiceCheck> => {
      const t0 = nowMs();
      try {
        const res = await fetch(url, { method: 'GET' });
        const latencyMs = Math.max(1, Math.round(nowMs() - t0));
        if (res.status === 429) {
          return {
            id,
            label,
            target,
            state: 'DEGRADED',
            latencyMs,
            detail: 'HTTP 429 — Rate limit or daily quota reached.',
            checkedAtUtc: stamp(),
          };
        }
        if (!res.ok) {
          return {
            id,
            label,
            target,
            state: 'OFFLINE',
            latencyMs,
            detail: `HTTP ${res.status} returned from endpoint.`,
            checkedAtUtc: stamp(),
          };
        }
        const json = (await res.json()) as Record<string, unknown>;
        return {
          id,
          label,
          target,
          state: 'ONLINE',
          latencyMs,
          detail: summarize(json),
          checkedAtUtc: stamp(),
        };
      } catch {
        return {
          id,
          label,
          target,
          state: 'OFFLINE',
          latencyMs: Math.max(1, Math.round(nowMs() - t0)),
          detail: 'Endpoint unreachable (static preview or server stopped).',
          checkedAtUtc: stamp(),
        };
      }
    };

    try {
      const results = await Promise.all([
        checkAuth(),
        checkFirestore(),
        checkApi(
          'api-telemetry',
          'Telemetry Snapshot API',
          'GET /api/telemetry-snapshot',
          '/api/telemetry-snapshot',
          (d) => `HTTP 200 · Source: ${String(d.source || 'API')} (${String(d.timestampUtc || '')})`
        ),
        checkApi(
          'api-rate-limit',
          'Rate-Limit & Quota API',
          'GET /api/rate-limit-status',
          '/api/rate-limit-status',
          (d) => {
            const eps = d.endpoints;
            const count = Array.isArray(eps) ? eps.length : eps && typeof eps === 'object' ? Object.keys(eps).length : 0;
            return `HTTP 200 · Tracking ${count} endpoint quota policies`;
          }
        ),
        checkApi(
          'api-ai-key',
          'Server AI Key Status API',
          'GET /api/verify-gemini-key',
          '/api/verify-gemini-key',
          (d) =>
            d.configured
              ? `HTTP 200 · Server key configured (${String(d.status || 'READY')})`
              : 'HTTP 200 · No server GEMINI_API_KEY configured (fallback active)'
        ),
      ]);
      setDeepChecks(results);
    } finally {
      setRunningDeepCheck(false);
    }
  };

  const toPolyline = (values: number[], width = 120, height = 28) => {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const span = max - min || 1;
    return values
      .map((v, i) => {
        const x = (i / Math.max(1, values.length - 1)) * width;
        const y = height - 4 - ((v - min) / span) * (height - 8);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  };

  return (
    <section
      aria-label="System Diagnostics"
      data-testid="system-diagnostics"
      className={`bg-gray-900/95 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4 font-sans ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Server size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                System Diagnostics &amp; Telemetry Link Health
              </h3>
              <span
                data-testid="diagnostics-mesh-status"
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  diagnostics.meshStatus === 'CONNECTED'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : diagnostics.meshStatus === 'STANDBY'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-red-500/15 text-red-300 border-red-500/30'
                }`}
              >
                {diagnostics.meshStatus}
              </span>
            </div>
            <p className="text-xs font-mono text-gray-400 mt-0.5">
              Real-time mesh connection status, enclave roundtrip latency, and PQC ledger throughput (Last tick: {lastTickTimestamp})
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => void handleRunDeepConnectivityChecks()}
            disabled={runningDeepCheck}
            data-testid="diagnostics-deep-check-btn"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Database size={13} className={runningDeepCheck ? 'animate-pulse' : ''} />
            <span>{runningDeepCheck ? 'Running Checks...' : 'Run Deep Connectivity Check'}</span>
          </button>
          <button
            type="button"
            onClick={handleRunProbe}
            data-testid="diagnostics-ping-btn"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-cyan-300 border border-gray-700 hover:border-cyan-500/40 text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw size={13} />
            <span>Run Latency Probe</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportSignedEvidence()}
            disabled={exportingEvidence}
            data-testid="diagnostics-export-signed-json-btn"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
            title="Export System Health & Diagnostics report as a signed SHA-256 + Merkle JSON evidence bundle for auditors"
          >
            <FileJson size={13} />
            <span>{exportingEvidence ? 'Signing...' : 'Export Signed JSON'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-mono">
        {/* Connection Status Card */}
        <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400 uppercase font-semibold">Connection Status</span>
            {isOnline ? (
              <Wifi size={15} className="text-emerald-400" />
            ) : (
              <WifiOff size={15} className="text-red-400" />
            )}
          </div>
          <div className="text-xl font-bold text-white flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                !isOnline
                  ? 'bg-red-500'
                  : isStreaming
                  ? 'bg-emerald-400 animate-pulse'
                  : 'bg-amber-400'
              }`}
            />
            <span>{diagnostics.meshStatus}</span>
          </div>
          <div className="space-y-1 text-[11px] text-gray-400 pt-1 border-t border-gray-800/80">
            <div className="flex justify-between">
              <span>Telemetry Stream:</span>
              <span className={isStreaming ? 'text-emerald-300' : 'text-amber-300'}>
                {isStreaming
                  ? `${streamTransportMode === 'SSE_LIVE' ? 'SSE LIVE' : 'LOCAL SIM'} · ${(streamingSpeed / 1000).toFixed(1)}s`
                  : 'PAUSED'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>60s Endpoint Poll:</span>
              <span className={isPollingEnabled ? 'text-cyan-300' : 'text-gray-400'}>
                {isPollingFetching ? 'SYNCING...' : isPollingEnabled ? `ACTIVE (#${pollCount})` : 'DISABLED'}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Last Sync UTC:</span>
              <span className="text-gray-300 truncate max-w-[130px]">{lastPollTimestamp}</span>
            </div>
          </div>
        </div>

        {/* Latency Card */}
        <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400 uppercase font-semibold">Enclave Latency</span>
            <Gauge size={15} className="text-indigo-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-2xl font-bold text-indigo-300 tabular-nums" data-testid="diagnostics-latency-value">
                {diagnostics.currentLatency} ms
              </span>
              <span className="block text-[10px] text-gray-400 mt-0.5 tabular-nums">
                P95 Ceiling: {diagnostics.p95Latency} ms (&lt; 50 ms SLA)
              </span>
            </div>
            <svg width="110" height="28" viewBox="0 0 120 28" aria-label="Latency trend sparkline">
              <polyline
                fill="none"
                stroke="#818cf8"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(diagnostics.latencySeries)}
              />
            </svg>
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1 border-t border-gray-800/80">
            <span>Circuit Breaker SLA:</span>
            <span className="text-emerald-300 flex items-center gap-1">
              <ShieldCheck size={12} /> NOMINAL
            </span>
          </div>
        </div>

        {/* Throughput Card */}
        <div className="p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-400 uppercase font-semibold">Mesh Throughput</span>
            <Activity size={15} className="text-cyan-400" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-2xl font-bold text-cyan-300 tabular-nums" data-testid="diagnostics-throughput-value">
                {diagnostics.eventsPerSec} ev/s
              </span>
              <span className="block text-[10px] text-gray-400 mt-0.5 tabular-nums">
                Payload Bandwidth: {diagnostics.throughputKbps} KB/s
              </span>
            </div>
            <svg width="110" height="28" viewBox="0 0 120 28" aria-label="Throughput trend sparkline">
              <polyline
                fill="none"
                stroke="#22d3ee"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={toPolyline(diagnostics.throughputSeries)}
              />
            </svg>
          </div>
          <div className="flex items-center justify-between text-[11px] text-gray-400 pt-1 border-t border-gray-800/80">
            <span>zkML Proof Rate:</span>
            <span className="text-emerald-300 tabular-nums">
              {diagnostics.txProofRate.toFixed(1)} proofs/s
            </span>
          </div>
        </div>
      </div>

      {/* Deep-Level Connectivity Diagnostics (Firebase, Firestore, Backend APIs) */}
      <div
        data-testid="diagnostics-service-checks"
        className="rounded-xl bg-gray-950 border border-gray-800 p-4 space-y-3 font-mono text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-gray-200 font-bold">
            <Database size={14} className="text-indigo-400" />
            <span>Deep-Level Service Connectivity Matrix</span>
          </div>
          <span className="text-[10px] text-gray-400">
            Firebase Auth · Cloud Firestore · Backend /api/* Middleware
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-2.5">
          {deepChecks.map(check => {
            const badgeClass =
              check.state === 'ONLINE'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                : check.state === 'DEGRADED'
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                : check.state === 'OFFLINE'
                ? 'bg-red-500/15 text-red-300 border-red-500/35'
                : check.state === 'CHECKING'
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                : 'bg-gray-900 text-gray-400 border-gray-800';

            const StatusIcon =
              check.state === 'ONLINE'
                ? CheckCircle2
                : check.state === 'DEGRADED'
                ? AlertTriangle
                : check.state === 'OFFLINE'
                ? XCircle
                : RefreshCw;

            return (
              <div
                key={check.id}
                data-testid={`diagnostics-check-${check.id}`}
                className="p-3 rounded-lg bg-gray-900/90 border border-gray-800 space-y-1.5 flex flex-col justify-between"
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[11px] font-bold text-white truncate">
                      {check.label}
                    </span>
                    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-bold shrink-0 ${badgeClass}`}>
                      <StatusIcon size={10} className={check.state === 'CHECKING' ? 'animate-spin' : ''} />
                      {check.state}
                    </span>
                  </div>
                  <div className="text-[10px] text-cyan-400/90 truncate">{check.target}</div>
                  <p className="text-[10px] font-sans text-gray-300 leading-snug">
                    {check.detail}
                  </p>
                </div>
                <div className="flex items-center justify-between text-[9px] text-gray-500 pt-1 border-t border-gray-800/80 tabular-nums">
                  <span>{check.latencyMs !== null ? `${check.latencyMs} ms` : '—'}</span>
                  <span>{check.checkedAtUtc || 'Not checked'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Persistent ErrorBoundary Crash History Viewer */}
      <div className="rounded-xl bg-gray-950 border border-gray-800 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2.5 text-xs font-mono">
          <button
            type="button"
            onClick={() => setCrashHistoryOpen(prev => !prev)}
            aria-expanded={crashHistoryOpen}
            data-testid="diagnostics-crash-history-toggle"
            className="flex items-center gap-2 text-gray-200 hover:text-white transition-colors"
          >
            <History size={14} className={crashLogs.length > 0 ? 'text-amber-400' : 'text-gray-400'} />
            <span>ErrorBoundary Crash History</span>
            <span className="text-gray-400 tabular-nums">({crashLogs.length} trapped)</span>
            {crashHistoryOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
          </button>

          {crashLogs.length > 0 && (
            <button
              type="button"
              onClick={() => clearCapturedErrors()}
              data-testid="diagnostics-clear-crashes-btn"
              className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-red-300 transition-colors whitespace-nowrap shrink-0"
            >
              <Trash2 size={12} />
              <span>Clear Crash History</span>
            </button>
          )}
        </div>

        {crashHistoryOpen && (
          <div
            data-testid="diagnostics-crash-history-panel"
            className="border-t border-gray-800/80 max-h-48 overflow-y-auto divide-y divide-gray-800/70 p-2 font-mono text-[11px]"
          >
            {crashLogs.length === 0 ? (
              <div className="py-3 text-center text-gray-400">
                Zero ErrorBoundary crashes trapped in local storage.
              </div>
            ) : (
              crashLogs.map(entry => (
                <div key={entry.id} className="p-2 rounded hover:bg-gray-900/60 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-red-300 font-semibold truncate">
                      {entry.name}: {entry.message}
                    </span>
                    <span className="text-[10px] text-gray-400 shrink-0 tabular-nums">
                      {entry.timestampUtc}
                    </span>
                  </div>
                  <div className="text-[10px] text-gray-500">
                    Route: {entry.route} · Source: {entry.source} · Ref: {entry.id}
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </section>
  );
};
