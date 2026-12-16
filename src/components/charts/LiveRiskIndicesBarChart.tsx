import React from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { RiskIndexLabel } from '../common/GlobalRiskIndexTooltip.tsx';

interface ChartDatum {
  symbol: string;
  name: string;
  value: number;
  threshold: number;
  utilizationPct: number;
  status: string;
}

const CustomTooltip: React.FC<{ active?: boolean; payload?: { payload: ChartDatum }[] }> = ({
  active,
  payload,
}) => {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="bg-gray-950 border border-indigo-500/40 rounded-xl p-3 shadow-2xl font-mono text-xs space-y-1">
      <div className="font-bold text-white">{item.symbol} — {item.name}</div>
      <div className="flex justify-between gap-4 text-gray-300">
        <span>Current Value:</span>
        <span className="font-bold text-cyan-300">{item.value}</span>
      </div>
      <div className="flex justify-between gap-4 text-gray-300">
        <span>Statutory Ceiling:</span>
        <span className="font-bold text-gray-200">{item.threshold}</span>
      </div>
      <div className="flex justify-between gap-4 text-gray-300">
        <span>Ceiling Utilization:</span>
        <span className="font-bold text-amber-300">{item.utilizationPct}%</span>
      </div>
      <div className="text-[10px] text-indigo-300 pt-1 border-t border-gray-800">
        Status: {item.status}
      </div>
    </div>
  );
};

export const LiveRiskIndicesBarChart: React.FC = () => {
  const { liveRiskIndices, lastTickTimestamp, isStreaming } = useGovernance();

  const data: ChartDatum[] = liveRiskIndices.slice(0, 8).map(idx => {
    const pct = Math.min(
      140,
      Math.round((idx.value / Math.max(idx.threshold, 0.00001)) * 100)
    );
    return {
      symbol: idx.symbol,
      name: idx.name,
      value: idx.value,
      threshold: idx.threshold,
      utilizationPct: pct,
      status: idx.status,
    };
  });

  const getFill = (pct: number) => {
    if (pct >= 100) return '#ef4444';
    if (pct >= 80) return '#f59e0b';
    return '#6366f1';
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <BarChart3 size={18} className="text-cyan-400" />
              <span>Live Systemic Risk Index Fluctuations (% of Statutory Ceiling)</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              RECHARTS LIVE BAR
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Normalized telemetry across S_sys, G-SRI, C-SRI, CGR-I, CCR-I, A-SRI, P-SRI & Δ_drift • Tick: {lastTickTimestamp}
          </p>
        </div>

        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          <span className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`} />
          <span className="text-gray-300">{isStreaming ? '5s Live Updates' : 'Paused'}</span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
            <XAxis
              dataKey="symbol"
              stroke="#6b7280"
              tick={{ fill: '#d1d5db', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            />
            <YAxis
              domain={[0, 130]}
              stroke="#6b7280"
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickFormatter={v => `${v}%`}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }} />
            <ReferenceLine
              y={100}
              stroke="#ef4444"
              strokeDasharray="4 4"
              label={{ value: '100% Statutory Ceiling', fill: '#ef4444', fontSize: 10, position: 'insideTopRight' }}
            />
            <Bar dataKey="utilizationPct" radius={[6, 6, 0, 0]} animationDuration={500}>
              {data.map((entry, idx) => (
                <Cell key={`bar-${idx}`} fill={getFill(entry.utilizationPct)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-800/80 text-[11px] font-mono text-gray-300">
        <span className="text-gray-500">EU AI Act &amp; DORA Definitions:</span>
        {data.map(item => (
          <RiskIndexLabel
            key={item.symbol}
            indexKey={item.symbol}
            className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-indigo-300"
          >
            {item.symbol}
          </RiskIndexLabel>
        ))}
      </div>
    </div>
  );
};
