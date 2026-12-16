import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { createSeededRng } from '../../utils/prng.ts';
import { 
  TrendingUp, 
  Activity, 
  Filter, 
  Layers, 
  Clock, 
  SlidersHorizontal,
  Info
} from 'lucide-react';

export interface DataPoint {
  time: string; // ISO or label
  timestamp: number;
  sSys: number;
  gSri: number;
  cSri: number;
  deltaDrift: number;
  pDoom: number;
}

// Generate seeded historical 24h/7d volatility data
function generateHistoricalVolatility(hours: number): DataPoint[] {
  const points: DataPoint[] = [];
  const now = Date.now();
  const step = (hours * 3600 * 1000) / 48; // 48 points across interval

  let sSysVal = 0.220;
  let gSriVal = 0.170;
  let cSriVal = 0.200;
  let driftVal = 0.032;
  let pDoomVal = 0.00016;

  const rng = createSeededRng(0x6d3b0000 + hours);
  for (let i = 48; i >= 0; i--) {
    const ts = now - i * step;
    const date = new Date(ts);
    const timeLabel = hours <= 24 
      ? date.toISOString().slice(11, 16) + ' UTC' 
      : `${date.getMonth() + 1}/${date.getDate()} ${date.getHours()}:00`;

    // Deterministic seeded Markov walk
    sSysVal = Math.max(0.18, Math.min(0.33, sSysVal + (rng() - 0.48) * 0.008));
    gSriVal = Math.max(0.12, Math.min(0.28, gSriVal + (rng() - 0.49) * 0.006));
    cSriVal = Math.max(0.15, Math.min(0.32, cSriVal + (rng() - 0.48) * 0.007));
    driftVal = Math.max(0.015, Math.min(0.048, driftVal + (rng() - 0.47) * 0.002));
    pDoomVal = Math.max(0.00010, Math.min(0.00035, pDoomVal + (rng() - 0.5) * 0.00001));

    // Spike at hour 14 to simulate ASA-12 drift event
    if (i >= 6 && i <= 8) {
      driftVal = 0.045 + (rng() * 0.003);
      sSysVal = 0.295 + (rng() * 0.015);
    }

    points.push({
      time: timeLabel,
      timestamp: ts,
      sSys: Number(sSysVal.toFixed(3)),
      gSri: Number(gSriVal.toFixed(3)),
      cSri: Number(cSriVal.toFixed(3)),
      deltaDrift: Number(driftVal.toFixed(3)),
      pDoom: Number(pDoomVal.toFixed(6))
    });
  }

  return points;
}

