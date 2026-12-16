import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RiskIndexItem, AutonomousAgent } from '../../types/index.ts';
import { pruneBreachCache } from '../../utils/breachCache.ts';
import { 
  AlertTriangle, 
  ShieldAlert, 
  Flame, 
  X, 
  ExternalLink, 
  Volume2, 
  VolumeX, 
  CheckCircle2, 
  Bell, 
  Sparkles,
  ArrowRight
} from 'lucide-react';

export interface SystemicToastAlert {
  id: string;
  type: 'CRITICAL' | 'ELEVATED' | 'INVARIANT_BREACH';
  title: string;
  message: string;
  metricSymbol: string;
  currentValue: string;
  thresholdValue: string;
  regulatoryCitation: string;
  timestamp: string;
  targetRoute: string;
}

export const SystemicRiskAlertToasts: React.FC = () => {
  const { 
    liveRiskIndices, 
    liveAgents, 
    crossSectorRisks, 
    isStreaming, 
    lastTickTimestamp, 
    state,
    preferences,
    addAlertToHistory,
    setAlertHistoryDrawerOpen
  } = useGovernance();
  const navigate = useNavigate();

  const [toasts, setToasts] = useState<SystemicToastAlert[]>([]);
  const [audioEnabled, setAudioEnabled] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [isMinimized, setIsMinimized] = useState<boolean>(true);
  const seenBreachesRef = useRef<Set<string>>(new Set());
  const audioCtxRef = useRef<AudioContext | null>(null);
  const addAlertToHistoryRef = useRef(addAlertToHistory);
  addAlertToHistoryRef.current = addAlertToHistory;

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  // Auto-dismiss toasts after 8 seconds
  useEffect(() => {
    if (toasts.length === 0 || isPaused) return;
    const timer = setTimeout(() => {
      setToasts(prev => prev.slice(0, prev.length - 1));
    }, 8000);
    return () => clearTimeout(timer);
  }, [toasts, isPaused]);

  // Monitor liveRiskIndices and liveAgents for threshold breaches
  useEffect(() => {
    if (!isStreaming || isPaused) return;

    const newAlerts: SystemicToastAlert[] = [];
    const now = new Date().toLocaleTimeString('en-US', { hour12: false });

    // 1. Check Risk Indices against thresholds
    liveRiskIndices.forEach((idx: RiskIndexItem) => {
      const isBreached = idx.value >= idx.threshold;
      const breachKey = `${idx.id}-${idx.status}-${Math.floor(idx.value * 100)}`;

      if (isBreached && !seenBreachesRef.current.has(breachKey)) {
        seenBreachesRef.current.add(breachKey);

        const isCritical = idx.value >= idx.threshold * 1.15;
        const toastItem: SystemicToastAlert = {
          id: `toast-${Date.now()}-${idx.id}`,
          type: isCritical ? 'CRITICAL' : 'ELEVATED',
          title: `${idx.name} Threshold Breach`,
          message: `${idx.symbol} reached ${idx.value.toFixed(idx.id.includes('doom') ? 6 : 3)}, exceeding the statutory ceiling of ${idx.threshold.toFixed(idx.id.includes('doom') ? 6 : 3)}.`,
          metricSymbol: idx.symbol,
          currentValue: idx.value.toFixed(idx.id.includes('doom') ? 6 : 3),
          thresholdValue: idx.threshold.toFixed(idx.id.includes('doom') ? 6 : 3),
          regulatoryCitation: idx.regulatoryMappings[0] || 'CFE-1.0 Article 9',
          timestamp: now,
          targetRoute: '/risk-indices'
        };

        newAlerts.push(toastItem);

        addAlertToHistoryRef.current({
          sector: 'Cross-Domain Systemic Mesh',
          shockVector: `${idx.name} Threshold Breach`,
          metricName: idx.symbol,
          breachValue: idx.value,
          thresholdCeiling: idx.threshold,
          severity: isCritical ? 'CRITICAL' : 'BREACH',
          status: 'ACTIVE',
          regulatoryCitation: idx.regulatoryMappings[0] || 'CFE-1.0 Article 9',
          mitigationAction: 'Telemetry containment buffer armed. Automated notification to supervisor college.'
        });
      }
    });

    // 2. Check Autonomous Agents drift
    liveAgents.forEach((agent: AutonomousAgent) => {
      if (agent.driftDelta >= 0.040) {
        const breachKey = `${agent.id}-drift-${Math.floor(agent.driftDelta * 1000)}`;
        if (!seenBreachesRef.current.has(breachKey)) {
          seenBreachesRef.current.add(breachKey);

          newAlerts.push({
            id: `toast-${Date.now()}-${agent.id}`,
            type: agent.driftDelta >= 0.045 ? 'CRITICAL' : 'ELEVATED',
            title: `Autonomous Agent Drift: ${agent.id}`,
            message: `${agent.id} (${agent.cluster}) operating at Δ_drift = ${agent.driftDelta.toFixed(3)}. Automated containment circuit active.`,
            metricSymbol: 'Δ_drift',
            currentValue: agent.driftDelta.toFixed(3),
            thresholdValue: '0.040',
            regulatoryCitation: 'EU AI Act Art. 14 / SR 11-7',
            timestamp: now,
            targetRoute: '/risk-indices'
          });

          addAlertToHistoryRef.current({
            sector: agent.cluster || 'Autonomous Market-Making AI',
            shockVector: `Autonomous Agent Drift: ${agent.id}`,
            metricName: 'Agent Drift Delta (Δdrift)',
            breachValue: agent.driftDelta,
            thresholdCeiling: 0.040,
            severity: agent.driftDelta >= 0.045 ? 'CRITICAL' : 'BREACH',
            status: 'ACTIVE',
            regulatoryCitation: 'EU AI Act Art. 14 / SR 11-7',
            mitigationAction: 'Automated sandboxing active on agent. Intervention verification queued.'
          });
        }
      }
    });

    // 3. Check Cross-Sector Contagion
    crossSectorRisks.forEach((sec) => {
      if (sec.contagionVelocity >= 80 && sec.status !== 'NOMINAL') {
        const breachKey = `${sec.sector}-${sec.contagionVelocity}`;
        if (!seenBreachesRef.current.has(breachKey)) {
          seenBreachesRef.current.add(breachKey);

          newAlerts.push({
            id: `toast-${Date.now()}-${sec.sector}`,
            type: 'CRITICAL',
            title: `Contagion Velocity Alert: ${sec.sector}`,
            message: `Cross-sector transmission velocity at ${sec.contagionVelocity}/100 with exposure of $${(sec.exposureBln / 1000).toFixed(2)}T.`,
            metricSymbol: 'C_VEL',
            currentValue: `${sec.contagionVelocity}%`,
            thresholdValue: '75%',
            regulatoryCitation: 'Basel III Pillar 2 / Macroprudential Buffer',
            timestamp: now,
            targetRoute: '/dashboard'
          });

          addAlertToHistoryRef.current({
            sector: sec.sector,
            shockVector: 'Flash Contagion Acceleration',
            metricName: 'Contagion Velocity (C_VEL)',
            breachValue: sec.contagionVelocity,
            thresholdCeiling: 75,
            severity: 'CRITICAL',
            status: 'ACTIVE',
            regulatoryCitation: 'Basel III Pillar 2 / Macroprudential Buffer',
            mitigationAction: `Dynamic margin call escalator triggered across $${(sec.exposureBln / 1000).toFixed(2)}T exposure.`
          });
        }
      }
    });

    if (newAlerts.length > 0) {
      setToasts(prev => [...newAlerts, ...prev].slice(0, 4)); // keep max 4 toasts
      
      // Play subtle chime if audio enabled or preferred (reuse AudioContext to avoid exhaustion)
      if ((audioEnabled || preferences.enableSoundAlerts) && 'AudioContext' in window) {
        try {
          const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
            audioCtxRef.current = new AudioCtx();
          }
          const ctx = audioCtxRef.current;
          if (ctx.state === 'suspended') {
            void ctx.resume().catch(() => {});
          }
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
          osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15); // A5
          gain.gain.setValueAtTime(0.05, ctx.currentTime);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start();
          osc.stop(ctx.currentTime + 0.25);
        } catch {
          // ignore audio restriction
        }
      }
    }
  }, [liveRiskIndices, liveAgents, crossSectorRisks, isStreaming, isPaused, audioEnabled, preferences.enableSoundAlerts]);

  // Bounded FIFO prune for older breach keys (retains newest 25 active keys)
  useEffect(() => {
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      pruneBreachCache(seenBreachesRef.current, 50, 25);
    }, 45000);
    return () => clearInterval(timer);
  }, []);

  const handleDismiss = (id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  };

  const handleClearAll = () => {
    setToasts([]);
  };

  // Trigger test simulated breach for user inspection
  const handleSimulateTestAlert = () => {
    const testToast: SystemicToastAlert = {
      id: `toast-${Date.now()}-SIMULATED`,
      type: 'CRITICAL',
      title: 'Simulated Statutory Ceiling Breach: S_sys',
      message: 'Systemic risk index S_sys spiked to 0.362 against statutory ceiling of 0.350. Autonomous liquidity containment trigger evaluated.',
      metricSymbol: 'S_sys',
      currentValue: '0.362',
      thresholdValue: '0.350',
      regulatoryCitation: 'BCBS Macroprudential Policy & CFE-1.0',
      timestamp: new Date().toLocaleTimeString('en-US', { hour12: false }),
      targetRoute: '/risk-indices'
    };
    setToasts(prev => [testToast, ...prev].slice(0, 4));
  };

  if (toasts.length === 0) return null;

  return (
    <div 
      className="fixed bottom-4 right-4 z-40 flex flex-col gap-2 max-w-sm sm:max-w-md w-full pointer-events-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Toast Tray Control Header */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-gray-950/90 border border-gray-800 rounded-lg text-[10px] font-mono text-gray-400 pointer-events-auto backdrop-blur shadow-lg">
        <div 
          onClick={() => setIsMinimized(!isMinimized)}
          className="flex items-center gap-1.5 text-red-400 font-bold cursor-pointer hover:underline"
        >
          <Flame size={12} className="animate-pulse" />
          <span>LIVE RISK ALERTS ({toasts.length})</span>
          <span className="text-gray-500 text-[9px]">{isMinimized ? '[Expand]' : '[Collapse]'}</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setAudioEnabled(!audioEnabled)}
            className="text-gray-400 hover:text-white transition-colors"
            title={audioEnabled ? 'Mute Alert Chime' : 'Enable Alert Chime'}
          >
            {audioEnabled ? <Volume2 size={12} className="text-indigo-400" /> : <VolumeX size={12} />}
          </button>
          <button
            onClick={handleClearAll}
            className="text-gray-400 hover:text-red-400 transition-colors"
            title="Dismiss all active alerts"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Individual Alerts Stack (hidden if minimized) */}
      {!isMinimized && toasts.slice(0, 2).map((toast) => {
        const isCritical = toast.type === 'CRITICAL';
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto p-3.5 rounded-xl border backdrop-blur-md shadow-2xl transition-all animate-in slide-in-from-bottom-2 duration-200 ${
              isCritical
                ? 'bg-red-950/90 border-red-500/50 text-red-100 shadow-red-950/50'
                : 'bg-amber-950/90 border-amber-500/50 text-amber-100 shadow-amber-950/50'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className={`p-1 rounded-md ${
                  isCritical ? 'bg-red-500/20 text-red-400 animate-pulse' : 'bg-amber-500/20 text-amber-400'
                }`}>
                  <AlertTriangle size={14} />
                </div>
                <div>
                  <h4 className="font-mono font-bold text-xs leading-tight text-white">
                    {toast.title}
                  </h4>
                  <span className="text-[10px] font-mono text-gray-400">
                    {toast.timestamp} UTC • {toast.regulatoryCitation}
                  </span>
                </div>
              </div>

              <button
                onClick={() => handleDismiss(toast.id)}
                className="text-gray-400 hover:text-white p-1 rounded-md transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            <p className="text-xs text-gray-300 font-sans mt-2 leading-relaxed">
              {toast.message}
            </p>

            {/* Metric pill and Action */}
            <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-xs font-mono">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-400">Breach:</span>
                <span className="text-white font-bold bg-black/40 px-1.5 py-0.5 rounded border border-white/10 text-[11px]">
                  {toast.currentValue} &gt; {toast.thresholdValue}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => {
                    handleDismiss(toast.id);
                    setAlertHistoryDrawerOpen(true);
                  }}
                  className="px-2 py-1 rounded text-[11px] font-mono text-gray-300 hover:text-white bg-white/10 hover:bg-white/20 transition-colors"
                  title="Open Systemic Risk Alert History Drawer"
                >
                  History
                </button>
                <button
                  onClick={() => {
                    handleDismiss(toast.id);
                    navigate(toast.targetRoute);
                  }}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-bold transition-all ${
                    isCritical 
                      ? 'bg-red-600 hover:bg-red-500 text-white' 
                      : 'bg-amber-600 hover:bg-amber-500 text-white'
                  }`}
                >
                  <span>Inspect</span>
                  <ArrowRight size={11} />
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
