import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  CheckCircle2,
  GitBranch,
  Play,
  RotateCcw,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import {
  ALL_CONSTITUTIONAL_INVARIANTS,
  SANDBOX_SCENARIO_MAP,
  SandboxScenarioId,
} from '../../utils/tlaInvariantSandbox.ts';
import {
  buildTlaVisualizerModel,
  getScenariosForInvariant,
  TlaStateNode,
} from '../../utils/tlaStateGraphBuilder.ts';

export const TlaFormalVerificationVisualizer: React.FC = () => {
  const [selectedInvariantId, setSelectedInvariantId] = useState<string>('CI-014');
  const [activeScenarioId, setActiveScenarioId] = useState<SandboxScenarioId | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState<string>('S1');

  const model = useMemo(
    () => buildTlaVisualizerModel(selectedInvariantId, activeScenarioId),
    [selectedInvariantId, activeScenarioId]
  );

  const selectedNode: TlaStateNode =
    model.nodes.find(n => n.id === selectedNodeId) || model.nodes[0];

  const handleInvariantChange = (nextId: string) => {
    setSelectedInvariantId(nextId);
    const compatible = getScenariosForInvariant(nextId);
    if (activeScenarioId && !compatible.includes(activeScenarioId)) {
      setActiveScenarioId(null);
      setSelectedNodeId('S2_SAFE');
    } else if (activeScenarioId) {
      setSelectedNodeId('S2_ERR');
    } else {
      setSelectedNodeId('S1');
    }
  };

  const handleInjectCounterexample = () => {
    const target = model.compatibleScenarioIds[0] || null;
    setActiveScenarioId(target);
    setSelectedNodeId(target ? 'S2_ERR' : 'S2_SAFE');
  };

  const handleResetNominal = () => {
    setActiveScenarioId(null);
    setSelectedNodeId('S2_SAFE');
  };

  const nodeColors = (node: TlaStateNode, isFailed: boolean) => {
    switch (node.kind) {
      case 'INIT':
        return { fill: '#1e293b', stroke: '#6366f1', text: '#e0e7ff' };
      case 'TRANSITION':
        return {
          fill: isFailed ? '#3f1d1d' : '#1e293b',
          stroke: isFailed ? '#f59e0b' : '#38bdf8',
          text: '#f8fafc',
        };
      case 'SAFE':
        return {
          fill: isFailed ? '#0f172a' : '#052e2b',
          stroke: isFailed ? '#475569' : '#10b981',
          text: isFailed ? '#64748b' : '#d1fae5',
        };
      case 'VIOLATION':
        return {
          fill: isFailed ? '#450a0a' : '#0f172a',
          stroke: isFailed ? '#ef4444' : '#334155',
          text: isFailed ? '#fecaca' : '#64748b',
        };
      case 'RECOVER':
        return {
          fill: isFailed ? '#172554' : '#0f172a',
          stroke: isFailed ? '#60a5fa' : '#334155',
          text: isFailed ? '#dbeafe' : '#64748b',
        };
    }
  };

  const isFailed = model.proof.status === 'FAIL';

  return (
    <section
      data-testid="tla-formal-verification-visualizer"
      aria-label="Interactive TLA+ Formal Verification Visualizer"
      className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden shadow-xl"
    >
      {/* Header Controls */}
      <div className="p-4 sm:p-5 border-b border-gray-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <GitBranch size={17} className="text-cyan-400 shrink-0" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Interactive TLA+ State-Transition &amp; Counterexample Visualizer
            </h2>
            <span
              data-testid="tla-viz-status-badge"
              className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold uppercase ${
                isFailed
                  ? 'bg-red-500/15 text-red-300 border-red-500/40'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
              }`}
            >
              {isFailed ? 'COUNTEREXAMPLE FOUND' : 'INVARIANT PROVED'}
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono">
            Select any invariant (CI-001–CI-024), explore its state-transition graph, and inject fault vectors to inspect model-checking counterexamples.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <label htmlFor="tla-inv-select" className="text-[10px] uppercase text-gray-400">
            Invariant:
          </label>
          <select
            id="tla-inv-select"
            data-testid="tla-viz-invariant-select"
            value={selectedInvariantId}
            onChange={e => handleInvariantChange(e.target.value)}
            className="bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-cyan-300 font-semibold max-w-[260px] focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {ALL_CONSTITUTIONAL_INVARIANTS.map(inv => (
              <option key={inv.id} value={inv.id} className="bg-gray-950 text-gray-100">
                {inv.code}: {inv.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            data-testid="tla-viz-inject-btn"
            onClick={handleInjectCounterexample}
            disabled={model.compatibleScenarioIds.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/25 hover:bg-red-600/40 disabled:opacity-40 text-red-200 border border-red-500/45 font-bold transition-colors whitespace-nowrap"
          >
            <Play size={12} />
            <span>Simulate Counterexample</span>
          </button>

          <button
            type="button"
            data-testid="tla-viz-reset-btn"
            onClick={handleResetNominal}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-200 border border-gray-800 transition-colors whitespace-nowrap"
          >
            <RotateCcw size={12} />
            <span>Nominal Proof</span>
          </button>
        </div>
      </div>

      {/* Compatible Fault Vector Chips */}
      {model.compatibleScenarioIds.length > 0 && (
        <div className="px-4 sm:px-5 py-2.5 bg-gray-950/60 border-b border-gray-800/80 flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <span className="text-gray-400 uppercase text-[10px]">Fault Vectors:</span>
          {model.compatibleScenarioIds.map(sid => {
            const sc = SANDBOX_SCENARIO_MAP[sid];
            const active = activeScenarioId === sid;
            return (
              <button
                key={sid}
                type="button"
                onClick={() => {
                  setActiveScenarioId(active ? null : sid);
                  setSelectedNodeId(active ? 'S2_SAFE' : 'S2_ERR');
                }}
                className={`px-2 py-0.5 rounded border transition-colors ${
                  active
                    ? 'bg-red-600 text-white border-red-400'
                    : 'bg-gray-900 text-gray-300 border-gray-700 hover:border-amber-500/50'
                }`}
              >
                {sc.code}: {sc.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Split: Interactive SVG Graph + Inspector Panel */}
      <div className="p-4 sm:p-5 grid grid-cols-1 xl:grid-cols-3 gap-4">
        {/* Interactive State-Transition Graph */}
        <div className="xl:col-span-2 bg-gray-950 border border-gray-800 rounded-xl p-3 overflow-x-auto">
          <svg
            viewBox="0 0 820 240"
            className="w-full h-auto min-w-[640px]"
            role="img"
            aria-label={`State transition graph for ${model.proof.code}`}
          >
            <defs>
              <marker
                id="tla-arrow-muted"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#475569" />
              </marker>
              <marker
                id="tla-arrow-red"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#ef4444" />
              </marker>
              <marker
                id="tla-arrow-green"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#10b981" />
              </marker>
            </defs>

            {/* Edges */}
            {model.edges.map(edge => {
              const fromNode = model.nodes.find(n => n.id === edge.from)!;
              const toNode = model.nodes.find(n => n.id === edge.to)!;
              const startX = fromNode.x + 68;
              const endX = toNode.x - 68;
              const midX = (startX + endX) / 2;
              const midY = (fromNode.y + toNode.y) / 2 - 10;

              const stroke = edge.isCounterexamplePath
                ? '#ef4444'
                : edge.id === 'E1_SAFE' && !isFailed
                ? '#10b981'
                : '#475569';
              const marker = edge.isCounterexamplePath
                ? 'url(#tla-arrow-red)'
                : edge.id === 'E1_SAFE' && !isFailed
                ? 'url(#tla-arrow-green)'
                : 'url(#tla-arrow-muted)';

              return (
                <g key={edge.id}>
                  <line
                    x1={startX}
                    y1={fromNode.y}
                    x2={endX}
                    y2={toNode.y}
                    stroke={stroke}
                    strokeWidth={edge.isCounterexamplePath ? 2.8 : 1.8}
                    strokeDasharray={
                      edge.id === 'E1_ERR' && !isFailed ? '5 4' : undefined
                    }
                    markerEnd={marker}
                  />
                  <text
                    x={midX}
                    y={midY}
                    textAnchor="middle"
                    fill={edge.isCounterexamplePath ? '#fca5a5' : '#94a3b8'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}

            {/* Clickable Nodes */}
            {model.nodes.map(node => {
              const colors = nodeColors(node, isFailed);
              const isSelected = node.id === selectedNode.id;
              return (
                <g
                  key={node.id}
                  data-testid={`tla-node-${node.id}`}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                >
                  <rect
                    x={node.x - 68}
                    y={node.y - 30}
                    width={136}
                    height={60}
                    rx={10}
                    fill={colors.fill}
                    stroke={isSelected ? '#ffffff' : colors.stroke}
                    strokeWidth={isSelected ? 2.8 : 1.8}
                  />
                  <text
                    x={node.x}
                    y={node.y - 5}
                    textAnchor="middle"
                    fill={colors.text}
                    fontSize="11.5"
                    fontWeight="bold"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {node.label}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + 13}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {node.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Selected Node State Valuation Inspector */}
        <div
          data-testid="tla-node-inspector"
          className="bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-3 font-mono text-xs"
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-800">
            <span className="font-bold text-white flex items-center gap-1.5">
              {selectedNode.kind === 'VIOLATION' && isFailed ? (
                <AlertOctagon size={14} className="text-red-400" />
              ) : (
                <ShieldCheck size={14} className="text-emerald-400" />
              )}
              <span>{selectedNode.label}</span>
            </span>
            <span className="text-[10px] text-cyan-400">{model.proof.code}</span>
          </div>

          <p className="text-[11px] font-sans text-gray-300 leading-relaxed">
            {selectedNode.detail}
          </p>

          <div className="space-y-1.5">
            <div className="text-[10px] uppercase tracking-wider text-gray-400">
              Variable Valuation
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-lg divide-y divide-gray-800/70">
              {Object.entries(selectedNode.variables).map(([k, v]) => (
                <div key={k} className="px-2.5 py-1.5 flex items-start justify-between gap-2 text-[11px]">
                  <span className="text-indigo-300 shrink-0">{k}</span>
                  <span className="text-gray-200 text-right break-all">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Counterexample Trace Inspector / Proof Witness */}
      <div className="px-4 sm:px-5 pb-5">
        {isFailed && model.proof.counterexampleTrace ? (
          <div
            data-testid="tla-counterexample-trace"
            className="p-4 rounded-xl bg-red-950/25 border border-red-500/45 space-y-2.5 font-mono text-xs"
          >
            <div className="flex items-center gap-2 text-red-300 font-bold">
              <Terminal size={14} />
              <span>Counterexample Trace ({model.proof.code} — {model.proof.proofLatencyMs}ms)</span>
            </div>
            <ol className="space-y-1.5 text-[11px] text-red-100 list-decimal list-inside">
              {model.proof.counterexampleTrace.map((step, i) => (
                <li key={i} className="leading-relaxed">
                  {step}
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/35 flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-emerald-200">
            <span className="flex items-center gap-2">
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
              <span>{model.proof.proofWitness}</span>
            </span>
            <span className="text-[10px] text-emerald-300">
              {model.proof.tlaModelChecker} · {model.proof.proofLatencyMs}ms
            </span>
          </div>
        )}
      </div>
    </section>
  );
};
