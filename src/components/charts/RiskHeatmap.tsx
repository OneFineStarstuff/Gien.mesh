import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { CONTROL_DOMAINS } from '../../data/mockData.ts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { Activity, ShieldAlert, Sliders, Zap, CheckCircle2, ChevronRight, Info } from 'lucide-react';

interface DomainRiskCell {
  domainId: string;
  domainName: string;
  riskVectorId: string;
  riskVectorLabel: string;
  intensityScore: number; // 0 to 100
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  leadArchitect: string;
  activeControls: number;
  openFindings: number;
}

const RISK_VECTORS = [
  { id: 'drift', label: 'Policy Drift (Δdrift)', weight: 1.2 },
  { id: 'contagion', label: 'Contagion Propagation', weight: 1.1 },
  { id: 'tee_leak', label: 'Enclave Side-Channel', weight: 1.0 },
  { id: 'compliance', label: 'Statutory Friction', weight: 0.9 },
  { id: 'latency', label: 'Routing Jitter', weight: 0.8 },
  { id: 'invariant', label: 'Constitutional Tension', weight: 1.3 }
];

export const RiskHeatmap: React.FC = () => {
  const { liveRiskIndices, state, resolvedTheme } = useGovernance();
  const isLight = resolvedTheme === 'light';
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [selectedCell, setSelectedCell] = useState<DomainRiskCell | null>(null);
  const [filterDomainGroup, setFilterDomainGroup] = useState<'ALL' | 'CORE' | 'SECURITY' | 'GOVERNANCE'>('ALL');
  const [colorScheme, setColorScheme] = useState<'REGULATORY' | 'PLASMA' | 'MONO'>('REGULATORY');

  // Filter control domains
  const filteredDomains = useMemo(() => {
    return CONTROL_DOMAINS.filter(cd => {
      if (filterDomainGroup === 'ALL') return true;
      if (filterDomainGroup === 'CORE') return cd.id === 'CD-01' || cd.id === 'CD-02' || cd.id === 'CD-03';
      if (filterDomainGroup === 'SECURITY') return cd.id === 'CD-04' || cd.id === 'CD-05' || cd.id === 'CD-06';
      if (filterDomainGroup === 'GOVERNANCE') return cd.id === 'CD-07' || cd.id === 'CD-08' || cd.id === 'CD-09' || cd.id === 'CD-10';
      return true;
    });
  }, [filterDomainGroup]);

  // Compute live matrix data using live risk indices
  const matrixData = useMemo(() => {
    const sSys = liveRiskIndices.find(i => i.id === 'S_sys' || i.id === 's_sys')?.value || 0.242;
    const deltaDrift = liveRiskIndices.find(i => i.id === 'delta_drift')?.value || 0.035;

    const cells: DomainRiskCell[] = [];

    filteredDomains.forEach(domain => {
      // Invert score so higher score = lower risk intensity
      const baseRisk = 100 - domain.score;

      RISK_VECTORS.forEach(vector => {
        let intensity = baseRisk;

        if (vector.id === 'drift') {
          intensity = Math.min(100, Math.round(baseRisk * 0.7 + (deltaDrift / 0.05) * 45));
        } else if (vector.id === 'contagion') {
          intensity = Math.min(100, Math.round(baseRisk * 0.8 + (sSys / 0.35) * 35));
        } else if (vector.id === 'tee_leak') {
          intensity = domain.id === 'CD-02' || domain.id === 'CD-05' 
            ? Math.min(100, Math.round(baseRisk + 22)) 
            : Math.max(10, Math.round(baseRisk - 8));
        } else if (vector.id === 'compliance') {
          intensity = domain.openFindings > 0 
            ? Math.min(100, Math.round(baseRisk + domain.openFindings * 12)) 
            : Math.max(8, Math.round(baseRisk - 10));
        } else if (vector.id === 'latency') {
          intensity = Math.min(100, Math.round(baseRisk * 0.9 + (sSys * 25)));
        } else if (vector.id === 'invariant') {
          intensity = domain.status === 'COMPLIANT' 
            ? Math.max(5, Math.round(baseRisk * 0.5)) 
            : Math.min(95, Math.round(baseRisk * 1.3));
        }

        let status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' = 'NOMINAL';
        if (intensity >= 60) status = 'CRITICAL';
        else if (intensity >= 35) status = 'ELEVATED';

        cells.push({
          domainId: domain.id,
          domainName: domain.name,
          riskVectorId: vector.id,
          riskVectorLabel: vector.label,
          intensityScore: intensity,
          status,
          leadArchitect: domain.leadArchitect,
          activeControls: domain.activeControls,
          openFindings: domain.openFindings
        });
      });
    });

    return cells;
  }, [filteredDomains, liveRiskIndices]);

  // Render D3 SVG Heatmap
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const margin = { top: 35, right: 25, bottom: 35, left: 240 };
    const width = 880 - margin.left - margin.right;
    const height = Math.max(320, filteredDomains.length * 36);

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .attr('width', '100%')
      .attr('height', '100%');

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // X Scale: Risk Vectors
    const x = d3.scaleBand()
      .range([0, width])
      .domain(RISK_VECTORS.map(v => v.label))
      .padding(0.08);

    // Y Scale: Governance Domains
    const y = d3.scaleBand()
      .range([0, height])
      .domain(filteredDomains.map(d => `${d.id}: ${d.name}`))
      .padding(0.08);

    // Color Interpolator
    let colorScale: (val: number) => string;
    if (colorScheme === 'PLASMA') {
      const plasma = d3.scaleSequential(d3.interpolatePlasma).domain([0, 100]);
      colorScale = (v) => plasma(v);
    } else if (colorScheme === 'MONO') {
      const mono = d3.scaleLinear<string>().domain([0, 50, 100]).range(['#0f172a', '#3b82f6', '#93c5fd']);
      colorScale = (v) => mono(v);
    } else {
      // REGULATORY (Dark Emerald -> Amber -> Vivid Crimson)
      const reg = d3.scaleLinear<string>()
        .domain([0, 30, 60, 100])
        .range(['#064e3b', '#047857', '#d97706', '#dc2626']);
      colorScale = (v) => reg(v);
    }

    // Top X Axis
    g.append('g')
      .call(d3.axisTop(x).tickSize(0))
      .select('.domain').remove();

    g.selectAll('.tick text')
      .attr('fill', isLight ? '#4b5563' : '#9ca3af')
      .attr('font-size', '9.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', '600');

    // Left Y Axis
    g.append('g')
      .call(d3.axisLeft(y).tickSize(0))
      .select('.domain').remove();

    g.selectAll('g.tick text')
      .attr('fill', isLight ? '#111827' : '#e5e7eb')
      .attr('font-size', '10px')
      .attr('font-family', 'Plus Jakarta Sans, sans-serif')
      .attr('font-weight', '500')
      .attr('dx', '-8px');

    // Matrix Cells
    const cells = g.selectAll('.domain-cell')
      .data(matrixData)
      .enter()
      .append('g')
      .attr('class', 'domain-cell')
      .attr('transform', d => `translate(${x(d.riskVectorLabel)},${y(`${d.domainId}: ${d.domainName}`)})`)
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        setSelectedCell(d);
      });

    cells.append('rect')
      .attr('width', x.bandwidth())
      .attr('height', y.bandwidth())
      .attr('rx', 5)
      .attr('fill', d => colorScale(d.intensityScore))
      .attr('stroke', d => d.intensityScore >= 60 ? '#ef4444' : '#1e293b')
      .attr('stroke-width', d => d.intensityScore >= 60 ? 1.5 : 1)
      .attr('opacity', 0.9)
      .on('mouseover', function(_event, d) {
        d3.select(this)
          .transition()
          .duration(120)
          .attr('stroke', '#6366f1')
          .attr('stroke-width', 2.5)
          .attr('opacity', 1.0);
      })
      .on('mouseout', function(_event, d) {
        d3.select(this)
          .transition()
          .duration(120)
          .attr('stroke', d.intensityScore >= 60 ? '#ef4444' : '#1e293b')
          .attr('stroke-width', d.intensityScore >= 60 ? 1.5 : 1)
          .attr('opacity', 0.9);
      });

    // Intensity text label inside cell
    cells.append('text')
      .attr('x', x.bandwidth() / 2)
      .attr('y', y.bandwidth() / 2 + 3.5)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.intensityScore >= 35 ? '#ffffff' : '#d1d5db')
      .attr('font-size', '9.5px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', '700')
      .text(d => `${d.intensityScore}%`);

  }, [matrixData, filteredDomains, colorScheme, isLight]);

  return (
    <div ref={containerRef} className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4 font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Activity size={18} className="text-indigo-400" />
              <span>D3.js Governance Domain Risk Heatmap</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              CD-01 – CD-10 INTENSITY
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            D3-powered matrix mapping systemic risk intensity across GIEN governance control domains
          </p>
        </div>

        {/* Top Controls */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <select
            value={colorScheme}
            onChange={(e) => setColorScheme(e.target.value as any)}
            className="bg-gray-900 border border-gray-800 text-gray-200 text-xs rounded-lg px-2.5 py-1 focus:outline-none focus:border-indigo-500"
          >
            <option value="REGULATORY">Regulatory (Green-Amber-Red)</option>
            <option value="PLASMA">D3 Plasma Spectrum</option>
            <option value="MONO">High-Contrast Indigo</option>
          </select>
        </div>
      </div>

      {/* Domain Group Filter */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
        <span className="text-gray-400 mr-1 text-[11px]">Domain Group:</span>
        {[
          { id: 'ALL', label: 'All 10 Domains' },
          { id: 'CORE', label: 'Core Integrity (CD-01–03)' },
          { id: 'SECURITY', label: 'Zero-Trust & TEE (CD-04–06)' },
          { id: 'GOVERNANCE', label: 'Statutory & Invariants (CD-07–10)' }
        ].map(grp => (
          <button
            key={grp.id}
            onClick={() => setFilterDomainGroup(grp.id as any)}
            className={`px-2.5 py-1 rounded-lg text-xs transition-all ${
              filterDomainGroup === grp.id
                ? 'bg-indigo-600 text-white font-bold'
                : 'bg-gray-900 text-gray-400 border border-gray-800 hover:text-white'
            }`}
          >
            {grp.label}
          </button>
        ))}
      </div>

      {/* SVG Viewport */}
      <div className="w-full overflow-x-auto bg-gray-900/40 p-2 rounded-xl border border-gray-850">
        <svg ref={svgRef} className="w-full min-w-[760px] h-[330px]" />
      </div>

      {/* Legend & Hint */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2 border-t border-gray-850 text-xs font-mono text-gray-400">
        <div className="flex items-center gap-2">
          <span>Risk Level:</span>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-700" />
            <span className="text-[10px]">Nominal (0–34%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-600" />
            <span className="text-[10px]">Elevated (35–59%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-red-600" />
            <span className="text-[10px]">Breach Threshold (60%+)</span>
          </div>
        </div>

        <span className="text-[11px] text-gray-400">
          Click any cell to drill into governance domain telemetry and open findings
        </span>
      </div>

      {/* Drill-down Drawer for Selected Domain Risk Cell */}
      {selectedCell && (
        <div className="p-4 bg-gray-900 border border-indigo-500/40 rounded-xl space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white font-mono">{selectedCell.domainId}: {selectedCell.domainName}</span>
              <span className="text-gray-400 text-xs">/</span>
              <span className="text-indigo-400 font-mono text-xs">{selectedCell.riskVectorLabel}</span>
            </div>
            <button
              onClick={() => setSelectedCell(null)}
              className="text-gray-400 hover:text-white text-xs font-mono"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs font-mono">
            <div className="p-2.5 bg-gray-950 rounded-lg border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Vector Risk Intensity</span>
              <span className={`font-bold text-sm ${
                selectedCell.intensityScore >= 60 ? 'text-red-400' : selectedCell.intensityScore >= 35 ? 'text-amber-400' : 'text-emerald-400'
              }`}>
                {selectedCell.intensityScore}%
              </span>
            </div>

            <div className="p-2.5 bg-gray-950 rounded-lg border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Supervisory Status</span>
              <StatusBadge status={selectedCell.status} size="xs" />
            </div>

            <div className="p-2.5 bg-gray-950 rounded-lg border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Active Controls</span>
              <span className="font-bold text-white text-xs">{selectedCell.activeControls} Active Controls</span>
            </div>

            <div className="p-2.5 bg-gray-950 rounded-lg border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Lead Architect</span>
              <span className="font-bold text-indigo-400 text-xs truncate block">{selectedCell.leadArchitect}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
