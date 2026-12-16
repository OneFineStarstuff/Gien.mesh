import React, { useState } from 'react';
import { useGovernance, CrossSectorRisk } from '../../context/GovernanceContext.tsx';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Cell, 
  ReferenceLine 
} from 'recharts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { Activity, ShieldAlert, Zap, TrendingUp, Layers } from 'lucide-react';

interface CustomTooltipProps {
  active?: boolean;
  payload?: any[];
}

const CustomTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data: CrossSectorRisk = payload[0].payload;
    return (
      <div className="bg-gray-950 border border-indigo-500/40 rounded-xl p-3 shadow-2xl font-mono text-xs max-w-xs space-y-1.5 backdrop-blur-md">
        <div className="flex items-center justify-between pb-1 border-b border-gray-800">
          <span className="font-bold text-white font-sans text-sm">{data.sector}</span>
          <StatusBadge status={data.status} size="xs" />
        </div>
        <div className="flex justify-between text-gray-400">
          <span>Category:</span> <span className="text-gray-200">{data.category}</span>
        </div>
        <div className="flex justify-between text-gray-400">
          <span>Risk Score:</span> <span className="text-amber-400 font-bold">{data.riskScore} / 100</span>
        </div>
        <div className="flex justify-between text-gray-400">
          <span>Contagion Velocity:</span> <span className="text-cyan-400 font-bold">{data.contagionVelocity} ms/spread</span>
        </div>
        <div className="flex justify-between text-gray-400">
          <span>Gross Exposure:</span> <span className="text-white font-bold">${(data.exposureBln / 1000).toFixed(2)} Trillion</span>
        </div>
        <div className="pt-1 border-t border-gray-800 text-[10px] text-gray-500">
          Correlated Watchdogs: {data.correlatedAgents.join(', ')}
        </div>
      </div>
    );
  }
  return null;
};

export const SystemicRiskHeatmap: React.FC = () => {
  const { crossSectorRisks, lastTickTimestamp, isStreaming, toggleStreaming } = useGovernance();
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const filteredData = crossSectorRisks.filter(d => {
    if (selectedCategory === 'ALL') return true;
    return d.category.toLowerCase().includes(selectedCategory.toLowerCase());
  });

  const getBarColor = (score: number) => {
    if (score >= 65) return '#ef4444'; // Red (Critical)
    if (score >= 40) return '#f59e0b'; // Amber (Elevated)
    return '#10b981'; // Emerald (Nominal)
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4">
      {/* Widget Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <Activity size={18} className="text-indigo-400" />
              <span>Systemic Risk Heatmap (Cross-Sector Dependencies)</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              RECHARTS TELEMETRY
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Real-time cross-sector systemic fragility & liquidity contagion velocity updated at {lastTickTimestamp}
          </p>
        </div>

        <div className="flex items-center gap-2 font-mono text-xs">
          <button
            onClick={toggleStreaming}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors ${
              isStreaming 
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                : 'bg-gray-900 text-gray-400 border-gray-800'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isStreaming ? 'bg-emerald-400 animate-ping' : 'bg-gray-500'}`} />
            <span>{isStreaming ? 'Live Stream Active' : 'Stream Paused'}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap items-center gap-1.5 font-mono text-xs">
        {['ALL', 'FINANCIAL', 'LIQUIDITY', 'CONTAGION', 'AGENTIC', 'TEE', 'DEEP-SPACE'].map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-2.5 py-0.5 rounded text-[11px] transition-colors ${
              selectedCategory === cat 
                ? 'bg-indigo-600 text-white font-bold' 
                : 'bg-gray-900 text-gray-400 hover:text-white border border-gray-800'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Recharts Bar Heatmap */}
      <div className="h-64 w-full pt-2">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={filteredData}
            layout="vertical"
            margin={{ top: 5, right: 30, left: 40, bottom: 5 }}
          >
            <XAxis 
              type="number" 
              domain={[0, 100]} 
              stroke="#4b5563" 
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'JetBrains Mono' }}
              tickFormatter={(v) => `${v}%`}
            />
            <YAxis 
              type="category" 
              dataKey="sector" 
              stroke="#4b5563"
              width={160}
              tick={{ fill: '#d1d5db', fontSize: 11, fontFamily: 'Plus Jakarta Sans' }}
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
            <ReferenceLine x={40} stroke="#f59e0b" strokeDasharray="3 3" label={{ value: 'Elevated (40%)', fill: '#f59e0b', fontSize: 9, position: 'top' }} />
            <ReferenceLine x={70} stroke="#ef4444" strokeDasharray="3 3" label={{ value: 'Critical (70%)', fill: '#ef4444', fontSize: 9, position: 'top' }} />
            <Bar 
              dataKey="riskScore" 
              radius={[0, 6, 6, 0]}
              animationDuration={800}
            >
              {filteredData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.riskScore)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-800 text-[11px] font-mono text-gray-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-emerald-500" /> &lt;40% Nominal</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-amber-500" /> 40–70% Elevated</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-red-500" /> &gt;70% Critical</span>
        </div>
        <span>Hover bars for gross notional exposure and correlated supervisory agents.</span>
      </div>
    </div>
  );
};
