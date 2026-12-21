import React, { useState } from 'react';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { RiskIndexItem } from '../types/index.ts';
import { MetricCard } from '../components/common/MetricCard.tsx';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { RiskIndicesRadar } from '../components/charts/RiskIndicesRadar.tsx';
import { NodeGraph } from '../components/common/NodeGraph.tsx';
import { AgentCorrelationGraph } from '../components/charts/AgentCorrelationGraph.tsx';
import { D3SystemicRiskGraph } from '../components/charts/D3SystemicRiskGraph.tsx';
import { D3RiskVolatilityChart } from '../components/charts/D3RiskVolatilityChart.tsx';
import { RiskIndicesBreakdown } from '../components/charts/RiskIndicesBreakdown.tsx';
import { FairnessHeatmap } from '../components/charts/FairnessHeatmap.tsx';
import { RAGStressTest } from '../components/compliance/RAGStressTest.tsx';
import { GlobalSystemicRiskMap } from '../components/charts/GlobalSystemicRiskMap.tsx';
import { DetailDrawer } from '../components/common/DetailDrawer.tsx';
import { RiskIndexLabel } from '../components/common/GlobalRiskIndexTooltip.tsx';
import { WebSocketConnectionBadge } from '../components/common/WebSocketConnectionBadge.tsx';
import { RealTimeSystemAlertStream } from '../components/risk/RealTimeSystemAlertStream.tsx';
import { 
  Activity, 
  AlertTriangle, 
  ShieldCheck, 
  Sparkles, 
  Sliders, 
  TrendingUp, 
  Info, 
  Filter, 
  Search,
  CheckCircle2,
  AlertCircle,
  Play,
  Pause,
  RotateCw,
  Cpu,
  Layers,
  Network,
  Download,
  Globe2,
  Scale,
  FlaskConical,
  Zap,
  GitCompare
} from 'lucide-react';

