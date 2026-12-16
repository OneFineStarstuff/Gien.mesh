import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Activity, Pause, Play, PlusCircle, RotateCcw } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  appendRealtimeSample,
  computeRealtimeYDomain,
  getPlottedSeriesValue,
  REALTIME_D3_SERIES_META,
  RealtimeD3SeriesKey,
  RealtimeTelemetrySample,
  seedInitialRealtimeBuffer,
  STATUTORY_CEILING_S_SYS,
} from '../../utils/realtimeD3TelemetryBuffer.ts';

export const RealTimeD3TelemetryChart: React.FC = () => {
  const { liveRiskIndices, lastTickTimestamp, isStreaming, state } = useGovernance();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [listening, setListening] = useState(true);
  const [chartWidth, setChartWidth] = useState(820);
  const [activeSeries, setActiveSeries] = useState<RealtimeD3SeriesKey[]>([
    'sSys',
    'gSri',
    'cSri',
    'deltaDriftScaled',
    'pDoomScaled',
  ]);
  const [samples, setSamples] = useState<RealtimeTelemetrySample[]>(() =>
    seedInitialRealtimeBuffer(liveRiskIndices)
  );
  const [hoveredSample, setHoveredSample] = useState<RealtimeTelemetrySample | null>(null);

  // Subscribe to incoming live telemetry updates from GovernanceContext
  const lastProcessedTickRef = useRef<string>(lastTickTimestamp);
  useEffect(() => {
    if (!listening) return;
    if (lastProcessedTickRef.current === lastTickTimestamp) return;
    lastProcessedTickRef.current = lastTickTimestamp;

    setSamples(prev => appendRealtimeSample(prev, liveRiskIndices, 36));
  }, [lastTickTimestamp, liveRiskIndices, listening]);

  // Responsive ResizeObserver for 1440px & smaller viewports
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      if (el.clientWidth > 120) {
        setChartWidth(el.clientWidth);
      }
    };
    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(() => updateWidth());
      observer.observe(el);
      return () => observer.disconnect();
    }
    return undefined;
  }, []);

  const latestSample = samples[samples.length - 1];
  const displaySample = hoveredSample ?? latestSample;

  const yDomain = useMemo(
    () => computeRealtimeYDomain(samples, activeSeries),
    [samples, activeSeries]
  );

  const toggleSeries = (key: RealtimeD3SeriesKey) => {
    setActiveSeries(prev => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter(item => item !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const handleSampleNow = () => {
    setSamples(prev => appendRealtimeSample(prev, liveRiskIndices, 36));
  };

  const handleResetBuffer = () => {
    setSamples(seedInitialRealtimeBuffer(liveRiskIndices));
    setHoveredSample(null);
  };

  // Render D3 SVG real-time multi-line telemetry stream
  useEffect(() => {
    if (!svgRef.current || samples.length === 0) return;

    const svg = d3.select(svgRef.current);
    const width = chartWidth;
    const height = 280;
    const margin = { top: 20, right: 24, bottom: 32, left: 48 };
    const innerWidth = Math.max(200, width - margin.left - margin.right);
    const innerHeight = height - margin.top - margin.bottom;

    svg.selectAll('*').remove();
    svg
      .attr('viewBox', `0 0 ${width} ${height}`)
      .attr('width', '100%')
      .attr('height', height);

    const defs = svg.append('defs');
    const areaGradient = defs
      .append('linearGradient')
      .attr('id', 'rt-d3-ssys-area')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    areaGradient.append('stop').attr('offset', '0%').attr('stop-color', '#818cf8').attr('stop-opacity', 0.25);
    areaGradient.append('stop').attr('offset', '100%').attr('stop-color', '#818cf8').attr('stop-opacity', 0.01);

    const xScale = d3
      .scaleTime()
      .domain(d3.extent(samples, d => new Date(d.timestampMs)) as [Date, Date])
      .range([margin.left, width - margin.right]);

    const yScale = d3
      .scaleLinear()
      .domain(yDomain)
      .range([height - margin.bottom, margin.top]);

    // Horizontal grid lines
    const yTicks = yScale.ticks(5);
    svg
      .append('g')
      .selectAll('line')
      .data(yTicks)
      .enter()
      .append('line')
      .attr('x1', margin.left)
      .attr('x2', width - margin.right)
      .attr('y1', d => yScale(d))
      .attr('y2', d => yScale(d))
      .attr('stroke', '#1e293b')
      .attr('stroke-dasharray', '2 3');

    // Statutory Firebreak Ceiling (0.350)
    svg
      .append('line')
      .attr('x1', margin.left)
      .attr('x2', width - margin.right)
      .attr('y1', yScale(STATUTORY_CEILING_S_SYS))
      .attr('y2', yScale(STATUTORY_CEILING_S_SYS))
      .attr('stroke', '#ef4444')
      .attr('stroke-width', 1.25)
      .attr('stroke-dasharray', '5 4');

    svg
      .append('text')
      .attr('x', width - margin.right - 4)
      .attr('y', Math.max(margin.top + 10, yScale(STATUTORY_CEILING_S_SYS) - 5))
      .attr('text-anchor', 'end')
      .attr('fill', '#f87171')
      .attr('font-size', '10px')
      .attr('font-family', 'JetBrains Mono, monospace')
      .text('Statutory Ceiling (0.350)');

    // X & Y Axes
    const xAxis = d3
      .axisBottom<Date>(xScale)
      .ticks(Math.min(6, samples.length))
      .tickFormat(d3.utcFormat('%H:%M:%S'));
    const yAxis = d3.axisLeft<number>(yScale).ticks(5).tickFormat(d3.format('.2f'));

    svg
      .append('g')
      .attr('transform', `translate(0, ${height - margin.bottom})`)
      .call(xAxis)
      .call(g => g.select('.domain').attr('stroke', '#334155'))
      .call(g => g.selectAll('.tick line').attr('stroke', '#334155'))
      .call(g =>
        g
          .selectAll('.tick text')
          .attr('fill', '#94a3b8')
          .attr('font-size', '10px')
          .attr('font-family', 'JetBrains Mono, monospace')
      );

    svg
      .append('g')
      .attr('transform', `translate(${margin.left}, 0)`)
      .call(yAxis)
      .call(g => g.select('.domain').attr('stroke', '#334155'))
      .call(g => g.selectAll('.tick line').attr('stroke', '#334155'))
      .call(g =>
        g
          .selectAll('.tick text')
          .attr('fill', '#94a3b8')
          .attr('font-size', '10px')
          .attr('font-family', 'JetBrains Mono, monospace')
      );

    // Optional S_sys area fill
    if (activeSeries.includes('sSys')) {
      const areaGen = d3
        .area<RealtimeTelemetrySample>()
        .x(d => xScale(new Date(d.timestampMs)))
        .y0(height - margin.bottom)
        .y1(d => yScale(getPlottedSeriesValue(d, 'sSys')))
        .curve(d3.curveMonotoneX);

      svg
        .append('path')
        .datum(samples)
        .attr('fill', 'url(#rt-d3-ssys-area)')
        .attr('d', areaGen);
    }

    // Series line paths + latest value markers
    REALTIME_D3_SERIES_META.forEach(meta => {
      if (!activeSeries.includes(meta.key)) return;

      const lineGen = d3
        .line<RealtimeTelemetrySample>()
        .x(d => xScale(new Date(d.timestampMs)))
        .y(d => yScale(getPlottedSeriesValue(d, meta.key)))
        .curve(d3.curveMonotoneX);

      svg
        .append('path')
        .datum(samples)
        .attr('fill', 'none')
        .attr('stroke', meta.color)
        .attr('stroke-width', meta.key === 'sSys' ? 2.4 : 1.75)
        .attr('stroke-linejoin', 'round')
        .attr('stroke-linecap', 'round')
        .attr('d', lineGen);

      const last = samples[samples.length - 1];
      svg
        .append('circle')
        .attr('cx', xScale(new Date(last.timestampMs)))
        .attr('cy', yScale(getPlottedSeriesValue(last, meta.key)))
        .attr('r', meta.key === 'sSys' ? 4 : 3)
        .attr('fill', meta.color)
        .attr('stroke', '#0f172a')
        .attr('stroke-width', 1.5);
    });

    // Hover crosshair group
    const crosshairLine = svg
      .append('line')
      .attr('y1', margin.top)
      .attr('y2', height - margin.bottom)
      .attr('stroke', '#64748b')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '3 3')
      .style('opacity', 0);

    const bisectDate = d3.bisector<RealtimeTelemetrySample, Date>(d => new Date(d.timestampMs)).left;

    svg
      .append('rect')
      .attr('x', margin.left)
      .attr('y', margin.top)
      .attr('width', innerWidth)
      .attr('height', innerHeight)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mousemove', event => {
        const [mouseX] = d3.pointer(event);
        const hoveredDate = xScale.invert(mouseX);
        const idx = bisectDate(samples, hoveredDate, 1);
        const d0 = samples[idx - 1];
        const d1 = samples[idx];
        const nearest =
          !d0
            ? d1
            : !d1
              ? d0
              : hoveredDate.getTime() - d0.timestampMs > d1.timestampMs - hoveredDate.getTime()
                ? d1
                : d0;

        if (nearest) {
          setHoveredSample(nearest);
          crosshairLine
            .attr('x1', xScale(new Date(nearest.timestampMs)))
            .attr('x2', xScale(new Date(nearest.timestampMs)))
            .style('opacity', 1);
        }
      })
      .on('mouseleave', () => {
        setHoveredSample(null);
        crosshairLine.style('opacity', 0);
      });
  }, [samples, activeSeries, chartWidth, yDomain]);

  return (
    <section
      data-testid="realtime-d3-telemetry-chart"
      aria-label="Real-Time D3 Risk Telemetry Stream"
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4"
    >
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3.5">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Activity size={18} className="text-indigo-400 shrink-0" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Real-Time D3 Systemic Risk Telemetry Stream
            </h3>
            <span className="text-xs font-mono text-gray-400">
              {listening && isStreaming ? 'Live feed' : 'Paused'} · {samples.length} samples ·{' '}
              {state.phase.startsWith('Phase') ? state.phase : `Phase ${state.phase}`}
            </span>
          </div>
          <p className="text-xs text-gray-400">
            Direct D3 v7 time-series visualization appending live incoming ticks across core GIEN indices (simulated deterministic telemetry).
          </p>
        </div>

        {/* Stream Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="realtime-d3-toggle-listen"
            onClick={() => setListening(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors whitespace-nowrap shrink-0 ${
              listening
                ? 'bg-emerald-950/50 text-emerald-300 border-emerald-500/40 hover:bg-emerald-900/50'
                : 'bg-gray-950 text-gray-300 border-gray-700 hover:text-white'
            }`}
          >
            {listening ? <Pause size={13} /> : <Play size={13} />}
            <span>{listening ? 'Pause Stream' : 'Resume Stream'}</span>
          </button>

          <button
            type="button"
            data-testid="realtime-d3-sample-tick"
            onClick={handleSampleNow}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <PlusCircle size={13} />
            <span>Capture Sample</span>
          </button>

          <button
            type="button"
            data-testid="realtime-d3-reset-buffer"
            onClick={handleResetBuffer}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-mono transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw size={13} />
            <span>Reset Window</span>
          </button>
        </div>
      </div>

      {/* Interactive Series Filter Strip & Live Sample Readout */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Toggle Telemetry Series">
          {REALTIME_D3_SERIES_META.map(meta => {
            const selected = activeSeries.includes(meta.key);
            return (
              <button
                key={meta.key}
                type="button"
                aria-pressed={selected}
                data-testid={`realtime-d3-series-${meta.key}`}
                onClick={() => toggleSeries(meta.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-colors whitespace-nowrap shrink-0 ${
                  selected
                    ? 'bg-gray-800 text-white border-gray-600 font-semibold'
                    : 'bg-gray-950 text-gray-500 border-gray-800 hover:text-gray-300'
                }`}
                title={`${meta.rawLabel} (${meta.scaleNote})`}
              >
                <span
                  aria-hidden="true"
                  className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: selected ? meta.color : '#475569' }}
                />
                <span>{meta.label}</span>
              </button>
            );
          })}
        </div>

        {displaySample && (
          <div
            data-testid="realtime-d3-readout"
            className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-gray-300"
          >
            <span className="text-gray-400">
              {hoveredSample ? 'Inspected' : 'Latest'}: <strong className="text-white">{displaySample.timeLabel}</strong>
            </span>
            <span>
              S_sys: <strong className="text-indigo-300">{displaySample.sSys.toFixed(3)}</strong>
            </span>
            <span>
              G-SRI: <strong className="text-emerald-300">{displaySample.gSri.toFixed(3)}</strong>
            </span>
            <span>
              Δ_drift: <strong className="text-orange-300">{displaySample.deltaDrift.toFixed(3)}</strong>
            </span>
            <span>
              p(doom): <strong className="text-cyan-300">{displaySample.pDoom.toFixed(6)}</strong>
            </span>
          </div>
        )}
      </div>

      {/* D3 SVG Canvas */}
      <div ref={containerRef} className="w-full overflow-hidden rounded-lg bg-gray-950/90 border border-gray-800 p-2">
        <svg
          ref={svgRef}
          data-testid="realtime-d3-svg"
          className="w-full block select-none"
          role="img"
          aria-label="Real-Time D3 Systemic Risk Line Chart"
        />
      </div>
    </section>
  );
};
