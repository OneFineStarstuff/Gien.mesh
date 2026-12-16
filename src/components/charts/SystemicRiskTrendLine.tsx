import React, { useState, useEffect, useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  DASHBOARD_TOGGLEABLE_METRICS,
  DashboardMetricKey,
  generateTelemetryHistorySeries,
  TelemetryHistoryPoint,
} from '../../utils/telemetrySimulationEngine.ts';
import { RiskIndexLabel } from '../common/GlobalRiskIndexTooltip.tsx';
import { AnimatedChartTooltip } from './AnimatedChartTooltip.tsx';
import { Activity, ShieldAlert } from 'lucide-react';

export const SystemicRiskTrendLine: React.FC = () => {
  const { liveRiskIndices, state, lastTickTimestamp } = useGovernance();
  const prefersReducedMotion = useReducedMotion();

  const [enabledMetrics, setEnabledMetrics] = useState<DashboardMetricKey[]>([
    's_sys',
    'g_sri',
    'p_doom',
  ]);

  const [history, setHistory] = useState<TelemetryHistoryPoint[]>(() =>
    generateTelemetryHistorySeries(liveRiskIndices, 16, 'GIEN-DASHBOARD-HISTORY')
  );

  const currentMap = useMemo(() => {
    const getVal = (id: string, fallback: number) =>
      liveRiskIndices.find(i => i.id === id)?.value ?? fallback;
    return {
      s_sys: Number(getVal('s_sys', 0.242).toFixed(4)),
      g_sri: Number(getVal('g_sri', 0.185).toFixed(4)),
      c_sri: Number(getVal('c_sri', 0.219).toFixed(4)),
      a_sri: Number(getVal('a_sri', 0.342).toFixed(4)),
      p_sri: Number(getVal('p_sri', 0.089).toFixed(4)),
      delta_drift: Number(getVal('delta_drift', 0.041).toFixed(4)),
      p_doom: Number(getVal('p_doom', 0.00072).toFixed(6)),
    };
  }, [liveRiskIndices]);

  useEffect(() => {
    if (!lastTickTimestamp) return;
    setHistory(prev => {
      const last = prev[prev.length - 1];
      if (
        last &&
        last.s_sys === currentMap.s_sys &&
        last.g_sri === currentMap.g_sri &&
        last.c_sri === currentMap.c_sri &&
        last.a_sri === currentMap.a_sri &&
        last.delta_drift === currentMap.delta_drift &&
        last.p_doom === currentMap.p_doom &&
        prev.length >= 12
      ) {
        return prev;
      }
      const nextTime = lastTickTimestamp.slice(11, 19);
      return [
        ...prev.slice(-23),
        {
          time: nextTime,
          ...currentMap,
          threshold: 0.35,
        },
      ];
    });
  }, [currentMap, lastTickTimestamp]);

  const toggleMetric = (key: DashboardMetricKey) => {
    setEnabledMetrics(prev => {
      if (prev.includes(key)) {
        if (prev.length === 1) return prev; // Keep at least one active series visible
        return prev.filter(k => k !== key);
      }
      return [...prev, key];
    });
  };

  const activeDescriptors = DASHBOARD_TOGGLEABLE_METRICS.filter(m =>
    enabledMetrics.includes(m.key)
  );
  const showLeftAxis = activeDescriptors.some(m => m.axis === 'left');
  const showRightAxis = activeDescriptors.some(m => m.axis === 'right');

  const isThresholdBreached = currentMap.s_sys >= 0.35 || currentMap.p_doom >= 0.001;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      data-testid="dashboard-recharts-telemetry-card"
      className="bg-gray-900 border border-gray-800 rounded-xl p-5 flex flex-col justify-between h-full space-y-4"
    >
      <div className="flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Activity size={16} className="text-indigo-400" />
              <h3 className="text-sm font-bold text-white tracking-tight">
                Historical &amp; Live Systemic Risk Telemetry (Recharts)
              </h3>
              {isThresholdBreached && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/20 text-red-300 border border-red-500/40 text-[10px] font-mono font-bold">
                  <ShieldAlert size={11} /> STATUTORY CEILING BREACH
                </span>
              )}
            </div>
            <p className="text-[11px] font-mono text-gray-400 mt-0.5">
              Telemetry simulation engine history ({state.evaluationWindow}) • Toggle risk metrics below
            </p>
          </div>
        </div>

        {/* Interactive Risk Metric Toggle Bar */}
        <div
          className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono"
          role="group"
          aria-label="Toggle Systemic Risk Metrics"
        >
          {DASHBOARD_TOGGLEABLE_METRICS.map(metric => {
            const active = enabledMetrics.includes(metric.key);
            const liveVal = currentMap[metric.key];
            return (
              <button
                key={metric.key}
                type="button"
                data-testid={`metric-toggle-${metric.symbol}`}
                aria-pressed={active}
                onClick={() => toggleMetric(metric.key)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border transition-all tabular-nums ${
                  active
                    ? 'bg-gray-950 text-white border-indigo-500/60 shadow-sm'
                    : 'bg-gray-950/40 text-gray-500 border-gray-800 hover:text-gray-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? metric.color : '#4b5563' }}
                />
                <span className="font-bold">
                  <RiskIndexLabel indexKey={metric.symbol} showIcon={false}>
                    {metric.symbol}
                  </RiskIndexLabel>
                </span>
                <span className="text-[10px] opacity-80">
                  {liveVal.toFixed(metric.key === 'p_doom' ? 5 : 3)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="w-full h-64 min-h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={history} margin={{ top: 10, right: 16, left: 4, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis
              dataKey="time"
              stroke="#9ca3af"
              tick={{ fontSize: 10, fill: '#9ca3af' }}
              minTickGap={18}
            />
            {showLeftAxis && (
              <YAxis
                yAxisId="left"
                domain={[0, 0.5]}
                stroke="#818cf8"
                tick={{ fontSize: 10, fill: '#a5b4fc' }}
                tickFormatter={(v: number) => v.toFixed(2)}
                width={42}
              />
            )}
            {showRightAxis && (
              <YAxis
                yAxisId="right"
                orientation="right"
                domain={[0, 0.0014]}
                stroke="#22d3ee"
                tick={{ fontSize: 10, fill: '#67e8f9' }}
                tickFormatter={(v: number) => v.toFixed(4)}
                width={56}
              />
            )}
            <Tooltip
              content={
                <AnimatedChartTooltip
                  labelFormatter={label => `Sample Tick: ${label} UTC`}
                  valueFormatter={(value, name) => {
                    const key = String(name ?? '');
                    const num = Number(value);
                    if (key === 'p(doom)') return [num.toFixed(6), `${key} (Right Axis)`];
                    return [num.toFixed(4), key];
                  }}
                />
              }
            />
            {showLeftAxis && (
              <ReferenceLine
                yAxisId="left"
                y={0.35}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{
                  value: 'S_sys Ceiling (0.350)',
                  position: 'insideTopRight',
                  fill: '#f87171',
                  fontSize: 10,
                }}
              />
            )}
            {activeDescriptors.map(metric => (
              <Line
                key={metric.key}
                yAxisId={metric.axis}
                type="monotone"
                dataKey={metric.key}
                name={metric.symbol}
                stroke={metric.color}
                strokeWidth={metric.key === 's_sys' ? 2.5 : 2}
                strokeDasharray={metric.key === 'p_doom' ? '5 3' : undefined}
                dot={{ r: 2, fill: metric.color }}
                activeDot={{ r: 4.5 }}
                isAnimationActive={!prefersReducedMotion}
                animationDuration={380}
                animationEasing="ease-out"
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
};
