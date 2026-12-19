import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  ShieldCheck,
  Webhook,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  evaluateRiskThresholdBreaches,
  formatRiskMetricValue,
} from '../../utils/riskThresholdMonitor.ts';

interface TickerEntry {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'NOMINAL';
  riskId: string;
  headline: string;
  detail: string;
  citation: string;
}

export const AppShellRiskTickerBar: React.FC = () => {
  const {
    state,
    dismissAlert,
    liveRiskIndices,
    alertHistory,
    webhookDispatchLog,
    setWebhookModalOpen,
    setBreachPipelineOpen,
  } = useGovernance();
  const navigate = useNavigate();

  const [paused, setPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const entries: TickerEntry[] = useMemo(() => {
    const list: TickerEntry[] = [];
    const breaches = evaluateRiskThresholdBreaches(liveRiskIndices);

    for (const breach of breaches) {
      const val = formatRiskMetricValue(breach.value, breach.decimals);
      const ceil = formatRiskMetricValue(breach.threshold, breach.decimals);
      list.push({
        id: `BR-${breach.indexId}`,
        severity: breach.severity,
        riskId: breach.riskId,
        headline: `${breach.riskId} (${breach.name}) ${val} > ceiling ${ceil}`,
        detail: breach.mitigationAction,
        citation: breach.citation,
      });
    }

    if (state.globalAlerts > 0) {
      list.push({
        id: 'DRIFT-GLOBAL-ADVISORY',
        severity: 'WARNING',
        riskId: 'Δ_drift',
        headline: 'Autonomous Agents ASA-09 & ASA-12 drift > 0.045 (Containment Active)',
        detail: 'Microsecond optical containment throttle active across Lunar-L04 & HK1',
        citation: 'EU AI Act Art. 14 / SGR-028 §4.2',
      });
    }

    const activeAlerts = alertHistory
      .filter(a => a.status === 'ACTIVE' && (a.severity === 'CRITICAL' || a.severity === 'BREACH'))
      .slice(0, 4);

    for (const alert of activeAlerts) {
      list.push({
        id: `AL-${alert.id}`,
        severity: alert.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
        riskId: alert.metricName.split(' ')[0] || 'RISK',
        headline: `${alert.metricName}: ${alert.breachValue} > ${alert.thresholdCeiling} (${alert.sector})`,
        detail: alert.mitigationAction || 'Supervisory containment protocol active',
        citation: alert.regulatoryCitation || 'Protocol SGR-028',
      });
    }

    if (list.length === 0) {
      // Surface closest-to-ceiling telemetry watch entries so operators see live systemic headroom
      const sortedByRatio = [...liveRiskIndices]
        .filter(idx => idx.threshold > 0)
        .sort((a, b) => b.value / b.threshold - a.value / a.threshold)
        .slice(0, 3);

      for (const idx of sortedByRatio) {
        const decimals = idx.id.toLowerCase().includes('doom') ? 6 : 3;
        const pctUsed = ((idx.value / idx.threshold) * 100).toFixed(1);
        list.push({
          id: `NOM-${idx.id}`,
          severity: 'NOMINAL',
          riskId: idx.symbol,
          headline: `${idx.symbol} at ${formatRiskMetricValue(idx.value, decimals)} (${pctUsed}% of ${formatRiskMetricValue(idx.threshold, decimals)} ceiling)`,
          detail: 'Zero active statutory breaches across 12 GIEN indices',
          citation: idx.regulatoryMappings[0] || 'Protocol SGR-028',
        });
      }
    }

    return list;
  }, [liveRiskIndices, alertHistory, state.globalAlerts]);

  useEffect(() => {
    if (paused || entries.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveIndex(prev => (prev + 1) % entries.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [paused, entries.length]);

  const safeIndex = entries.length > 0 ? activeIndex % entries.length : 0;
  const current = entries[safeIndex];
  const criticalCount = entries.filter(e => e.severity === 'CRITICAL').length;
  const warningCount = entries.filter(e => e.severity === 'WARNING').length;
  const hasBreach = criticalCount > 0 || warningCount > 0;

  if (!current) return null;

  const toneClasses =
    current.severity === 'CRITICAL'
      ? 'bg-red-950/90 border-red-500/50 text-red-100'
      : current.severity === 'WARNING'
      ? 'bg-amber-950/85 border-amber-500/45 text-amber-100'
      : 'bg-gray-950 border-gray-800 text-gray-200';

  const badgeClasses =
    current.severity === 'CRITICAL'
      ? 'bg-red-600 text-white border-red-400/60'
      : current.severity === 'WARNING'
      ? 'bg-amber-500 text-gray-950 border-amber-300/60'
      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40';

  return (
    <div
      data-testid="appshell-risk-alert-ticker"
      role="region"
      aria-label="Real-time Systemic Risk Alert Ticker"
      className={`no-print border-b px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 text-xs font-mono shrink-0 z-20 transition-colors ${toneClasses}`}
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <span
          data-testid="appshell-ticker-severity"
          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[10px] font-bold uppercase whitespace-nowrap shrink-0 ${badgeClasses}`}
        >
          {current.severity === 'CRITICAL' ? (
            <AlertOctagon size={12} className="shrink-0" />
          ) : current.severity === 'WARNING' ? (
            <AlertTriangle size={12} className="shrink-0" />
          ) : (
            <ShieldCheck size={12} className="shrink-0" />
          )}
          <span>
            {hasBreach
              ? `${current.severity} BREACH (${criticalCount + warningCount})`
              : 'THRESHOLD WATCH'}
          </span>
        </span>

        <div className="min-w-0 flex-1 overflow-hidden">
          <motion.div
            key={current.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-center gap-2 truncate tabular-nums"
          >
            <span className="font-bold text-white truncate">{current.headline}</span>
            <span className="hidden xl:inline text-[11px] opacity-75 truncate">
              · {current.detail} ({current.citation})
            </span>
          </motion.div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {entries.length > 1 && (
          <div className="hidden sm:flex items-center gap-0.5 bg-black/30 border border-white/10 rounded-md px-1 py-0.5">
            <button
              type="button"
              onClick={() => setActiveIndex(prev => (prev - 1 + entries.length) % entries.length)}
              aria-label="Previous risk ticker item"
              className="p-0.5 text-gray-300 hover:text-white transition-colors"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="text-[10px] px-1 tabular-nums text-gray-300">
              {safeIndex + 1}/{entries.length}
            </span>
            <button
              type="button"
              onClick={() => setActiveIndex(prev => (prev + 1) % entries.length)}
              aria-label="Next risk ticker item"
              className="p-0.5 text-gray-300 hover:text-white transition-colors"
            >
              <ChevronRight size={13} />
            </button>
            <button
              type="button"
              onClick={() => setPaused(p => !p)}
              aria-pressed={paused}
              aria-label={paused ? 'Resume risk alert ticker' : 'Pause risk alert ticker'}
              className="p-0.5 text-gray-300 hover:text-white transition-colors ml-0.5"
              title={paused ? 'Resume cycling' : 'Pause cycling'}
            >
              {paused ? <Play size={12} /> : <Pause size={12} />}
            </button>
          </div>
        )}

        {state.globalAlerts > 0 && (
          <button
            type="button"
            data-testid="ticker-acknowledge-drift-btn"
            onClick={dismissAlert}
            className="hidden lg:inline-flex items-center px-2 py-0.5 rounded-md bg-black/30 hover:bg-black/50 text-amber-200 border border-amber-500/35 text-[10px] font-semibold transition-colors whitespace-nowrap shrink-0"
            title="Acknowledge elevated drift advisory"
          >
            Ack Drift
          </button>
        )}

        <button
          type="button"
          data-testid="ticker-breach-to-oscal-btn"
          onClick={() => setBreachPipelineOpen(true)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/45 text-[11px] font-bold transition-colors whitespace-nowrap shrink-0"
          title="Launch end-to-end Breach Containment -> WORM Audit -> Signed OSCAL 1.2.3 Pipeline"
        >
          <ShieldCheck size={12} className="text-emerald-400 shrink-0" />
          <span className="hidden md:inline">Remediate → OSCAL</span>
        </button>

        <button
          type="button"
          data-testid="ticker-open-webhooks-btn"
          onClick={() => setWebhookModalOpen(true)}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/35 hover:bg-black/55 text-cyan-200 border border-cyan-500/35 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
          title="Configure automated security officer webhook dispatch & view delivery receipts"
        >
          <Webhook size={12} className="text-cyan-400 shrink-0" />
          <span className="hidden lg:inline">Webhooks</span>
          <span className="px-1 rounded bg-cyan-500/20 text-cyan-200 text-[10px] tabular-nums">
            {webhookDispatchLog.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/risk-indices')}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 hover:bg-white/20 text-white border border-white/20 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
        >
          <span>Indices</span>
          <ArrowUpRight size={11} />
        </button>
      </div>
    </div>
  );
};