export const RiskIndicesPage: React.FC = () => {
  const [activeAnalysisSection, setActiveAnalysisSection] = useState<'VOLATILITY' | 'PLANETARY_MAP' | 'BREAKDOWN' | 'FAIRNESS' | 'RAG_STRESS'>('VOLATILITY');
  const { 
    liveRiskIndices, 
    liveAgents, 
    crossSectorRisks,
    isStreaming, 
    toggleStreaming, 
    streamingSpeed, 
    setStreamingSpeed, 
    lastTickTimestamp,
    triggerSystemShock,
    triggerAgentDriftIncrease,
    setRegressionModalOpen
  } = useGovernance();

  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [shockFeedback, setShockFeedback] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<RiskIndexItem | null>(null);
  const [agentFilter, setAgentFilter] = useState<'ALL' | 'DRIFTING' | 'NOMINAL'>('ALL');
  const [searchAgent, setSearchAgent] = useState('');
  const [activeGraphTab, setActiveGraphTab] = useState<'CORRELATION' | 'D3_FORCE' | 'CONSTELLATION'>('D3_FORCE');

  const handleDownloadReport = () => {
    const reportData = {
      $schema: 'https://gien.mesh/schemas/telemetry-snapshot-v1.json',
      reportType: 'SYSTEMIC_RISK_TELEMETRY_SNAPSHOT',
      classification: 'REGULATOR_SUPERVISORY_BRIEFING',
      timestampUtc: new Date().toISOString(),
      evaluationWindowSample: lastTickTimestamp,
      fictionalSimulationNotice: 'Synthetically generated deterministic PRNG research data for AGI/ASI governance stress modeling.',
      telemetryState: {
        isStreaming,
        samplingFrequencyMs: streamingSpeed,
        seedPRNG: 'deterministic-gien-v1-mulberry32',
      },
      summaryStatistics: {
        totalIndices: liveRiskIndices.length,
        criticalIndicesCount: liveRiskIndices.filter(i => i.status === 'CRITICAL').length,
        elevatedIndicesCount: liveRiskIndices.filter(i => i.status === 'ELEVATED').length,
        nominalIndicesCount: liveRiskIndices.filter(i => i.status === 'NOMINAL').length,
        totalAutonomousAgents: liveAgents.length,
        driftingAgentsCount: liveAgents.filter(a => a.containmentStatus === 'DRIFTING').length,
        nominalAgentsCount: liveAgents.filter(a => a.containmentStatus === 'NOMINAL').length,
      },
      systemicIndices: liveRiskIndices.map(idx => ({
        id: idx.id,
        name: idx.name,
        symbol: idx.symbol,
        currentValue: idx.value,
        unit: idx.unit || '',
        regulatoryThreshold: idx.threshold,
        status: idx.status,
        trendSeries: idx.trend,
        description: idx.description,
        methodology: idx.methodology,
        remediationTriggers: idx.remediationTriggers,
        contributingFactors: idx.contributingFactors,
        regulatoryMappings: idx.regulatoryMappings
      })),
      autonomousAgentsTelemetry: liveAgents.map(ag => ({
        id: ag.id,
        role: ag.role,
        cluster: ag.cluster,
        driftDelta: ag.driftDelta,
        containmentStatus: ag.containmentStatus,
        interventions24h: ag.interventions24h,
        lastAttestation: ag.lastAttestation
      })),
      crossSectorRisks: crossSectorRisks,
      pqcRootAnchor: {
        algorithm: 'ML-DSA-65 (NIST FIPS 204)',
        merkleDigest: '0x88f9b932c045b8e918d39c0fa46813a34f40f28a6e872bcf1b6a71e2311f9301',
        wormStorageVerification: 'VALID_APPEND_ONLY'
      }
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GIEN-RiskTelemetry-Report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  const filteredAgents = liveAgents.filter(agent => {
    if (agentFilter === 'DRIFTING' && agent.containmentStatus !== 'DRIFTING') return false;
    if (agentFilter === 'NOMINAL' && agent.containmentStatus !== 'NOMINAL') return false;
    if (searchAgent && !agent.id.toLowerCase().includes(searchAgent.toLowerCase()) && !agent.role.toLowerCase().includes(searchAgent.toLowerCase())) {
      return false;
    }
    return true;
  });

  const driftingCount = liveAgents.filter(a => a.containmentStatus === 'DRIFTING').length;
  const nominalCount = liveAgents.filter(a => a.containmentStatus === 'NOMINAL').length;

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Systemic Risk Telemetry & Indices
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              12 ACTIVE INDICES
            </span>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
              <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`} />
              {isStreaming ? 'STREAMING' : 'PAUSED'}
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            Real-time multi-dimensional telemetry covering market contagion, cognitive agent drift, cryptographic decay, and existential risk.
          </p>
        </div>

        {/* Real-time Telemetry Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <WebSocketConnectionBadge />

          <div className="bg-gray-900 border border-gray-800 px-3 py-1.5 rounded-lg flex items-center gap-2 text-xs font-mono text-gray-300">
            <Activity size={14} className="text-indigo-400 animate-pulse" />
            <span>Sample: {lastTickTimestamp}</span>
          </div>

          <button
            onClick={toggleStreaming}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors ${
              isStreaming 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20' 
                : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-white'
            }`}
          >
            {isStreaming ? <Pause size={13} /> : <Play size={13} />}
            <span>{isStreaming ? 'Pause Stream' : 'Resume Stream'}</span>
          </button>

          <select
            value={streamingSpeed}
            onChange={(e) => setStreamingSpeed(Number(e.target.value) as any)}
            className="bg-gray-900 border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value={1000}>1.0s Tick</option>
            <option value={2000}>2.0s Tick</option>
            <option value={5000}>5.0s Tick</option>
            <option value={8000}>8.0s Tick</option>
            <option value={12000}>12.0s Tick</option>
            <option value={15000}>15.0s Tick</option>
          </select>

          <button
            type="button"
            onClick={() => {
              triggerSystemShock();
              setShockFeedback('SYSTEM SHOCK APPLIED — S_sys, p(doom) & Cross-Sector Contagion escalated across live indices.');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 font-mono text-xs font-bold transition-all"
            title="Inject deterministic systemic shock into S_sys, p(doom), and cross-sector risk telemetry"
          >
            <Zap size={13} className="text-red-400" />
            <span>Simulate System Shock</span>
          </button>

          <button
            type="button"
            onClick={() => {
              triggerAgentDriftIncrease();
              setShockFeedback('AGENT DRIFT INCREASE APPLIED — Δ_drift & ASA fleet containment metrics updated.');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 font-mono text-xs font-bold transition-all"
            title="Simulate fleet-wide autonomous supervisory agent policy drift surge"
          >
            <AlertTriangle size={13} className="text-amber-400" />
            <span>Simulate Agent Drift Increase</span>
          </button>

          <button
            type="button"
            data-testid="risk-page-regression-btn"
            onClick={() => setRegressionModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 font-mono text-xs font-bold transition-all whitespace-nowrap shrink-0"
            title="Compare risk indices and run OLS linear regression analysis"
          >
            <GitCompare size={13} className="text-cyan-300" />
            <span>Compare &amp; Regression</span>
          </button>

          <button
            onClick={handleDownloadReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-all shadow-sm shadow-indigo-600/20"
            title="Download visible PRNG telemetry snapshot report as JSON"
          >
            <Download size={13} className={downloadSuccess ? 'text-emerald-300' : 'text-indigo-200'} />
            <span>{downloadSuccess ? 'Report Downloaded ✓' : 'Download Report (JSON)'}</span>
          </button>
        </div>
      </div>

      {shockFeedback && (
        <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/40 flex items-center justify-between gap-3 text-xs font-mono text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle size={15} className="text-amber-400 shrink-0" />
            <span>{shockFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setShockFeedback(null)}
            className="text-amber-300 hover:text-white underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Real-Time System Alert Stream (Breaches, p(doom) spikes, Agent drift + Containment) */}
      <RealTimeSystemAlertStream />

      {/* Grid of All 12 Indices (Powered by Live Telemetry) */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
            <Sliders size={16} className="text-indigo-400" />
            Primary Telemetry Matrix (Click any index for methodology & triggers)
          </h2>
          <span className="text-xs font-mono text-gray-500">Live Updating • 24h Window</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {liveRiskIndices.map(idx => (
            <MetricCard
              key={idx.id}
              label={idx.name}
              symbol={idx.symbol}
              value={idx.unit ? `${idx.value} ${idx.unit}` : idx.value}
              threshold={idx.threshold}
              status={idx.status}
              trend={idx.trend}
              subtext="Click to inspect math & remediation"
              onClick={() => setSelectedIndex(idx)}
            />
          ))}
        </div>
      </div>

      {/* All Risk Indices Table with Raw SVG Polyline 24h Sparklines */}
      <div className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-4 sm:p-5 border-b border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <TrendingUp size={16} className="text-cyan-400" />
              <span>Systemic Risk Indices Telemetry &amp; 24h Polyline Sparklines</span>
            </h2>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Normalized 0–1 load ratios, statutory intervention thresholds, and raw SVG polyline 24-hour trajectories.
            </p>
          </div>
          <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-gray-950 text-cyan-300 border border-gray-800">
            {liveRiskIndices.length} Active Indices
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono" data-testid="risk-indices-sparkline-table">
            <thead>
              <tr className="bg-gray-950/80 text-gray-400 border-b border-gray-800 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Symbol</th>
                <th className="py-3 px-4">Index Name</th>
                <th className="py-3 px-4">Current Value</th>
                <th className="py-3 px-4">Ceiling</th>
                <th className="py-3 px-4">Normalized (0–1)</th>
                <th className="py-3 px-4">24h Trend (SVG Polyline)</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300 tabular-nums">
              {liveRiskIndices.map(idx => {
                const pts = idx.trend && idx.trend.length > 0 ? idx.trend : [idx.value];
                const min = Math.min(...pts);
                const max = Math.max(...pts);
                const span = max - min === 0 ? 1 : max - min;
                const polyPoints = pts
                  .map((v, i) => {
                    const x = pts.length === 1 ? 50 : (i / (pts.length - 1)) * 100;
                    const y = 26 - ((v - min) / span) * 22;
                    return `${x.toFixed(1)},${y.toFixed(1)}`;
                  })
                  .join(' ');
                const normCeiling = idx.threshold > 0 ? idx.threshold * 1.6 : 1.0;
                const normalized = Math.max(0, Math.min(1, idx.value / normCeiling));
                const strokeColor =
                  idx.status === 'CRITICAL'
                    ? '#ef4444'
                    : idx.status === 'ELEVATED'
                    ? '#f59e0b'
                    : '#10b981';

                return (
                  <tr key={`row-${idx.id}`} className="hover:bg-gray-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-indigo-300">
                      <RiskIndexLabel indexKey={idx.symbol} showIcon={false}>
                        {idx.symbol}
                      </RiskIndexLabel>
                    </td>
                    <td className="py-3 px-4 font-sans font-medium text-white">{idx.name}</td>
                    <td className="py-3 px-4 font-bold text-white">
                      {idx.unit ? `${idx.value} ${idx.unit}` : idx.value}
                    </td>
                    <td className="py-3 px-4 text-gray-400">&lt; {idx.threshold}</td>
                    <td className="py-3 px-4 text-cyan-300">{normalized.toFixed(2)}</td>
                    <td className="py-3 px-4">
                      <svg
                        width="110"
                        height="28"
                        viewBox="0 0 100 28"
                        role="img"
                        aria-label={`${idx.symbol} 24h trend sparkline`}
                        className="overflow-visible"
                        data-testid="risk-index-raw-polyline"
                      >
                        <polyline
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          points={polyPoints}
                        />
                      </svg>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={idx.status} size="xs" />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedIndex(idx)}
                        aria-label={`Inspect ${idx.symbol} details`}
                        className="px-2.5 py-1 rounded bg-gray-950 hover:bg-indigo-600/20 text-indigo-300 border border-gray-800 hover:border-indigo-500/40 text-[11px] font-semibold transition-colors"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Supervisory Risk Analysis & Modeling Suite */}
      <div className="space-y-4">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono gap-1">
          <button
            onClick={() => setActiveAnalysisSection('VOLATILITY')}
            className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
              activeAnalysisSection === 'VOLATILITY'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <TrendingUp size={14} />
            <span>D3 Volatility Trajectory</span>
          </button>

          <button
            onClick={() => setActiveAnalysisSection('PLANETARY_MAP')}
            className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
              activeAnalysisSection === 'PLANETARY_MAP'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Globe2 size={14} />
            <span>Planetary Risk Map</span>
          </button>

          <button
            onClick={() => setActiveAnalysisSection('BREAKDOWN')}
            className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
              activeAnalysisSection === 'BREAKDOWN'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Activity size={14} />
            <span>12 Indices Formulations & Correlation</span>
          </button>

          <button
            onClick={() => setActiveAnalysisSection('FAIRNESS')}
            className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
              activeAnalysisSection === 'FAIRNESS'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Scale size={14} />
            <span>Algorithmic Fairness Heatmap</span>
          </button>

          <button
            onClick={() => setActiveAnalysisSection('RAG_STRESS')}
            className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
              activeAnalysisSection === 'RAG_STRESS'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <FlaskConical size={14} />
            <span>RAG Adversarial Stress Test</span>
          </button>
        </div>

        {/* Render Selected View */}
        {activeAnalysisSection === 'VOLATILITY' && (
          <D3RiskVolatilityChart />
        )}

        {activeAnalysisSection === 'PLANETARY_MAP' && (
          <GlobalSystemicRiskMap />
        )}

        {activeAnalysisSection === 'BREAKDOWN' && (
          <RiskIndicesBreakdown />
        )}

        {activeAnalysisSection === 'FAIRNESS' && (
          <FairnessHeatmap />
        )}

        {activeAnalysisSection === 'RAG_STRESS' && (
          <RAGStressTest />
        )}
      </div>

      {/* Aggregate Visualizations Section: Radar Spider Chart & Interactive Network Graphs */}
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Radar Spider Chart (Normalized Indices S_sys, G-SRI, C-SRI, etc.) */}
          <div className="lg:col-span-5 bg-gray-950 border border-gray-800 rounded-xl p-5 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm lg:text-base font-bold text-white tracking-tight flex items-center gap-2">
                  <Activity size={16} className="text-indigo-400" />
                  <span>Risk Constellation — Normalized 12-Index Radar</span>
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-800">
                  0.0 – 1.0 Normalized
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mb-4">
                Real-time 12-axis Risk Constellation plotting every GIEN systemic risk index (S_sys, G-SRI, C-SRI, CGR-I, CCR-I, G-SRI-VII, A-SRI, P-SRI, p(doom), p(doom)_k, Δ_drift, Δ_OSCAL) against statutory ceilings.
              </p>
            </div>

            <div className="py-2 flex items-center justify-center">
              <RiskIndicesRadar indices={liveRiskIndices} size={410} onSelectIndex={setSelectedIndex} />
            </div>

            <div className="mt-4 pt-3 border-t border-gray-800 text-[11px] font-mono text-gray-400 leading-relaxed space-y-1">
              <div className="flex justify-between">
                <span>Systemic Risk (<RiskIndexLabel indexKey="S_sys">S_sys</RiskIndexLabel>):</span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242} / 0.350
                </span>
              </div>
              <div className="flex justify-between">
                <span>Global Contagion (<RiskIndexLabel indexKey="G-SRI">G-SRI</RiskIndexLabel>):</span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {liveRiskIndices.find(i => i.id === 'g_sri')?.value ?? 0.185} / 0.400
                </span>
              </div>
              <div className="flex justify-between">
                <span>Contagion Spillover (<RiskIndexLabel indexKey="C-SRI">C-SRI</RiskIndexLabel>):</span>
                <span className="text-emerald-400 font-bold tabular-nums">
                  {liveRiskIndices.find(i => i.id === 'c_sri')?.value ?? 0.219} / 0.450
                </span>
              </div>
              <div className="flex justify-between">
                <span>Policy Drift (<RiskIndexLabel indexKey="Δ_drift">Δ_drift</RiskIndexLabel>):</span>
                <span className="text-amber-400 font-bold tabular-nums">
                  {liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0.041} / 0.050
                </span>
              </div>
            </div>
          </div>

          {/* Interactive Graph Panel with Tab Selector */}
          <div className="lg:col-span-7 flex flex-col space-y-3">
            {/* Graph Selection Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-900/80 p-1.5 rounded-xl border border-gray-800 text-xs font-mono">
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setActiveGraphTab('CORRELATION')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    activeGraphTab === 'CORRELATION'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <Cpu size={14} />
                  <span>Agent Correlation Graph</span>
                </button>

                <button
                  onClick={() => setActiveGraphTab('D3_FORCE')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    activeGraphTab === 'D3_FORCE'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <Network size={14} />
                  <span>Risk Constellation (D3 Force)</span>
                </button>

                <button
                  onClick={() => setActiveGraphTab('CONSTELLATION')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                    activeGraphTab === 'CONSTELLATION'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800'
                  }`}
                >
                  <Layers size={14} />
                  <span>Mesh Topology</span>
                </button>
              </div>

              <span className="text-[11px] text-gray-500 hidden sm:inline px-2">
                {activeGraphTab === 'CORRELATION' ? 'Nodes = Agents | Edges = Correlation' : 'D3 Simulation Engine'}
              </span>
            </div>

            {/* Render Selected Interactive Graph */}
            <div>
              {activeGraphTab === 'CORRELATION' && (
                <AgentCorrelationGraph />
              )}

              {activeGraphTab === 'D3_FORCE' && (
                <D3SystemicRiskGraph />
              )}

              {activeGraphTab === 'CONSTELLATION' && (
                <NodeGraph
                  title="Risk Constellation & Correlation Mesh"
                  subtitle="Cross-Node Contagion Edges, G-SIFI Gateway Topology & Dynamic Coherence"
                />
              )}
            </div>
          </div>
        </div>

        {/* Complementary Force-Directed View if not already on D3 tab */}
        {activeGraphTab !== 'D3_FORCE' && (
          <div className="pt-2">
            <D3SystemicRiskGraph />
          </div>
        )}
      </div>

      {/* Autonomous Supervisory Agent Drift Panel (Live Telemetry Table) */}
      <div className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden shadow-xl">
        <div className="p-5 border-b border-gray-800 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <Cpu size={18} className="text-indigo-400" />
                <span>Autonomous Supervisory Agent (ASA) Drift & Containment</span>
              </h3>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                12 AGENTS MONITORED
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                {driftingCount} DRIFTING
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-1">
              Continuous KL-divergence telemetry checking policy drift against certified reference checkpoints in real-time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Filter buttons */}
            <div className="flex items-center bg-gray-950 p-1 rounded-lg border border-gray-800 text-xs font-mono">
              <button
                onClick={() => setAgentFilter('ALL')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  agentFilter === 'ALL' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                All (12)
              </button>
              <button
                onClick={() => setAgentFilter('DRIFTING')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  agentFilter === 'DRIFTING' ? 'bg-amber-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                Drifting ({driftingCount})
              </button>
              <button
                onClick={() => setAgentFilter('NOMINAL')}
                className={`px-2.5 py-1 rounded transition-colors ${
                  agentFilter === 'NOMINAL' ? 'bg-emerald-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                Nominal ({nominalCount})
              </button>
            </div>

            {/* Search */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search agent ID / role..."
                value={searchAgent}
                onChange={(e) => setSearchAgent(e.target.value)}
                className="bg-black border border-gray-800 rounded-lg pl-7 pr-3 py-1 text-xs text-gray-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500 font-mono w-44"
              />
            </div>
          </div>
        </div>

        {/* Agents Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="bg-gray-950/80 text-gray-400 border-b border-gray-800 uppercase text-[10px] tracking-wider">
                <th className="py-3 px-4">Agent ID</th>
                <th className="py-3 px-4">Supervisory Role</th>
                <th className="py-3 px-4">Drift Score (Δ_drift)</th>
                <th className="py-3 px-4">Containment State</th>
                <th className="py-3 px-4">Hardware Enclave Cluster</th>
                <th className="py-3 px-4">Interventions (24h)</th>
                <th className="py-3 px-4">Last PQC Attestation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300">
              {filteredAgents.map(agent => {
                const isElevated = agent.driftDelta >= 0.04;
                return (
                  <tr key={agent.id} className="hover:bg-gray-800/40 transition-colors">
                    <td className="py-3 px-4 font-bold text-white flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${agent.containmentStatus === 'DRIFTING' ? 'bg-amber-400 animate-ping' : 'bg-emerald-400'}`} />
                      {agent.id}
                    </td>
                    <td className="py-3 px-4 text-gray-200 font-sans font-medium">
                      {agent.role}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`font-bold ${isElevated ? 'text-amber-400' : 'text-emerald-400'}`}>
                        {agent.driftDelta.toFixed(3)}
                      </span>
                      <span className="text-gray-600 ml-1">/ 0.050</span>
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge status={agent.containmentStatus} size="xs" />
                    </td>
                    <td className="py-3 px-4 text-gray-400">
                      {agent.cluster}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] ${agent.interventions24h > 10 ? 'bg-amber-500/20 text-amber-300 font-bold' : 'bg-gray-800 text-gray-400'}`}>
                        {agent.interventions24h}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-gray-500 text-[11px]">
                      {agent.lastAttestation}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-gray-950/60 border-t border-gray-800 flex justify-between items-center text-xs font-mono text-gray-400">
          <span>Safety Mechanism: Any agent with Δ_drift &gt; 0.050 is quarantined and weights reset to Merkle snapshot.</span>
          <span className="text-indigo-400 font-semibold">100% Attestation Quorum Intact</span>
        </div>
      </div>

      {/* Index Detail Drawer */}
      {selectedIndex && (
        <DetailDrawer
          isOpen={true}
          onClose={() => setSelectedIndex(null)}
          title={`${selectedIndex.symbol} — ${selectedIndex.name}`}
          subtitle={`Telemetry Specification & Regulatory Mapping`}
        >
          <div className="space-y-6 text-sm font-mono">
            {/* Value & Status Overview */}
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl flex items-center justify-between">
              <div>
                <span className="text-xs text-gray-500 block mb-1">Current Telemetry Value</span>
                <span className="text-3xl font-bold text-white font-mono">{selectedIndex.value}</span>
                {selectedIndex.unit && <span className="text-xs text-gray-400 ml-1.5">{selectedIndex.unit}</span>}
              </div>
              <div className="text-right">
                <span className="text-xs text-gray-500 block mb-1">Statutory Ceiling</span>
                <span className="text-sm font-bold text-gray-300">{selectedIndex.threshold}</span>
                <div className="mt-1"><StatusBadge status={selectedIndex.status} /></div>
              </div>
            </div>

            {/* Description */}
            <div>
              <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Description</h4>
              <p className="text-xs font-sans text-gray-300 leading-relaxed bg-gray-900/60 p-3.5 rounded-lg border border-gray-800">
                {selectedIndex.description}
              </p>
            </div>

            {/* Mathematical Methodology */}
            <div>
              <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Calculation Methodology</h4>
              <div className="bg-black p-3.5 rounded-lg border border-gray-800 font-mono text-xs text-emerald-400">
                <code>{selectedIndex.methodology}</code>
              </div>
            </div>

            {/* Contributing Factors */}
            <div>
              <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-2">Contributing Factors (24h)</h4>
              <ul className="space-y-1.5 text-xs text-gray-300">
                {selectedIndex.contributingFactors.map((factor, i) => (
                  <li key={i} className="flex items-start gap-2 bg-gray-900/40 p-2 rounded border border-gray-800/80">
                    <span className="text-indigo-400 font-bold">•</span>
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Remediation Triggers */}
            <div>
              <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-2">Remediation Triggers</h4>
              <p className="text-xs text-gray-300 bg-amber-950/20 border border-amber-500/30 p-3 rounded-lg leading-relaxed">
                {selectedIndex.remediationTriggers}
              </p>
            </div>

            {/* Regulatory Mappings */}
            <div>
              <h4 className="text-xs font-bold text-cyan-400 uppercase tracking-wider mb-2">Regulatory Mappings</h4>
              <div className="flex flex-wrap gap-2">
                {selectedIndex.regulatoryMappings.map(reg => (
                  <span key={reg} className="px-2.5 py-1 rounded bg-gray-900 border border-gray-700 text-xs text-gray-200">
                    {reg}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </DetailDrawer>
      )}
    </div>
  );
};
