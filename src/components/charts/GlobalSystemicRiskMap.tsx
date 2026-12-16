import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { createSeededRng } from '../../utils/prng.ts';
import { 
  Globe2, 
  Layers, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  Activity, 
  ShieldAlert, 
  Cpu, 
  Lock,
  ChevronRight,
  Filter
} from 'lucide-react';

export type RiskVector = 'p_doom_drift' | 'regulatory_friction' | 'contagion_velocity' | 'enclave_integrity';

export interface PlanetaryNode {
  id: string;
  name: string;
  jurisdiction: string;
  coords: [number, number]; // [x, y] in SVG canvas 0-1000, 0-500
  type: 'CENTRAL_BANK' | 'CLEARING_HUB' | 'RTEE_FABRIC' | 'DEEP_SPACE_RELAY';
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  pDoomDrift: number; // 0 to 1
  regulatoryFrictionScore: number; // 0 to 100
  contagionVelocityMs: number; // ms
  enclaveIntegrityPct: number; // %
  activeSupervisors: string[];
}

export interface PlanetaryLink {
  source: string;
  target: string;
  bandwidthTps: number;
  contagionLatencyMs: number;
  pqcTunnel: 'ML-KEM-768' | 'ML-DSA-65';
  status: 'OPTIMAL' | 'ELEVATED_JITTER' | 'THROTTLED';
}

const NODES_DATA: PlanetaryNode[] = [
  { id: 'NODE-NYC', name: 'New York Fed / Federal Reserve Gateway', jurisdiction: 'United States (NY)', coords: [280, 180], type: 'CENTRAL_BANK', status: 'NOMINAL', pDoomDrift: 0.012, regulatoryFrictionScore: 28, contagionVelocityMs: 12, enclaveIntegrityPct: 99.8, activeSupervisors: ['ASA-01', 'ASA-02'] },
  { id: 'NODE-DC', name: 'US SEC / CFTC / Treasury Enclave', jurisdiction: 'United States (DC)', coords: [295, 205], type: 'CENTRAL_BANK', status: 'NOMINAL', pDoomDrift: 0.015, regulatoryFrictionScore: 35, contagionVelocityMs: 14, enclaveIntegrityPct: 99.4, activeSupervisors: ['ASA-04'] },
  { id: 'NODE-LDN', name: 'Bank of England / PRA / FCA Sovereign Core', jurisdiction: 'United Kingdom (London)', coords: [490, 150], type: 'CENTRAL_BANK', status: 'NOMINAL', pDoomDrift: 0.018, regulatoryFrictionScore: 32, contagionVelocityMs: 18, enclaveIntegrityPct: 99.9, activeSupervisors: ['ASA-03', 'ASA-06'] },
  { id: 'NODE-FRA', name: 'European Central Bank (ECB / EBA) Hub', jurisdiction: 'European Union (Frankfurt)', coords: [525, 165], type: 'CENTRAL_BANK', status: 'NOMINAL', pDoomDrift: 0.021, regulatoryFrictionScore: 42, contagionVelocityMs: 15, enclaveIntegrityPct: 99.7, activeSupervisors: ['ASA-05'] },
  { id: 'NODE-ZUR', name: 'FINMA / BIS Central Hub (Basel)', jurisdiction: 'Switzerland (Zurich/Basel)', coords: [515, 185], type: 'CLEARING_HUB', status: 'NOMINAL', pDoomDrift: 0.019, regulatoryFrictionScore: 25, contagionVelocityMs: 11, enclaveIntegrityPct: 100.0, activeSupervisors: ['ASA-07'] },
  { id: 'NODE-TYO', name: 'Bank of Japan / FSA Autonomous Clearing', jurisdiction: 'Japan (Tokyo)', coords: [830, 210], type: 'CLEARING_HUB', status: 'NOMINAL', pDoomDrift: 0.016, regulatoryFrictionScore: 22, contagionVelocityMs: 24, enclaveIntegrityPct: 99.2, activeSupervisors: ['ASA-08'] },
  { id: 'NODE-HKG', name: 'Hong Kong Sovereign Interbank (HKMA AI²)', jurisdiction: 'Hong Kong SAR', coords: [775, 260], type: 'CLEARING_HUB', status: 'ELEVATED', pDoomDrift: 0.046, regulatoryFrictionScore: 58, contagionVelocityMs: 48, enclaveIntegrityPct: 97.4, activeSupervisors: ['ASA-12'] },
  { id: 'NODE-SGP', name: 'MAS FEAT Algorithmic Governance Hub', jurisdiction: 'Singapore', coords: [740, 310], type: 'RTEE_FABRIC', status: 'NOMINAL', pDoomDrift: 0.014, regulatoryFrictionScore: 18, contagionVelocityMs: 21, enclaveIntegrityPct: 99.6, activeSupervisors: ['ASA-11'] },
  { id: 'NODE-LUNAR', name: 'Lunar L-04 Deep Space Consensus Relay', jurisdiction: 'Cislunar Relay', coords: [890, 80], type: 'DEEP_SPACE_RELAY', status: 'ELEVATED', pDoomDrift: 0.048, regulatoryFrictionScore: 65, contagionVelocityMs: 1250, enclaveIntegrityPct: 94.0, activeSupervisors: ['ASA-09'] },
  { id: 'NODE-L5', name: 'Lagrange L-5 Quantum Optical Buffer', jurisdiction: 'Deep-Space Invariant Enclave', coords: [140, 90], type: 'DEEP_SPACE_RELAY', status: 'NOMINAL', pDoomDrift: 0.009, regulatoryFrictionScore: 12, contagionVelocityMs: 820, enclaveIntegrityPct: 99.9, activeSupervisors: ['ASA-10'] },
];

