import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RealTimeNotificationContext } from '../common/RealTimeNotificationService.tsx';
import { notificationBus, NotificationStreamEvent } from '../../services/notificationBus.ts';
import {
  AlertOctagon,
  AlertTriangle,
  SearchCheck,
  Clock,
  ArrowUpRight,
  CheckCircle2,
  X,
  ShieldAlert,
  TrendingUp,
  Sliders,
} from 'lucide-react';
import {
  DEFAULT_TRAJECTORY_THRESHOLDS,
  evaluateRiskTrajectories,
  formatTrajectorySignedDelta,
  formatTrajectoryVelocity,
} from '../../utils/riskTrajectoryMonitor.ts';
import { TrajectoryThresholdModal } from './TrajectoryThresholdModal.tsx';

export interface HighSeverityAlertItem {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  severity: 'CRITICAL' | 'HIGH';
  sourceLabel: string;
  metricName: string;
  breachValue?: number | string;
  thresholdCeiling?: number | string;
  citation: string;
  status: 'ACTIVE' | 'ACKNOWLEDGED' | 'REMEDIATED';
  origin: 'REALTIME_CONTEXT' | 'NOTIFICATION_BUS' | 'ALERT_HISTORY';
}

export interface RecentRiskAlertsProps {
  className?: string;
  maxItems?: number;
  onInvestigate?: (alert: HighSeverityAlertItem) => void;
}

