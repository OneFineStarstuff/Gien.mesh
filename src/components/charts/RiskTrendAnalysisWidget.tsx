import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { Activity, Bookmark, Download, Eye, EyeOff } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  build24hRiskTrendWithEvents,
  downloadHistoricalRiskTrendCsv,
  GovernanceEventMarker24h,
} from '../../utils/riskTrendAnalysis.ts';
import { RiskIndexLabel } from '../common/GlobalRiskIndexTooltip.tsx';
import { AnimatedChartTooltip } from './AnimatedChartTooltip.tsx';

export const RiskTrendAnalysisWidget: React.FC = () => {
  const { liveRiskIndices, triggerExportToast } = useGovernance();
  const prefersReducedMotion = useReducedMotion();
  const [showEventMarkers, setShowEventMarkers] = useState(true);
  const [selectedMarkerId, setSelectedMarkerId] = useState<string>('MKR-05');
  const [csvExported, setCsvExported] = useState(false);

  const { points, markers } = useMemo(
    () => build24hRiskTrendWithEvents(liveRiskIndices),
    [liveRiskIndices]
  );

  const { sSysDomain, pDoomDomain } = useMemo(() => {
    const sVals = points.map(p => p.sSys);
    const pVals = points.map(p => p.pDoom);
    const minS = Math.min(...sVals);
    const maxS = Math.max(...sVals);
    const minP = Math.min(...pVals);
    const maxP = Math.max(...pVals);
    const pSpan = Math.max(maxP - minP, maxP * 0.15, 0.00002);
    return {
      sSysDomain: [
        Number(Math.max(0.1, minS - 0.03).toFixed(3)),
        Number(Math.max(0.38, maxS + 0.03).toFixed(3)),
      ] as [number, number],
      pDoomDomain: [
        Number(Math.max(0, minP - pSpan * 0.35).toFixed(6)),
        Number((maxP + pSpan * 0.35).toFixed(6)),
      ] as [number, number],
    };
  }, [points]);

  const selectedMarker: GovernanceEventMarker24h =
    markers.find(m => m.id === selectedMarkerId) || markers[markers.length - 1];

  const latestPoint = points[points.length - 1];

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Risk Trend Analysis 24-Hour Progression"
      data-testid="risk-trend-analysis-widget"
      className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3.5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shrink-0">
            <Activity size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm lg:text-base font-bold text-white tracking-tight">
                Risk Trend Analysis (24h Progression):{' '}
                <RiskIndexLabel indexKey="S_sys" className="text-indigo-300 font-mono">
                  S_sys
                </RiskIndexLabel>{' '}
                &amp;{' '}
                <RiskIndexLabel indexKey="p(doom)" className="text-cyan-300 font-mono">
                  p(doom)
                </RiskIndexLabel>
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                SIMULATED 24H SERIES
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              24-hour historical trajectory with overlayed governance interventions, policy gates, and zk-proof checkpoints
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="risk-trend-export-csv-btn"
            onClick={() => {
              const filename = downloadHistoricalRiskTrendCsv(points);
              triggerExportToast('Historical Risk Trend Analysis (24h)', 'CSV', filename);
              setCsvExported(true);
              setTimeout(() => setCsvExported(false), 2500);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 bg-cyan-600/20 text-cyan-200 border-cyan-500/50 hover:bg-cyan-600/35"
          >
            <Download size={13} />
            <span>{csvExported ? 'CSV Exported' : 'Export Trend CSV'}</span>
          </button>

          <button
            type="button"
            data-testid="toggle-governance-markers-btn"
            aria-pressed={showEventMarkers}
            onClick={() => setShowEventMarkers(prev => !prev)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-semibold transition-colors whitespace-nowrap shrink-0 ${
              showEventMarkers
                ? 'bg-indigo-600/20 text-indigo-200 border-indigo-500/50 hover:bg-indigo-600/30'
                : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
            }`}
          >
            {showEventMarkers ? <Eye size={13} /> : <EyeOff size={13} />}
            <span>
              {showEventMarkers
                ? `Event Markers: ON (${markers.length})`
                : 'Event Markers: OFF'}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Quick Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">CURRENT S_sys</span>
          <span className="text-base font-bold text-indigo-300">
            {latestPoint.sSys.toFixed(3)}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">CURRENT p(doom)</span>
          <span className="text-base font-bold text-cyan-300">
            {latestPoint.pDoom.toFixed(6)}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">24H EVENT MARKERS</span>
          <span className="text-base font-bold text-amber-300">
            {markers.length} Anchored
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">STATUTORY CEILING</span>
          <span className="text-base font-bold text-emerald-400">
            S_sys &le; 0.350
          </span>
        </div>
      </div>

      {/* Recharts 24h Chart with Governance Event Marker ReferenceLines */}
      <div
        className="h-72 w-full bg-gray-950/80 border border-gray-800 rounded-xl p-3"
        data-testid="risk-trend-24h-chart-container"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={points} margin={{ top: 18, right: 18, left: -4, bottom: 4 }}>
            <defs>
              <linearGradient id="sSys24hFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#818cf8" stopOpacity={0.32} />
                <stop offset="95%" stopColor="#818cf8" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis
              dataKey="hourLabel"
              allowDuplicatedCategory={false}
              stroke="#6b7280"
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'monospace' }}
              interval={2}
            />
            <YAxis
              yAxisId="left"
              domain={sSysDomain}
              stroke="#818cf8"
              tick={{ fill: '#a5b4fc', fontSize: 10, fontFamily: 'monospace' }}
              tickFormatter={(v: number) => v.toFixed(2)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={pDoomDomain}
              stroke="#22d3ee"
              tick={{ fill: '#67e8f9', fontSize: 10, fontFamily: 'monospace' }}
              tickFormatter={(v: number) => v.toFixed(5)}
              width={66}
            />
            <Tooltip
              content={
                <AnimatedChartTooltip
                  labelFormatter={label => `Window Hour: ${label} UTC`}
                  valueFormatter={(value, name) => {
                    const num = Number(value);
                    if (String(name).includes('p(doom)')) {
                      return [num.toFixed(6), 'p(doom)'];
                    }
                    return [num.toFixed(4), 'S_sys'];
                  }}
                />
              }
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '6px' }}
            />
            <ReferenceLine
              yAxisId="left"
              y={0.35}
              stroke="#ef4444"
              strokeDasharray="4 4"
              label={{
                value: 'S_sys Ceiling (0.350)',
                fill: '#f87171',
                fontSize: 10,
                position: 'insideTopRight',
              }}
            />

            {showEventMarkers &&
              markers.map(marker => (
                <ReferenceLine
                  key={marker.id}
                  yAxisId="left"
                  x={marker.hourLabel}
                  stroke={marker.color}
                  strokeWidth={marker.id === selectedMarker.id ? 2.5 : 1.5}
                  strokeDasharray="3 3"
                  label={{
                    value: marker.shortLabel,
                    position: 'top',
                    fill: marker.color,
                    fontSize: 9,
                  }}
                />
              ))}

            <Area
              yAxisId="left"
              type="monotone"
              dataKey="sSys"
              name="S_sys (24h Composite)"
              stroke="#818cf8"
              strokeWidth={2.2}
              fill="url(#sSys24hFill)"
              fillOpacity={1}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={420}
              animationEasing="ease-out"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="pDoom"
              name="p(doom) Tail Hazard"
              stroke="#22d3ee"
              strokeWidth={2}
              dot={{ r: 2, fill: '#22d3ee' }}
              activeDot={{ r: 4.5 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={420}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Historical Governance Event Marker Selector & Inspector */}
      {showEventMarkers && (
        <div className="space-y-3">
          <div
            className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]"
            role="group"
            aria-label="Historical Governance Event Markers"
          >
            <span className="text-gray-400 flex items-center gap-1 mr-1">
              <Bookmark size={12} className="text-indigo-400" />
              Event Markers:
            </span>
            {markers.map(m => {
              const active = m.id === selectedMarker.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  data-testid={`event-marker-btn-${m.id}`}
                  aria-pressed={active}
                  onClick={() => setSelectedMarkerId(m.id)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600/25 text-white border-indigo-400 font-bold'
                      : 'bg-gray-950 text-gray-300 border-gray-800 hover:border-gray-600'
                  }`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: m.color }}
                  />
                  <span>
                    {m.hourLabel} · {m.shortLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            data-testid="selected-governance-marker-detail"
            className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 flex flex-col md:flex-row md:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                <span
                  className="px-2 py-0.5 rounded font-bold border"
                  style={{
                    color: selectedMarker.color,
                    borderColor: `${selectedMarker.color}66`,
                    backgroundColor: `${selectedMarker.color}18`,
                  }}
                >
                  {selectedMarker.category.replace(/_/g, ' ')}
                </span>
                <span className="text-gray-400">{selectedMarker.timestampUtc}</span>
                <span className="text-cyan-300">{selectedMarker.actor}</span>
              </div>
              <h4 className="text-xs sm:text-sm font-bold text-white">
                {selectedMarker.title}
              </h4>
              <p className="text-xs text-gray-300 leading-relaxed">
                {selectedMarker.summary}
              </p>
            </div>
            <div className="shrink-0 font-mono text-[11px] px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-indigo-300 tabular-nums">
              {selectedMarker.metricSnapshot}
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
};