const LINKS_DATA: PlanetaryLink[] = [
  { source: 'NODE-NYC', target: 'NODE-DC', bandwidthTps: 85000, contagionLatencyMs: 3, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-NYC', target: 'NODE-LDN', bandwidthTps: 120000, contagionLatencyMs: 28, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-LDN', target: 'NODE-FRA', bandwidthTps: 140000, contagionLatencyMs: 8, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-FRA', target: 'NODE-ZUR', bandwidthTps: 95000, contagionLatencyMs: 5, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-ZUR', target: 'NODE-TYO', bandwidthTps: 70000, contagionLatencyMs: 95, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-TYO', target: 'NODE-HKG', bandwidthTps: 80000, contagionLatencyMs: 35, pqcTunnel: 'ML-KEM-768', status: 'ELEVATED_JITTER' },
  { source: 'NODE-HKG', target: 'NODE-SGP', bandwidthTps: 60000, contagionLatencyMs: 25, pqcTunnel: 'ML-KEM-768', status: 'THROTTLED' },
  { source: 'NODE-SGP', target: 'NODE-LDN', bandwidthTps: 90000, contagionLatencyMs: 110, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-NYC', target: 'NODE-TYO', bandwidthTps: 85000, contagionLatencyMs: 85, pqcTunnel: 'ML-KEM-768', status: 'OPTIMAL' },
  { source: 'NODE-LDN', target: 'NODE-LUNAR', bandwidthTps: 15000, contagionLatencyMs: 1250, pqcTunnel: 'ML-DSA-65', status: 'ELEVATED_JITTER' },
  { source: 'NODE-NYC', target: 'NODE-L5', bandwidthTps: 18000, contagionLatencyMs: 820, pqcTunnel: 'ML-DSA-65', status: 'OPTIMAL' },
];

export const GlobalSystemicRiskMap: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [activeVector, setActiveVector] = useState<RiskVector>('p_doom_drift');
  const [selectedNode, setSelectedNode] = useState<PlanetaryNode | null>(NODES_DATA[6]); // HKG by default for drift inspection
  const [hoveredNode, setHoveredNode] = useState<PlanetaryNode | null>(null);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    const width = 1000;
    const height = 440;

    svg.selectAll('*').remove();

    // Defs for gradients and glow filters
    const defs = svg.append('defs');

    // Glow filter
    const filter = defs.append('filter')
      .attr('id', 'glow')
      .attr('x', '-50%')
      .attr('y', '-50%')
      .attr('width', '200%')
      .attr('height', '200%');
    filter.append('feGaussianBlur')
      .attr('stdDeviation', '4')
      .attr('result', 'coloredBlur');
    const feMerge = filter.append('feMerge');
    feMerge.append('feMergeNode').attr('in', 'coloredBlur');
    feMerge.append('feMergeNode').attr('in', 'SourceGraphic');

    // Root Group with Zoom & Pan support
    const g = svg.append('g').attr('class', 'main-container');

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.8, 3.5])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    svg.call(zoom);

    // Background Grid Map Lines (Simulating Longitude/Latitude & Continental Mesh)
    const gridGroup = g.append('g').attr('class', 'grid-lines').attr('opacity', 0.2);
    for (let x = 100; x < width; x += 100) {
      gridGroup.append('line')
        .attr('x1', x).attr('y1', 20)
        .attr('x2', x).attr('y2', height - 20)
        .attr('stroke', '#4f46e5')
        .attr('stroke-width', 0.5)
        .attr('stroke-dasharray', '2 4');
    }
    for (let y = 60; y < height; y += 80) {
      gridGroup.append('line')
        .attr('x1', 40).attr('y1', y)
        .attr('x2', width - 40).attr('y2', y)
        .attr('stroke', '#4f46e5')
        .attr('stroke-width', 0.5)
        .attr('stroke-dasharray', '2 4');
    }

    // Abstract continental silhouette guides
    const continentGroup = g.append('g').attr('class', 'continents').attr('opacity', 0.25);
    // North America
    continentGroup.append('path')
      .attr('d', 'M 200,120 Q 280,110 320,180 Q 300,240 250,220 Z')
      .attr('fill', '#1e1b4b')
      .attr('stroke', '#4338ca');
    // Europe
    continentGroup.append('path')
      .attr('d', 'M 460,130 Q 540,120 560,190 Q 480,210 460,160 Z')
      .attr('fill', '#1e1b4b')
      .attr('stroke', '#4338ca');
    // Asia-Pacific
    continentGroup.append('path')
      .attr('d', 'M 680,150 Q 820,140 850,230 Q 770,330 700,260 Z')
      .attr('fill', '#1e1b4b')
      .attr('stroke', '#4338ca');

    // Draw Links
    const linkGroup = g.append('g').attr('class', 'links');
    const nodeMap = new Map<string, PlanetaryNode>(NODES_DATA.map(n => [n.id, n]));

    LINKS_DATA.forEach(link => {
      const source = nodeMap.get(link.source);
      const target = nodeMap.get(link.target);
      if (!source || !target) return;

      const isThrottled = link.status === 'THROTTLED';
      const isElevated = link.status === 'ELEVATED_JITTER';

      const strokeColor = isThrottled ? '#ef4444' : isElevated ? '#f59e0b' : '#38bdf8';
      const strokeWidth = isThrottled ? 2.5 : 1.5;

      // Curved Bezier Arcs
      const dx = target.coords[0] - source.coords[0];
      const dy = target.coords[1] - source.coords[1];
      const dr = Math.sqrt(dx * dx + dy * dy) * 1.2;

      linkGroup.append('path')
        .attr('d', `M ${source.coords[0]},${source.coords[1]} A ${dr},${dr} 0 0,1 ${target.coords[0]},${target.coords[1]}`)
        .attr('fill', 'none')
        .attr('stroke', strokeColor)
        .attr('stroke-width', strokeWidth)
        .attr('stroke-opacity', 0.6)
        .attr('stroke-dasharray', isThrottled ? '4 3' : 'none');

      // Animated telemetry packets along the link
      if (!isThrottled) {
        const circle = linkGroup.append('circle')
          .attr('r', 2)
          .attr('fill', '#67e8f9');

        const packetRng = createSeededRng(link.source.length * 101 + link.target.length * 37);
        function animatePacket() {
          circle.transition()
            .duration(3000 + packetRng() * 2000)
            .ease(d3.easeLinear)
            .attrTween('transform', function() {
              return function(t: number) {
                // simple linear interpolation for demo packet
                const px = source!.coords[0] + (target!.coords[0] - source!.coords[0]) * t;
                const py = source!.coords[1] + (target!.coords[1] - source!.coords[1]) * t;
                return `translate(${px},${py})`;
              };
            })
            .on('end', animatePacket);
        }
        animatePacket();
      }
    });

    // Helper to determine node color and radius based on active risk vector
    const getNodeMetrics = (node: PlanetaryNode) => {
      let value = 0;
      let label = '';
      let color = '#10b981'; // nominal emerald

      if (activeVector === 'p_doom_drift') {
        value = node.pDoomDrift;
        label = `Drift: ${node.pDoomDrift.toFixed(3)}`;
        color = value >= 0.040 ? '#ef4444' : value >= 0.020 ? '#f59e0b' : '#10b981';
      } else if (activeVector === 'regulatory_friction') {
        value = node.regulatoryFrictionScore;
        label = `Friction: ${node.regulatoryFrictionScore}/100`;
        color = value >= 50 ? '#ef4444' : value >= 30 ? '#f59e0b' : '#38bdf8';
      } else if (activeVector === 'contagion_velocity') {
        value = node.contagionVelocityMs;
        label = `${node.contagionVelocityMs} ms latency`;
        color = value >= 500 ? '#8b5cf6' : value >= 35 ? '#f59e0b' : '#10b981';
      } else if (activeVector === 'enclave_integrity') {
        value = node.enclaveIntegrityPct;
        label = `${node.enclaveIntegrityPct}% Enclave`;
        color = value < 96 ? '#ef4444' : value < 99 ? '#f59e0b' : '#10b981';
      }

      return { value, label, color };
    };

    // Draw Nodes
    const nodeGroup = g.append('g').attr('class', 'nodes');

    NODES_DATA.forEach(node => {
      const { color } = getNodeMetrics(node);
      const isSelected = selectedNode?.id === node.id;
      const isElevated = node.status !== 'NOMINAL';

      const nodeG = nodeGroup.append('g')
        .attr('transform', `translate(${node.coords[0]},${node.coords[1]})`)
        .attr('class', 'cursor-pointer')
        .on('click', () => setSelectedNode(node))
        .on('mouseenter', () => setHoveredNode(node))
        .on('mouseleave', () => setHoveredNode(null));

      // Outer animated ripple for elevated nodes
      if (isElevated) {
        nodeG.append('circle')
          .attr('r', 16)
          .attr('fill', color)
          .attr('opacity', 0.2)
          .append('animate')
          .attr('attributeName', 'r')
          .attr('values', '10;22;10')
          .attr('dur', '2s')
          .attr('repeatCount', 'indefinite');
      }

      // Outer aura ring
      nodeG.append('circle')
        .attr('r', isSelected ? 12 : 9)
        .attr('fill', 'none')
        .attr('stroke', color)
        .attr('stroke-width', isSelected ? 2.5 : 1.5)
        .attr('stroke-opacity', 0.8)
        .attr('filter', isSelected ? 'url(#glow)' : 'none');

      // Core fill
      nodeG.append('circle')
        .attr('r', isSelected ? 6 : 4.5)
        .attr('fill', color);

      // Node Label
      nodeG.append('text')
        .attr('x', 0)
        .attr('y', 19)
        .attr('text-anchor', 'middle')
        .attr('fill', isSelected ? '#ffffff' : '#cbd5e1')
        .attr('font-size', isSelected ? '10px' : '9px')
        .attr('font-weight', isSelected ? 'bold' : 'normal')
        .attr('font-family', 'JetBrains Mono')
        .text(node.id.replace('NODE-', ''));
    });

  }, [activeVector, selectedNode]);

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl space-y-4 p-5 font-sans">
      {/* Top Header & Risk Vector Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Globe2 size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Global Systemic Risk Map (D3.js Planetary Enclave Mesh)</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                  10 REGIONS • SGR-028
                </span>
              </h2>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Real-time topological interdependency graph modeling cross-jurisdictional risk propagation & enclave coherence.
              </p>
            </div>
          </div>
        </div>

        {/* Vector Toggle Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono">
          {[
            { id: 'p_doom_drift' as RiskVector, label: 'p(doom) Drift', icon: ShieldAlert },
            { id: 'regulatory_friction' as RiskVector, label: 'Regulatory Friction', icon: Layers },
            { id: 'contagion_velocity' as RiskVector, label: 'Contagion Latency', icon: Activity },
            { id: 'enclave_integrity' as RiskVector, label: 'RTEE Enclave Health', icon: Lock },
          ].map(vec => {
            const Icon = vec.icon;
            const isActive = activeVector === vec.id;
            return (
              <button
                key={vec.id}
                onClick={() => setActiveVector(vec.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                <Icon size={13} />
                <span>{vec.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Map Viewport & Detail Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-8 bg-black/60 border border-gray-800/80 rounded-xl relative overflow-hidden flex flex-col justify-between">
          {/* Canvas Controls Header */}
          <div className="p-3 bg-gray-950/70 border-b border-gray-800/80 flex items-center justify-between text-xs font-mono text-gray-400">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>D3 Interactive Projection Canvas</span>
              <span className="text-gray-600">•</span>
              <span className="text-indigo-400">Scroll to Zoom • Drag to Pan</span>
            </div>
            <div className="text-[11px] text-gray-500">
              Hovered: {hoveredNode ? hoveredNode.name : 'None (Click node to inspect)'}
            </div>
          </div>

          {/* SVG Element */}
          <div className="w-full h-[400px]">
            <svg
              ref={svgRef}
              viewBox="0 0 1000 440"
              className="w-full h-full select-none"
            />
          </div>

          {/* Bottom Legend */}
          <div className="p-2.5 bg-gray-950/80 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-gray-400">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" /> Nominal
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" /> Elevated / Warning
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-red-400 animate-pulse" /> Critical / Sandboxed
              </span>
            </div>
            <span className="text-indigo-300">NIST FIPS 204 Lattice mTLS Tunnels Active</span>
          </div>
        </div>

        {/* Selected Jurisdiction Node Inspector Sidebar */}
        <div className="lg:col-span-4 bg-gray-900/90 border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-4">
          {selectedNode ? (
            <div className="space-y-4 font-mono text-xs">
              <div className="border-b border-gray-800 pb-3">
                <div className="flex items-center justify-between text-[10px] text-gray-400 mb-1">
                  <span>SELECTED JURISDICTION NODE</span>
                  <span className={`px-2 py-0.5 rounded font-bold ${
                    selectedNode.status === 'CRITICAL' ? 'bg-red-500/20 text-red-300' :
                    selectedNode.status === 'ELEVATED' ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                  }`}>
                    {selectedNode.status}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-white font-sans">
                  {selectedNode.name}
                </h3>
                <span className="text-indigo-400 text-[11px] block mt-0.5">
                  {selectedNode.jurisdiction} • ID: {selectedNode.id}
                </span>
              </div>

              {/* Vector Specific Metric Breakdown */}
              <div className="space-y-2.5">
                <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 flex justify-between items-center">
                  <span className="text-gray-400">Policy Drift Delta (Δ_drift):</span>
                  <span className={`font-bold ${selectedNode.pDoomDrift >= 0.040 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {selectedNode.pDoomDrift.toFixed(3)} / 0.050 ceiling
                  </span>
                </div>

                <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 flex justify-between items-center">
                  <span className="text-gray-400">Regulatory Friction Score:</span>
                  <span className="text-white font-bold">
                    {selectedNode.regulatoryFrictionScore} / 100
                  </span>
                </div>

                <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 flex justify-between items-center">
                  <span className="text-gray-400">Contagion Latency:</span>
                  <span className="text-cyan-400 font-bold">
                    {selectedNode.contagionVelocityMs} ms
                  </span>
                </div>

                <div className="p-3 bg-gray-950 rounded-lg border border-gray-800 flex justify-between items-center">
                  <span className="text-gray-400">RTEE Enclave Integrity:</span>
                  <span className="text-emerald-400 font-bold">
                    {selectedNode.enclaveIntegrityPct}%
                  </span>
                </div>
              </div>

              {/* Active Supervisory Agents */}
              <div>
                <span className="text-gray-400 text-[11px] block mb-1">
                  Active Autonomous Supervisory Agents:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {selectedNode.activeSupervisors.map(agent => (
                    <span key={agent} className="px-2 py-0.5 rounded bg-gray-950 border border-indigo-500/30 text-indigo-300 text-[11px]">
                      {agent}
                    </span>
                  ))}
                </div>
              </div>

              {/* Statutory Citation */}
              <div className="p-3 bg-indigo-950/20 border border-indigo-500/30 rounded-lg text-[11px] text-gray-300 font-sans leading-relaxed">
                <strong>Supervisory Accord SGR-028: </strong>
                All regional trade settlement and agentic decisioning within {selectedNode.jurisdiction} is bounded by cryptographic optical circuit breakers operating at sub-millisecond granularity.
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-gray-500 font-mono text-xs">
              Click any node on the planetary map to inspect its real-time telemetry, active supervisors, and latency metrics.
            </div>
          )}

          <div className="pt-2 border-t border-gray-800/80 text-[11px] font-mono text-gray-500 flex justify-between items-center">
            <span>Mesh Quorum: 10/10 Attested</span>
            <span className="text-emerald-400">ML-DSA-65 Valid</span>
          </div>
        </div>
      </div>
    </div>
  );
};
