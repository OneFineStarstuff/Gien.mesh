import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { RiskIndexItem } from '../../types/index.ts';
import { 
  Activity, 
  Layers, 
  TrendingUp, 
  AlertTriangle, 
  CheckCircle2, 
  Search, 
  Sliders, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldCheck,
  Zap,
  Info
} from 'lucide-react';
import { SparklineChart } from '../common/SparklineChart.tsx';
import { RiskIndexLabel } from '../common/GlobalRiskIndexTooltip.tsx';

// Correlation matrix coefficients between indices
const CORRELATION_MATRIX = {
  indices: ['S_sys', 'G-SRI', 'C-SRI', 'CGR-I', 'Δ_drift', 'p(doom)'],
  values: [
    [1.00, 0.88, 0.84, 0.52, 0.74, 0.68], // S_sys
    [0.88, 1.00, 0.79, 0.44, 0.62, 0.55], // G-SRI
    [0.84, 0.79, 1.00, 0.61, 0.71, 0.59], // C-SRI
    [0.52, 0.44, 0.61, 1.00, 0.48, 0.38], // CGR-I
    [0.74, 0.62, 0.71, 0.48, 1.00, 0.82], // Δ_drift
    [0.68, 0.55, 0.59, 0.38, 0.82, 1.00], // p(doom)
  ]
};