export const RecentRiskAlerts: React.FC<RecentRiskAlertsProps> = ({
  className = '',
  maxItems = 15,
  onInvestigate,
}) => {
  const navigate = useNavigate();
  const realTimeCtx = useContext(RealTimeNotificationContext);
  const {
    alertHistory,
    acknowledgeAlert,
    setNotificationHistoryOpen,
    logRegulatoryInteraction,
    triggerSystemShock,
    triggerTrajectoryVelocityBreach,
    liveRiskIndices,
    trajectoryThresholds,
    updateTrajectoryThresholds,
    resetTrajectoryThresholds,
    trajectoryModalOpen,
    setTrajectoryModalOpen,
  } = useGovernance();

  const trajectoryEvaluations = useMemo(
    () => evaluateRiskTrajectories(liveRiskIndices, trajectoryThresholds),
    [liveRiskIndices, trajectoryThresholds]
  );

  const isCustomTrajectoryThreshold =
    trajectoryThresholds.s_sys.maxDelta24h !== DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxDelta24h ||
    trajectoryThresholds.s_sys.maxPctIncrease24h !== DEFAULT_TRAJECTORY_THRESHOLDS.s_sys.maxPctIncrease24h ||
    trajectoryThresholds.p_doom.maxDelta24h !== DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxDelta24h ||
    trajectoryThresholds.p_doom.maxPctIncrease24h !== DEFAULT_TRAJECTORY_THRESHOLDS.p_doom.maxPctIncrease24h;

  const [streamEvents, setStreamEvents] = useState<NotificationStreamEvent[]>(() =>
    notificationBus.getHistory()
  );
  const [investigatedAlert, setInvestigatedAlert] = useState<HighSeverityAlertItem | null>(null);

  useEffect(() => {
    return notificationBus.subscribe(events => {
      setStreamEvents(events);
    });
  }, []);

  const contextNotifications = realTimeCtx?.notifications ?? [];

  const highSeverityAlerts = useMemo<HighSeverityAlertItem[]>(() => {
    const items: HighSeverityAlertItem[] = [];
    const seen = new Set<string>();

    for (const n of contextNotifications) {
      if (n.severity !== 'CRITICAL' && n.severity !== 'WARNING') continue;
      if (seen.has(n.id)) continue;
      seen.add(n.id);
      items.push({
        id: n.id,
        timestamp: n.timestamp,
        title: n.title,
        message: n.message,
        severity: n.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        sourceLabel: n.source.replace(/_/g, ' '),
        metricName: n.metricKey || n.title,
        breachValue: n.breachValue,
        thresholdCeiling: n.threshold,
        citation: n.citation || 'Protocol SGR-028',
        status: n.acknowledged ? 'ACKNOWLEDGED' : 'ACTIVE',
        origin: 'REALTIME_CONTEXT',
      });
    }

    for (const ev of streamEvents) {
      if (ev.severity !== 'CRITICAL' && ev.severity !== 'WARNING') continue;
      if (seen.has(ev.id)) continue;
      seen.add(ev.id);
      items.push({
        id: ev.id,
        timestamp: ev.timestamp,
        title: ev.title,
        message: ev.mitigationAction || ev.message,
        severity: ev.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        sourceLabel: ev.sector,
        metricName: ev.metricName,
        breachValue: ev.breachValue,
        thresholdCeiling: ev.thresholdCeiling,
        citation: ev.regulatoryCitation || 'Protocol SGR-028',
        status: 'ACTIVE',
        origin: 'NOTIFICATION_BUS',
      });
    }

    for (const a of alertHistory) {
      if (a.severity !== 'CRITICAL' && a.severity !== 'BREACH' && a.severity !== 'CAUTION') continue;
      if (seen.has(a.id)) continue;
      seen.add(a.id);
      items.push({
        id: a.id,
        timestamp: a.timestamp,
        title: `${a.sector}: ${a.shockVector}`,
        message: a.mitigationAction || `Breach detected on ${a.metricName}`,
        severity: a.severity === 'CRITICAL' ? 'CRITICAL' : 'HIGH',
        sourceLabel: a.sector,
        metricName: a.metricName,
        breachValue: a.breachValue,
        thresholdCeiling: a.thresholdCeiling,
        citation: a.regulatoryCitation,
        status: a.status,
        origin: 'ALERT_HISTORY',
      });
    }

    return items
      .sort((a, b) => {
        if (a.status === 'ACTIVE' && b.status !== 'ACTIVE') return -1;
        if (a.status !== 'ACTIVE' && b.status === 'ACTIVE') return 1;
        return a.severity === 'CRITICAL' && b.severity !== 'CRITICAL' ? -1 : 0;
      })
      .slice(0, maxItems);
  }, [contextNotifications, streamEvents, alertHistory, maxItems]);

  const handleInvestigate = (alert: HighSeverityAlertItem) => {
    setInvestigatedAlert(alert);
    logRegulatoryInteraction({
      source: 'SYSTEMIC_RISK',
      action: 'POLICY_INSPECT',
      target: alert.id,
      outcome: alert.severity === 'CRITICAL' ? 'FAILED' : 'WARNING',
      summary: `Initiated supervisory investigation for ${alert.metricName} (${alert.title}).`,
    });
    if (onInvestigate) {
      onInvestigate(alert);
    }
  };

  const handleAcknowledgeItem = (alert: HighSeverityAlertItem) => {
    if (alert.origin === 'REALTIME_CONTEXT') {
      realTimeCtx?.dismissNotification(alert.id);
    } else if (alert.origin === 'ALERT_HISTORY') {
      acknowledgeAlert(alert.id);
    }
    if (investigatedAlert?.id === alert.id) {
      setInvestigatedAlert(null);
    }
  };

  return (
    <section
      aria-label="Recent High-Severity Risk Alerts"
      data-testid="recent-risk-alerts"
      className={`bg-gray-900/95 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-3.5 font-sans ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-red-500/15 border border-red-500/30 text-red-400 shrink-0">
            <ShieldAlert size={17} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white tracking-tight">
                Recent High-Severity Risk Alerts
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/30 font-bold tabular-nums">
                {highSeverityAlerts.length} HIGH / CRITICAL
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-mono">
              Live feed from RealTimeNotificationService · scroll to triage or investigate breaches
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
          <button
            type="button"
            data-testid="configure-trajectory-thresholds-btn"
            onClick={() => setTrajectoryModalOpen(true)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border font-semibold transition-colors whitespace-nowrap ${
              isCustomTrajectoryThreshold
                ? 'bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border-cyan-500/45'
                : 'bg-gray-950 hover:bg-gray-800 text-gray-200 border-gray-700'
            }`}
            title="Customize 24-hour S_sys and p(doom) drift velocity alert trigger limits"
          >
            <Sliders size={12} className="text-cyan-300" />
            <span>{isCustomTrajectoryThreshold ? 'Thresholds (Custom)' : 'Configure Thresholds'}</span>
          </button>
          <button
            type="button"
            data-testid="simulate-trajectory-alert"
            onClick={triggerTrajectoryVelocityBreach}
            className="px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 text-amber-200 border border-amber-500/40 font-semibold transition-colors whitespace-nowrap"
            title="Simulate 24h S_sys and p(doom) drift velocity exceeding safety guidelines"
          >
            Simulate Velocity Breach
          </button>
          <button
            type="button"
            data-testid="dashboard-simulate-breach"
            onClick={triggerSystemShock}
            className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/35 text-red-300 border border-red-500/40 font-semibold transition-colors whitespace-nowrap"
            title="Trigger deterministic systemic risk threshold breach (S_sys > 0.35 & p(doom) > 0.001)"
          >
            Simulate Threshold Breach
          </button>
          <button
            type="button"
            onClick={() => setNotificationHistoryOpen(true)}
            className="px-2.5 py-1 rounded-lg bg-gray-950 hover:bg-gray-800 text-indigo-300 border border-gray-800 transition-colors whitespace-nowrap"
          >
            Open Full History
          </button>
        </div>
      </div>

      {/* 24-Hour Risk Trajectory Drift Velocity Strip (S_sys & p(doom)) */}
      <div
        data-testid="risk-trajectory-monitor"
        className="grid grid-cols-1 md:grid-cols-2 gap-2.5 font-mono text-xs"
      >
        {trajectoryEvaluations.map(traj => {
          const isBreach = traj.exceedsSafetyGuideline;
          return (
            <div
              key={traj.indexId}
              data-testid={`trajectory-status-${traj.indexId}`}
              className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                traj.severity === 'CRITICAL'
                  ? 'bg-red-950/30 border-red-500/45 text-red-100'
                  : traj.severity === 'WARNING'
                  ? 'bg-amber-950/30 border-amber-500/45 text-amber-100'
                  : 'bg-gray-950/80 border-gray-800 text-gray-200'
              }`}
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <TrendingUp
                    size={13}
                    className={
                      traj.severity === 'CRITICAL'
                        ? 'text-red-400'
                        : traj.severity === 'WARNING'
                        ? 'text-amber-400'
                        : 'text-emerald-400'
                    }
                  />
                  <span className="font-bold text-white">{traj.riskId} 24h Drift Velocity</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${
                      traj.severity === 'CRITICAL'
                        ? 'bg-red-500/20 text-red-300 border-red-500/40'
                        : traj.severity === 'WARNING'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    }`}
                  >
                    {isBreach ? `${traj.severity} VELOCITY` : 'WITHIN GUIDELINE'}
                  </span>
                </div>
                <div className="text-[11px] text-gray-400 tabular-nums">
                  24h Δ: <strong className={traj.delta24h > 0 ? 'text-amber-300' : 'text-emerald-300'}>{formatTrajectorySignedDelta(traj.delta24h, traj.decimals)}</strong> ({traj.pctChange24h >= 0 ? '+' : ''}{traj.pctChange24h.toFixed(1)}%) · Limit: ≤+{traj.maxDelta24h.toFixed(traj.decimals)}
                </div>
              </div>
              <div className="text-right shrink-0 tabular-nums">
                <div className={`text-xs font-bold ${isBreach ? 'text-red-300' : 'text-cyan-300'}`}>
                  {formatTrajectoryVelocity(traj.driftVelocityPerHour, traj.decimals)}
                </div>
                <div className="text-[10px] text-gray-500">
                  Max {formatTrajectoryVelocity(traj.maxVelocityPerHour, traj.decimals)}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Inline Investigation Panel when an alert is selected */}
      {investigatedAlert && (
        <div
          data-testid="risk-alert-investigation-panel"
          className="p-3.5 rounded-xl bg-indigo-950/35 border border-indigo-500/40 space-y-2.5 text-xs font-mono"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="text-[10px] uppercase font-bold text-indigo-300 block">
                Active Supervisory Investigation · {investigatedAlert.id}
              </span>
              <h4 className="text-sm font-bold text-white font-sans mt-0.5">
                {investigatedAlert.title}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setInvestigatedAlert(null)}
              aria-label="Close alert investigation"
              className="p-1 rounded bg-gray-900 text-gray-400 hover:text-white border border-gray-800"
            >
              <X size={13} />
            </button>
          </div>

          <p className="text-xs font-sans text-gray-200 leading-relaxed">
            {investigatedAlert.message}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-gray-300">
            <span>
              Statutory Basis: <strong className="text-cyan-300">{investigatedAlert.citation}</strong>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {investigatedAlert.status === 'ACTIVE' && (
                <button
                  type="button"
                  onClick={() => handleAcknowledgeItem(investigatedAlert)}
                  className="px-2.5 py-1 rounded bg-emerald-600/25 hover:bg-emerald-600/40 text-emerald-200 border border-emerald-500/40 font-semibold transition-colors"
                >
                  Acknowledge
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/risk-indices')}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors"
              >
                <span>Open Risk Telemetry</span>
                <ArrowUpRight size={12} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Compact Scrollable List */}
      <div className="max-h-64 overflow-y-auto pr-1 space-y-2" data-testid="recent-risk-alerts-list">
        {highSeverityAlerts.length === 0 ? (
          <div className="py-8 text-center text-gray-400 space-y-1.5">
            <CheckCircle2 size={26} className="mx-auto text-emerald-400/70" />
            <p className="text-xs font-medium text-gray-300">No high-severity alerts active</p>
            <p className="text-[11px] font-mono text-gray-500">
              RealTimeNotificationService telemetry stream nominal.
            </p>
          </div>
        ) : (
          highSeverityAlerts.map(alert => {
            const isCritical = alert.severity === 'CRITICAL';
            return (
              <div
                key={alert.id}
                className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isCritical
                    ? 'bg-red-950/20 border-red-500/35 hover:border-red-500/60'
                    : 'bg-amber-950/15 border-amber-500/30 hover:border-amber-500/50'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap font-mono text-[10px]">
                    <span
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded font-bold uppercase border ${
                        isCritical
                          ? 'bg-red-500/20 text-red-300 border-red-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {isCritical ? <AlertOctagon size={10} /> : <AlertTriangle size={10} />}
                      {alert.severity}
                    </span>
                    <span className="text-gray-300 font-semibold">{alert.metricName}</span>
                    <span className="text-gray-500">·</span>
                    <span className="text-gray-400 flex items-center gap-1 tabular-nums">
                      <Clock size={10} />
                      {alert.timestamp}
                    </span>
                    <span className="text-cyan-300/90">{alert.citation}</span>
                  </div>

                  <p className="text-xs font-semibold text-white truncate">{alert.title}</p>
                  <p className="text-[11px] text-gray-300 line-clamp-1">{alert.message}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {alert.breachValue !== undefined && (
                    <span className="text-[10px] font-mono px-2 py-1 rounded bg-gray-950 border border-gray-800 text-red-300 tabular-nums">
                      {String(alert.breachValue)} / {String(alert.thresholdCeiling ?? '—')}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleInvestigate(alert)}
                    aria-label={`Investigate ${alert.title}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-colors shadow-sm whitespace-nowrap"
                  >
                    <SearchCheck size={13} />
                    <span>Investigate</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <TrajectoryThresholdModal
        isOpen={trajectoryModalOpen}
        onClose={() => setTrajectoryModalOpen(false)}
        currentThresholds={trajectoryThresholds}
        onSave={updateTrajectoryThresholds}
        onReset={resetTrajectoryThresholds}
      />
    </section>
  );
};
