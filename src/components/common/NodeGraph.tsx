import React, { useState } from 'react';

interface NodeItem {
  id: string;
  name: string;
  type: string;
  value: number;
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  x: number;
  y: number;
  connections: string[];
}

interface NodeGraphProps {
  title?: string;
  subtitle?: string;
}

export const NodeGraph: React.FC<NodeGraphProps> = ({
  title = 'Omni-Sentinel Mesh Topology',
  subtitle = 'Planetary Super-Node Interconnect & Real-Time Coherence',
}) => {
  const [selectedNode, setSelectedNode] = useState<NodeItem | null>(null);

  // 9 nodes representing planetary supervisory hubs
  const nodes: NodeItem[] = [
    { id: 'HUB-CORE', name: 'Unified Supervisory SCP Core', type: 'Supervisory Enclave', value: 99.8, status: 'NOMINAL', x: 250, y: 175, connections: ['NODE-LD4', 'NODE-NY4', 'NODE-TY3', 'NODE-ZH1', 'NODE-LUNAR'] },
    { id: 'NODE-LD4', name: 'Equinix LD4 (London G-SIFI Gateway)', type: 'RTEE Tier-1', value: 99.2, status: 'NOMINAL', x: 130, y: 90, connections: ['HUB-CORE', 'NODE-NY4', 'NODE-FRA'] },
    { id: 'NODE-NY4', name: 'Equinix NY4 (Wall St Settlement Hub)', type: 'RTEE Tier-1', value: 98.7, status: 'NOMINAL', x: 90, y: 220, connections: ['HUB-CORE', 'NODE-LD4', 'NODE-HK1'] },
    { id: 'NODE-FRA', name: 'Frankfurt ECB Invariant Bridge', type: 'TEE Enclave', value: 99.5, status: 'NOMINAL', x: 220, y: 70, connections: ['NODE-LD4', 'NODE-ZH1'] },
    { id: 'NODE-ZH1', name: 'Zurich Swiss Bunker Cryptographic Root', type: 'Hardware TPM', value: 100.0, status: 'NOMINAL', x: 310, y: 70, connections: ['HUB-CORE', 'NODE-FRA', 'NODE-SG1'] },
    { id: 'NODE-TY3', name: 'Tokyo Equinix TY3 (Asia Pacific Ledger)', type: 'RTEE Tier-1', value: 98.1, status: 'NOMINAL', x: 390, y: 130, connections: ['HUB-CORE', 'NODE-SG1', 'NODE-HK1'] },
    { id: 'NODE-SG1', name: 'Singapore MAS Interoperability Mesh', type: 'TEE Enclave', value: 99.0, status: 'NOMINAL', x: 380, y: 250, connections: ['NODE-TY3', 'NODE-ZH1'] },
    { id: 'NODE-HK1', name: 'Hong Kong Fintech AI² Relay', type: 'RTEE Tier-2', value: 94.2, status: 'ELEVATED', x: 270, y: 280, connections: ['HUB-CORE', 'NODE-NY4', 'NODE-TY3'] },
    { id: 'NODE-LUNAR', name: 'Lunar Orbital Relay L-04', type: 'Radiation-Hardened TEE', value: 91.5, status: 'ELEVATED', x: 160, y: 310, connections: ['HUB-CORE'] },
  ];

  const nodeMap = new Map<string, NodeItem>(nodes.map(n => [n.id, n]));

  // Build unique edge list
  const edges: { source: NodeItem; target: NodeItem }[] = [];
  const edgeSet = new Set<string>();

  nodes.forEach(src => {
    src.connections.forEach(targetId => {
      const tgt = nodeMap.get(targetId);
      if (tgt) {
        const edgeKey = [src.id, tgt.id].sort().join('--');
        if (!edgeSet.has(edgeKey)) {
          edgeSet.add(edgeKey);
          edges.push({ source: src, target: tgt });
        }
      }
    });
  });

  const getStatusColor = (status: string) => {
    if (status === 'CRITICAL') return '#ef4444';
    if (status === 'ELEVATED') return '#f59e0b';
    return '#10b981';
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2 mb-4">
        <div>
          <h3 className="text-base font-bold text-white tracking-tight">{title}</h3>
          <p className="text-xs text-gray-400 font-mono">{subtitle}</p>
        </div>
        <div className="flex items-center gap-3 text-xs font-mono">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Coherence: 99.82%
          </span>
          <span className="text-gray-600">|</span>
          <span className="text-gray-400">9 Active Super-Nodes</span>
        </div>
      </div>

      <div className="relative w-full h-[360px] bg-gray-900/40 rounded-lg border border-gray-800/80 overflow-hidden">
        <svg
          viewBox="0 0 500 360"
          className="w-full h-full select-none"
        >
          <defs>
            <radialGradient id="hubCoreGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.6" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.0" />
            </radialGradient>
          </defs>

          {/* Grid background lines */}
          <pattern id="meshGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1f2937" strokeWidth="0.5" strokeDasharray="2 2" />
          </pattern>
          <rect width="500" height="360" fill="url(#meshGrid)" />

          {/* Edges */}
          {edges.map((edge, i) => {
            const isConnected = selectedNode && (selectedNode.id === edge.source.id || selectedNode.id === edge.target.id);
            return (
              <line
                key={`edge-${i}`}
                x1={edge.source.x}
                y1={edge.source.y}
                x2={edge.target.x}
                y2={edge.target.y}
                stroke={isConnected ? '#818cf8' : '#374151'}
                strokeWidth={isConnected ? 2 : 1.2}
                strokeDasharray={edge.source.id === 'NODE-LUNAR' || edge.target.id === 'NODE-LUNAR' ? '4 3' : undefined}
                className="transition-colors duration-200"
              />
            );
          })}

          {/* Center glow behind HUB-CORE */}
          <circle cx="250" cy="175" r="45" fill="url(#hubCoreGlow)" />

          {/* Nodes */}
          {nodes.map(node => {
            const isSelected = selectedNode?.id === node.id;
            const nodeColor = getStatusColor(node.status);
            const isCore = node.id === 'HUB-CORE';

            return (
              <g
                key={node.id}
                onClick={() => setSelectedNode(node)}
                className="cursor-pointer group"
              >
                {/* Outer ring on hover/select */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isCore ? 20 : 14}
                  fill="none"
                  stroke={isSelected ? '#ffffff' : nodeColor}
                  strokeWidth={isSelected ? 2.5 : 1}
                  strokeOpacity={isSelected ? 1 : 0.4}
                  className="transition-all duration-200"
                />

                {/* Node Body */}
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={isCore ? 12 : 8}
                  fill={isCore ? '#6366f1' : '#111827'}
                  stroke={nodeColor}
                  strokeWidth={2}
                />

                {/* Pulsing indicator if elevated */}
                {node.status !== 'NOMINAL' && (
                  <circle
                    cx={node.x}
                    cy={node.y}
                    r={isCore ? 16 : 11}
                    fill="none"
                    stroke={nodeColor}
                    strokeWidth="1.5"
                    className="animate-ping origin-center"
                    style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                  />
                )}

                {/* Label */}
                <text
                  x={node.x}
                  y={node.y + (isCore ? 30 : 20)}
                  textAnchor="middle"
                  fill={isSelected ? '#ffffff' : '#9ca3af'}
                  fontSize="9.5"
                  fontWeight="600"
                  fontFamily="JetBrains Mono"
                  className="select-none pointer-events-none"
                >
                  {node.id}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Selected Node Inspector Drawer Overlay */}
        {selectedNode && (
          <div className="absolute bottom-3 left-3 right-3 bg-gray-950/95 border border-indigo-500/40 rounded-lg p-3 text-xs font-mono shadow-2xl backdrop-blur flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-sm">{selectedNode.name}</span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 font-semibold">
                  {selectedNode.type}
                </span>
                <span
                  className="text-[10px] px-2 py-0.5 rounded font-bold uppercase"
                  style={{
                    backgroundColor: `${getStatusColor(selectedNode.status)}20`,
                    color: getStatusColor(selectedNode.status),
                  }}
                >
                  {selectedNode.status}
                </span>
              </div>
              <div className="text-gray-400 mt-1">
                Liveness: <span className="text-emerald-400 font-bold">{selectedNode.value}%</span> | Linked Nodes: {selectedNode.connections.join(', ')}
              </div>
            </div>
            <button
              onClick={() => setSelectedNode(null)}
              className="text-gray-400 hover:text-white px-2 py-1 rounded bg-gray-800 text-[10px] border border-gray-700"
            >
              Close
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mt-3 text-[11px] font-mono text-gray-500">
        <div>Click any planetary node to inspect enclave health and connected gossip routes.</div>
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-400" /> Nominal</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-400" /> Elevated Drift</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-indigo-500" /> SCP Core Hub</span>
        </div>
      </div>
    </div>
  );
};
