import React, { useState, useEffect, useRef } from 'react';
import { useGovernance, CrossSectorRisk } from '../../context/GovernanceContext.tsx';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { 
  Network, 
  Flame, 
  RotateCcw, 
  Zap, 
  ShieldAlert, 
  Sliders, 
  Info, 
  ArrowRight,
  TrendingUp,
  Cpu,
  Layers,
  Sparkles
} from 'lucide-react';

interface SectorNode {
  id: string;
  name: string;
  shortCode: string;
  category: string;
  x: number; // SVG viewBox coordinates
  y: number;
  baseRisk: number;
  exposureBln: number;
  correlatedAgents: string[];
}

interface SectorEdge {
  sourceId: string;
  targetId: string;
  weight: number; // 0.0 to 1.0
  velocityBlnS: number;
  label: string;
}

const SECTOR_NODES: SectorNode[] = [
  { id: 'CLEARING', name: 'G-SIFI Interbank Clearing', shortCode: 'CLEAR', category: 'Financial', x: 450, y: 190, baseRisk: 28, exposureBln: 2840, correlatedAgents: ['ASA-01', 'ASA-02'] },
  { id: 'SOVEREIGN', name: 'Sovereign Debt Collateral', shortCode: 'SOV', category: 'Liquidity', x: 230, y: 120, baseRisk: 34, exposureBln: 5200, correlatedAgents: ['ASA-01', 'ASA-04'] },
  { id: 'DERIVATIVES', name: 'Synthetic Derivatives & Swaps', shortCode: 'DERIV', category: 'Contagion', x: 670, y: 130, baseRisk: 48, exposureBln: 1950, correlatedAgents: ['ASA-12', 'ASA-04'] },
  { id: 'AI_MARKET', name: 'Autonomous Market-Making AI', shortCode: 'AI-MM', category: 'Agentic', x: 650, y: 310, baseRisk: 54, exposureBln: 1400, correlatedAgents: ['ASA-08', 'ASA-12'] },
  { id: 'FX_SETTLE', name: 'Cross-Border FX Settlement', shortCode: 'FX', category: 'Settlement', x: 220, y: 290, baseRisk: 31, exposureBln: 3100, correlatedAgents: ['ASA-04', 'ASA-06'] },
  { id: 'SILICON_TEE', name: 'RTEE Cloud Silicon Fabric', shortCode: 'RTEE', category: 'Infra / TEE', x: 450, y: 370, baseRisk: 42, exposureBln: 890, correlatedAgents: ['ASA-05', 'ASA-09'] },
  { id: 'ORBITAL', name: 'Orbital & Lunar Satellite Relays', shortCode: 'ORBIT', category: 'Deep-Space', x: 740, y: 440, baseRisk: 58, exposureBln: 450, correlatedAgents: ['ASA-09', 'ASA-10'] },
  { id: 'ENERGY_GRID', name: 'Critical Grid & Energy Invariant', shortCode: 'GRID', category: 'Physical Infra', x: 160, y: 440, baseRisk: 19, exposureBln: 4200, correlatedAgents: ['ASA-03', 'ASA-07'] },
];

const SECTOR_EDGES: SectorEdge[] = [
  { sourceId: 'DERIVATIVES', targetId: 'CLEARING', weight: 0.85, velocityBlnS: 82, label: 'Margin Contagion' },
  { sourceId: 'AI_MARKET', targetId: 'DERIVATIVES', weight: 0.90, velocityBlnS: 90, label: 'Arbitrage Pressure' },
  { sourceId: 'AI_MARKET', targetId: 'FX_SETTLE', weight: 0.75, velocityBlnS: 60, label: 'Order Flow Routing' },
  { sourceId: 'SOVEREIGN', targetId: 'CLEARING', weight: 0.65, velocityBlnS: 45, label: 'Collateral Haircuts' },
  { sourceId: 'SILICON_TEE', targetId: 'AI_MARKET', weight: 0.70, velocityBlnS: 70, label: 'Inference Enclave' },
  { sourceId: 'ORBITAL', targetId: 'SILICON_TEE', weight: 0.55, velocityBlnS: 35, label: 'Relay Synchronization' },
  { sourceId: 'ENERGY_GRID', targetId: 'SILICON_TEE', weight: 0.80, velocityBlnS: 50, label: 'Power Grid Invariant' },
  { sourceId: 'FX_SETTLE', targetId: 'SOVEREIGN', weight: 0.50, velocityBlnS: 40, label: 'Currency Settlement' },
];

