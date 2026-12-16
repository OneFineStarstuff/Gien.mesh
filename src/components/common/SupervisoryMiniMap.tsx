import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { Compass, ArrowUpRight } from 'lucide-react';
import { canAccessRoute } from '../../utils/rbac.ts';

interface MiniMapNode {
  id: string;
  label: string;
  shortLabel: string;
  route: string;
  x: number;
  y: number;
  plane: 'TELEMETRY' | 'ASSURANCE' | 'CONSTITUTIONAL' | 'REPORTING';
  metricHint: string;
}

const MINI_MAP_NODES: MiniMapNode[] = [
  {
    id: 'brief',
    label: 'Daily Supervisory Brief',
    shortLabel: 'BRIEF',
    route: '/dashboard',
    x: 90,
    y: 56,
    plane: 'TELEMETRY',
    metricHint: '24h Oversight Core',
  },
  {
    id: 'risk',
    label: 'Risk Telemetry (12 Indices)',
    shortLabel: 'RISK-12',
    route: '/risk-indices',
    x: 245,
    y: 44,
    plane: 'TELEMETRY',
    metricHint: 'S_sys / p(doom)',
  },
  {
    id: 'twin',
    label: 'Digital Twin Panels 13–15',
    shortLabel: 'TWIN-13',
    route: '/digital-twin',
    x: 410,
    y: 44,
    plane: 'TELEMETRY',
    metricHint: 'Stress Replay',
  },
  {
    id: 'compliance',
    label: 'Compliance Matrix (10×20)',
    shortLabel: 'MATRIX',
    route: '/compliance',
    x: 165,
    y: 122,
    plane: 'ASSURANCE',
    metricHint: 'OPA-Rego & OSCAL',
  },
  {
    id: 'scanner',
    label: 'OSCAL & Audit Scanner',
    shortLabel: 'SCANNER',
    route: '/compliance-scanner',
    x: 335,
    y: 122,
    plane: 'ASSURANCE',
    metricHint: 'OSCAL 1.1.2 + Trail',
  },
  {
    id: 'crypto',
    label: 'Crypto & WORM-DAG',
    shortLabel: 'PQC-WORM',
    route: '/cryptographic-integrity',
    x: 505,
    y: 122,
    plane: 'ASSURANCE',
    metricHint: 'FIPS 203/204/205',
  },
  {
    id: 'stacks',
    label: 'Sentinel & StaR-MoE',
    shortLabel: 'STACKS',
    route: '/governance-stacks',
    x: 110,
    y: 194,
    plane: 'CONSTITUTIONAL',
    metricHint: 'CD-01–10',
  },
  {
    id: 'constitutional',
    label: 'Constitutional Invariants',
    shortLabel: 'CFE-1.0',
    route: '/constitutional',
    x: 280,
    y: 194,
    plane: 'CONSTITUTIONAL',
    metricHint: 'CI-001–024 Proved',
  },
  {
    id: 'scenario',
    label: 'Scenario Simulator',
    shortLabel: 'SCENARIO',
    route: '/scenario-planner',
    x: 445,
    y: 194,
    plane: 'CONSTITUTIONAL',
    metricHint: 'Phase VI-δ → Ω-GAR',
  },
  {
    id: 'submissions',
    label: 'Submission Packages',
    shortLabel: 'DISPATCH',
    route: '/submission-packages',
    x: 585,
    y: 122,
    plane: 'REPORTING',
    metricHint: 'SGR-028 College',
  },
];

const MINI_MAP_EDGES: [string, string][] = [
  ['brief', 'risk'],
  ['risk', 'twin'],
  ['brief', 'compliance'],
  ['compliance', 'scanner'],
  ['scanner', 'crypto'],
  ['crypto', 'submissions'],
  ['risk', 'scanner'],
  ['twin', 'crypto'],
  ['compliance', 'stacks'],
  ['stacks', 'constitutional'],
  ['constitutional', 'scenario'],
  ['scenario', 'submissions'],
];

