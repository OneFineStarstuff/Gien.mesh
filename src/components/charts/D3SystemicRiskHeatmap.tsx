import React, { useEffect, useRef, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { useGovernance, CrossSectorRisk } from '../../context/GovernanceContext.tsx';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { Activity, Sliders, ShieldAlert, Zap, Layers, RefreshCw, Info, ArrowUpRight } from 'lucide-react';

interface HeatmapCell {
  sector: string;
  category: string;
  dimension: string;
  value: number; // 0 to 100
  exposureBln: number;
  status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  correlatedAgents: string[];
}

const RISK_DIMENSIONS = [
  { id: 'liquidity', label: 'Liquidity Shock', weight: 1.0 },
  { id: 'contagion', label: 'Contagion Velocity', weight: 1.2 },
  { id: 'drift', label: 'Policy Drift Delta', weight: 0.9 },
  { id: 'collateral', label: 'Collateral Haircut', weight: 1.1 },
  { id: 'counterparty', label: 'Counterparty Risk', weight: 0.8 },
  { id: 'hardware', label: 'Hardware/TEE Fragility', weight: 0.7 }
];

export const D3SystemicRiskHeatmap: React.FC = () => {
  const { crossSectorRisks, lastTickTimestamp, isStreaming, toggleStreaming, liveRiskIndices } = useGovernance();
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [metricMode, setMetricMode] = useState<'INTENSITY' | 'CONTAGION' | 'EXPOSURE'>('INTENSITY');
  const [colorPalette, setColorPalette] = useState<'REGULATORY' | 'PLASMA' | 'INFERNO'>('REGULATORY');

  // Filter sectors
  const filteredSectors = useMemo(() => {
    return crossSectorRisks.filter(d => {
      if (selectedCategory === 'ALL') return true;
      return d.category.toLowerCase().includes(selectedCategory.toLowerCase());
    });
  }, [crossSectorRisks, selectedCategory]);

  // Generate matrix data based on live cross-sector risks and live indices
  const matrixData = useMemo(() => {
    const sSys = liveRiskIndices.find(i => i.id === 'S_sys')?.value || 0.24;
    const deltaDrift = liveRiskIndices.find(i => i.id === 'delta_drift')?.value || 0.035;

    const cells: HeatmapCell[] = [];

    filteredSectors.forEach(sector => {
      RISK_DIMENSIONS.forEach(dim => {
        let cellVal = sector.riskScore;
        
        if (dim.id === 'contagion') {
          cellVal = sector.contagionVelocity;
        } else if (dim.id === 'drift') {
          cellVal = Math.min(100, Math.round(sector.riskScore * 0.7 + (deltaDrift / 0.05) * 40));
        } else if (dim.id === 'liquidity') {
          cellVal = Math.min(100, Math.round(sector.riskScore * 0.85 + (sSys / 0.35) * 30));
        } else if (dim.id === 'collateral') {
          cellVal = Math.min(100, Math.round(sector.riskScore * 0.9 + (sector.exposureBln / 5000) * 20));
        } else if (dim.id === 'counterparty') {
          cellVal = Math.min(100, Math.round((sector.riskScore + sector.contagionVelocity) / 2));
        } else if (dim.id === 'hardware') {
          cellVal = sector.category.includes('Infra') || sector.category.includes('Deep-Space') 
            ? Math.min(100, sector.riskScore + 18) 
            : Math.max(10, sector.riskScore - 12);
        }

        let status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL' = 'NOMINAL';
        if (cellVal >= 65) status = 'CRITICAL';
        else if (cellVal >= 40) status = 'ELEVATED';

        cells.push({
          sector: sector.sector,
          category: sector.category,
          dimension: dim.label,
          value: cellVal,
          exposureBln: sector.exposureBln,
          status,
          correlatedAgents: sector.correlatedAgents
        });
      });
    });

    return cells;
  }, [filteredSectors, liveRiskIndices]);

  // Render D3 Heatmap
  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const margin = { top: 40, right: 20, bottom: 40, left: 200 };
    const width = 860 - margin.left - margin.right;
    const height = Math.max(340, filteredSectors.length * 42);

    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${width + margin.left + margin.right} ${height + margin.top + margin.bottom}`)
      .attr('width', '100%')
      .attr('height', '100%');

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // X axis: Dimensions
    const x = d3.scaleBand()
      .range([0, width])
      .domain(RISK_DIMENSIONS.map(d => d.label))
      .padding(0.08);

    // Y axis: Sectors
    const y = d3.scaleBand()
      .range([0, height])
      .domain(filteredSectors.map(d => d.sector))
      .padding(0.08);

    // Color Scales
    let colorScale: d3.ScaleSequential<string, never>;
    if (colorPalette === 'PLASMA') {
      colorScale = d3.scaleSequential(d3.interpolatePlasma).domain([0, 100]);
    } else if (colorPalette === 'INFERNO') {
      colorScale = d3.scaleSequential(d3.interpolateInferno).domain([0, 100]);
    } else {
      // REGULATORY (Emerald -> Amber -> Crimson Red)
      const customInterpolator = d3.scaleLinear<string>()
        .domain([0, 35, 65, 100])
        .range(['#064e3b', '#047857', '#d97706', '#dc2626']);
      colorScale = d3.scaleSequential((t: number) => customInterpolator(t * 100)).domain([0, 100]);
    }

    // X Axis Labels (Top)
    g.append('g')
      .call(d3.axisTop(x).tickSize(0))
      .select('.domain').remove();

    g.selectAll('.tick text')
      .attr('fill', '#9ca3af')
      .attr('font-size', '10px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', '600');

    // Y Axis Labels (Left)
    g.append('g')
      .call(d3.axisLeft(y).tickSize(0))
      .select('.domain').remove();

    g.selectAll('g.tick text')
      .attr('fill', '#e5e7eb')
      .attr('font-size', '11px')
      .attr('font-family', 'Plus Jakarta Sans, sans-serif')
      .attr('font-weight', '500')
      .attr('dx', '-6px');

    // Render Heatmap Rectangles
    const cells = g.selectAll('.cell')
      .data(matrixData)
      .enter()
      .append('g')
      .attr('class', 'cell')
      .attr('transform', d => `translate(${x(d.dimension)},${y(d.sector)})`)
      .style('cursor', 'pointer')
      .on('click', (_event, d) => {
        setSelectedCell(d);
      });

    cells.append('rect')
      .attr('width', x.bandwidth())
      .attr('height', y.bandwidth())
      .attr('rx', 6)
      .attr('fill', d => colorScale(d.value))
      .attr('stroke', d => d.value >= 65 ? '#ef4444' : '#1f2937')
      .attr('stroke-width', d => d.value >= 65 ? 1.5 : 1)
      .attr('opacity', 0.9)
      .on('mouseover', function(_event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr('stroke', '#6366f1')
          .attr('stroke-width', 2.5)
          .attr('opacity', 1.0);
      })
      .on('mouseout', function(_event, d) {
        d3.select(this)
          .transition()
          .duration(150)
          .attr('stroke', d.value >= 65 ? '#ef4444' : '#1f2937')
          .attr('stroke-width', d.value >= 65 ? 1.5 : 1)
          .attr('opacity', 0.9);
      });

    // Numerical text labels inside cells
    cells.append('text')
      .attr('x', x.bandwidth() / 2)
      .attr('y', y.bandwidth() / 2 + 4)
      .attr('text-anchor', 'middle')
      .attr('fill', d => d.value >= 40 ? '#ffffff' : '#e2e8f0')
      .attr('font-size', '10px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .attr('font-weight', '700')
      .text(d => `${d.value}%`);

  }, [matrixData, filteredSectors, colorPalette]);

  return (
    <div ref={containerRef} className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Activity size={18} className="text-indigo-400" />
              <span>D3.js Systemic Risk Sector Heatmap</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              D3 SCALES & INTERPOLATORS
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Real-time cross-sector systemic fragility & liquidity contagion matrix updated at {lastTickTimestamp}
          </p>
        </div>

        {/* Right controls */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {/* Palette selector */}
          <select
            value={colorPalette}
            onChange={(e) => setColorPalette(e.target.value as any)}
            className="bg-gray-900 border border-gray-700 text-gray-200 text-xs rounded-lg px-2 py-1 focus:outline-none focus:border-indigo-500"
          >
            <option value="REGULATORY">Regulatory (Green-Amber-Red)</option>
            <option value="INFERNO">D3 Inferno</option>
            <option value="PLASMA">D3 Plasma</option>
          </select>

          <button
            onClick={toggleStreaming}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${
              isStreaming 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                : 'bg-gray-900 text-gray-400 border-gray-800'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`} />
            <span>{isStreaming ? 'Streaming' : 'Paused'}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
        <span className="text-gray-400 mr-1 text-[11px]">Filter Sectors:</span>
        {['ALL', 'Financial', 'Liquidity', 'Agentic', 'Infra', 'Deep-Space'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 py-1 rounded-lg text-xs transition-all ${
              selectedCategory === cat
                ? 'bg-indigo-600 text-white font-bold'
                : 'bg-gray-900 text-gray-400 border border-gray-800 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* D3 Heatmap SVG Viewport */}
      <div className="w-full overflow-x-auto bg-gray-900/50 p-2 rounded-xl border border-gray-850">
        <svg ref={svgRef} className="w-full min-w-[760px] h-[340px]" />
      </div>

      {/* Legend & Selected Cell Telemetry Drawer */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pt-2 border-t border-gray-850 text-xs font-mono text-gray-400">
        {/* Scale Legend */}
        <div className="flex items-center gap-2">
          <span>Scale:</span>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-emerald-700" />
            <span className="text-[10px]">Nominal (0–39%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-amber-600" />
            <span className="text-[10px]">Elevated (40–64%)</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 rounded bg-red-600" />
            <span className="text-[10px]">Critical (65%+)</span>
          </div>
        </div>

        <span className="text-[11px] text-gray-400">
          Click any matrix cell to inspect supervisory impact and watchdogs
        </span>
      </div>

      {/* Selected Cell Detail Card */}
      {selectedCell && (
        <div className="p-4 bg-gray-900 border border-indigo-500/40 rounded-xl space-y-2 animate-in fade-in duration-150">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white font-mono">{selectedCell.sector}</span>
              <span className="text-gray-400 text-xs">/</span>
              <span className="text-indigo-400 font-mono text-xs">{selectedCell.dimension}</span>
            </div>
            <button
              onClick={() => setSelectedCell(null)}
              className="text-gray-400 hover:text-white text-xs"
            >
              ✕ Close
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs font-mono">
            <div className="p-2 bg-gray-950 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Risk Intensity</span>
              <span className={`font-bold text-sm ${
                selectedCell.value >= 65 ? 'text-red-400' : selectedCell.value >= 40 ? 'text-amber-400' : 'text-emerald-400'
              }`}>
                {selectedCell.value}%
              </span>
            </div>

            <div className="p-2 bg-gray-950 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Gross Exposure</span>
              <span className="font-bold text-sm text-white">
                ${(selectedCell.exposureBln / 1000).toFixed(2)} Trillion
              </span>
            </div>

            <div className="p-2 bg-gray-950 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Regulatory Status</span>
              <StatusBadge status={selectedCell.status} size="xs" />
            </div>

            <div className="p-2 bg-gray-950 rounded border border-gray-800">
              <span className="text-gray-400 block text-[10px]">Correlated Watchdogs</span>
              <span className="font-bold text-indigo-400 text-xs">
                {selectedCell.correlatedAgents.join(', ')}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
