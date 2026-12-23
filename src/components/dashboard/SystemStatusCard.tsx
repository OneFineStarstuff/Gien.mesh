import React, { useCallback, useEffect, useState } from 'react';
import { Activity, RefreshCw, ShieldCheck, AlertTriangle, HeartPulse } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  computeSystemHealthScore,
  fetchSystemStatusSnapshot,
  SystemStatusSnapshot,
} from '../../utils/systemHealthScore.ts';

export const SystemStatusCard: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { liveRiskIndices, pqcLedgerTelemetry, isStreaming, streamingSpeed, streamTransportMode } =
    useGovernance();

  const fallbackMetrics = {
    sSys: liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242,
    pDoom: liveRiskIndices.find(i => i.id === 'p_doom')?.value ?? 0.000042,
    deltaDrift: liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0.018,
    pqcIntegrityPct: pqcLedgerTelemetry.integrityPct,
  };

  const [snapshot, setSnapshot] = useState<SystemStatusSnapshot>(() => ({
    health: computeSystemHealthScore(fallbackMetrics),
    timestampUtc: new Date().toISOString().slice(11, 19) + ' UTC',
    endpointSource: 'SIMULATED_FALLBACK',
  }));
  const [loading, setLoading] = useState<boolean>(false);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    try {
      const next = await fetchSystemStatusSnapshot({
        sSys: liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242,
        pDoom: liveRiskIndices.find(i => i.id === 'p_doom')?.value ?? 0.000042,
        deltaDrift: liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0.018,
        pqcIntegrityPct: pqcLedgerTelemetry.integrityPct,
      });
      setSnapshot(next);
    } finally {
      setLoading(false);
    }
  }, [liveRiskIndices, pqcLedgerTelemetry.integrityPct]);

  // Initial GET /api/telemetry-snapshot fetch on mount
  useEffect(() => {
    void loadSnapshot();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Periodic sync tied to active streaming state
  useEffect(() => {
    if (!isStreaming) return;
    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void loadSnapshot();
    }, Math.max(10000, streamingSpeed * 3));
    return () => window.clearInterval(intervalId);
  }, [isStreaming, streamingSpeed, loadSnapshot]);

  const { health, timestampUtc, endpointSource } = snapshot;

  const statusTone =
    health.status === 'NOMINAL'
      ? {
          text: 'text-emerald-400',
          bar: 'bg-emerald-500',
          badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
        }
      : health.status === 'ELEVATED'
      ? {
          text: 'text-amber-400',
          bar: 'bg-amber-500',
          badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
        }
      : {
          text: 'text-red-400',
          bar: 'bg-red-500',
          badge: 'bg-red-500/15 text-red-300 border-red-500/35',
        };

  return (
    <section
      aria-label="System Status Health Score"
      data-testid="system-status-card"
      data-dashboard-card="system-status"
      className={`bg-gray-900/95 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4 font-sans ${className}`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
            <HeartPulse size={18} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                System Status &amp; Health Score
              </h3>
              <span
                data-testid="system-status-badge"
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${statusTone.badge}`}
              >
                {health.status}
              </span>
              <span
                data-testid="system-status-stream-badge"
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  streamTransportMode === 'SSE_LIVE'
                    ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                    : streamTransportMode === 'LOCAL_SIMULATION'
                    ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                    : 'bg-gray-800 text-gray-300 border-gray-700'
                }`}
              >
                {streamTransportMode === 'SSE_LIVE'
                  ? 'SSE STREAM LIVE'
                  : streamTransportMode === 'LOCAL_SIMULATION'
                  ? 'LOCAL SIM STREAM'
                  : 'STREAM PAUSED'}
              </span>
            </div>
            <p className="text-xs font-mono text-gray-400 mt-0.5">
              Source: /api/telemetry-snapshot · {endpointSource === 'API_ENDPOINT' ? 'API Snapshot' : 'Local Fallback'} · {timestampUtc}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadSnapshot()}
          disabled={loading}
          data-testid="system-status-refresh-btn"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-emerald-300 border border-gray-700 hover:border-emerald-500/40 text-xs font-mono font-semibold transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>{loading ? 'Refreshing...' : 'Refresh Status'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
        {/* Composite Health Score Readout */}
        <div className="lg:col-span-4 p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
          <div className="flex items-center justify-between text-xs font-mono text-gray-400">
            <span>HEALTH SCORE</span>
            {health.status === 'NOMINAL' ? (
              <ShieldCheck size={15} className="text-emerald-400" />
            ) : (
              <AlertTriangle size={15} className={statusTone.text} />
            )}
          </div>
          <div className="flex items-baseline gap-2">
            <span
              data-testid="system-health-score-value"
              className={`text-3xl font-extrabold font-mono tabular-nums ${statusTone.text}`}
            >
              {health.scorePct.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-gray-400">/ 100%</span>
          </div>
          <div className="w-full h-2 rounded-full bg-gray-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${statusTone.bar}`}
              style={{ width: `${Math.min(100, Math.max(0, health.scorePct))}%` }}
            />
          </div>
          <p className="text-[11px] font-mono text-gray-400">
            Weighted ceiling index across S_sys, p(doom), Δ_drift, and PQC WORM integrity.
          </p>
        </div>

        {/* Component Snapshot Metrics */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono">
          <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span>S_sys (Systemic)</span>
              <Activity size={13} className="text-indigo-400" />
            </div>
            <div
              data-testid="system-status-ssys"
              className="text-xl font-bold text-white tabular-nums"
            >
              {health.sSys.toFixed(3)}
            </div>
            <div className="text-[10px] text-gray-400 tabular-nums">
              Ceiling &lt; 0.350 · Penalty -{health.sSysPenalty.toFixed(1)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span>p(doom) Tail</span>
              <Activity size={13} className="text-cyan-400" />
            </div>
            <div
              data-testid="system-status-pdoom"
              className="text-xl font-bold text-white tabular-nums"
            >
              {health.pDoom.toFixed(6)}
            </div>
            <div className="text-[10px] text-gray-400 tabular-nums">
              Ceiling &lt; 0.0010 · Penalty -{health.pDoomPenalty.toFixed(1)}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-gray-400">
              <span>Δ_drift · PQC</span>
              <ShieldCheck size={13} className="text-emerald-400" />
            </div>
            <div
              data-testid="system-status-drift"
              className="text-xl font-bold text-white tabular-nums"
            >
              {health.deltaDrift.toFixed(3)}
            </div>
            <div className="text-[10px] text-gray-400 tabular-nums">
              WORM Integrity {health.pqcIntegrityPct.toFixed(1)}%
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
