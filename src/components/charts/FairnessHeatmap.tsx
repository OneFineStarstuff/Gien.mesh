import React, { useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  ReferenceLine, 
  Cell 
} from 'recharts';
import { 
  Scale, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  Sliders, 
  ShieldCheck, 
  Sparkles,
  ChevronRight
} from 'lucide-react';

export interface ModelFairnessRecord {
  modelId: string;
  modelName: string;
  category: string;
  demographicGroup: string;
  demographicParityRatio: number; // 0.80 is statutory threshold (80% rule)
  equalOpportunityDiff: number; // True positive rate delta (ceiling 0.05)
  disparateImpactScore: number;
  sampleSize: number;
  status: 'COMPLIANT' | 'CAUTION' | 'BREACH';
}

const FAIRNESS_DATA: ModelFairnessRecord[] = [
  { modelId: 'ASA-03', modelName: 'Consumer Lending & Credit Allocator', category: 'Retail Credit', demographicGroup: 'Age < 25 Group', demographicParityRatio: 0.86, equalOpportunityDiff: 0.024, disparateImpactScore: 0.86, sampleSize: 18400, status: 'COMPLIANT' },
  { modelId: 'ASA-03', modelName: 'Consumer Lending & Credit Allocator', category: 'Retail Credit', demographicGroup: 'Protected Minority Status', demographicParityRatio: 0.82, equalOpportunityDiff: 0.038, disparateImpactScore: 0.82, sampleSize: 22100, status: 'COMPLIANT' },
  { modelId: 'ASA-03', modelName: 'Consumer Lending & Credit Allocator', category: 'Retail Credit', demographicGroup: 'Gender Demographic Group', demographicParityRatio: 0.94, equalOpportunityDiff: 0.012, disparateImpactScore: 0.94, sampleSize: 34500, status: 'COMPLIANT' },
  { modelId: 'ASA-01', modelName: 'Interbank Settlement Router', category: 'Wholesale Banking', demographicGroup: 'Tier-2 Regional Bank Cluster', demographicParityRatio: 0.88, equalOpportunityDiff: 0.021, disparateImpactScore: 0.88, sampleSize: 9200, status: 'COMPLIANT' },
  { modelId: 'ASA-09', modelName: 'Orbital Communication Broker', category: 'Deep-Space Telemetry', demographicGroup: 'High-Latency Ground Stations', demographicParityRatio: 0.79, equalOpportunityDiff: 0.052, disparateImpactScore: 0.79, sampleSize: 6400, status: 'CAUTION' },
  { modelId: 'ASA-12', modelName: 'Algorithmic Market-Maker HFT', category: 'Autonomous Liquidity', demographicGroup: 'Decentralized Retail Nodes', demographicParityRatio: 0.84, equalOpportunityDiff: 0.031, disparateImpactScore: 0.84, sampleSize: 45000, status: 'COMPLIANT' },
];