export const RiskIndicesBreakdown: React.FC = () => {
  const { liveRiskIndices } = useGovernance();
  const [selectedCategory, setSelectedCategory] = useState<'ALL' | 'SYSTEMIC' | 'AGENTIC' | 'CATASTROPHIC'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'BREAKDOWN' | 'CORRELATION'>('BREAKDOWN');
  const [expandedIndexId, setExpandedIndexId] = useState<string | null>('s_sys');

  const filteredIndices = liveRiskIndices.filter(idx => {
    if (searchQuery && !idx.name.toLowerCase().includes(searchQuery.toLowerCase()) && !idx.symbol.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (selectedCategory === 'SYSTEMIC') {
      return ['s_sys', 'g_sri', 'c_sri', 'cgr_i', 'ccr_i', 'g_sri_vii'].includes(idx.id);
    }
    if (selectedCategory === 'AGENTIC') {
      return ['a_sri', 'delta_drift', 'delta_oscal'].includes(idx.id);
    }
    if (selectedCategory === 'CATASTROPHIC') {
      return ['p_sri', 'p_doom', 'p_doom_kernel'].includes(idx.id);
    }
    return true;
  });

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity size={18} className="text-indigo-400" />
            <h3 className="text-base font-bold text-white tracking-tight">
              Detailed Systemic Risk Index Formulations & Contributing Factors
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              12 STATUTORY INDICES
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono mt-0.5">
            Mathematical methodologies, statutory intervention ceilings, 24h factor decomposition, and cross-index correlation matrix.
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center bg-gray-900 p-1 rounded-lg border border-gray-800 text-xs font-mono">
          <button
            onClick={() => setActiveTab('BREAKDOWN')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'BREAKDOWN' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
            }`}
          >
            Factor Breakdown
          </button>
          <button
            onClick={() => setActiveTab('CORRELATION')}
            className={`px-3 py-1 rounded transition-colors ${
              activeTab === 'CORRELATION' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
            }`}
          >
            Correlation Matrix
          </button>
        </div>
      </div>

      {activeTab === 'BREAKDOWN' ? (
        <>
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'SYSTEMIC', 'AGENTIC', 'CATASTROPHIC'] as const).map(cat => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg border transition-all ${
                    selectedCategory === cat 
                      ? 'bg-indigo-600 text-white border-indigo-500 font-bold' 
                      : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search index name / symbol..."
                className="bg-black border border-gray-800 focus:border-indigo-500 rounded-lg pl-8 pr-3 py-1 text-xs text-white placeholder:text-gray-500 focus:outline-none w-52"
              />
            </div>
          </div>

          {/* Indices Accordion Cards */}
          <div className="space-y-3 font-mono text-xs">
            {filteredIndices.map(idx => {
              const isExpanded = expandedIndexId === idx.id;
              const isBreached = idx.value >= idx.threshold;

              return (
                <div 
                  key={idx.id}
                  className={`bg-gray-900/90 border rounded-xl overflow-hidden transition-all ${
                    isBreached ? 'border-amber-500/40 shadow-sm shadow-amber-500/10' : 'border-gray-800 hover:border-gray-700'
                  }`}
                >
                  {/* Collapsed Bar */}
                  <div 
                    onClick={() => setExpandedIndexId(isExpanded ? null : idx.id)}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer select-none hover:bg-gray-850/50 transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-center font-bold text-indigo-400 font-mono text-xs shrink-0">
                        <RiskIndexLabel indexKey={idx.symbol} showIcon={false}>
                          {idx.symbol}
                        </RiskIndexLabel>
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white font-sans">{idx.name}</span>
                          <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                            isBreached ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'
                          }`}>
                            {idx.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-400 font-sans mt-0.5 line-clamp-1">
                          {idx.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-5 self-start sm:self-auto shrink-0">
                      {/* Sparkline mini */}
                      <div className="w-20 h-6">
                        <SparklineChart data={idx.trend} color={isBreached ? '#f59e0b' : '#6366f1'} />
                      </div>

                      <div className="text-right">
                        <div className="text-base font-bold text-white font-mono">
                          {idx.unit ? `${idx.value} ${idx.unit}` : idx.value}
                        </div>
                        <div className="text-[10px] text-gray-500">
                          Ceiling: &lt; {idx.threshold}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Breakdown */}
                  {isExpanded && (
                    <div className="p-4 bg-black/60 border-t border-gray-800/80 space-y-3 font-mono text-xs">
                      {/* Mathematical Formulation */}
                      <div>
                        <span className="text-indigo-400 font-bold block mb-1 uppercase text-[10px]">
                          Formal Mathematical Formulation:
                        </span>
                        <div className="p-2.5 bg-gray-950 rounded border border-gray-800 text-emerald-400 font-mono text-[11px]">
                          <code>{idx.methodology}</code>
                        </div>
                      </div>

                      {/* Contributing Factors & Remediation */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                        <div>
                          <span className="text-gray-400 font-bold block mb-1 uppercase text-[10px]">
                            24h Contributing Factors:
                          </span>
                          <ul className="space-y-1 text-gray-300 text-[11px] font-sans">
                            {idx.contributingFactors.map((factor, fIdx) => (
                              <li key={fIdx} className="flex items-start gap-1.5">
                                <span className="text-indigo-400 font-bold">•</span>
                                <span>{factor}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div>
                          <span className="text-amber-400 font-bold block mb-1 uppercase text-[10px]">
                            Statutory Remediation Triggers:
                          </span>
                          <p className="p-2.5 bg-amber-950/20 border border-amber-500/30 rounded text-amber-200 text-[11px] font-sans leading-relaxed">
                            {idx.remediationTriggers}
                          </p>
                        </div>
                      </div>

                      {/* Regulatory Citations */}
                      <div className="pt-2 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-500">
                        <div className="flex items-center gap-1.5">
                          <span>Statutory Mappings:</span>
                          {idx.regulatoryMappings.map(reg => (
                            <span key={reg} className="px-1.5 py-0.5 rounded bg-gray-900 border border-gray-800 text-gray-300">
                              {reg}
                            </span>
                          ))}
                        </div>
                        <span className="text-cyan-400">PQC WORM Leaf Verified</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        /* Correlation Matrix View */
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-center font-mono text-xs border-collapse">
              <thead>
                <tr className="bg-gray-900 text-gray-400 border-b border-gray-800 text-[11px]">
                  <th className="p-2.5 text-left border-r border-gray-800">Systemic Index</th>
                  {CORRELATION_MATRIX.indices.map(sym => (
                    <th key={sym} className="p-2.5 font-bold text-indigo-300 border-r border-gray-800">
                      <RiskIndexLabel indexKey={sym} showIcon={false}>{sym}</RiskIndexLabel>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60 text-gray-300">
                {CORRELATION_MATRIX.indices.map((rowName, rIdx) => (
                  <tr key={rowName} className="hover:bg-gray-900/40">
                    <td className="p-2.5 font-bold text-white text-left border-r border-gray-800 bg-gray-950/70">
                      <RiskIndexLabel indexKey={rowName} showIcon={false}>{rowName}</RiskIndexLabel>
                    </td>
                    {CORRELATION_MATRIX.values[rIdx].map((val, cIdx) => {
                      // Color based on correlation strength
                      let bg = 'bg-gray-950/40';
                      let text = 'text-gray-400';
                      if (val === 1.00) {
                        bg = 'bg-indigo-600/30 font-bold';
                        text = 'text-white';
                      } else if (val >= 0.80) {
                        bg = 'bg-red-500/20 font-semibold';
                        text = 'text-red-300';
                      } else if (val >= 0.65) {
                        bg = 'bg-amber-500/15';
                        text = 'text-amber-300';
                      } else if (val >= 0.50) {
                        bg = 'bg-cyan-500/10';
                        text = 'text-cyan-300';
                      }

                      return (
                        <td key={cIdx} className={`p-2.5 border-r border-gray-800/80 ${bg} ${text}`}>
                          {val.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-xl text-xs font-mono text-gray-400 flex items-start gap-2">
            <Info size={15} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong>Correlation Dynamics: </strong>
              High Pearson correlation (r ≥ 0.74) between Agent Policy Drift (Δ_drift) and Composite Risk (S_sys) indicates that uncontained autonomous drift in market-making models propagates instantaneously into interbank contagion channels.
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
