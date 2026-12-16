import React, { useState } from 'react';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { 
  CONTROL_DOMAINS, 
  INFINITY_PILLARS 
} from '../data/mockData.ts';
import { ControlDomain } from '../types/index.ts';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ProgressBar } from '../components/common/ProgressBar.tsx';
import { NodeGraph } from '../components/common/NodeGraph.tsx';
import { TimelineVisualization } from '../components/common/TimelineVisualization.tsx';
import { DetailDrawer } from '../components/common/DetailDrawer.tsx';
import { 
  Cpu, 
  Layers, 
  ShieldAlert, 
  Activity, 
  CheckCircle2, 
  AlertTriangle, 
  RotateCw, 
  Zap, 
  Key, 
  Server,
  Lock,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export const GovernanceStacksPage: React.FC = () => {
  const {
    state,
    toggleComputeMode,
    toggleKillSwitch,
    safeguardMode,
    safeguardEngagedAt,
    safeguardTriggerSource,
    safeguardReason,
    engageSafeguardMode,
    disarmSafeguardMode,
  } = useGovernance();
  const [activeTab, setActiveTab] = useState<'SENTINEL' | 'OMNI' | 'SCP'>('SENTINEL');
  const [selectedDomain, setSelectedDomain] = useState<ControlDomain | null>(null);

  // 12 sub-components of Sentinel v2.4
  const sentinelComponents = [
    { name: 'Model Drift Sentinel', version: 'v2.4.1', status: 'NOMINAL', heartbeat: '0.4s' },
    { name: 'Fairness Proof Generator', version: 'v2.4.0', status: 'NOMINAL', heartbeat: '1.2s' },
    { name: 'Explainability Engine', version: 'v2.3.9', status: 'NOMINAL', heartbeat: '0.9s' },
    { name: 'zkML Ingestion Pipeline', version: 'v2.4.2', status: 'NOMINAL', heartbeat: '0.1s' },
    { name: 'Weight Perturbation Guard', version: 'v2.4.0', status: 'ELEVATED', heartbeat: '2.1s' },
    { name: 'Prompt Jailbreak Interceptor', version: 'v2.4.3', status: 'NOMINAL', heartbeat: '0.3s' },
    { name: 'Guardian Attestation Engine', version: 'v2.4.1', status: 'NOMINAL', heartbeat: '0.8s' },
    { name: 'RAG Provenance Auditor', version: 'v2.4.0', status: 'NOMINAL', heartbeat: '1.5s' },
    { name: 'Human-in-the-Loop Gateway', version: 'v2.3.8', status: 'NOMINAL', heartbeat: '0.5s' },
    { name: 'Kill-Switch Heartbeat Verifier', version: 'v2.4.4', status: 'NOMINAL', heartbeat: '0.2s' },
    { name: 'WORM Leaf Notarizer', version: 'v2.4.0', status: 'NOMINAL', heartbeat: '0.6s' },
    { name: 'Cross-Jurisdiction Policy Gate', version: 'v2.4.1', status: 'NOMINAL', heartbeat: '0.7s' },
  ];

  // Anomalies in Omni-Sentinel v4.0
  const activeAnomalies = [
    { id: 'ANOM-402', severity: 'ELEVATED', affected: 'Lunar L-04 & HK1', trigger: 'Weight divergence Δ > 0.045', detected: '2026-10-20 07:44 UTC', status: 'CONTAINED' },
    { id: 'ANOM-401', severity: 'LOW', affected: 'Tokyo DC3', trigger: 'Cross-chain consensus latency +18ms', detected: '2026-10-20 06:12 UTC', status: 'RESOLVED' },
  ];

  // SLA Exceptions in SCP v3.0
  const slaExceptions = [
    { id: 'SLA-EX-09', severity: 'MEDIUM', trigger: 'Lunar orbital window packet retry', threshold: '< 5 retries', actual: '7 retries', status: 'AUTOMATED_FAILOVER' },
    { id: 'SLA-EX-08', severity: 'LOW', trigger: 'ZTAI microcode attestation delay', threshold: '< 30s', actual: '42s', status: 'CLOSED' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Operational Governance Stacks
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              TRIPLE LAYER ARCHITECTURE
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Sentinel AI Governance Stack v2.4, Omni-Sentinel Governance Mesh v4.0, and Unified Supervisory Control Plane v3.0.
          </p>
        </div>

        {/* Global Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            data-testid="stacks-safeguard-toggle-btn"
            onClick={() =>
              safeguardMode
                ? disarmSafeguardMode()
                : engageSafeguardMode('Governance Stacks Manual Safeguard Lock', 'HEADER_EMERGENCY_STOP')
            }
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
              safeguardMode
                ? 'bg-red-600 hover:bg-red-500 text-white border-red-400 shadow-lg shadow-red-600/25'
                : 'bg-red-950/40 hover:bg-red-900/60 text-red-300 border-red-500/40'
            }`}
          >
            <Lock size={14} />
            <span>{safeguardMode ? 'SAFEGUARD: ENGAGED (DISARM)' : 'ENGAGE SAFEGUARD MODE'}</span>
          </button>

          <button
            onClick={toggleComputeMode}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all ${
              state.computeMode === 'ELEVATED'
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 font-bold'
                : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-gray-700'
            }`}
          >
            <Zap size={14} className={state.computeMode === 'ELEVATED' ? 'text-amber-400' : 'text-gray-400'} />
            <span>Mode: {state.computeMode}</span>
          </button>

          <button
            onClick={toggleKillSwitch}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all ${
              state.killSwitchArmed
                ? 'bg-red-500/15 text-red-400 border-red-500/40 font-bold'
                : 'bg-gray-900 text-gray-400 border-gray-800'
            }`}
          >
            <ShieldAlert size={14} />
            <span>{state.killSwitchArmed ? 'KILL-SWITCH: ARMED' : 'DISARMED'}</span>
          </button>
        </div>
      </div>

      {safeguardMode && (
        <div
          data-testid="stacks-safeguard-banner"
          role="alert"
          className="p-4 rounded-xl bg-red-950/60 border-2 border-red-500/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs text-red-100 shadow-xl"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-red-300 font-bold text-sm">
              <ShieldAlert size={18} className="text-red-400 animate-pulse" />
              <span>GLOBAL SAFEGUARD MODE ACTIVE ACROSS ALL 3 GOVERNANCE STACKS</span>
            </div>
            <p className="text-red-200/90 text-xs">
              Sentinel v2.4 (12 modules), Omni-Sentinel Mesh v4.0 (1,024 enclaves), and Unified SCP v3.0 are locked in Safeguard Containment ({safeguardTriggerSource} • {safeguardEngagedAt}). {safeguardReason}
            </p>
          </div>
          <button
            type="button"
            onClick={disarmSafeguardMode}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shrink-0 transition-colors"
          >
            Disarm Safeguard
          </button>
        </div>
      )}

      {/* Primary Stack Switcher Tabs */}
      <div className="flex items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono">
        <button
          onClick={() => setActiveTab('SENTINEL')}
          className={`flex-1 py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'SENTINEL'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Cpu size={16} />
          <span>Sentinel Stack v2.4 (Component Level)</span>
        </button>
        <button
          onClick={() => setActiveTab('OMNI')}
          className={`flex-1 py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'OMNI'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Layers size={16} />
          <span>Omni-Sentinel Mesh v4.0 (Network Level)</span>
        </button>
        <button
          onClick={() => setActiveTab('SCP')}
          className={`flex-1 py-2.5 px-4 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
            activeTab === 'SCP'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Server size={16} />
          <span>Unified SCP v3.0 (Supervisory Cycle)</span>
        </button>
      </div>

      {/* Tab Panels */}
      {activeTab === 'SENTINEL' && (
        <div className="space-y-6">
          {/* Top Panel: Health & Guardian Attestation */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className={`p-5 bg-gray-900 border rounded-xl space-y-4 ${safeguardMode ? 'border-red-500/60' : 'border-gray-800'}`}>
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono text-gray-400">Sentinel Operational Status</span>
                <StatusBadge status={safeguardMode ? 'SAFEGUARD' : 'NOMINAL'} />
              </div>
              <div className={`text-2xl font-bold font-mono ${safeguardMode ? 'text-red-400' : 'text-white'}`}>
                {safeguardMode ? 'SAFEGUARD LOCKED' : 'OPERATIONAL'}
              </div>
              <p className="text-xs text-gray-400 font-mono leading-relaxed">
                {safeguardMode
                  ? 'All 12 Sentinel v2.4 sub-components are in Safeguard Containment hold; autonomous execution gated pending human quorum release.'
                  : <>Guardian Attestation aligned with supervisory dossier <strong className="text-indigo-400">SGR-030-CFE-2026-10-01-XII</strong>. All 12 sub-components reporting synchronous heartbeats.</>}
              </p>
              <div className="pt-2 border-t border-gray-800 text-[11px] font-mono text-gray-500">
                On-Chain Heartbeat Hash: 0x4a12bc...99ef01
              </div>
            </div>

            <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono text-gray-400">Verification Key Migration</span>
                <span className="text-xs font-mono text-indigo-400 font-bold">88.4% COMPLETE</span>
              </div>
              <ProgressBar
                label="vkFMv2 → vkFMv3 Rotation"
                value={88}
                threshold={95}
                subtext="Target: Block #1850000"
              />
              <p className="text-xs text-gray-400 font-mono leading-relaxed mt-2">
                Migrating from Groth16 verification keys to PLONK/Halo2 recursive keys for infinite proof aggregation.
              </p>
            </div>

            <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-mono text-gray-400">AI Model Governance Envelope</span>
                <span className="text-xs font-mono text-emerald-400 font-bold">1,024 MODELS</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono pt-1">
                <div className="p-2 bg-black rounded border border-gray-800">
                  <span className="text-gray-500 block text-[10px]">Avg Explainability</span>
                  <span className="text-white font-bold text-sm">96.8%</span>
                </div>
                <div className="p-2 bg-black rounded border border-gray-800">
                  <span className="text-gray-500 block text-[10px]">Fairness Bound</span>
                  <span className="text-emerald-400 font-bold text-sm">±1.4%</span>
                </div>
              </div>
              <div className="text-[11px] font-mono text-gray-500 pt-1">
                Kill-switch armed with sub-millisecond hardware enclave tripwire.
              </div>
            </div>
          </div>

          {/* 12 Sub-Components Grid */}
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5">
            <h3 className="text-base font-bold text-white tracking-tight mb-4 flex items-center gap-2">
              <Cpu size={16} className="text-indigo-400" />
              Sentinel v2.4 Sub-Component Health Matrix (12 Modules)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
              {sentinelComponents.map(comp => (
                <div
                  key={comp.name}
                  className={`p-3 bg-gray-900 border rounded-lg flex flex-col justify-between ${
                    safeguardMode ? 'border-red-500/40' : 'border-gray-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <span className="font-bold text-white text-xs font-mono truncate">{comp.name}</span>
                    <StatusBadge status={safeguardMode ? 'SAFEGUARD' : comp.status} size="xs" />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-gray-400">
                    <span>{comp.version}</span>
                    <span className={safeguardMode ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                      {safeguardMode ? 'CONTAINED' : `HB: ${comp.heartbeat}`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'OMNI' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8">
              <NodeGraph
                title="Omni-Sentinel Mesh v4.0 Planetary Topology"
                subtitle="Cross-Jurisdictional PQC Consensus, Gossip Protocols & Anomaly Isolation"
              />
            </div>

            <div className="lg:col-span-4 space-y-4">
              <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">
                  Active Mesh Anomalies ({activeAnomalies.length})
                </h4>
                <div className="space-y-2">
                  {activeAnomalies.map(anom => (
                    <div key={anom.id} className="p-3 bg-gray-950 border border-gray-800 rounded-lg text-xs font-mono space-y-1">
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-white">{anom.id}</span>
                        <StatusBadge status={anom.status} size="xs" />
                      </div>
                      <div className="text-gray-400">{anom.trigger}</div>
                      <div className="text-[10px] text-gray-500">Nodes: {anom.affected}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className={`p-5 bg-gray-900 border rounded-xl space-y-2 font-mono text-xs text-gray-400 ${safeguardMode ? 'border-red-500/50' : 'border-gray-800'}`}>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white block">Mesh Consensus Topology</span>
                  <StatusBadge status={safeguardMode ? 'SAFEGUARD' : 'NOMINAL'} size="xs" />
                </div>
                <div>Total Nodes: <span className="text-white font-bold">1,024 Enclaves</span></div>
                <div>Healthy Quorum: <span className="text-emerald-400 font-bold">{safeguardMode ? '100% LOCKED' : '99.82%'}</span></div>
                <div>Degraded: <span className="text-amber-400 font-bold">2 Nodes</span></div>
                <div>Containment: <span className={safeguardMode ? 'text-red-400 font-bold' : 'text-gray-500 font-bold'}>{safeguardMode ? 'SAFEGUARD SANDBOX ACTIVE' : '0 Isolated'}</span></div>
              </div>
            </div>
          </div>

          {/* Infinity Pillars Status */}
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5">
            <h3 className="text-base font-bold text-white tracking-tight mb-4 flex items-center gap-2">
              <Layers size={16} className="text-indigo-400" />
              Infinity Pillar Readiness Telemetry (Pillars I–VII)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {INFINITY_PILLARS.map(pillar => (
                <div key={pillar.pillarNumber} className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2 font-mono">
                  <div className="flex justify-between items-center">
                    <span className="text-xs text-indigo-400 font-bold">Pillar {pillar.pillarNumber}</span>
                    <StatusBadge status={pillar.status} size="xs" />
                  </div>
                  <div className="text-sm font-bold text-white font-sans">{pillar.name}</div>
                  <p className="text-[11px] text-gray-400 leading-relaxed font-sans">{pillar.description}</p>
                  <ProgressBar label="Readiness" value={pillar.readinessScore} />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'SCP' && (
        <div className="space-y-6">
          <TimelineVisualization />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Dynamic Compute Governance Regime */}
            <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-4">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                  <Zap size={16} className="text-indigo-400" />
                  Compute-Governance Allocation Regime
                </h4>
                <StatusBadge status={safeguardMode ? 'SAFEGUARD' : state.computeMode === 'BASELINE' ? 'NOMINAL' : 'ELEVATED'} />
              </div>
              <p className="text-xs text-gray-400 font-mono leading-relaxed">
                SCP v3.0 allocates cryptographic proof generation and TEE telemetry cycles dynamically based on systemic risk.
              </p>
              <div className="space-y-3 font-mono text-xs">
                <ProgressBar
                  label="Governance Overhead Compute Allocation"
                  value={safeguardMode ? 100 : state.computeMode === 'BASELINE' ? 8 : 24}
                  color={safeguardMode ? 'bg-red-500' : state.computeMode === 'BASELINE' ? 'bg-indigo-500' : 'bg-amber-500'}
                  subtext={safeguardMode ? '100% Safeguard Containment Override' : state.computeMode === 'BASELINE' ? '8% Baseline Capacity' : '24% Elevated Capacity'}
                />
                <ProgressBar
                  label="zkML Proof Aggregation Core Utilization"
                  value={state.computeMode === 'BASELINE' ? 42 : 78}
                  subtext="SnarkPack GPU/TPU Enclaves"
                />
                <ProgressBar
                  label="PQC WORM DAG Notarization Bandwidth"
                  value={95}
                  color="bg-emerald-500"
                  subtext="FIPS 204 Lattice Verifiers Active"
                />
              </div>
            </div>

            {/* SLA Exception Log */}
            <div className="p-5 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
              <h4 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-400" />
                SLA Exception Log (24h Window)
              </h4>
              <div className="space-y-2">
                {slaExceptions.map(ex => (
                  <div key={ex.id} className="p-3 bg-gray-950 border border-gray-800 rounded-lg text-xs font-mono space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">{ex.id} — {ex.trigger}</span>
                      <StatusBadge status={ex.status} size="xs" />
                    </div>
                    <div className="text-gray-400 flex justify-between">
                      <span>Threshold: {ex.threshold}</span>
                      <span className="text-amber-400">Actual: {ex.actual}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-[11px] font-mono text-gray-500 pt-2 border-t border-gray-800">
                0 Critical unhandled SLA violations. All exceptions recovered via automated failover.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GIEN Control Domains 01–10 Status Grid */}
      <div className="bg-gray-950 border border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldCheck size={18} className="text-indigo-400" />
              GIEN Control Domains 01–10 Master Health Matrix
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Click any domain card to view controls count, open findings, lead architects, and remediation directives.
            </p>
          </div>
          <span className="text-xs font-mono text-indigo-400 font-semibold">10 Domains</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
          {CONTROL_DOMAINS.map(domain => (
            <div
              key={domain.id}
              onClick={() => setSelectedDomain(domain)}
              className="p-3.5 bg-gray-900 border border-gray-800 hover:border-indigo-500/60 rounded-xl cursor-pointer transition-all hover:-translate-y-0.5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-bold text-indigo-400">{domain.id}</span>
                  <StatusBadge status={domain.status} size="xs" />
                </div>
                <h4 className="text-xs font-bold text-white font-sans line-clamp-1">
                  {domain.name}
                </h4>
                <div className="text-lg font-bold font-mono text-white mt-2">
                  {domain.score}%
                </div>
              </div>

              <div className="mt-3 pt-2 border-t border-gray-800 text-[10px] font-mono text-gray-400 flex justify-between">
                <span>{domain.activeControls} Controls</span>
                <span className={domain.openFindings > 0 ? 'text-amber-400 font-bold' : 'text-emerald-400'}>
                  {domain.openFindings} Findings
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Control Domain Detail Drawer */}
      {selectedDomain && (
        <DetailDrawer
          isOpen={true}
          onClose={() => setSelectedDomain(null)}
          title={`${selectedDomain.id}: ${selectedDomain.name}`}
          subtitle={`Lead Architect: ${selectedDomain.leadArchitect}`}
        >
          <div className="space-y-6 text-sm font-mono">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 block mb-1">Domain Health Score</span>
                <span className="text-3xl font-bold text-white font-mono">{selectedDomain.score}%</span>
              </div>
              <StatusBadge status={selectedDomain.status} size="sm" />
            </div>

            <div>
              <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Scope & Architecture</h4>
              <p className="text-xs font-sans text-gray-300 leading-relaxed bg-gray-900/60 p-3.5 rounded-lg border border-gray-800">
                {selectedDomain.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg">
                <span className="text-gray-500 block text-[10px]">Active Controls</span>
                <span className="text-white font-bold text-base">{selectedDomain.activeControls} Certified</span>
              </div>
              <div className="p-3 bg-gray-900 border border-gray-800 rounded-lg">
                <span className="text-gray-500 block text-[10px]">Open Findings</span>
                <span className={`font-bold text-base ${selectedDomain.openFindings > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {selectedDomain.openFindings} Actionable
                </span>
              </div>
            </div>

            <div className="p-3.5 bg-gray-900/70 border border-gray-800 rounded-lg">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider block mb-1">Lead Architect</span>
              <span className="text-xs text-white font-bold">{selectedDomain.leadArchitect}</span>
            </div>
          </div>
        </DetailDrawer>
      )}
    </div>
  );
};