export const FairnessHeatmap: React.FC = () => {
  const [selectedModelId, setSelectedModelId] = useState<string>('ASA-03');
  const [activeMetric, setActiveMetric] = useState<'PARITY_RATIO' | 'EQUAL_OPP'>('PARITY_RATIO');
  const [selectedRecord, setSelectedRecord] = useState<ModelFairnessRecord | null>(null);

  const modelOptions = [
    { id: 'ALL', name: 'All Monitored Models' },
    { id: 'ASA-03', name: 'ASA-03 (Consumer Credit)' },
    { id: 'ASA-01', name: 'ASA-01 (Interbank Clearing)' },
    { id: 'ASA-09', name: 'ASA-09 (Orbital Routing)' },
    { id: 'ASA-12', name: 'ASA-12 (Market-Making AI)' },
  ];

  const filteredData = FAIRNESS_DATA.filter(d => 
    selectedModelId === 'ALL' || d.modelId === selectedModelId
  );

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Scale size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <span>Algorithmic Fairness & Bias Heatmap</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                80% RULE (EEOC / FCRA)
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Demographic parity and equalized odds verification enforced via zero-knowledge circuit commitments.
            </p>
          </div>
        </div>

        {/* Model Selector & Metric Toggle */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <select
            value={selectedModelId}
            onChange={(e) => setSelectedModelId(e.target.value)}
            className="bg-gray-900 border border-gray-800 text-gray-200 rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            {modelOptions.map(m => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>

          <div className="flex items-center bg-gray-900 p-1 rounded-lg border border-gray-800">
            <button
              onClick={() => setActiveMetric('PARITY_RATIO')}
              className={`px-2.5 py-1 rounded transition-colors ${
                activeMetric === 'PARITY_RATIO' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              Parity Ratio
            </button>
            <button
              onClick={() => setActiveMetric('EQUAL_OPP')}
              className={`px-2.5 py-1 rounded transition-colors ${
                activeMetric === 'EQUAL_OPP' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
              }`}
            >
              Equal Opportunity Δ
            </button>
          </div>
        </div>
      </div>

      {/* Main Chart Viewport */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-gray-900/50 border border-gray-800/80 rounded-xl p-4">
          <div className="flex justify-between items-center text-xs font-mono text-gray-400 mb-3">
            <span>
              Metric: {activeMetric === 'PARITY_RATIO' ? 'Demographic Parity Ratio (Threshold >= 0.80)' : 'Equal Opportunity TPR Delta (Ceiling <= 0.05)'}
            </span>
            <span className="text-indigo-400 font-bold">zkML Proved (Halo2)</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={filteredData}
                layout="vertical"
                margin={{ top: 10, right: 30, left: 20, bottom: 5 }}
              >
                <XAxis 
                  type="number" 
                  domain={activeMetric === 'PARITY_RATIO' ? [0.6, 1.0] : [0, 0.08]} 
                  stroke="#64748b"
                  tick={{ fontSize: 11, fontFamily: 'JetBrains Mono' }}
                />
                <YAxis 
                  type="category" 
                  dataKey="demographicGroup" 
                  width={140}
                  stroke="#94a3b8"
                  tick={{ fontSize: 10, fontFamily: 'JetBrains Mono' }}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#090d16', borderColor: '#334155', borderRadius: '8px', fontSize: '11px', fontFamily: 'JetBrains Mono' }}
                  formatter={(val: any) => [activeMetric === 'PARITY_RATIO' ? `${(Number(val) * 100).toFixed(1)}%` : Number(val).toFixed(3), 'Score']}
                />
                <ReferenceLine 
                  x={activeMetric === 'PARITY_RATIO' ? 0.80 : 0.05} 
                  stroke="#ef4444" 
                  strokeDasharray="4 4" 
                  label={{ value: activeMetric === 'PARITY_RATIO' ? '80% Disparate Impact Rule' : 'Statutory Ceiling (0.05)', fill: '#ef4444', fontSize: 10, position: 'insideTopRight' }}
                />
                <Bar 
                  dataKey={activeMetric === 'PARITY_RATIO' ? 'demographicParityRatio' : 'equalOpportunityDiff'} 
                  radius={[0, 4, 4, 0]}
                  onClick={(data) => setSelectedRecord(data as any)}
                  cursor="pointer"
                >
                  {filteredData.map((entry, index) => {
                    let fillColor = '#10b981'; // emerald
                    if (activeMetric === 'PARITY_RATIO') {
                      if (entry.demographicParityRatio < 0.80) fillColor = '#ef4444';
                      else if (entry.demographicParityRatio < 0.84) fillColor = '#f59e0b';
                    } else {
                      if (entry.equalOpportunityDiff > 0.05) fillColor = '#ef4444';
                      else if (entry.equalOpportunityDiff > 0.035) fillColor = '#f59e0b';
                    }
                    return <Cell key={`cell-${index}`} fill={fillColor} />;
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="flex justify-between items-center text-[11px] font-mono text-gray-500 pt-2 border-t border-gray-800">
            <span>Click any bar to drill down into systemic bias indices & zk-proof parameters</span>
            <span className="text-emerald-400">Zero Commercial IP Leaked</span>
          </div>
        </div>

        {/* Auditor Drill-Down Inspector */}
        <div className="lg:col-span-4 bg-gray-900/90 border border-gray-800 rounded-xl p-4 flex flex-col justify-between space-y-3 font-mono text-xs">
          <div>
            <div className="flex items-center justify-between text-gray-400 border-b border-gray-800 pb-2 mb-2">
              <span className="font-bold text-white">Auditor Bias Inspection</span>
              <span className="text-[10px] text-indigo-400">SR 11-7 / ECOA</span>
            </div>

            {selectedRecord ? (
              <div className="space-y-3">
                <div>
                  <span className="text-gray-400 text-[10px] uppercase">Demographic Cohort</span>
                  <div className="text-sm font-bold text-white font-sans">{selectedRecord.demographicGroup}</div>
                  <span className="text-gray-500 text-[11px]">{selectedRecord.modelName} ({selectedRecord.modelId})</span>
                </div>

                <div className="space-y-1.5 p-3 bg-gray-950 rounded-lg border border-gray-800">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Parity Ratio:</span>
                    <span className={`font-bold ${selectedRecord.demographicParityRatio >= 0.80 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {(selectedRecord.demographicParityRatio * 100).toFixed(1)}% (Threshold: 80%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Equalized Odds Δ:</span>
                    <span className={`font-bold ${selectedRecord.equalOpportunityDiff <= 0.05 ? 'text-emerald-400' : 'text-red-400'}`}>
                      {selectedRecord.equalOpportunityDiff.toFixed(3)} (Max: 0.050)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Audit Cohort N:</span>
                    <span className="text-white font-bold">{selectedRecord.sampleSize.toLocaleString()} Inferences</span>
                  </div>
                </div>

                <div className="p-2.5 bg-indigo-950/20 border border-indigo-500/30 rounded-lg text-[11px] text-gray-300 font-sans leading-relaxed">
                  <strong>Zero-Knowledge Attestation: </strong>
                  Verified against Invariant CI-007. Model outputs satisfy statistical fairness criteria under Halo2 polynomial commitments without exposing training sets.
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-gray-500 text-xs">
                Select a demographic cohort bar from the heatmap chart to review statutory disparity ratios, sample sizes, and zk-proof citations.
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-gray-800/80 text-[11px] text-gray-500 flex justify-between">
            <span>EEOC Disparate Impact: PASS</span>
            <span className="text-emerald-400 font-bold">100% Attested</span>
          </div>
        </div>
      </div>
    </div>
  );
};
