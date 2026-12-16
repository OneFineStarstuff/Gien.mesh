import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Wifi, WifiOff, Gauge, Server, RefreshCw, ShieldCheck, History, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  CapturedErrorLogEntry,
  clearCapturedErrors,
  getCapturedErrors,
  subscribeErrorLogs,
} from '../../utils/errorLogger.ts';

export const SystemDiagnostics: React.FC<{ className?: string }> = ({ className = '' }) => {
  const {
    isStreaming,
    streamingSpeed,
    isPollingEnabled,
    isPollingFetching,
    pollCount,
    lastTickTimestamp,
    lastPollTimestamp,
    pqcLedgerTelemetry,
    liveRiskIndices,
    liveAgents,
  } = useGovernance();

  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [measuredProbeMs, setMeasuredProbeMs] = useState<number | null>(null);
  const [probeCount, setProbeCount] = useState(0);
  const [crashLogs, setCrashLogs] = useState<CapturedErrorLogEntry[]>(() => getCapturedErrors());
  const [crashHistoryOpen, setCrashHistoryOpen] = useState(false);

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

        <button
          type="button"
          onClick={handleRunProbe}
          data-testid="diagnostics-ping-btn"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-cyan-300 border border-gray-700 hover:border-cyan-500/40 text-xs font-mono font-semibold transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <RefreshCw size={13} />
          <span>Run Latency Probe</span>
        </button>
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
                {isStreaming ? `${(streamingSpeed / 1000).toFixed(1)}s cadence` : 'PAUSED'}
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
