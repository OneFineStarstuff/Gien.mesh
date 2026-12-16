import React, { useState, useEffect, useRef, useMemo } from 'react';
import { DIGITAL_TWIN_PANELS, DRILLS_DATA } from '../data/mockData.ts';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { DigitalTwinTrajectorySvgChart } from '../components/charts/DigitalTwinTrajectorySvgChart.tsx';
import {
  DIGITAL_TWIN_SCENARIO_PRESETS,
  DigitalTwinScenarioPreset,
  simulateDigitalTwinScenario,
} from '../utils/digitalTwinSimulator.ts';
import {
  Binary,
  CheckCircle2,
  Play,
  RotateCcw,
  AlertTriangle,
  Clock,
  Terminal,
  Zap,
} from 'lucide-react';

export const DigitalTwinPage: React.FC = () => {
  const [activePanelId, setActivePanelId] = useState<string>('panel-13');
  const [scenarioPreset, setScenarioPreset] = useState<DigitalTwinScenarioPreset>('NOMINAL_REPLAY');
  const [shockIntensity, setShockIntensity] = useState<number>(1.0);
  const [circuitBreakerEnabled, setCircuitBreakerEnabled] = useState<boolean>(true);
  const [triggeredCount, setTriggeredCount] = useState<number>(0);

  const [isReplaying, setIsReplaying] = useState<boolean>(false);
  const [replaySuccess, setReplaySuccess] = useState<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const replayTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearReplayTimers = () => {
    replayTimersRef.current.forEach((t) => clearTimeout(t));
    replayTimersRef.current = [];
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearReplayTimers();
    };
  }, []);

  const activePanel =
    DIGITAL_TWIN_PANELS.find((p) => p.id === activePanelId) || DIGITAL_TWIN_PANELS[0];

  const simulation = useMemo(
    () =>
      simulateDigitalTwinScenario({
        panelId: activePanel.id,
        preset: scenarioPreset,
        shockIntensity,
        circuitBreakerEnabled,
      }),
    [activePanel.id, scenarioPreset, shockIntensity, circuitBreakerEnabled]
  );

  const handleTriggerReplay = () => {
    clearReplayTimers();
    setIsReplaying(true);
    setReplaySuccess(false);
    setTriggeredCount((c) => c + 1);
    const t1 = setTimeout(() => {
      if (!isMountedRef.current) return;
      setIsReplaying(false);
      setReplaySuccess(true);
      const t2 = setTimeout(() => {
        if (isMountedRef.current) setReplaySuccess(false);
      }, 3000);
      replayTimersRef.current.push(t2);
    }, 350);
    replayTimersRef.current = [t1];
  };

  const handleTriggerFailureScenario = () => {
    setScenarioPreset('SEVERE_SHOCK');
    setShockIntensity(1.4);
    setTriggeredCount((c) => c + 1);
    setReplaySuccess(true);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Supervisory Digital Twin &amp; Counterfactual Simulator
            </h1>
            <span className="text-xs font-mono text-indigo-400 font-semibold">
              Panels 13–15 · Simulated
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Deterministic counterfactual failure injection and SVG risk trajectory replay across G-SIFI contagion, multi-agent drift, and PQC shocks.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-lg text-xs font-mono">
          <Binary size={14} className="text-cyan-400" aria-hidden="true" />
          <span className="text-cyan-400">Determinism Verified: 100%</span>
        </div>
      </div>

      {/* Panel Selector Tabs (Panels 13–15) */}
      <div
        role="tablist"
        aria-label="Supervisory Digital Twin Panels"
        className="flex flex-col sm:flex-row items-stretch sm:items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono gap-1"
      >
        {DIGITAL_TWIN_PANELS.map((panel) => (
          <button
            key={panel.id}
            type="button"
            role="tab"
            aria-selected={activePanelId === panel.id}
            data-testid={`dt-tab-${panel.id}`}
            onClick={() => setActivePanelId(panel.id)}
            className={`flex-1 py-2.5 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all whitespace-nowrap ${
              activePanelId === panel.id
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <span className="text-[11px] opacity-80">Panel {panel.panelNumber}</span>
            <span className="truncate">{panel.title}</span>
          </button>
        ))}
      </div>

      {/* Active Panel Simulator View */}
      <div className="bg-gray-950 border border-gray-800 rounded-xl p-6 space-y-6 shadow-2xl">
        {/* Panel Header & Action Controls */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-800">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-mono text-indigo-400 font-bold">
                PANEL {activePanel.panelNumber} SIMULATOR
              </span>
              <span className="text-gray-600">|</span>
              <h2 className="text-lg font-bold text-white font-sans">{activePanel.scenarioName}</h2>
              <StatusBadge status={activePanel.determinismStatus} size="xs" />
            </div>
            <p className="text-xs text-gray-400 font-sans mt-1">{activePanel.description}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="trigger-failure-scenario-btn"
              onClick={handleTriggerFailureScenario}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Zap size={14} aria-hidden="true" />
              <span>Trigger Failure Scenario</span>
            </button>

            <button
              type="button"
              data-testid="execute-replay-btn"
              onClick={handleTriggerReplay}
              disabled={isReplaying}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
            >
              {isReplaying ? (
                <>
                  <RotateCcw size={14} className="animate-spin" aria-hidden="true" />
                  <span>Executing Replay...</span>
                </>
              ) : (
                <>
                  <Play size={14} aria-hidden="true" />
                  <span>{replaySuccess ? 'Replay Verified' : 'Execute Replay'}</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Interactive Failure Scenario Configuration Controls */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl bg-gray-900 border border-gray-800 font-mono text-xs">
          <div>
            <label htmlFor="dt-scenario-select" className="block text-gray-300 font-semibold mb-1.5">
              Failure Scenario Preset
            </label>
            <select
              id="dt-scenario-select"
              data-testid="dt-scenario-select"
              value={scenarioPreset}
              onChange={(e) => setScenarioPreset(e.target.value as DigitalTwinScenarioPreset)}
              className="w-full bg-black border border-gray-700 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              {DIGITAL_TWIN_SCENARIO_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="dt-shock-intensity" className="block text-gray-300 font-semibold mb-1.5">
              Shock Intensity Multiplier ({shockIntensity.toFixed(1)}x)
            </label>
            <input
              id="dt-shock-intensity"
              data-testid="dt-shock-intensity"
              type="range"
              min={0.5}
              max={2.0}
              step={0.1}
              value={shockIntensity}
              onChange={(e) => setShockIntensity(Number(e.target.value))}
              className="w-full accent-indigo-500 mt-1.5"
            />
          </div>

          <div className="flex items-center justify-between gap-3 bg-black/50 border border-gray-800 rounded-lg px-3 py-2">
            <div>
              <label htmlFor="dt-circuit-breaker" className="font-semibold text-gray-200 block">
                Automated Circuit Breaker
              </label>
              <span className="text-[11px] text-gray-400">
                {circuitBreakerEnabled ? 'Firebreak containment armed' : 'Bypassed (escalation mode)'}
              </span>
            </div>
            <input
              id="dt-circuit-breaker"
              data-testid="dt-circuit-breaker"
              type="checkbox"
              checked={circuitBreakerEnabled}
              onChange={(e) => setCircuitBreakerEnabled(e.target.checked)}
              className="h-4 w-4 accent-indigo-500 cursor-pointer"
            />
          </div>
        </div>

        {/* SVG Trajectory Visualization */}
        <DigitalTwinTrajectorySvgChart simulation={simulation} />

        {/* Dynamic KPI Readouts */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono text-xs tabular-nums">
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg space-y-1">
            <span className="text-gray-400 block text-[11px]">Peak S_sys / G-SRI</span>
            <span data-testid="dt-kpi-peaks" className="text-amber-300 font-bold text-sm">
              {simulation.peakS_sys.toFixed(3)} / {simulation.peakG_SRI.toFixed(3)}
            </span>
          </div>

          <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg space-y-1">
            <span className="text-gray-400 block text-[11px]">Peak {simulation.secondaryLabel}</span>
            <span className="text-cyan-300 font-bold text-sm">
              {simulation.peakSecondary.toFixed(3)}
            </span>
          </div>

          <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg space-y-1">
            <span className="text-gray-400 block text-[11px]">Recovery Time</span>
            <span data-testid="dt-kpi-recovery" className="text-emerald-400 font-bold text-sm">
              {simulation.recoveryTimeLabel}
            </span>
          </div>

          <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg space-y-1">
            <span className="text-gray-400 block text-[11px]">Containment Outcome</span>
            <span
              data-testid="dt-kpi-outcome"
              className={`font-bold text-sm ${
                simulation.containmentStatus === 'BREACH_ESCALATED'
                  ? 'text-red-400'
                  : simulation.containmentStatus === 'ELEVATED_RECOVERY'
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }`}
            >
              {simulation.containmentStatus}
            </span>
          </div>
        </div>

        {/* Expected vs Simulated Execution Outcome */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-gray-900/80 border border-gray-800 rounded-xl space-y-2">
            <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-wider block">
              Expected Stress Envelope
            </span>
            <p className="text-xs text-gray-300 font-sans leading-relaxed">
              {simulation.expectedSummary}
            </p>
          </div>

          <div
            className={`p-4 border rounded-xl space-y-2 ${
              simulation.containmentStatus === 'BREACH_ESCALATED'
                ? 'bg-red-950/20 border-red-500/40'
                : 'bg-emerald-950/15 border-emerald-500/35'
            }`}
          >
            <span
              className={`text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                simulation.containmentStatus === 'BREACH_ESCALATED'
                  ? 'text-red-300'
                  : 'text-emerald-400'
              }`}
            >
              {simulation.containmentStatus === 'BREACH_ESCALATED' ? (
                <AlertTriangle size={13} aria-hidden="true" />
              ) : (
                <CheckCircle2 size={13} aria-hidden="true" />
              )}
              <span>Simulated Execution Outcome {triggeredCount > 0 ? `(Run #${triggeredCount})` : ''}</span>
            </span>
            <p className="text-xs text-gray-200 font-sans leading-relaxed">
              {simulation.actualSummary}
            </p>
          </div>
        </div>

        {/* Execution Log Stream */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-mono font-bold text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              <Terminal size={14} className="text-indigo-400" aria-hidden="true" />
              <span>Intervention Proof Verifier Smart Contract Logs</span>
            </span>
            <span className="text-[11px] font-mono text-gray-500">
              Replay Hash: {simulation.replayHash}
            </span>
          </div>
          <div className="bg-black p-3.5 rounded-lg border border-gray-800 font-mono text-xs text-gray-300 space-y-1 max-h-40 overflow-y-auto">
            {simulation.contractLogs.map((log, i) => (
              <div key={i} className="text-emerald-400/90">
                {log}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* DRILL-042–045 Status Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-800 flex justify-between items-center">
          <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
            <Clock size={16} className="text-indigo-400" aria-hidden="true" />
            <span>Supervisory Stress-Test Drills &amp; Choreography (DRILL-042–045)</span>
          </h3>
          <span className="text-xs font-mono text-gray-400">Quarterly Stress Program</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="bg-gray-950/80 text-gray-400 border-b border-gray-800 uppercase text-[10px]">
                <th className="p-3">Drill ID</th>
                <th className="p-3">Stress Scenario</th>
                <th className="p-3">Status</th>
                <th className="p-3">Start Timestamp</th>
                <th className="p-3">Duration</th>
                <th className="p-3">Outcome Score</th>
                <th className="p-3">Audit Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 text-gray-300 tabular-nums">
              {DRILLS_DATA.map((drill) => (
                <tr key={drill.id} className="hover:bg-gray-800/40">
                  <td className="p-3 font-bold text-white">{drill.id}</td>
                  <td className="p-3 font-sans text-gray-200">{drill.scenario}</td>
                  <td className="p-3">
                    <StatusBadge status={drill.status} size="xs" />
                  </td>
                  <td className="p-3 text-gray-400">{drill.startTime}</td>
                  <td className="p-3">{drill.durationMinutes} min</td>
                  <td className="p-3">
                    <span className={`font-bold ${drill.outcomeScore >= 90 ? 'text-emerald-400' : 'text-gray-500'}`}>
                      {drill.outcomeScore > 0 ? `${drill.outcomeScore}%` : '—'}
                    </span>
                  </td>
                  <td className="p-3 text-indigo-400">{drill.lessonsLearnedRef}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
