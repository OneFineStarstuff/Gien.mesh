import React, { useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { TrendingUp, Gauge } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  build7dDriftVelocitySeries,
  summarize7dDriftVelocity,
} from '../../utils/riskTrendAnalysis.ts';
import { resolveTrajectoryGuidelines } from '../../utils/riskTrajectoryMonitor.ts';
import { AnimatedChartTooltip } from './AnimatedChartTooltip.tsx';

export const DriftVelocity7DayChart: React.FC = () => {
  const { liveRiskIndices, trajectoryThresholds } = useGovernance();
  const prefersReducedMotion = useReducedMotion();
  const [focusMetric, setFocusMetric] = useState<'BOTH' | 'S_SYS' | 'P_DOOM'>('BOTH');

  const guidelines = useMemo(
    () => resolveTrajectoryGuidelines(trajectoryThresholds),
    [trajectoryThresholds]
  );

  const sSysGuidelinePerHour = guidelines.s_sys.maxVelocityPerHour;
  const pDoomGuidelineMicroPerHour = guidelines.p_doom.maxVelocityPerHour * 1_000_000;

  const series = useMemo(
    () => build7dDriftVelocitySeries(liveRiskIndices, trajectoryThresholds),
    [liveRiskIndices, trajectoryThresholds]
  );

  const summary = useMemo(() => summarize7dDriftVelocity(series), [series]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="7-Day Drift Velocity Historical Chart"
      data-testid="drift-velocity-7d-chart"
      className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3.5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 shrink-0">
            <Gauge size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm lg:text-base font-bold text-white tracking-tight">
                7-Day Historical Drift Velocity: S_sys &amp; p(doom)
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-bold">
                SIMULATED 7D VELOCITY
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Daily 24h rate-of-change velocity (/hr) vs. active trigger limits (S_sys &le; {sSysGuidelinePerHour.toFixed(5)}/h, p(doom) &le; {pDoomGuidelineMicroPerHour.toFixed(2)} μ/h)
            </p>
          </div>
        </div>

        {/* Series Focus Toggle */}
        <div
          className="flex items-center bg-gray-950 border border-gray-800 rounded-lg p-0.5 text-xs font-mono"
          role="group"
          aria-label="Select 7-day drift velocity series"
        >
          {(
            [
              { id: 'BOTH', label: 'Dual Velocity' },
              { id: 'S_SYS', label: 'S_sys Only' },
              { id: 'P_DOOM', label: 'p(doom) Only' },
            ] as const
          ).map(opt => (
            <button
              key={opt.id}
              type="button"
              data-testid={`velocity-7d-toggle-${opt.id}`}
              aria-pressed={focusMetric === opt.id}
              onClick={() => setFocusMetric(opt.id)}
              className={`px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap ${
                focusMetric === opt.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">LATEST S_sys VELOCITY</span>
          <span
            className={`text-sm font-bold ${
              summary.latest.sSysVelocityPerHour > summary.latest.sSysGuidelinePerHour
                ? 'text-red-400'
                : 'text-emerald-400'
            }`}
          >
            {summary.latest.sSysVelocityPerHour >= 0 ? '+' : ''}
            {summary.latest.sSysVelocityPerHour.toFixed(5)}/h
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">LATEST p(doom) VELOCITY</span>
          <span
            className={`text-sm font-bold ${
              summary.latest.pDoomVelocityMicroPerHour > summary.latest.pDoomGuidelineMicroPerHour
                ? 'text-red-400'
                : 'text-cyan-300'
            }`}
          >
            {summary.latest.pDoomVelocityMicroPerHour >= 0 ? '+' : ''}
            {summary.latest.pDoomVelocityMicroPerHour.toFixed(2)} μ/h
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">7D PEAK S_sys VELOCITY</span>
          <span className="text-sm font-bold text-amber-300">
            +{summary.maxSSysVel.toFixed(5)}/h
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">ELEVATED DAYS (7D)</span>
          <span className="text-sm font-bold text-indigo-300 flex items-center gap-1">
            <TrendingUp size={13} />
            {summary.elevatedDays} / 7 days
          </span>
        </div>
      </div>

      {/* Recharts 7D Drift Velocity Chart */}
      <div
        className="h-64 w-full bg-gray-950/80 border border-gray-800 rounded-xl p-3"
        data-testid="drift-velocity-7d-svg-container"
      >
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={series} margin={{ top: 14, right: 16, left: -2, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis
              dataKey="dayLabel"
              stroke="#6b7280"
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'monospace' }}
            />
            {(focusMetric === 'BOTH' || focusMetric === 'S_SYS') && (
              <YAxis
                yAxisId="left"
                domain={[-0.001, 0.003]}
                stroke="#f59e0b"
                tick={{ fill: '#fcd34d', fontSize: 10, fontFamily: 'monospace' }}
                tickFormatter={(v: number) => v.toFixed(4)}
                width={52}
              />
            )}
            {(focusMetric === 'BOTH' || focusMetric === 'P_DOOM') && (
              <YAxis
                yAxisId="right"
                orientation={focusMetric === 'P_DOOM' ? 'left' : 'right'}
                domain={[-4, 12]}
                stroke="#fb7185"
                tick={{ fill: '#fda4af', fontSize: 10, fontFamily: 'monospace' }}
                tickFormatter={(v: number) => `${v.toFixed(1)}μ`}
                width={48}
              />
            )}
            <Tooltip
              content={
                <AnimatedChartTooltip
                  labelFormatter={label => `Day: ${label}`}
                  valueFormatter={(value, name) => {
                    const num = Number(value);
                    if (String(name).includes('p(doom)')) {
                      return [`${num.toFixed(2)} × 10⁻⁶ / hr`, 'p(doom) Velocity'];
                    }
                    return [`${num.toFixed(5)} / hr`, 'S_sys Velocity'];
                  }}
                />
              }
            />
            <Legend
              wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '6px' }}
            />
            {(focusMetric === 'BOTH' || focusMetric === 'S_SYS') && (
              <ReferenceLine
                yAxisId="left"
                y={sSysGuidelinePerHour}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{
                  value: `S_sys Guideline (${sSysGuidelinePerHour.toFixed(5)}/h)`,
                  fill: '#f87171',
                  fontSize: 10,
                  position: 'insideTopLeft',
                }}
              />
            )}
            {(focusMetric === 'BOTH' || focusMetric === 'P_DOOM') && (
              <ReferenceLine
                yAxisId="right"
                y={pDoomGuidelineMicroPerHour}
                stroke="#fb7185"
                strokeDasharray="3 3"
                label={{
                  value: `p(doom) Guideline (${pDoomGuidelineMicroPerHour.toFixed(2)}μ/h)`,
                  fill: '#fda4af',
                  fontSize: 10,
                  position: 'insideTopRight',
                }}
              />
            )}
            {(focusMetric === 'BOTH' || focusMetric === 'S_SYS') && (
              <Bar
                yAxisId="left"
                dataKey="sSysVelocityPerHour"
                name="S_sys Drift Velocity (/hr)"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
                maxBarSize={32}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={420}
                animationEasing="ease-out"
              />
            )}
            {(focusMetric === 'BOTH' || focusMetric === 'P_DOOM') && (
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="pDoomVelocityMicroPerHour"
                name="p(doom) Drift Velocity (μ/hr)"
                stroke="#fb7185"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: '#fb7185' }}
                activeDot={{ r: 5 }}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={420}
                animationEasing="ease-out"
              />
            )}
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
};
