import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { AutonomousAgent } from '../../types/index.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { Play, Pause, RotateCw, Activity, ShieldAlert, Cpu } from 'lucide-react';

interface AgentNodePosition {
  agent: AutonomousAgent;
  x: number;
  y: number;
}

interface CorrelationEdge {
  sourceId: string;
  targetId: string;
  correlation: number; // e.g. 0.88
  channelLatency: string;
  type: string;
}

export const AgentCorrelationGraph: React.FC = () => {
  const { 
    liveAgents, 
    isStreaming, 
    toggleStreaming, 
    streamingSpeed, 
    setStreamingSpeed, 
    lastTickTimestamp 
  } = useGovernance();

  const [hoveredNode, setHoveredNode] = useState<AutonomousAgent | null>(null);
  const [hoveredEdge, setHoveredEdge] = useState<CorrelationEdge | null>(null);

  // Layout 12 agents symmetrically around an elliptical topology (width 600, height 380)
  const centerX = 300;
  const centerY = 190;
  const radiusX = 230;
  const radiusY = 140;

  const agentNodes: AgentNodePosition[] = liveAgents.map((agent, i) => {
    const angle = (i / liveAgents.length) * 2 * Math.PI - Math.PI / 2;
    const x = centerX + radiusX * Math.cos(angle);
    const y = centerY + radiusY * Math.sin(angle);
    return { agent, x, y };
  });

  const nodePosMap = new Map<string, AgentNodePosition>(
    agentNodes.map(n => [n.agent.id, n])
  );

  // Correlation edges between agents
  const correlationEdges: CorrelationEdge[] = [
    { sourceId: 'ASA-01', targetId: 'ASA-02', correlation: 0.94, channelLatency: '1.2ms', type: 'Liquidity Margin Shared Channel' },
    { sourceId: 'ASA-01', targetId: 'ASA-04', correlation: 0.88, channelLatency: '1.8ms', type: 'Cross-Border FX Clearing' },
    { sourceId: 'ASA-02', targetId: 'ASA-07', correlation: 0.76, channelLatency: '2.4ms', type: 'Fairness Constraint Audit' },
    { sourceId: 'ASA-03', targetId: 'ASA-10', correlation: 0.98, channelLatency: '0.4ms', type: 'Constitutional Invariant Anchor' },
    { sourceId: 'ASA-03', targetId: 'ASA-09', correlation: 0.82, channelLatency: '12.4ms', type: 'Lunar Relay Invariant Sync' },
    { sourceId: 'ASA-04', targetId: 'ASA-12', correlation: 0.91, channelLatency: '3.1ms', type: 'Synthetic Hedging Arbitrage' },
    { sourceId: 'ASA-05', targetId: 'ASA-08', correlation: 0.85, channelLatency: '1.1ms', type: 'zkML MoE Load Dispatch' },
    { sourceId: 'ASA-08', targetId: 'ASA-12', correlation: 0.89, channelLatency: '2.2ms', type: 'High-Frequency MoE Routing' },
    { sourceId: 'ASA-09', targetId: 'ASA-12', correlation: 0.93, channelLatency: '14.8ms', type: 'Correlated Policy Drift Vector' },
    { sourceId: 'ASA-06', targetId: 'ASA-11', correlation: 0.81, channelLatency: '1.9ms', type: 'GDPR / DORA Incident Pipeline' },
    { sourceId: 'ASA-10', targetId: 'ASA-05', correlation: 0.87, channelLatency: '0.9ms', type: 'WORM DAG zk-SNARK Notarization' },
  ];

  const getStatusColor = (status: string) => {
    if (status === 'DRIFTING') return '#f59e0b';
    if (status === 'QUARANTINED') return '#ef4444';
    return '#10b981';
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4 relative overflow-hidden shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Cpu size={18} className="text-indigo-400" />
              <span>Autonomous Supervisory Agent Correlation Graph</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              12 AGENTS REAL-TIME
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Nodes represent autonomous agents; edges represent policy drift & liquidity correlation. Live telemetry: {lastTickTimestamp}
          </p>
        </div>

        {/* Live Ticker Controls */}
        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            onClick={toggleStreaming}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-bold transition-colors ${
              isStreaming 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                : 'bg-gray-900 text-gray-400 border-gray-800'
            }`}
          >
            {isStreaming ? <Pause size={12} /> : <Play size={12} />}
            <span>{isStreaming ? 'Live Stream Active' : 'Stream Paused'}</span>
          </button>

          <select
            value={streamingSpeed}
            onChange={(e) => setStreamingSpeed(Number(e.target.value) as any)}
            className="bg-black border border-gray-800 text-gray-300 text-xs rounded-lg px-2 py-1"
          >
            <option value={1000}>1.0s Speed</option>
            <option value={2000}>2.0s Speed</option>
            <option value={5000}>5.0s Speed</option>
            <option value={8000}>8.0s Speed</option>
            <option value={12000}>12.0s Speed</option>
            <option value={15000}>15.0s Speed</option>
          </select>
        </div>
      </div>

      {/* SVG Correlation Network Canvas */}
      <div className="relative w-full h-[400px] bg-gray-900/40 rounded-xl border border-gray-800/80 overflow-hidden">
        <svg
          viewBox="0 0 600 380"
          className="w-full h-full select-none"
        >
          <defs>
            <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </radialGradient>
          </defs>

          {/* Central ambient glow */}
          <circle cx={centerX} cy={centerY} r="180" fill="url(#centerGlow)" />

          {/* Core Hub Symbol */}
          <circle cx={centerX} cy={centerY} r="28" fill="#111827" stroke="#374151" strokeWidth="1.5" />
          <text x={centerX} y={centerY - 4} textAnchor="middle" fill="#818cf8" fontSize="10" fontWeight="bold" fontFamily="JetBrains Mono">
            SCP v3.0
          </text>
          <text x={centerX} y={centerY + 10} textAnchor="middle" fill="#6b7280" fontSize="8" fontFamily="JetBrains Mono">
            CORE MESH
          </text>

          {/* Spoke lines to center */}
          {agentNodes.map(an => (
            <line
              key={`spoke-${an.agent.id}`}
              x1={centerX}
              y1={centerY}
              x2={an.x}
              y2={an.y}
              stroke="#1f2937"
              strokeWidth="0.8"
              strokeDasharray="2 3"
            />
          ))}

          {/* Correlation Edges */}
          {correlationEdges.map((edge, i) => {
            const src = nodePosMap.get(edge.sourceId);
            const tgt = nodePosMap.get(edge.targetId);
            if (!src || !tgt) return null;

            const isHovered = hoveredEdge === edge || 
              (hoveredNode && (hoveredNode.id === edge.sourceId || hoveredNode.id === edge.targetId));

            const isDriftEdge = edge.sourceId === 'ASA-09' && edge.targetId === 'ASA-12';

            return (
              <line
                key={`corr-${i}`}
                x1={src.x}
                y1={src.y}
                x2={tgt.x}
                y2={tgt.y}
                stroke={isHovered ? '#818cf8' : isDriftEdge ? '#f59e0b' : '#374151'}
                strokeWidth={isHovered ? 2.5 : isDriftEdge ? 2 : Math.max(1, edge.correlation * 1.8)}
                strokeDasharray={isDriftEdge ? '4 3' : undefined}
                className="cursor-pointer transition-all duration-200"
                onMouseEnter={() => setHoveredEdge(edge)}
                onMouseLeave={() => setHoveredEdge(null)}
              />
            );
          })}

          {/* Agent Nodes */}
          {agentNodes.map(({ agent, x, y }) => {
            const isHovered = hoveredNode?.id === agent.id;
            const isDrifting = agent.containmentStatus === 'DRIFTING';
            const nodeColor = getStatusColor(agent.containmentStatus);

            return (
              <g
                key={agent.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredNode(agent)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                {/* Outer animated halo if drifting */}
                {isDrifting && (
                  <circle
                    cx={x}
                    cy={y}
                    r="19"
                    fill="none"
                    stroke={nodeColor}
                    strokeWidth="1.5"
                    className="animate-ping origin-center"
                    style={{ transformOrigin: `${x}px ${y}px` }}
                  />
                )}

                {/* Node Outer Ring */}
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 18 : 14}
                  fill="#030712"
                  stroke={isHovered ? '#ffffff' : nodeColor}
                  strokeWidth={isHovered ? 2.5 : 2}
                  className="transition-all duration-200"
                />

                {/* Inner fill */}
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? 11 : 8}
                  fill={isDrifting ? '#b45309' : '#1e1b4b'}
                />

                {/* Node label */}
                <text
                  x={x}
                  y={y + (y > centerY ? 24 : -18)}
                  textAnchor="middle"
                  fill={isHovered ? '#ffffff' : '#9ca3af'}
                  fontSize="9.5"
                  fontWeight="bold"
                  fontFamily="JetBrains Mono"
                  className="pointer-events-none select-none"
                >
                  {agent.id}
                </text>

                {/* Drift value badge under label */}
                <text
                  x={x}
                  y={y + (y > centerY ? 34 : -8)}
                  textAnchor="middle"
                  fill={isDrifting ? '#fbbf24' : '#10b981'}
                  fontSize="8"
                  fontFamily="JetBrains Mono"
                  className="pointer-events-none select-none"
                >
                  Δ {agent.driftDelta.toFixed(3)}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Hover Inspector Tooltip for Node */}
        {hoveredNode && (
          <div className="absolute top-3 left-3 bg-gray-950/95 border border-indigo-500/50 rounded-xl p-3.5 shadow-2xl backdrop-blur font-mono text-xs max-w-xs space-y-1.5 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-gray-800 pb-1">
              <span className="font-bold text-white text-sm font-sans">{hoveredNode.id}: {hoveredNode.role}</span>
              <StatusBadge status={hoveredNode.containmentStatus} size="xs" />
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Drift Delta (Δ):</span>
              <span className={`font-bold ${hoveredNode.driftDelta >= 0.04 ? 'text-amber-400' : 'text-emerald-400'}`}>
                {hoveredNode.driftDelta.toFixed(3)} / 0.050
              </span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Hardware Cluster:</span> <span className="text-gray-200">{hoveredNode.cluster}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>24h Interventions:</span> <span className="text-white font-bold">{hoveredNode.interventions24h}</span>
            </div>
            <div className="flex justify-between text-gray-400">
              <span>Last Attestation:</span> <span className="text-gray-400">{hoveredNode.lastAttestation}</span>
            </div>
          </div>
        )}

        {/* Hover Inspector Tooltip for Edge */}
        {hoveredEdge && (
          <div className="absolute bottom-3 right-3 bg-gray-950/95 border border-cyan-500/50 rounded-xl p-3 shadow-2xl backdrop-blur font-mono text-xs max-w-xs space-y-1 animate-in fade-in duration-150">
            <div className="flex items-center justify-between border-b border-gray-800 pb-1">
              <span className="text-white font-bold">{hoveredEdge.sourceId} ↔ {hoveredEdge.targetId}</span>
              <span className="text-cyan-400 font-bold">r = {hoveredEdge.correlation}</span>
            </div>
            <div className="text-indigo-300 text-[11px] font-sans font-medium">{hoveredEdge.type}</div>
            <div className="text-gray-400 flex justify-between text-[11px]">
              <span>Gossip Latency:</span> <span className="text-emerald-400 font-bold">{hoveredEdge.channelLatency}</span>
            </div>
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="flex flex-wrap items-center justify-between text-xs font-mono text-gray-500 pt-1">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Nominal Containment</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" /> Elevated Drift (&gt;0.045)</span>
          <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 bg-indigo-500" /> High-Correlation Edge</span>
        </div>
        <span>Hover nodes or edges for live telemetry. Real-time updates automatically reflect across charts.</span>
      </div>
    </div>
  );
};