export const D3RiskVolatilityChart: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [timeRange, setTimeRange] = useState<24 | 72 | 168>(24);
  const [visibleSeries, setVisibleSeries] = useState({
    sSys: true,
    gSri: true,
    cSri: true,
    deltaDrift: true
  });
  const [hoveredPoint, setHoveredPoint] = useState<DataPoint | null>(null);

  const [data, setData] = useState<DataPoint[]>(() => generateHistoricalVolatility(24));

  useEffect(() => {
    setData(generateHistoricalVolatility(timeRange));
  }, [timeRange]);

  useEffect(() => {
    if (!svgRef.current || !data || data.length === 0) return;

    const svg = d3.select(svgRef.current);
    const container = containerRef.current;
    const width = container ? container.clientWidth : 750;
    const height = 300;
    const margin = { top: 20, right: 30, bottom: 35, left: 45 };

    svg.selectAll('*').remove();

    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    // Scales
    const xScale = d3.scaleTime()
      .domain(d3.extent(data, d => new Date(d.timestamp)) as [Date, Date])
      .range([margin.left, width - margin.right]);

    const yScale = d3.scaleLinear()
      .domain([0, 0.40]) // Up to statutory ceiling
      .range([height - margin.bottom, margin.top]);

    // Warning zone shading (0.350 - 0.400)
    svg.append('rect')
      .attr('x', margin.left)
      .attr('y', yScale(0.40))
      .attr('width', width - margin.left - margin.right)
      .attr('height', yScale(0.35) - yScale(0.40))
      .attr('fill', '#ef4444')
      .attr('opacity', 0.08);

    // Statutory Threshold Reference Line (0.350)
    svg.append('line')
      .attr('x1', margin.left)
      .attr('x2', width - margin.right)
      .attr('y1', yScale(0.35))
      .attr('y2', yScale(0.35))
      .attr('stroke', '#ef4444')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '4 4');

    svg.append('text')
      .attr('x', width - margin.right - 5)
      .attr('y', yScale(0.35) - 6)
      .attr('text-anchor', 'end')
      .attr('fill', '#ef4444')
      .attr('font-size', '10px')
      .attr('font-family', 'JetBrains Mono')
      .text('Statutory Ceiling (0.350)');

    // Axes
    const xAxis = d3.axisBottom(xScale)
      .ticks(6)
      .tickFormat(d => d3.timeFormat(timeRange <= 24 ? '%H:%M' : '%m/%d %H:%M')(d as Date))
      .tickSize(-height + margin.top + margin.bottom);

    const yAxis = d3.axisLeft(yScale)
      .ticks(5)
      .tickFormat(d => d.toString())
      .tickSize(-width + margin.left + margin.right);

    // Grid styling
    const gX = svg.append('g')
      .attr('transform', `translate(0,${height - margin.bottom})`)
      .call(xAxis)
      .attr('color', '#334155')
      .attr('stroke-opacity', 0.2);
    gX.selectAll('text').attr('fill', '#94a3b8').attr('font-family', 'JetBrains Mono').attr('font-size', '10px');

    const gY = svg.append('g')
      .attr('transform', `translate(${margin.left},0)`)
      .call(yAxis)
      .attr('color', '#334155')
      .attr('stroke-opacity', 0.2);
    gY.selectAll('text').attr('fill', '#94a3b8').attr('font-family', 'JetBrains Mono').attr('font-size', '10px');

    // Line Generators
    const lineSSys = d3.line<DataPoint>()
      .x(d => xScale(new Date(d.timestamp)))
      .y(d => yScale(d.sSys))
      .curve(d3.curveMonotoneX);

    const lineGSri = d3.line<DataPoint>()
      .x(d => xScale(new Date(d.timestamp)))
      .y(d => yScale(d.gSri))
      .curve(d3.curveMonotoneX);

    const lineCSri = d3.line<DataPoint>()
      .x(d => xScale(new Date(d.timestamp)))
      .y(d => yScale(d.cSri))
      .curve(d3.curveMonotoneX);

    const lineDeltaDrift = d3.line<DataPoint>()
      .x(d => xScale(new Date(d.timestamp)))
      .y(d => yScale(d.deltaDrift * 5)) // Scaled 5x for visual comparative volatility
      .curve(d3.curveMonotoneX);

    // Render Lines
    if (visibleSeries.sSys) {
      svg.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#6366f1') // indigo
        .attr('stroke-width', 2.5)
        .attr('d', lineSSys);
    }

    if (visibleSeries.gSri) {
      svg.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#06b6d4') // cyan
        .attr('stroke-width', 2)
        .attr('d', lineGSri);
    }

    if (visibleSeries.cSri) {
      svg.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#8b5cf6') // purple
        .attr('stroke-width', 2)
        .attr('d', lineCSri);
    }

    if (visibleSeries.deltaDrift) {
      svg.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#f59e0b') // amber
        .attr('stroke-width', 1.8)
        .attr('stroke-dasharray', '3 2')
        .attr('d', lineDeltaDrift);
    }

    // Hover crosshair overlay
    const overlay = svg.append('rect')
      .attr('x', margin.left)
      .attr('y', margin.top)
      .attr('width', width - margin.left - margin.right)
      .attr('height', height - margin.top - margin.bottom)
      .attr('fill', 'transparent')
      .attr('cursor', 'crosshair');

    const focusLine = svg.append('line')
      .attr('stroke', '#e2e8f0')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3 3')
      .attr('y1', margin.top)
      .attr('y2', height - margin.bottom)
      .style('opacity', 0);

    const bisect = d3.bisector<DataPoint, Date>(d => new Date(d.timestamp)).center;

    overlay.on('mousemove', function(event) {
      const [xm] = d3.pointer(event);
      const x0 = xScale.invert(xm);
      const idx = bisect(data, x0);
      const d = data[idx];

      if (d) {
        setHoveredPoint(d);
        focusLine
          .style('opacity', 1)
          .attr('x1', xScale(new Date(d.timestamp)))
          .attr('x2', xScale(new Date(d.timestamp)));
      }
    });

    overlay.on('mouseleave', () => {
      setHoveredPoint(null);
      focusLine.style('opacity', 0);
    });

  }, [data, visibleSeries, timeRange]);

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans shadow-xl" ref={containerRef}>
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-indigo-400" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Historical Volatility & Systemic Trajectory (D3.js)
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              MARKOV DYNAMICS
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Cross-time correlation tracing S_sys, G-SRI, C-SRI, and scaled Δ_drift against Basel III statutory limits.
          </p>
        </div>

        {/* Time Window Tabs */}
        <div className="flex items-center gap-1.5 bg-gray-900 p-1 rounded-lg border border-gray-800 font-mono text-xs">
          {[
            { hours: 24 as const, label: '24h Window' },
            { hours: 72 as const, label: '3-Day Roll' },
            { hours: 168 as const, label: '7-Day Trend' }
          ].map(w => (
            <button
              key={w.hours}
              onClick={() => setTimeRange(w.hours)}
              className={`px-2.5 py-1 rounded transition-colors ${
                timeRange === w.hours 
                  ? 'bg-indigo-600 text-white font-bold' 
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {w.label}
            </button>
          ))}
        </div>
      </div>

      {/* Series Toggles */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setVisibleSeries({ ...visibleSeries, sSys: !visibleSeries.sSys })}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              visibleSeries.sSys ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50' : 'bg-gray-900 text-gray-500 border-gray-800'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-indigo-500" />
            <span>S_sys (Composite)</span>
          </button>

          <button
            onClick={() => setVisibleSeries({ ...visibleSeries, gSri: !visibleSeries.gSri })}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              visibleSeries.gSri ? 'bg-cyan-600/20 text-cyan-300 border-cyan-500/50' : 'bg-gray-900 text-gray-500 border-gray-800'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span>G-SRI (Global)</span>
          </button>

          <button
            onClick={() => setVisibleSeries({ ...visibleSeries, cSri: !visibleSeries.cSri })}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              visibleSeries.cSri ? 'bg-purple-600/20 text-purple-300 border-purple-500/50' : 'bg-gray-900 text-gray-500 border-gray-800'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-purple-500" />
            <span>C-SRI (Contagion)</span>
          </button>

          <button
            onClick={() => setVisibleSeries({ ...visibleSeries, deltaDrift: !visibleSeries.deltaDrift })}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all ${
              visibleSeries.deltaDrift ? 'bg-amber-600/20 text-amber-300 border-amber-500/50' : 'bg-gray-900 text-gray-500 border-gray-800'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-amber-400" />
            <span>Δ_drift (Scaled 5x)</span>
          </button>
        </div>

        {/* Hover Readout */}
        {hoveredPoint ? (
          <div className="flex items-center gap-3 text-[11px] text-gray-300 bg-gray-900 px-3 py-1 rounded-lg border border-gray-800">
            <span className="text-gray-400">{hoveredPoint.time}:</span>
            <span className="text-indigo-400 font-bold">S_sys: {hoveredPoint.sSys}</span>
            <span className="text-cyan-400">G-SRI: {hoveredPoint.gSri}</span>
            <span className="text-purple-400">C-SRI: {hoveredPoint.cSri}</span>
            <span className="text-amber-400">Δ_drift: {hoveredPoint.deltaDrift}</span>
          </div>
        ) : (
          <span className="text-[11px] text-gray-500 hidden sm:inline">
            Hover over chart to inspect precise timestamps & crosshair metrics
          </span>
        )}
      </div>

      {/* D3 SVG Line Chart */}
      <div className="w-full bg-black/40 rounded-xl border border-gray-800/80 p-2 overflow-hidden">
        <svg ref={svgRef} className="w-full overflow-visible" />
      </div>

      <div className="flex justify-between items-center text-[10px] font-mono text-gray-500 pt-1">
        <span>Deterministic Seed: Mulberry32 PRNG (Protocol SGR-028 Certified)</span>
        <span className="text-indigo-400">Continuous D3 Scale Interpolation</span>
      </div>
    </div>
  );
};
