import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
} from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { notificationBus } from '../../services/notificationBus.ts';
import { nextSequenceToken } from '../../utils/prng.ts';
import { pruneBreachCache } from '../../utils/breachCache.ts';
import {
  evaluateRiskThresholdBreaches,
  computeThresholdTransitions,
  formatRiskMetricValue,
  ThresholdBreachSeverity,
} from '../../utils/riskThresholdMonitor.ts';
import {
  evaluateRiskTrajectories,
  computeTrajectoryTransitions,
  formatTrajectorySignedDelta,
  formatTrajectoryVelocity,
  TrajectorySeverity,
} from '../../utils/riskTrajectoryMonitor.ts';
import {
  AlertTriangle,
  AlertOctagon,
  Info,
  CheckCircle2,
  X,
  Check,
} from 'lucide-react';

export type NotificationSeverity = 'INFO' | 'WARNING' | 'CRITICAL' | 'SUCCESS';

export interface RegulatoryNotification {
  id: string;
  timestamp: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  source:
    | 'SYSTEMIC_RISK_MONITOR'
    | 'GEMINI_REGULATORY_ANALYSIS'
    | 'AGENT_CONTAINMENT'
    | 'GOVERNANCE_MESH'
    | 'SUBMISSION_PACKAGE';
  metricKey?: string;
  breachValue?: number | string;
  threshold?: number | string;
  citation?: string;
  acknowledged: boolean;
}

export interface PushNotificationInput {
  title: string;
  message: string;
  severity?: NotificationSeverity;
  source?: RegulatoryNotification['source'];
  metricKey?: string;
  breachValue?: number | string;
  threshold?: number | string;
  citation?: string;
}

export interface RealTimeNotificationContextValue {
  notifications: RegulatoryNotification[];
  pushNotification: (input: PushNotificationInput) => RegulatoryNotification;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;
}

export const RealTimeNotificationContext =
  createContext<RealTimeNotificationContextValue | null>(null);

export const RealTimeNotificationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [notifications, setNotifications] = useState<RegulatoryNotification[]>([]);

  const pushNotification = useCallback(
    (input: PushNotificationInput): RegulatoryNotification => {
      const next: RegulatoryNotification = {
        id: nextSequenceToken('NOTIF'),
        timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
        title: input.title,
        message: input.message,
        severity: input.severity ?? 'INFO',
        source: input.source ?? 'GOVERNANCE_MESH',
        metricKey: input.metricKey,
        breachValue: input.breachValue,
        threshold: input.threshold,
        citation: input.citation,
        acknowledged: false,
      };

      const busSeverity: 'CRITICAL' | 'WARNING' | 'INFO' =
        next.severity === 'CRITICAL'
          ? 'CRITICAL'
          : next.severity === 'WARNING'
          ? 'WARNING'
          : 'INFO';

      notificationBus.publish({
        id: next.id,
        timestamp: next.timestamp,
        title: next.title,
        message: next.message,
        severity: busSeverity,
        source: next.source,
        sector: 'Regulatory Package & Dispatch',
        metricName: next.metricKey || next.title,
        breachValue: next.breachValue ?? 'SEALED',
        thresholdCeiling: next.threshold ?? 'SGR-028',
        regulatoryCitation: next.citation || 'Protocol SGR-028',
      });

      setNotifications(prev => [next, ...prev].slice(0, 6));
      return next;
    },
    []
  );

  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  useEffect(() => {
    if (notifications.length === 0) return;
    const timer = setTimeout(() => {
      setNotifications(prev => prev.slice(0, prev.length - 1));
    }, 9000);
    return () => clearTimeout(timer);
  }, [notifications]);

  return (
    <RealTimeNotificationContext.Provider
      value={{
        notifications,
        pushNotification,
        dismissNotification,
        clearNotifications,
      }}
    >
      {children}
    </RealTimeNotificationContext.Provider>
  );
};

