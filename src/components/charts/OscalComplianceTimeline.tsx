import React, { useState } from 'react';
import { FRAMEWORKS } from '../../data/mockData.ts';
import { 
  ResponsiveContainer, 
  ComposedChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ReferenceLine, 
  Cell 
} from 'recharts';
import { StatusBadge } from '../common/StatusBadge.tsx';
import { ShieldCheck, CheckCircle2, Clock, Filter, FileText } from 'lucide-react';

interface OscalTimelineItem {
  id: string;
  name: string;
  shortCode: string;
  compliancePct: number;
  totalControls: number;
  compliantCount: number;
  partialCount: number;
  nonCompliantCount: number;
  jurisdiction: string;
  category: string;
  isTreatyGrade?: boolean;
}

const CustomOscalTooltip: React.FC<{ active?: boolean; payload?: any[] }> = ({ active, payload }) => {
  if (active && payload && payload.length) {
    const data: OscalTimelineItem = payload[0].payload;
    return (
      <div className="bg-gray-950 border border-indigo-500/40 rounded-xl p-3 shadow-2xl font-mono text-xs max-w-sm space-y-1.5 backdrop-blur-md">
        <div className="flex items-center justify-between pb-1 border-b border-gray-800">
          <span className="font-bold text-white font-sans text-sm">{data.name}</span>
          <span className="text-cyan-400 font-bold">{data.compliancePct}%</span>
        </div>
        <div className="text-gray-400 flex justify-between">
          <span>Jurisdiction:</span> <span className="text-gray-200">{data.jurisdiction}</span>
        </div>
        <div className="text-gray-400 flex justify-between">
          <span>Total Statutory Controls:</span> <span className="text-white font-bold">{data.totalControls}</span>
        </div>
        <div className="text-gray-400 flex justify-between">
          <span>Compliant Controls:</span> <span className="text-emerald-400 font-bold">{data.compliantCount}</span>
        </div>
        <div className="text-gray-400 flex justify-between">
          <span>Partial / Gap Findings:</span> <span className="text-amber-400 font-bold">{data.partialCount}</span>
        </div>
        <div className="pt-1 border-t border-gray-800 text-[10px] text-gray-500 flex justify-between">
          <span>OSCAL 1.1.2 Catalog Linked</span>
          <span className="text-emerald-400">ML-DSA-65 Verified ✓</span>
        </div>
      </div>
    );
  }
  return null;
};

export const OscalComplianceTimeline: React.FC = () => {
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  // Convert framework records to chart-ready data items with calculated percentage
  const chartData: OscalTimelineItem[] = FRAMEWORKS.map(f => {
    const pct = Math.round(((f.compliantCount + f.partialCount * 0.5) / f.totalControls) * 100);
    return {
      id: f.id,
      name: f.frameworkName,
      shortCode: f.shortCode,
      compliancePct: pct,
      totalControls: f.totalControls,
      compliantCount: f.compliantCount,
      partialCount: f.partialCount,
      nonCompliantCount: f.nonCompliantCount,
      jurisdiction: f.jurisdiction,
      category: f.category,
      isTreatyGrade: f.isTreatyGrade,
    };
  }).filter(item => {
    if (filterCategory === 'ALL') return true;
    if (filterCategory === 'TREATY') return item.isTreatyGrade;
    return item.category === filterCategory;
  });

  const getBarColor = (pct: number) => {
    if (pct >= 95) return '#06b6d4'; // Cyan (Treaty/Exemplary)
    if (pct >= 85) return '#10b981'; // Emerald (Compliant)
    if (pct >= 70) return '#f59e0b'; // Amber (Partial)
    return '#ef4444'; // Red
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4 shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-3 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <ShieldCheck size={18} className="text-cyan-400" />
              <span>OSCAL 1.1.2 Compliance Progress Timeline</span>
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              RECHARTS VERTICAL PROGRESS
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Automated compliance-as-code progression across 20 international and treaty-grade regulatory frameworks
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center bg-gray-900 p-1 rounded-lg border border-gray-800 font-mono text-xs">
          {['ALL', 'AI_SAFETY', 'FINANCIAL', 'CYBER_PRIVACY', 'TREATY'].map(cat => (
            <button
              key={cat}
              onClick={() => setFilterCategory(cat)}
              className={`px-2.5 py-1 rounded text-[11px] transition-colors ${
                filterCategory === cat
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {cat.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* Recharts Vertical Timeline / Bar Chart */}
      <div className="w-full" style={{ height: `${Math.max(380, chartData.length * 28)}px` }}>
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart
            layout="vertical"
            data={chartData}
            margin={{ top: 10, right: 30, left: 30, bottom: 10 }}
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
              dataKey="shortCode" 
              stroke="#4b5563"
              width={140}
              tick={{ fill: '#d1d5db', fontSize: 11, fontFamily: 'JetBrains Mono' }}
            />
            <Tooltip content={<CustomOscalTooltip />} cursor={{ fill: 'rgba(255, 255, 255, 0.03)' }} />
            <ReferenceLine x={85} stroke="#10b981" strokeDasharray="3 3" label={{ value: 'Statutory Target (85%)', fill: '#10b981', fontSize: 9, position: 'top' }} />
            <ReferenceLine x={95} stroke="#06b6d4" strokeDasharray="3 3" label={{ value: 'Treaty Threshold (95%)', fill: '#06b6d4', fontSize: 9, position: 'top' }} />
            <Bar 
              dataKey="compliancePct" 
              radius={[0, 5, 5, 0]}
              animationDuration={800}
            >
              {chartData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={getBarColor(entry.compliancePct)} />
              ))}
            </Bar>
          </ComposedChart>
        </ResponsiveContainer>
      </div>

      {/* Footer Info */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-800 text-[11px] font-mono text-gray-500">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-cyan-500" /> ≥95% Treaty Grade</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-emerald-500" /> 85–94% Compliant</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded bg-amber-500" /> 70–84% Partial</span>
        </div>
        <span>Machine-readable assessment-results.json validated against NIST OSCAL 1.1.2 schema.</span>
      </div>
    </div>
  );
};