export const SupervisoryMiniMap: React.FC = () => {
  const navigate = useNavigate();
  const { state, liveRiskIndices, liveAgents, pqcLedgerTelemetry } = useGovernance();
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const sSys = liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242;
  const deltaDrift = liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0.041;
  const hasBreach = liveRiskIndices.some(i => i.value >= i.threshold);
  const driftingCount = liveAgents.filter(a => a.containmentStatus === 'DRIFTING').length;

  const getNodeHealth = (node: MiniMapNode): 'NOMINAL' | 'ELEVATED' | 'CRITICAL' => {
    if (node.id === 'risk' || node.id === 'brief') {
      if (hasBreach || sSys >= 0.35) return 'CRITICAL';
      if (deltaDrift >= 0.04 || driftingCount > 0) return 'ELEVATED';
      return 'NOMINAL';
    }
    if (node.id === 'scanner' || node.id === 'compliance') {
      return driftingCount > 0 ? 'ELEVATED' : 'NOMINAL';
    }
    if (node.id === 'crypto') {
      return pqcLedgerTelemetry.integrityPct < 100 ? 'ELEVATED' : 'NOMINAL';
    }
    return 'NOMINAL';
  };

  const healthColors = {
    NOMINAL: { fill: '#064e3b', stroke: '#10b981', text: '#6ee7b7' },
    ELEVATED: { fill: '#451a03', stroke: '#f59e0b', text: '#fcd34d' },
    CRITICAL: { fill: '#450a0a', stroke: '#ef4444', text: '#fca5a5' },
  };

  const nodeLookup = new Map(MINI_MAP_NODES.map(n => [n.id, n]));
  const hoveredNode = hoveredId ? nodeLookup.get(hoveredId) : null;

  return (
    <div
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4"
      data-testid="supervisory-mini-map"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <Compass size={16} className="text-cyan-400" />
            <h3 className="text-sm font-bold text-white tracking-tight">
              Supervisory Telemetry Topology Mini-Map
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
              {MINI_MAP_NODES.length} ACTIVE MODULES
            </span>
          </div>
          <p className="text-[11px] font-mono text-gray-400 mt-0.5">
            High-level SVG navigational overview of active GIEN telemetry planes. Click any node to jump directly.
          </p>
        </div>

        <div className="text-[11px] font-mono text-gray-300 bg-gray-950 border border-gray-800 rounded-lg px-3 py-1.5 tabular-nums">
          {hoveredNode ? (
            <span>
              <strong className="text-cyan-300">{hoveredNode.label}</strong> — {hoveredNode.metricHint}
            </span>
          ) : (
            <span>
              S_sys: <strong className="text-indigo-300">{sSys.toFixed(3)}</strong> • Agents Drifting:{' '}
              <strong className="text-amber-300">{driftingCount}</strong>
            </span>
          )}
        </div>
      </div>

      <div className="w-full bg-gray-950 border border-gray-800/80 rounded-xl p-2 overflow-hidden">
        <svg
          viewBox="0 0 660 236"
          className="w-full h-44 sm:h-52"
          role="img"
          aria-label="Interactive SVG Mini-Map of Active Supervisory Telemetry Modules"
        >
          <title>Supervisory Telemetry Modules Navigation Mini-Map</title>

          {/* Subtle Mesh Links */}
          {MINI_MAP_EDGES.map(([fromId, toId]) => {
            const from = nodeLookup.get(fromId);
            const to = nodeLookup.get(toId);
            if (!from || !to) return null;
            const highlighted = hoveredId === fromId || hoveredId === toId;
            return (
              <line
                key={`${fromId}-${toId}`}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={highlighted ? '#818cf8' : '#334155'}
                strokeWidth={highlighted ? 2 : 1.2}
                strokeDasharray={highlighted ? undefined : '4 3'}
                opacity={highlighted ? 0.95 : 0.65}
              />
            );
          })}

          {/* Telemetry Module Nodes */}
          {MINI_MAP_NODES.map(node => {
            const health = getNodeHealth(node);
            const palette = healthColors[health];
            const accessible = canAccessRoute(state.role, node.route);
            const isHovered = hoveredId === node.id;

            return (
              <g
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => navigate(node.route)}
                onMouseEnter={() => setHoveredId(node.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="cursor-pointer"
                role="button"
                tabIndex={0}
                aria-label={`Navigate to ${node.label}`}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(node.route);
                  }
                }}
              >
                <rect
                  x={-48}
                  y={-21}
                  width={96}
                  height={42}
                  rx={9}
                  fill={isHovered ? '#1e1b4b' : palette.fill}
                  stroke={isHovered ? '#818cf8' : palette.stroke}
                  strokeWidth={isHovered ? 2.2 : 1.4}
                  opacity={accessible ? 0.96 : 0.45}
                />
                <circle cx={-34} cy={-6} r={3.5} fill={palette.stroke} />
                <text
                  x={-25}
                  y={-3}
                  fill="#f8fafc"
                  fontSize="10"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.shortLabel}
                </text>
                <text
                  x={0}
                  y={12}
                  textAnchor="middle"
                  fill={palette.text}
                  fontSize="8.2"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {accessible ? node.metricHint.slice(0, 16) : 'RBAC SCOPED'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Quick Accessible Button Strip */}
      <div className="flex flex-wrap gap-1.5">
        {MINI_MAP_NODES.filter(n => n.id !== 'brief').map(node => {
          const health = getNodeHealth(node);
          const accessible = canAccessRoute(state.role, node.route);
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => navigate(node.route)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-mono border transition-colors ${
                accessible
                  ? 'bg-gray-950 hover:bg-gray-800 text-gray-200 border-gray-800 hover:border-indigo-500/40'
                  : 'bg-gray-950/40 text-gray-500 border-gray-800/60'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  health === 'CRITICAL'
                    ? 'bg-red-400'
                    : health === 'ELEVATED'
                    ? 'bg-amber-400'
                    : 'bg-emerald-400'
                }`}
              />
              <span>{node.shortLabel}</span>
              <ArrowUpRight size={10} className="text-gray-500" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
