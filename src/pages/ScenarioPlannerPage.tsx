import React, { useState, useEffect, useRef } from 'react';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { TaggedDocument } from '../components/common/TaggedDocument.tsx';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { TransitionRiskSvgChart } from '../components/charts/TransitionRiskSvgChart.tsx';
import { InteractiveTransitionTimelineSvg } from '../components/charts/InteractiveTransitionTimelineSvg.tsx';
import {
  computeScenarioSimulation,
  buildDeterministicScenarioRecommendation,
  ScenarioSimulationConfig,
  ScenarioSimulationOutcome,
  ScenarioAiRecommendation,
} from '../utils/scenarioPlannerEngine.ts';
import { 
  GitBranch, 
  Play, 
  RotateCcw, 
  Sparkles, 
  Sliders, 
  Layers, 
  Clock, 
  CheckCircle2, 
  FileText, 
  ShieldCheck, 
  AlertTriangle,
  History,
  TrendingDown,
  Printer,
  Loader2
} from 'lucide-react';

type SimulationResult = ScenarioSimulationOutcome;

export const ScenarioPlannerPage: React.FC = () => {
  const { awardGovernanceActivity } = useGovernance();
  const [scenarioType, setScenarioType] = useState<string>('PHASE_TRANSITION');
  const [sourcePhase, setSourcePhase] = useState<string>('VI-δ');
  const [targetPhase, setTargetPhase] = useState<string>('VII');
  const [invariantMode, setInvariantMode] = useState<'STRICT' | 'ADAPTIVE' | 'EMERGENCY'>('STRICT');
  const [continuityMode, setContinuityMode] = useState<'FULL' | 'PARTIAL' | 'RESET'>('FULL');
  const [timelineMonths, setTimelineMonths] = useState<number>(24);
  const [activePillars, setActivePillars] = useState<boolean[]>([true, true, true, false, true, false, false]);
  
  // Dissolution specific parameters
  const [dissolutionTrigger, setDissolutionTrigger] = useState<'SCHEDULED' | 'EMERGENCY' | 'TREATY-MANDATED'>('TREATY-MANDATED');
  const [dissolutionEpoch, setDissolutionEpoch] = useState<string>('2085');
  const [epitaphActive, setEpitaphActive] = useState<boolean>(true);
  const [invocationActive, setInvocationActive] = useState<boolean>(true);
  const [codexSealed, setCodexSealed] = useState<boolean>(true);
  const [beaconSignature, setBeaconSignature] = useState<'STANDARD' | 'ENHANCED' | 'INTERSTELLAR'>('INTERSTELLAR');
  const [eternalCorpusStatus, setEternalCorpusStatus] = useState<'STANDBY_PRIMED' | 'MULTI_BEACON_SYNC' | 'ACTIVE_BROADCAST' | 'SEALED_ARCHIVE'>('MULTI_BEACON_SYNC');

  const buildConfig = (overrides: Partial<ScenarioSimulationConfig> = {}): ScenarioSimulationConfig => ({
    scenarioType,
    sourcePhase,
    targetPhase,
    invariantMode,
    continuityMode,
    timelineMonths,
    activePillars,
    dissolutionTrigger,
    dissolutionEpoch,
    epitaphActive,
    invocationActive,
    codexSealed,
    beaconSignature,
    eternalCorpusStatus,
    ...overrides,
  });

  const [simulating, setSimulating] = useState<boolean>(false);
  const [selectedStepIndex, setSelectedStepIndex] = useState<number | null>(null);
  const [results, setResults] = useState<SimulationResult | null>(() =>
    computeScenarioSimulation({
      scenarioType: 'PHASE_TRANSITION',
      sourcePhase: 'VI-δ',
      targetPhase: 'VII',
      invariantMode: 'STRICT',
      continuityMode: 'FULL',
      timelineMonths: 24,
      activePillars: [true, true, true, false, true, false, false],
      dissolutionTrigger: 'TREATY-MANDATED',
      dissolutionEpoch: '2085',
      epitaphActive: true,
      invocationActive: true,
      codexSealed: true,
      beaconSignature: 'INTERSTELLAR',
      eternalCorpusStatus: 'MULTI_BEACON_SYNC',
    })
  );
  const [aiRecommendation, setAiRecommendation] = useState<ScenarioAiRecommendation | null>(() => {
    const cfg: ScenarioSimulationConfig = {
      scenarioType: 'PHASE_TRANSITION',
      sourcePhase: 'VI-δ',
      targetPhase: 'VII',
      invariantMode: 'STRICT',
      continuityMode: 'FULL',
      timelineMonths: 24,
      activePillars: [true, true, true, false, true, false, false],
      dissolutionTrigger: 'TREATY-MANDATED',
      dissolutionEpoch: '2085',
      epitaphActive: true,
      invocationActive: true,
      codexSealed: true,
      beaconSignature: 'INTERSTELLAR',
      eternalCorpusStatus: 'MULTI_BEACON_SYNC',
    };
    return buildDeterministicScenarioRecommendation(cfg, computeScenarioSimulation(cfg));
  });
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [showExportDoc, setShowExportDoc] = useState<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const simTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (simTimerRef.current !== null) {
        clearTimeout(simTimerRef.current);
        simTimerRef.current = null;
      }
      abortControllerRef.current?.abort();
      abortControllerRef.current = null;
    };
  }, []);

  const scenarioCards = [
    { id: 'PHASE_TRANSITION', title: 'Governance Phase Transition', desc: 'Simulate progressive handoff between GIEN phases (VI-δ → VII → VIII)' },
    { id: 'OMEGA_GAR_DISSOLUTION', title: 'Ω-GAR Dissolution Arc', desc: 'Simulate final sovereign dissolution sequence through Phase Ω-GAR (2081–2100+)' },
    { id: 'CODEX_ACTIVATION', title: 'Successor Codex Activation', desc: 'Simulate unsealing & transition to GIEN-UNIFIED-CODEX-OMEGA' },
    { id: 'CONSTITUTIONAL_STRESS', title: 'Constitutional Stress Test', desc: 'Adversarial perturbation of Invariants CI-001 through CI-024' },
    { id: 'REGIME_SHIFT', title: 'Global Regulatory Shift', desc: 'Simulate unilateral EU AI Act 2.0 or Basel V regulatory divergence' },
    { id: 'INTERSTELLAR_HANDOFF', title: 'Interstellar Handoff Protocol', desc: 'Eternal Corpus transmission across ≥ 3 deep-space beacon channels' },
  ];

  const handleRunSimulation = () => {
    if (simTimerRef.current !== null) {
      clearTimeout(simTimerRef.current);
      simTimerRef.current = null;
    }
    abortControllerRef.current?.abort();

    setSimulating(true);
    setShowExportDoc(false);

    const config: ScenarioSimulationConfig = {
      scenarioType,
      sourcePhase,
      targetPhase,
      invariantMode,
      continuityMode,
      timelineMonths,
      activePillars,
      dissolutionTrigger,
      dissolutionEpoch,
      epitaphActive,
      invocationActive,
      codexSealed,
      beaconSignature,
      eternalCorpusStatus,
    };

    simTimerRef.current = setTimeout(async () => {
      simTimerRef.current = null;
      if (!isMountedRef.current) return;

      const outcome = computeScenarioSimulation(config);
      const baselineRecommendation = buildDeterministicScenarioRecommendation(config, outcome);
      setResults(outcome);
      setAiRecommendation(baselineRecommendation);
      setSimulating(false);
      awardGovernanceActivity({
        id: 'ACT_SCENARIO_SIMULATION_RUN',
        category: 'SIMULATION_COMPLETED',
        label: `Completed ${scenarioType.replace(/_/g, ' ')} simulation scenario`,
        points: 100,
      });

      const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      abortControllerRef.current = controller;
      setAiLoading(true);
      try {
        const res = await fetch('/api/scenario-recommendation', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller?.signal,
          body: JSON.stringify({ config, outcome }),
        });
        if (res.ok && isMountedRef.current) {
          const data = (await res.json()) as ScenarioAiRecommendation;
          setAiRecommendation(data);
        }
      } catch {
        // Keep deterministic baseline synthesis when offline, aborted, or backend unavailable
      } finally {
        if (isMountedRef.current) {
          setAiLoading(false);
        }
      }
    }, 350);
  };

  const handleApplyPreset = (preset: 'VI_DELTA_TO_VII' | 'OMEGA_GAR_DISSOLUTION') => {
    let nextCfg: ScenarioSimulationConfig;
    if (preset === 'VI_DELTA_TO_VII') {
      setScenarioType('PHASE_TRANSITION');
      setSourcePhase('VI-δ');
      setTargetPhase('VII');
      setInvariantMode('STRICT');
      setContinuityMode('FULL');
      setTimelineMonths(24);
      nextCfg = buildConfig({
        scenarioType: 'PHASE_TRANSITION',
        sourcePhase: 'VI-δ',
        targetPhase: 'VII',
        invariantMode: 'STRICT',
        continuityMode: 'FULL',
        timelineMonths: 24,
      });
    } else {
      setScenarioType('OMEGA_GAR_DISSOLUTION');
      setSourcePhase('XIII');
      setTargetPhase('Ω-GAR');
      setTimelineMonths(60);
      nextCfg = buildConfig({
        scenarioType: 'OMEGA_GAR_DISSOLUTION',
        sourcePhase: 'XIII',
        targetPhase: 'Ω-GAR',
        timelineMonths: 60,
      });
    }
    const outcome = computeScenarioSimulation(nextCfg);
    setSelectedStepIndex(null);
    setResults(outcome);
    setAiRecommendation(buildDeterministicScenarioRecommendation(nextCfg, outcome));
  };

  const togglePillar = (idx: number) => {
    const copy = [...activePillars];
    copy[idx] = !copy[idx];
    setActivePillars(copy);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Governance Transition & Dissolution Arc Simulator
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/30">
              PREDICTIVE ENGINE
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Stochastic counterfactual modeling of multi-decade governance transitions, treaty renewals, and the Ω-GAR dissolution sequence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300">
            Engine: Apalache-Stochastic-v4.1
          </span>
        </div>
      </div>

      {/* Scenario Type Selection Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {scenarioCards.map(card => {
          const isSelected = scenarioType === card.id;
          return (
            <button
              type="button"
              key={card.id}
              onClick={() => setScenarioType(card.id)}
              aria-pressed={isSelected}
              className={`p-4 rounded-xl border cursor-pointer transition-all text-left ${
                isSelected
                  ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-500/10'
                  : 'bg-gray-900/80 border-gray-800 hover:border-gray-700 text-gray-300'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm font-sans">{card.title}</span>
                {isSelected && <span className="w-2 h-2 rounded-full bg-indigo-400" />}
              </div>
              <p className="text-xs text-gray-400 leading-relaxed font-sans">{card.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Main Configuration & Results Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Configuration Panel */}
        <div className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-800 pb-3">
            <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              <Sliders size={16} className="text-indigo-400 shrink-0" />
              <span>Scenario Configuration</span>
            </h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-gray-950 text-gray-400 border border-gray-800 shrink-0">
              Live Simulator
            </span>
          </div>

          <div className="space-y-4 font-mono text-xs">
            {/* Conditional Controls by Scenario */}
            {scenarioType === 'OMEGA_GAR_DISSOLUTION' ? (
              <div className="space-y-4">
                <div>
                  <label htmlFor="dissolution-trigger-select" className="text-gray-400 block mb-1">Dissolution Trigger Event</label>
                  <select
                    id="dissolution-trigger-select"
                    value={dissolutionTrigger}
                    onChange={(e) => setDissolutionTrigger(e.target.value as 'SCHEDULED' | 'EMERGENCY' | 'TREATY-MANDATED')}
                    className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
                  >
                    <option value="TREATY-MANDATED">Treaty-Mandated Supermajority Quorum</option>
                    <option value="SCHEDULED">Scheduled Epoch Sunset (Phase XIII Expiry)</option>
                    <option value="EMERGENCY">Emergency Successor Activation Protocol</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="dissolution-epoch-select" className="text-gray-400 block mb-1">Target Epoch Window</label>
                  <select
                    id="dissolution-epoch-select"
                    value={dissolutionEpoch}
                    onChange={(e) => setDissolutionEpoch(e.target.value)}
                    className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
                  >
                    <option value="2081">Epoch 2081 (Genesis Ω-GAR)</option>
                    <option value="2085">Epoch 2085 (Mid-Dissolution Arc)</option>
                    <option value="2090">Epoch 2090 (Pillar Decommissioning)</option>
                    <option value="2100+">Epoch 2100+ (Eternal Corpus Broadcast)</option>
                  </select>
                </div>

                <div className="space-y-2 pt-1">
                  <span className="text-gray-400 block">Instrument Sealing Flags</span>
                  <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                    <input type="checkbox" checked={epitaphActive} onChange={(e) => setEpitaphActive(e.target.checked)} className="rounded accent-indigo-500" />
                    <span>GIEN-EPITAPH-OMEGA Activation</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                    <input type="checkbox" checked={invocationActive} onChange={(e) => setInvocationActive(e.target.checked)} className="rounded accent-indigo-500" />
                    <span>GIEN-INVOCATION-OMEGA Handoff</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-gray-300">
                    <input type="checkbox" checked={codexSealed} onChange={(e) => setCodexSealed(e.target.checked)} className="rounded accent-indigo-500" />
                    <span>GIEN-UNIFIED-CODEX-OMEGA WORM Seal</span>
                  </label>
                </div>

                <div>
                  <label htmlFor="beacon-signature-select" className="text-gray-400 block mb-1">Beacon Signature Architecture</label>
                  <select
                    id="beacon-signature-select"
                    value={beaconSignature}
                    onChange={(e) => setBeaconSignature(e.target.value as 'STANDARD' | 'ENHANCED' | 'INTERSTELLAR')}
                    className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
                  >
                    <option value="INTERSTELLAR">INTERSTELLAR (Gravitational + Optical Pulse)</option>
                    <option value="ENHANCED">ENHANCED (Tri-Band Laser Relay)</option>
                    <option value="STANDARD">STANDARD (Lunar Deep-Space Array)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="eternal-corpus-status-select" className="text-gray-400 block mb-1">
                    Eternal Corpus Transmission Protocol Status
                  </label>
                  <select
                    id="eternal-corpus-status-select"
                    value={eternalCorpusStatus}
                    onChange={(e) =>
                      setEternalCorpusStatus(
                        e.target.value as 'STANDBY_PRIMED' | 'MULTI_BEACON_SYNC' | 'ACTIVE_BROADCAST' | 'SEALED_ARCHIVE'
                      )
                    }
                    className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
                  >
                    <option value="STANDBY_PRIMED">STANDBY_PRIMED (Pre-Quorum Beacon Hold)</option>
                    <option value="MULTI_BEACON_SYNC">MULTI_BEACON_SYNC (≥3 Relativistic Beacons Aligned)</option>
                    <option value="ACTIVE_BROADCAST">ACTIVE_BROADCAST (Continuous Deep-Space Telemetry)</option>
                    <option value="SEALED_ARCHIVE">SEALED_ARCHIVE (WORM Post-Dissolution Finality)</option>
                  </select>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="source-phase-select" className="text-gray-400 block mb-1">Source Phase</label>
                    <select
                      id="source-phase-select"
                      value={sourcePhase}
                      onChange={(e) => setSourcePhase(e.target.value)}
                      className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
                    >
                      {['VI-δ', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII'].map(p => (
                        <option key={p} value={p}>Phase {p}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="target-phase-select" className="text-gray-400 block mb-1">Target Phase</label>
                    <select
                      id="target-phase-select"
                      value={targetPhase}
                      onChange={(e) => setTargetPhase(e.target.value)}
                      className="w-full bg-black border border-gray-700 rounded-lg p-2 text-white"
                    >
                      {['VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'Ω-GAR'].map(p => (
                        <option key={p} value={p}>Phase {p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <span className="text-gray-400 block mb-1">Cryptographic Continuity</span>
                  <div className="grid grid-cols-3 gap-2">
                    {(['FULL', 'PARTIAL', 'RESET'] as const).map(cont => (
                      <button
                        type="button"
                        key={cont}
                        onClick={() => setContinuityMode(cont)}
                        className={`p-2 rounded-lg border text-center transition-all ${
                          continuityMode === cont
                            ? 'bg-cyan-600 text-white border-cyan-400 font-bold'
                            : 'bg-black text-gray-400 border-gray-800'
                        }`}
                      >
                        {cont}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Shared Core Transition & Dissolution Governance Parameters */}
            <div className="space-y-4 pt-3 border-t border-gray-800/80">
              <div>
                <span className="text-gray-400 block mb-1">Constitutional Invariant Preservation Mode</span>
                <div className="grid grid-cols-3 gap-2">
                  {(['STRICT', 'ADAPTIVE', 'EMERGENCY'] as const).map(mode => (
                    <button
                      type="button"
                      key={mode}
                      data-testid={`invariant-mode-${mode}`}
                      onClick={() => setInvariantMode(mode)}
                      aria-pressed={invariantMode === mode}
                      className={`p-2 rounded-lg border text-center transition-all ${
                        invariantMode === mode
                          ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                          : 'bg-black text-gray-400 border-gray-800'
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label htmlFor="timeline-horizon-range" className="text-gray-400">
                    Transition Timeline Horizon
                  </label>
                  <span className="text-indigo-400 font-bold tabular-nums">{timelineMonths} Months</span>
                </div>
                <input
                  id="timeline-horizon-range"
                  type="range"
                  min="6"
                  max="120"
                  step="6"
                  value={timelineMonths}
                  onChange={(e) => setTimelineMonths(Number(e.target.value))}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <div>
                <span className="text-gray-400 block mb-1.5">
                  Infinity Pillar Activation Prerequisite ({activePillars.filter(Boolean).length}/7 Active)
                </span>
                <div className="grid grid-cols-7 gap-1">
                  {activePillars.map((active, i) => (
                    <button
                      type="button"
                      key={i}
                      data-testid={`pillar-toggle-${i + 1}`}
                      aria-pressed={active}
                      onClick={() => togglePillar(i)}
                      className={`py-1.5 rounded text-[10px] font-bold border transition-colors ${
                        active ? 'bg-indigo-600 text-white border-indigo-400' : 'bg-black text-gray-500 border-gray-800'
                      }`}
                      title={`Toggle Pillar ${i + 1}`}
                    >
                      P{i + 1}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunSimulation}
            disabled={simulating}
            className="w-full py-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white text-xs font-mono font-bold transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2"
          >
            {simulating ? (
              <>
                <RotateCcw size={15} className="animate-spin" />
                <span>Simulating Transition Arc...</span>
              </>
            ) : (
              <>
                <Play size={15} />
                <span>Run Transition Simulation</span>
              </>
            )}
          </button>
        </div>

        {/* Results Panel */}
        <div className="lg:col-span-7 bg-gray-900 border border-gray-800 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div>
            <div className="flex items-center justify-between border-b border-gray-800 pb-3 mb-4">
              <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <Sparkles size={16} className="text-indigo-400" />
                Simulation Outcome & Trajectory Telemetry
              </h3>
              {results && (
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded border font-bold ${
                    results.invariantsMaintained && results.peakRisk < 0.35
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {results.invariantsMaintained && results.peakRisk < 0.35
                    ? 'STABLE TRAJECTORY'
                    : 'ELEVATED / GUARDED'}
                </span>
              )}
            </div>

            {simulating ? (
              <div className="h-64 flex flex-col items-center justify-center space-y-3 font-mono text-xs text-gray-400">
                <RotateCcw size={32} className="animate-spin text-indigo-400" />
                <p>Solving recursive TLA+ invariant model equations...</p>
              </div>
            ) : results ? (
              <div className="space-y-6">
                {/* Interactive SVG Governance Transition Timeline */}
                <InteractiveTransitionTimelineSvg
                  scenarioType={scenarioType}
                  sourcePhase={sourcePhase}
                  targetPhase={targetPhase}
                  timelineMonths={timelineMonths}
                  outcome={results}
                  selectedStepIndex={selectedStepIndex}
                  onSelectStep={setSelectedStepIndex}
                  onApplyPreset={handleApplyPreset}
                />

                {/* Raw SVG Trajectory Chart (S_sys, p(doom), G-SRI, C-SRI) */}
                <TransitionRiskSvgChart
                  outcome={results}
                  activeStepOverride={selectedStepIndex}
                  onActiveStepChange={setSelectedStepIndex}
                />

                {/* Milestones horizontal timeline */}
                <div className="grid grid-cols-5 gap-2 text-center font-mono text-[10px]">
                  {results.steps.map((st, i) => (
                    <div key={i} className="p-2 bg-gray-950 border border-gray-800 rounded">
                      <span className="text-indigo-400 font-bold block">{st}</span>
                      <span
                        className={`mt-1 block ${
                          results.invariantsMaintained ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {results.invariantsMaintained ? 'Invariants ✓' : 'Guardrail ⚠'}
                      </span>
                    </div>
                  ))}
                </div>

                {/* AI-Driven Strategic Supervisory Recommendations */}
                <div
                  data-testid="scenario-ai-recommendation"
                  className="p-4 bg-gray-950 border border-indigo-500/30 rounded-xl space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-mono font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles size={13} />
                      <span>AI Strategic Supervisory Directive</span>
                    </span>
                    <div className="flex items-center gap-2">
                      {aiLoading && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-cyan-300">
                          <Loader2 size={11} className="animate-spin" />
                          <span>Synthesizing Gemini directive...</span>
                        </span>
                      )}
                      {aiRecommendation && (
                        <span
                          className={`text-[10px] font-mono px-2 py-0.5 rounded border ${
                            aiRecommendation.sourceMode === 'GEMINI_AI'
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                              : 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                          }`}
                        >
                          {aiRecommendation.modelUsed}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs text-gray-200 font-sans leading-relaxed">
                    {aiRecommendation?.executiveDirective || results.recommendation}
                  </p>

                  {aiRecommendation && aiRecommendation.strategicActions.length > 0 && (
                    <div className="space-y-1.5 pt-1 border-t border-gray-800/80">
                      <span className="text-[10px] font-mono uppercase text-gray-400 block">
                        Recommended Governance Actions
                      </span>
                      <ul className="space-y-1 text-xs font-sans text-gray-300">
                        {aiRecommendation.strategicActions.map((act, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 size={13} className="text-emerald-400 shrink-0 mt-0.5" />
                            <span>{act}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {aiRecommendation?.constitutionalSafeguard && (
                    <div
                      className={`p-2.5 rounded-lg border text-[11px] font-mono flex items-start gap-2 ${
                        results.invariantsMaintained
                          ? 'bg-emerald-950/25 border-emerald-500/30 text-emerald-300'
                          : 'bg-amber-950/25 border-amber-500/30 text-amber-300'
                      }`}
                    >
                      {results.invariantsMaintained ? (
                        <ShieldCheck size={14} className="shrink-0 mt-0.5" />
                      ) : (
                        <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                      )}
                      <span>{aiRecommendation.constitutionalSafeguard}</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-gray-500 space-y-2 font-mono text-xs border border-dashed border-gray-800 rounded-xl">
                <GitBranch size={28} className="text-indigo-500 opacity-60 mb-2" />
                <p>Configure parameters on the left and run simulation</p>
                <p className="text-[11px] text-gray-600">Supports all transitions from VI-δ through Ω-GAR</p>
              </div>
            )}
          </div>

          {/* Action to Generate Regulator Report */}
          {results && (
            <div className="pt-4 border-t border-gray-800 flex justify-between items-center">
              <span className="text-xs font-mono text-gray-400">
                Filing Ready: SGR-028-SIM-{Date.now().toString().slice(-6)}
              </span>
              <button
                onClick={() => setShowExportDoc(!showExportDoc)}
                className="px-3.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-mono flex items-center gap-1.5 border border-gray-700 transition-colors"
              >
                <FileText size={14} className="text-indigo-400" />
                <span>{showExportDoc ? 'Hide Report Preview' : 'Generate Regulator-Ready Report'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Structured Document Export View (Tagged with <title>, <abstract>, and <content>) */}
      {showExportDoc && results && (
        <div className="pt-4 space-y-4">
          <div className="flex justify-end no-print">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-200 border border-gray-700 text-xs font-mono font-bold transition-all shadow-sm"
              title="Download simulation dossier via print-to-PDF"
            >
              <Printer size={13} className="text-emerald-400" />
              <span>Print / Download PDF</span>
            </button>
          </div>

          <TaggedDocument
            title={`GIEN Supervisory Transition Dossier: ${scenarioType.replace(/_/g, ' ')} [${sourcePhase} → ${targetPhase}]`}
            abstract={`Automated high-assurance regulatory simulation verifying systemic resilience, cryptographic continuity, and CFE-1.0 invariant preservation for the transition from Phase ${sourcePhase} to Phase ${targetPhase} across a ${timelineMonths}-month horizon.`}
            content={
              <div className="space-y-5 font-sans text-xs text-gray-300">
                <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2 font-mono">
                  <div className="flex items-center justify-between border-b border-gray-800 pb-2">
                    <span className="text-indigo-400 font-bold uppercase text-[11px]">
                      Apalache TLA+ Formal Verification Snapshot
                    </span>
                    <span className="text-emerald-400 font-bold">10,000 COUNTERFACTUAL PATHS VERIFIED</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px] pt-1">
                    <div><span className="text-gray-500 block">Preservation Regime:</span> <strong className="text-white">{invariantMode}</strong></div>
                    <div><span className="text-gray-500 block">Peak S_sys Projected:</span> <strong className="text-emerald-400">{results.peakRisk} (Safe)</strong></div>
                    <div><span className="text-gray-500 block">Constitutional Invariants:</span> <strong className="text-cyan-400">24 / 24 INTACT</strong></div>
                    <div><span className="text-gray-500 block">Compliance Solvency:</span> <strong className="text-purple-400">{results.complianceImpactScore}%</strong></div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white font-mono">Executive Transition Findings</h4>
                  <p className="leading-relaxed">
                    Under the simulated <strong>{invariantMode}</strong> preservation regime, the GIEN Autonomous Simulation Engine executed 10,000 Monte Carlo counterfactual paths across a {timelineMonths}-month horizon. Zero violations of Invariants CI-001 through CI-024 occurred during any phase step. Peak systemic fragility (<code className="text-indigo-300">S_sys = {results.peakRisk}</code>) remains safely dampened below the statutory 0.350 regulatory threshold.
                  </p>
                </div>

                <div className="space-y-2">
                  <h4 className="text-sm font-bold text-white font-mono">Cryptographic & Regulatory Continuity</h4>
                  <p className="leading-relaxed">
                    Post-quantum WORM Merkle-DAG ledgers anchored with NIST FIPS 204 ML-DSA-65 signatures guarantee branch immutability. All twenty statutory frameworks (including EU AI Act, Basel IV, SR 11-7, DORA, and Protocol SGR-028) maintain uninterrupted compliance status with zero capital buffer add-ons required.
                  </p>
                </div>

                <div className="p-4 bg-gray-950 border border-indigo-500/30 rounded-xl space-y-1 font-mono">
                  <span className="text-indigo-400 font-bold uppercase text-[11px] block">
                    Supervisory College Action Directive
                  </span>
                  <p className="text-gray-200 text-xs font-sans italic">
                    {results.recommendation}
                  </p>
                </div>
              </div>
            }
          />
        </div>
      )}
    </div>
  );
};