export function useRealTimeNotification(): RealTimeNotificationContextValue {
  const ctx = useContext(RealTimeNotificationContext);
  if (ctx) return ctx;

  return {
    notifications: [],
    pushNotification: (input: PushNotificationInput) => {
      const fallback: RegulatoryNotification = {
        id: nextSequenceToken('NOTIF'),
        timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
        title: input.title,
        message: input.message,
        severity: input.severity ?? 'INFO',
        source: input.source ?? 'GOVERNANCE_MESH',
        citation: input.citation,
        acknowledged: false,
      };
      notificationBus.publish({
        id: fallback.id,
        timestamp: fallback.timestamp,
        title: fallback.title,
        message: fallback.message,
        severity:
          fallback.severity === 'CRITICAL'
            ? 'CRITICAL'
            : fallback.severity === 'WARNING'
            ? 'WARNING'
            : 'INFO',
        source: fallback.source,
        sector: 'Supervisory Mesh',
        metricName: fallback.title,
        breachValue: 'OK',
        thresholdCeiling: 'SGR-028',
        regulatoryCitation: fallback.citation || 'Protocol SGR-028',
      });
      return fallback;
    },
    dismissNotification: () => {},
    clearNotifications: () => {},
  };
}

export const RealTimeNotificationService: React.FC = () => {
  const { state, liveRiskIndices, liveAgents, addAlertToHistory, trajectoryThresholds } = useGovernance();
  const notifCtx = useContext(RealTimeNotificationContext);

  const [localToasts, setLocalToasts] = useState<RegulatoryNotification[]>([]);
  const lastDriftCheckRef = useRef<number>(0);
  const thresholdStateRef = useRef<Record<string, ThresholdBreachSeverity>>({});
  const trajectoryStateRef = useRef<Record<string, TrajectorySeverity>>({});
  const seenBreachesRef = useRef<Set<string>>(new Set());

  const contextToasts = notifCtx?.notifications ?? [];
  const mergedToasts = [...contextToasts, ...localToasts].slice(0, 3);

  // 1. Automated edge-triggered monitoring across all 12 Systemic Risk Indices
  useEffect(() => {
    pruneBreachCache(seenBreachesRef.current, 40, 20);
    const activeBreaches = evaluateRiskThresholdBreaches(liveRiskIndices);
    const { triggered, nextStates } = computeThresholdTransitions(
      thresholdStateRef.current,
      activeBreaches
    );
    thresholdStateRef.current = nextStates;

    if (triggered.length === 0) return;

    const fallbackLocal: RegulatoryNotification[] = [];
    for (const breach of [...triggered].reverse()) {
      const formattedVal = formatRiskMetricValue(breach.value, breach.decimals);
      const formattedThreshold = formatRiskMetricValue(breach.threshold, breach.decimals);
      const title = `${breach.severity} BREACH: ${breach.riskId} (${breach.name})`;
      const message = `Risk ID ${breach.riskId} reached ${formattedVal}, crossing statutory threshold ${formattedThreshold}. ${breach.mitigationAction}`;

      if (notifCtx) {
        notifCtx.pushNotification({
          title,
          message,
          severity: breach.severity,
          source: 'SYSTEMIC_RISK_MONITOR',
          metricKey: breach.riskId,
          breachValue: formattedVal,
          threshold: formattedThreshold,
          citation: breach.citation,
        });
      } else {
        const alert: RegulatoryNotification = {
          id: nextSequenceToken('NOTIF'),
          timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
          title,
          message,
          severity: breach.severity,
          source: 'SYSTEMIC_RISK_MONITOR',
          metricKey: breach.riskId,
          breachValue: formattedVal,
          threshold: formattedThreshold,
          citation: breach.citation,
          acknowledged: false,
        };
        notificationBus.publish({
          id: alert.id,
          timestamp: alert.timestamp,
          title: alert.title,
          message: alert.message,
          severity: breach.severity,
          source: alert.source,
          sector: 'Cross-Sector Planetary Mesh',
          metricName: breach.riskId,
          breachValue: breach.value,
          thresholdCeiling: breach.threshold,
          regulatoryCitation: breach.citation,
        });
        fallbackLocal.push(alert);
      }

      addAlertToHistory({
        sector: 'Cross-Sector Planetary Mesh',
        shockVector: `${breach.name} (${breach.riskId}) Threshold Breach`,
        metricName: `${breach.riskId} — ${breach.name}`,
        breachValue: breach.value,
        thresholdCeiling: breach.threshold,
        severity: breach.severity === 'CRITICAL' ? 'CRITICAL' : 'BREACH',
        status: 'ACTIVE',
        regulatoryCitation: breach.citation,
        mitigationAction: breach.mitigationAction,
      });
    }

    if (fallbackLocal.length > 0) {
      setLocalToasts(prev => [...fallbackLocal.reverse(), ...prev].slice(0, 4));
    }
  }, [liveRiskIndices, addAlertToHistory, notifCtx]);

  // 1b. Automated 24-hour Risk Trajectory Alert monitor (S_sys, p(doom) drift velocity)
  useEffect(() => {
    const evaluations = evaluateRiskTrajectories(liveRiskIndices, trajectoryThresholds);
    const { triggered, nextStates } = computeTrajectoryTransitions(
      trajectoryStateRef.current,
      evaluations
    );
    trajectoryStateRef.current = nextStates;

    if (triggered.length === 0) return;

    const fallbackLocal: RegulatoryNotification[] = [];
    for (const item of [...triggered].reverse()) {
      const signedDelta = formatTrajectorySignedDelta(item.delta24h, item.decimals);
      const velocityLabel = formatTrajectoryVelocity(item.driftVelocityPerHour, item.decimals);
      const limitLabel = formatTrajectoryVelocity(item.maxVelocityPerHour, item.decimals);
      const severity: NotificationSeverity = item.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING';
      const title = `RISK TRAJECTORY ALERT: ${item.riskId} Drift Velocity (${signedDelta} / 24h)`;
      const message = `${item.riskId} 24h drift velocity reached ${velocityLabel} (Δ24h ${signedDelta}, +${item.pctChange24h.toFixed(1)}%), exceeding safety guideline ceiling ${limitLabel}. ${item.mitigationAction}`;

      if (notifCtx) {
        notifCtx.pushNotification({
          title,
          message,
          severity,
          source: 'SYSTEMIC_RISK_MONITOR',
          metricKey: `${item.riskId} Trajectory`,
          breachValue: velocityLabel,
          threshold: limitLabel,
          citation: item.citation,
        });
      } else {
        const alert: RegulatoryNotification = {
          id: nextSequenceToken('NOTIF'),
          timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
          title,
          message,
          severity,
          source: 'SYSTEMIC_RISK_MONITOR',
          metricKey: `${item.riskId} Trajectory`,
          breachValue: velocityLabel,
          threshold: limitLabel,
          citation: item.citation,
          acknowledged: false,
        };
        notificationBus.publish({
          id: alert.id,
          timestamp: alert.timestamp,
          title: alert.title,
          message: alert.message,
          severity: severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
          source: alert.source,
          sector: '24h Risk Trajectory Monitor',
          metricName: `${item.riskId} 24h Drift Velocity`,
          breachValue: velocityLabel,
          thresholdCeiling: limitLabel,
          regulatoryCitation: item.citation,
          mitigationAction: item.mitigationAction,
        });
        fallbackLocal.push(alert);
      }

      addAlertToHistory({
        sector: '24h Risk Trajectory Monitor',
        shockVector: `${item.riskId} 24h Drift Velocity Exceeded Safety Guideline`,
        metricName: `${item.riskId} Drift Velocity (${signedDelta} / 24h)`,
        breachValue: Number(item.delta24h.toFixed(item.decimals)),
        thresholdCeiling: item.maxDelta24h,
        severity: severity === 'CRITICAL' ? 'CRITICAL' : 'BREACH',
        status: 'ACTIVE',
        regulatoryCitation: item.citation,
        mitigationAction: item.mitigationAction,
      });
    }

    if (fallbackLocal.length > 0) {
      setLocalToasts(prev => [...fallbackLocal.reverse(), ...prev].slice(0, 4));
    }
  }, [liveRiskIndices, trajectoryThresholds, addAlertToHistory, notifCtx]);

  useEffect(() => {
    if (localToasts.length === 0) return;
    const timer = setTimeout(() => {
      setLocalToasts(prev => prev.slice(0, prev.length - 1));
    }, 9000);
    return () => clearTimeout(timer);
  }, [localToasts]);

  const liveStatsRef = useRef({ liveAgents, liveRiskIndices });
  liveStatsRef.current = { liveAgents, liveRiskIndices };

  // 2. Poll Gemini Regulatory Insights Backend (15-minute cadence when tab visible)
  useEffect(() => {
    let isSubscribed = true;
    let activeController: AbortController | null = null;

    const pollRegulatoryInsights = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      activeController?.abort();
      activeController = typeof AbortController !== 'undefined' ? new AbortController() : null;
      try {
        const { liveAgents: currentAgents, liveRiskIndices: currentIndices } = liveStatsRef.current;
        const response = await fetch('/api/regulatory-insight', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: activeController?.signal,
          body: JSON.stringify({
            activePersona: state.role,
            complianceStats: {
              overallScore: 92.4,
              elevatedCount: currentAgents.filter(a => a.containmentStatus === 'DRIFTING').length,
              openFindings: 2,
              systemicRiskScore: currentIndices.find(i => i.id === 'S_sys')?.value || 0.242,
            },
          }),
        });

        if (!response.ok) return;

        const data = await response.json();
        if (!isSubscribed) return;

        if (data.frictionPoints && data.frictionPoints.length > 0) {
          const topPoint = data.frictionPoints[0];
          const newToast: RegulatoryNotification = {
            id: `NOTIF-GEMINI-${Date.now()}`,
            timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
            title: `Regulatory Conflict: ${topPoint.title}`,
            message: topPoint.conflictDescription.slice(0, 160) + '...',
            severity: topPoint.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
            source: 'GEMINI_REGULATORY_ANALYSIS',
            metricKey: 'REG-FRICTION',
            citation: topPoint.affectedArticles?.join(', ') || 'EU AI Act / Basel III',
            acknowledged: false,
          };

          notificationBus.publish({
            id: newToast.id,
            timestamp: newToast.timestamp,
            title: newToast.title,
            message: newToast.message,
            severity: newToast.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
            source: newToast.source,
            sector: 'Cross-Jurisdictional Governance',
            metricName: 'Regulatory Friction Index',
            breachValue: topPoint.severity,
            thresholdCeiling: 'ADVISORY',
            regulatoryCitation: newToast.citation || 'EU AI Act / Basel III',
          });

          setLocalToasts(prev => {
            if (prev.some(t => t.title === newToast.title)) return prev;
            return [newToast, ...prev].slice(0, 2);
          });
        }
      } catch {
        // Graceful silent fallback (including aborted fetch on unmount/role switch)
      }
    };

    const initialTimeout = setTimeout(pollRegulatoryInsights, 3500);
    const interval = setInterval(pollRegulatoryInsights, 900000);

    return () => {
      isSubscribed = false;
      activeController?.abort();
      clearTimeout(initialTimeout);
      clearInterval(interval);
    };
  }, [state.role]);

  // 3. Monitor live autonomous agent drift spikes
  useEffect(() => {
    const driftingAgents = liveAgents.filter(
      a => a.driftDelta >= 0.045 && a.containmentStatus === 'DRIFTING'
    );
    if (driftingAgents.length > 0) {
      const targetAgent = driftingAgents[0];
      const now = Date.now();
      if (now - lastDriftCheckRef.current > 30000) {
        lastDriftCheckRef.current = now;
        const driftToast: RegulatoryNotification = {
          id: `NOTIF-AGENT-DRIFT-${now}`,
          timestamp: new Date().toISOString().slice(11, 19) + ' UTC',
          title: `CRITICAL: Agent Drift Spiked (${targetAgent.id})`,
          message: `Autonomous Agent ${targetAgent.id} (${targetAgent.role}) reached Δ_drift = ${targetAgent.driftDelta.toFixed(3)}. Automated optical circuit breaker armed.`,
          severity: 'CRITICAL',
          source: 'AGENT_CONTAINMENT',
          metricKey: targetAgent.id,
          breachValue: targetAgent.driftDelta.toFixed(3),
          threshold: '0.045',
          citation: 'EU AI Act Art. 14(4) & Protocol SGR-028 §4.2',
          acknowledged: false,
        };

        notificationBus.publish({
          id: driftToast.id,
          timestamp: driftToast.timestamp,
          title: driftToast.title,
          message: driftToast.message,
          severity: 'CRITICAL',
          source: driftToast.source,
          sector: targetAgent.cluster,
          metricName: `Agent Drift Delta (${targetAgent.id})`,
          breachValue: targetAgent.driftDelta,
          thresholdCeiling: 0.04,
          regulatoryCitation: driftToast.citation || 'EU AI Act Art. 14(4)',
          mitigationAction: 'Automated sandboxing active. Routing throttled by 80%.',
        });

        setLocalToasts(prev => [driftToast, ...prev].slice(0, 2));

        addAlertToHistory({
          sector: targetAgent.cluster,
          shockVector: 'Sub-millisecond Agent Drift Breach',
          metricName: `Agent Drift Delta (${targetAgent.id})`,
          breachValue: targetAgent.driftDelta,
          thresholdCeiling: 0.04,
          severity: 'BREACH',
          status: 'ACTIVE',
          regulatoryCitation: 'EU AI Act Art. 14(4) & NIST AI RMF GOVERN 1.2',
          mitigationAction: 'Automated sandboxing active. Routing throttled by 80%.',
        });
      }
    }
  }, [liveAgents, addAlertToHistory]);

  const handleAcknowledge = (id: string) => {
    notifCtx?.dismissNotification(id);
    setLocalToasts(prev => prev.filter(t => t.id !== id));
  };

  if (mergedToasts.length === 0) return null;

  return (
    <div className="fixed bottom-16 right-4 z-[54] flex flex-col gap-2 max-w-sm w-full max-h-[calc(100vh-5rem)] overflow-y-auto pr-1 font-sans pointer-events-none">
      {mergedToasts.map(toast => {
        const isCritical = toast.severity === 'CRITICAL';
        const isWarning = toast.severity === 'WARNING';
        const isSuccess = toast.severity === 'SUCCESS';

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto rounded-xl p-2.5 shadow-2xl border backdrop-blur-md transition-all duration-300 ${
              isCritical
                ? 'bg-red-950/95 border-red-500/60 text-red-100 shadow-red-950/70'
                : isWarning
                ? 'bg-amber-950/95 border-amber-500/60 text-amber-100 shadow-amber-950/70'
                : isSuccess
                ? 'bg-emerald-950/95 border-emerald-500/50 text-emerald-100 shadow-emerald-950/60'
                : 'bg-gray-900/95 border-indigo-500/50 text-gray-100 shadow-indigo-950/60'
            }`}
            role="alert"
            data-testid="realtime-notification-toast"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2 min-w-0">
                {isCritical ? (
                  <AlertOctagon size={16} className="text-red-400 shrink-0 animate-pulse mt-0.5" />
                ) : isWarning ? (
                  <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
                ) : isSuccess ? (
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <Info size={16} className="text-indigo-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {toast.metricKey && (
                      <span
                        data-testid="toast-risk-id"
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 text-white border border-white/25 font-bold"
                      >
                        Risk ID: {toast.metricKey}
                      </span>
                    )}
                    <span
                      data-testid="toast-severity-badge"
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold uppercase ${
                        isCritical
                          ? 'bg-red-500/25 text-red-200 border border-red-400/50'
                          : isWarning
                          ? 'bg-amber-500/25 text-amber-200 border border-amber-400/50'
                          : isSuccess
                          ? 'bg-emerald-500/25 text-emerald-200 border border-emerald-400/50'
                          : 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/50'
                      }`}
                    >
                      {toast.severity}
                    </span>
                  </div>
                  <span className="font-bold text-xs tracking-tight block mt-1 line-clamp-2">
                    {toast.title}
                  </span>
                  <span className="text-[10px] font-mono opacity-65 block mt-0.5">
                    {toast.timestamp} • {toast.source.replace(/_/g, ' ')}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleAcknowledge(toast.id)}
                aria-label="Dismiss notification"
                className="text-gray-400 hover:text-white p-1 rounded hover:bg-black/30 transition-colors shrink-0"
                title="Dismiss"
              >
                <X size={14} />
              </button>
            </div>

            <p className="text-[11px] mt-1.5 leading-snug opacity-90 font-sans">
              {toast.message}
            </p>

            {(toast.breachValue !== undefined || toast.citation) && (
              <div className="mt-1.5 text-[10px] font-mono opacity-85 border-t border-white/10 pt-1 flex flex-wrap items-center justify-between gap-1.5">
                {toast.breachValue !== undefined && toast.threshold !== undefined && (
                  <span className="px-1.5 py-0.5 rounded bg-black/40 border border-white/15 tabular-nums font-bold">
                    {String(toast.breachValue)} &gt; {String(toast.threshold)}
                  </span>
                )}
                {toast.citation && <span>Citation: {toast.citation}</span>}
              </div>
            )}

            <div className="mt-2 pt-1.5 border-t border-white/10 flex items-center justify-between">
              <span className="text-[10px] font-mono opacity-60">Supervisory Action Mandate</span>
              <button
                type="button"
                onClick={() => handleAcknowledge(toast.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all shadow-sm ${
                  isCritical
                    ? 'bg-red-600 hover:bg-red-500 text-white'
                    : isWarning
                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                    : isSuccess
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <Check size={12} />
                <span>Acknowledge</span>
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
};