export const SectorInfluenceGraph: React.FC = () => {
  const { crossSectorRisks } = useGovernance();
  const [selectedSectorId, setSelectedSectorId] = useState<string>('AI_MARKET');
  const [shockSourceId, setShockSourceId] = useState<string | null>(null);
  const [shockMagnitude, setShockMagnitude] = useState<number>(65); // 0 to 100%
  const [propagationStep, setPropagationStep] = useState<number>(0); // 0: none, 1: direct, 2: secondary
  const [isSimulating, setIsSimulating] = useState<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const shockTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearShockTimers = () => {
    shockTimersRef.current.forEach(t => clearTimeout(t));
    shockTimersRef.current = [];
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      clearShockTimers();
    };
  }, []);

  // Compute dynamic risk values based on simulated shock propagation
  const getDynamicRisk = (nodeId: string): number => {
    const base = SECTOR_NODES.find(n => n.id === nodeId)?.baseRisk || 30;
    if (!shockSourceId) return base;

    if (nodeId === shockSourceId) {
      return Math.min(100, Math.round(base + shockMagnitude * 0.7));
    }

    // Direct downstream dependents (Stage 1)
    const directEdges = SECTOR_EDGES.filter(e => e.sourceId === shockSourceId && e.targetId === nodeId);
    if (directEdges.length > 0 && propagationStep >= 1) {
      const edge = directEdges[0];
      const directImpact = shockMagnitude * edge.weight * 0.55;
      return Math.min(100, Math.round(base + directImpact));
    }

    // Secondary downstream dependents (Stage 2)
    if (propagationStep >= 2) {
      const intermediateSources = SECTOR_EDGES.filter(e => e.sourceId === shockSourceId).map(e => e.targetId);
      const secondaryEdges = SECTOR_EDGES.filter(e => intermediateSources.includes(e.sourceId) && e.targetId === nodeId);
      if (secondaryEdges.length > 0) {
        const edge = secondaryEdges[0];
        const secondaryImpact = shockMagnitude * edge.weight * 0.35;
        return Math.min(100, Math.round(base + secondaryImpact));
      }
    }

    return base;
  };

  const handleTriggerShock = (sectorId: string) => {
    clearShockTimers();
    setShockSourceId(sectorId);
    setSelectedSectorId(sectorId);
    setPropagationStep(0);
    setIsSimulating(true);

    // Animate multi-stage propagation cascade
    const t1 = setTimeout(() => {
      if (isMountedRef.current) setPropagationStep(1);
    }, 700);

    const t2 = setTimeout(() => {
      if (isMountedRef.current) {
        setPropagationStep(2);
        setIsSimulating(false);
      }
    }, 1600);

    shockTimersRef.current = [t1, t2];
  };

  const handleReset = () => {
    clearShockTimers();
    setShockSourceId(null);
    setPropagationStep(0);
    setIsSimulating(false);
  };

  const selectedNode = SECTOR_NODES.find(n => n.id === selectedSectorId) || SECTOR_NODES[0];
  const dynamicRisk = getDynamicRisk(selectedNode.id);

  // Calculate Systemic Contagion Multiplier
  const totalBaseExposure = SECTOR_NODES.reduce((acc, n) => acc + n.exposureBln, 0);
  const impactedNodes = SECTOR_NODES.filter(n => getDynamicRisk(n.id) >= 60);
  const contagionExposureBln = impactedNodes.reduce((acc, n) => acc + n.exposureBln, 0);
  const contagionMultiplier = shockSourceId ? (1 + (impactedNodes.length / SECTOR_NODES.length) * 0.85).toFixed(2) : '1.00';

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 lg:p-6 space-y-6 font-mono text-xs shadow-2xl">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Network size={18} />
            </div>
            <div>
              <h2 className="text-base lg:text-lg font-bold text-white tracking-tight font-sans">
                Sector Interdependency & Directed Shock Propagation Graph
              </h2>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Simulates how algorithmic disruptions and liquidity shocks cascade along directed governance edges.
              </p>
            </div>
          </div>
        </div>

        {/* Shock Simulation Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-black border border-gray-800 rounded-lg px-3 py-1.5 text-xs">
            <span className="text-gray-400 text-[11px]">Shock Intensity:</span>
            <input
              type="range"
              min="20"
              max="100"
              value={shockMagnitude}
              onChange={(e) => setShockMagnitude(Number(e.target.value))}
              className="w-20 accent-red-500 cursor-pointer"
            />
            <span className="text-red-400 font-bold w-9 text-right">{shockMagnitude}%</span>
          </div>

          <button
            onClick={() => handleTriggerShock(selectedSectorId)}
            disabled={isSimulating}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold font-sans text-xs transition-all ${
              shockSourceId
                ? 'bg-red-600 hover:bg-red-500 text-white shadow-lg shadow-red-600/20'
                : 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20'
            }`}
          >
            <Flame size={14} className={isSimulating ? 'animate-bounce' : ''} />
            <span>{isSimulating ? 'Simulating Cascade...' : `Shock "${selectedNode.shortCode}"`}</span>
          </button>

          {shockSourceId && (
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 font-mono text-xs transition-colors"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <div className="text-[10px] text-gray-400 uppercase font-semibold">Mesh Sectors</div>
          <div className="text-lg font-bold text-white font-mono">8 Active Nodes</div>
          <div className="text-[10px] text-gray-500">8 Directed Invariant Edges</div>
        </div>

        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <div className="text-[10px] text-gray-400 uppercase font-semibold">Contagion Multiplier</div>
          <div className={`text-lg font-bold font-mono ${shockSourceId ? 'text-red-400 animate-pulse' : 'text-emerald-400'}`}>
            Ξ_{contagionMultiplier}×
          </div>
          <div className="text-[10px] text-gray-500">Spectral Eigenvalue Scale</div>
        </div>

        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <div className="text-[10px] text-gray-400 uppercase font-semibold">Contagion Exposure</div>
          <div className="text-lg font-bold text-amber-300 font-mono">${contagionExposureBln.toLocaleString()} Bln</div>
          <div className="text-[10px] text-gray-500">of ${totalBaseExposure.toLocaleString()} Bln Mesh Total</div>
        </div>

        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <div className="text-[10px] text-gray-400 uppercase font-semibold">Active Cascade State</div>
          <div className="text-lg font-bold font-mono text-indigo-400">
            {shockSourceId ? (propagationStep === 0 ? 'Stage 0 (Origin)' : `Stage ${propagationStep} (Propagating)`) : 'Steady State'}
          </div>
          <div className="text-[10px] text-gray-500">{impactedNodes.length} Sectors At Elevated Risk</div>
        </div>
      </div>

      {/* Main Directed SVG Graph & Detail Split View */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Directed Graph Canvas */}
        <div className="lg:col-span-2 relative bg-black/60 border border-gray-800/90 rounded-2xl p-4 overflow-hidden flex flex-col items-center justify-center">
          <div className="absolute top-3 left-4 text-[11px] font-mono text-gray-400 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>Interactive Mesh Topology (Click any node to select or shock)</span>
          </div>

          <svg 
            viewBox="50 50 800 450" 
            className="w-full h-auto max-h-[460px] select-none"
          >
            <defs>
              {/* Arrowhead marker for directed edges */}
              <marker 
                id="arrowhead-nominal" 
                markerWidth="8" 
                markerHeight="8" 
                refX="18" 
                refY="4" 
                orient="auto"
              >
                <polygon points="0 0, 8 4, 0 8" fill="#6366f1" opacity="0.7" />
              </marker>

              <marker 
                id="arrowhead-shocked" 
                markerWidth="10" 
                markerHeight="10" 
                refX="20" 
                refY="5" 
                orient="auto"
              >
                <polygon points="0 0, 10 5, 0 10" fill="#ef4444" />
              </marker>

              {/* Glowing filters */}
              <filter id="glow-shock" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
                <feMerge>
                  <feMergeNode in="coloredBlur"/>
                  <feMergeNode in="SourceGraphic"/>
                </feMerge>
              </filter>
            </defs>

            {/* Directed Edges */}
            {SECTOR_EDGES.map((edge, idx) => {
              const src = SECTOR_NODES.find(n => n.id === edge.sourceId);
              const tgt = SECTOR_NODES.find(n => n.id === edge.targetId);
              if (!src || !tgt) return null;

              const isEdgeShocked = 
                (shockSourceId === edge.sourceId && propagationStep >= 1) ||
                (propagationStep >= 2 && SECTOR_EDGES.some(e => e.sourceId === shockSourceId && e.targetId === edge.sourceId));

              // Quadratic curve control point for curved aesthetic
              const dx = tgt.x - src.x;
              const dy = tgt.y - src.y;
              const cx = (src.x + tgt.x) / 2 - dy * 0.15;
              const cy = (src.y + tgt.y) / 2 + dx * 0.15;

              return (
                <g key={idx} className="transition-all duration-500">
                  {/* Background path */}
                  <path
                    d={`M ${src.x} ${src.y} Q ${cx} ${cy} ${tgt.x} ${tgt.y}`}
                    fill="none"
                    stroke={isEdgeShocked ? '#ef4444' : '#374151'}
                    strokeWidth={isEdgeShocked ? 3 : 1.5}
                    strokeDasharray={isEdgeShocked ? '6 4' : 'none'}
                    markerEnd={isEdgeShocked ? 'url(#arrowhead-shocked)' : 'url(#arrowhead-nominal)'}
                    className={isEdgeShocked ? 'animate-pulse' : ''}
                  />

                  {/* Animated Contagion Pulse Particle if shocked */}
                  {isEdgeShocked && (
                    <circle r="4" fill="#ef4444">
                      <animateMotion
                        path={`M ${src.x} ${src.y} Q ${cx} ${cy} ${tgt.x} ${tgt.y}`}
                        dur="1.2s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}

                  {/* Edge Velocity Label */}
                  <text
                    x={cx}
                    y={cy - 4}
                    fill={isEdgeShocked ? '#fca5a5' : '#6b7280'}
                    fontSize="9"
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="select-none"
                  >
                    {edge.velocityBlnS}B/s ({Math.round(edge.weight * 100)}%)
                  </text>
                </g>
              );
            })}

            {/* Sector Nodes */}
            {SECTOR_NODES.map(node => {
              const currentRisk = getDynamicRisk(node.id);
              const isSelected = selectedSectorId === node.id;
              const isOrigin = shockSourceId === node.id;
              const isElevated = currentRisk >= 60;
              const isCritical = currentRisk >= 75;

              const nodeColor = isCritical
                ? '#ef4444' // red
                : isElevated
                ? '#f59e0b' // amber
                : isSelected
                ? '#6366f1' // indigo
                : '#10b981'; // emerald

              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={() => setSelectedSectorId(node.id)}
                  className="cursor-pointer group"
                >
                  {/* Origin Shock Waves */}
                  {isOrigin && (
                    <circle
                      r="36"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                      opacity="0.8"
                      className="animate-ping"
                    />
                  )}

                  {/* Selection Ring */}
                  {isSelected && (
                    <circle
                      r="28"
                      fill="none"
                      stroke="#6366f1"
                      strokeWidth="2"
                      strokeDasharray="4 2"
                      className="animate-spin"
                    />
                  )}

                  {/* Main Node Body */}
                  <circle
                    r="22"
                    fill="#030712"
                    stroke={nodeColor}
                    strokeWidth={isSelected || isOrigin ? 3.5 : 2}
                    filter={isCritical || isOrigin ? 'url(#glow-shock)' : undefined}
                    className="transition-all duration-300 group-hover:stroke-indigo-400"
                  />

                  {/* Risk Score Inside Node */}
                  <text
                    y="4"
                    fill={nodeColor}
                    fontSize="11"
                    fontWeight="bold"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    {currentRisk}
                  </text>

                  {/* Sector Short Label Below Node */}
                  <text
                    y="36"
                    fill={isSelected ? '#ffffff' : '#9ca3af'}
                    fontSize="10"
                    fontWeight={isSelected ? 'bold' : 'normal'}
                    fontFamily="monospace"
                    textAnchor="middle"
                    className="select-none"
                  >
                    {node.shortCode}
                  </text>

                  {/* Category Pill Above Node */}
                  <text
                    y="-28"
                    fill="#6b7280"
                    fontSize="8"
                    fontFamily="monospace"
                    textAnchor="middle"
                  >
                    ${node.exposureBln}B
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Sector Intelligence & Remediation Drawer */}
        <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <div>
                <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">
                  {selectedNode.category} Sector
                </span>
                <h3 className="text-base font-bold text-white font-sans mt-0.5">
                  {selectedNode.name}
                </h3>
              </div>
              <StatusBadge 
                status={dynamicRisk >= 75 ? 'CRITICAL' : dynamicRisk >= 50 ? 'ELEVATED' : 'NOMINAL'} 
                size="xs" 
              />
            </div>

            <div className="space-y-3 font-mono text-xs">
              <div className="flex justify-between items-center p-2 rounded bg-black/50 border border-gray-800">
                <span className="text-gray-400">Current Risk Index:</span>
                <span className={`font-bold text-sm ${dynamicRisk >= 75 ? 'text-red-400' : dynamicRisk >= 50 ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {dynamicRisk} / 100
                </span>
              </div>

              <div className="flex justify-between items-center p-2 rounded bg-black/50 border border-gray-800">
                <span className="text-gray-400">Total Mesh Exposure:</span>
                <span className="font-bold text-white">${selectedNode.exposureBln.toLocaleString()} Bln</span>
              </div>

              <div className="flex justify-between items-center p-2 rounded bg-black/50 border border-gray-800">
                <span className="text-gray-400">Correlated Agents:</span>
                <div className="flex items-center gap-1">
                  {selectedNode.correlatedAgents.map(ag => (
                    <span key={ag} className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 text-[10px]">
                      {ag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <span className="text-gray-400 text-[11px] block">Directed Downstream Dependencies:</span>
                <div className="space-y-1">
                  {SECTOR_EDGES.filter(e => e.sourceId === selectedNode.id).map((e, idx) => {
                    const tgt = SECTOR_NODES.find(n => n.id === e.targetId);
                    return (
                      <div key={idx} className="flex items-center justify-between p-1.5 rounded bg-gray-900 border border-gray-800/80 text-[11px]">
                        <span className="text-gray-300 flex items-center gap-1">
                          <ArrowRight size={11} className="text-indigo-400" />
                          {tgt?.name}
                        </span>
                        <span className="text-indigo-300 font-bold">{Math.round(e.weight * 100)}%</span>
                      </div>
                    );
                  })}
                  {SECTOR_EDGES.filter(e => e.sourceId === selectedNode.id).length === 0 && (
                    <div className="text-gray-500 text-[11px] italic">Terminal sink node (no outgoing edges)</div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Action Trigger Buttons for Selected Node */}
          <div className="space-y-2 pt-3 border-t border-gray-800">
            <button
              onClick={() => handleTriggerShock(selectedNode.id)}
              className="w-full py-2 px-3 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-300 border border-red-500/40 text-xs font-bold font-sans transition-all flex items-center justify-center gap-1.5"
            >
              <Flame size={14} className="text-red-400" />
              <span>Simulate Shock on {selectedNode.shortCode}</span>
            </button>

            <div className="text-[10px] text-gray-500 text-center font-mono">
              Enforces Protocol SGR-028 §4.2 Contagion Ceiling
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
