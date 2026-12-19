import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  buildBreachSignature,
  evaluateRiskThresholdBreaches,
  formatRiskMetricValue,
} from '../../utils/riskThresholdMonitor.ts';
import { AlertOctagon, AlertTriangle, ArrowUpRight, ShieldCheck, X } from 'lucide-react';

export const GlobalThresholdAlertBanner: React.FC = () => {
  const { liveRiskIndices, setAlertHistoryDrawerOpen, setBreachPipelineOpen } = useGovernance();
  const navigate = useNavigate();
  const [dismissedSignature, setDismissedSignature] = useState<string>('');

  const breaches = useMemo(
    () => evaluateRiskThresholdBreaches(liveRiskIndices),
    [liveRiskIndices]
  );

  const signature = useMemo(() => buildBreachSignature(breaches), [breaches]);

  useEffect(() => {
    if (breaches.length === 0 && dismissedSignature !== '') {
      setDismissedSignature('');
    }
  }, [breaches.length, dismissedSignature]);

  if (breaches.length === 0 || signature === dismissedSignature) {
    return null;
  }

  const hasCritical = breaches.some((b) => b.severity === 'CRITICAL');
  const topSeverity = hasCritical ? 'CRITICAL' : 'WARNING';

  return (
    <div
      role="alert"
      aria-live="assertive"
      data-testid="global-threshold-alert-banner"
      className={`no-print border-b-2 px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 text-xs font-mono shrink-0 z-20 transition-all shadow-lg ${
        hasCritical
          ? 'bg-gradient-to-r from-red-950 via-red-900/95 to-amber-950/90 border-red-500 text-red-100 shadow-red-950/40'
          : 'bg-gradient-to-r from-amber-950 via-amber-900/90 to-gray-950 border-amber-500 text-amber-100 shadow-amber-950/30'
      }`}
    >
      <div className="flex flex-wrap items-center gap-2 min-w-0">
        <span
          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-bold uppercase text-[10px] border shrink-0 ${
            hasCritical
              ? 'bg-red-500/25 text-red-200 border-red-400/60'
              : 'bg-amber-500/25 text-amber-200 border-amber-400/60'
          }`}
        >
          {hasCritical ? (
            <AlertOctagon size={13} className="text-red-300 animate-pulse" />
          ) : (
            <AlertTriangle size={13} className="text-amber-300" />
          )}
          <span>{topSeverity} THRESHOLD BREACH</span>
        </span>

        <span className="font-sans text-xs font-semibold text-white">
          {breaches.length} risk {breaches.length === 1 ? 'index' : 'indices'} exceeded statutory limits:
        </span>

        <div className="flex flex-wrap items-center gap-1.5">
          {breaches.slice(0, 4).map((breach) => (
            <span
              key={breach.indexId}
              data-testid="banner-breach-chip"
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded border text-[11px] tabular-nums ${
                breach.severity === 'CRITICAL'
                  ? 'bg-black/45 border-red-400/50 text-red-100'
                  : 'bg-black/45 border-amber-400/50 text-amber-100'
              }`}
            >
              <strong className="text-white">{breach.riskId}</strong>
              <span>
                {formatRiskMetricValue(breach.value, breach.decimals)} &gt;{' '}
                {formatRiskMetricValue(breach.threshold, breach.decimals)}
              </span>
              <span
                className={`text-[9px] px-1 rounded font-bold ${
                  breach.severity === 'CRITICAL'
                    ? 'bg-red-500 text-white'
                    : 'bg-amber-500 text-black'
                }`}
              >
                {breach.severity}
              </span>
            </span>
          ))}
          {breaches.length > 4 && (
            <span className="text-[11px] text-red-200 font-semibold">
              +{breaches.length - 4} more
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          data-testid="banner-breach-to-oscal-btn"
          onClick={() => setBreachPipelineOpen(true)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/60 text-[11px] font-bold transition-colors shadow-sm"
        >
          <ShieldCheck size={12} />
          <span>Remediate → OSCAL</span>
        </button>
        <button
          type="button"
          onClick={() => navigate('/risk-indices')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/25 text-[11px] font-bold transition-colors"
        >
          <span>Inspect Telemetry</span>
          <ArrowUpRight size={12} />
        </button>
        <button
          type="button"
          onClick={() => setAlertHistoryDrawerOpen(true)}
          className="px-2.5 py-1 rounded-lg bg-black/40 hover:bg-black/60 text-gray-100 border border-white/20 text-[11px] font-semibold transition-colors"
        >
          History
        </button>
        <button
          type="button"
          onClick={() => setDismissedSignature(signature)}
          aria-label="Acknowledge threshold breach banner"
          className="p-1 rounded-lg bg-black/30 hover:bg-black/50 text-gray-200 hover:text-white border border-white/15 transition-colors"
          title="Acknowledge threshold alert banner"
        >
          <X size={13} />
        </button>
      </div>
    </div>
  );
};
