import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { 
  Sliders, 
  ShieldCheck, 
  TrendingUp, 
  TrendingDown, 
  RotateCcw, 
  AlertTriangle, 
  CheckCircle2, 
  Scale, 
  Zap,
  Layers,
  Sparkles
} from 'lucide-react';

export interface SimPolicyFramework {
  id: string;
  name: string;
  shortCode: string;
  category: string;
  enabled: boolean;
  complianceImpactPct: number;
  sSysImpactDelta: number; // impact on systemic risk S_sys (-0.05 means reduces risk)
  capitalBufferImpactBps: number; // bps impact on capital buffer
}

const INITIAL_SIM_FRAMEWORKS: SimPolicyFramework[] = [
  { id: 'EU_AI_ACT', name: 'EU AI Act (2024/1689)', shortCode: 'EU AI Act', category: 'Mandatory', enabled: true, complianceImpactPct: 18.5, sSysImpactDelta: -0.065, capitalBufferImpactBps: 0 },
  { id: 'NIST_AI_RMF', name: 'NIST AI RMF 1.0 & AI 600-1', shortCode: 'NIST AI RMF', category: 'Standard', enabled: true, complianceImpactPct: 15.0, sSysImpactDelta: -0.045, capitalBufferImpactBps: 0 },
  { id: 'BASEL_IV', name: 'Basel III / Basel IV (BCBS 239)', shortCode: 'Basel IV', category: 'Financial', enabled: true, complianceImpactPct: 16.0, sSysImpactDelta: -0.070, capitalBufferImpactBps: -50 },
  { id: 'DORA', name: 'DORA (Regulation 2022/2554)', shortCode: 'DORA', category: 'Resilience', enabled: true, complianceImpactPct: 12.0, sSysImpactDelta: -0.035, capitalBufferImpactBps: 0 },
  { id: 'GDPR_22', name: 'GDPR Article 22 & 35', shortCode: 'GDPR Art. 22', category: 'Privacy', enabled: true, complianceImpactPct: 11.5, sSysImpactDelta: -0.025, capitalBufferImpactBps: 0 },
  { id: 'CFE_TREATY', name: 'CFE-1.0 Constitutional Invariant Accord', shortCode: 'CFE-1.0', category: 'Treaty', enabled: true, complianceImpactPct: 19.4, sSysImpactDelta: -0.090, capitalBufferImpactBps: -100 },
];

export const GovernancePolicySimulator: React.FC = () => {
  const { liveRiskIndices } = useGovernance();
  const [frameworks, setFrameworks] = useState<SimPolicyFramework[]>(INITIAL_SIM_FRAMEWORKS);

  const baselineSSys = liveRiskIndices.find(i => i.id === 's_sys')?.value || 0.242;

  // Calculate dynamic projected scores
  const enabledFrameworks = frameworks.filter(f => f.enabled);
  const disabledFrameworks = frameworks.filter(f => !f.enabled);

  const totalPossibleCompliance = frameworks.reduce((acc, f) => acc + f.complianceImpactPct, 0);
  const currentComplianceSum = enabledFrameworks.reduce((acc, f) => acc + f.complianceImpactPct, 0);
  const projectedCompliancePct = Math.round((currentComplianceSum / totalPossibleCompliance) * 100);

  // If a framework is disabled, systemic risk increases (sSysImpactDelta is negative, so removing it adds risk)
  const penaltyFromDisabled = disabledFrameworks.reduce((acc, f) => acc + Math.abs(f.sSysImpactDelta), 0);
  const projectedSSys = Number((baselineSSys + penaltyFromDisabled).toFixed(3));

  // Capital surcharge in bps if S_sys crosses 0.350
  const capitalSurchargeBps = projectedSSys > 0.350 ? Math.round((projectedSSys - 0.350) * 1500) + 150 : 0;

  const toggleFramework = (id: string) => {
    setFrameworks(prev => prev.map(f => f.id === id ? { ...f, enabled: !f.enabled } : f));
  };

  const handleResetAll = () => {
    setFrameworks(INITIAL_SIM_FRAMEWORKS);
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Sliders size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
              <span>Governance Policy Impact Simulator</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                WHAT-IF ENGINE
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Toggle specific governance regimes to project real-time impacts on systemic risk (S_sys), compliance rates, and capital buffer add-ons.
            </p>
          </div>
        </div>

        <button
          onClick={handleResetAll}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-400 hover:text-white border border-gray-800 text-xs font-mono transition-colors self-start sm:self-center"
        >
          <RotateCcw size={13} />
          <span>Reset All Active</span>
        </button>
      </div>

      {/* Projected KPIs Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        {/* Projected S_sys */}
        <div className={`p-4 rounded-xl border space-y-1 transition-all ${
          projectedSSys > 0.350 
            ? 'bg-red-950/20 border-red-500/40 text-red-200' 
            : projectedSSys > 0.300 
            ? 'bg-amber-950/20 border-amber-500/40 text-amber-200' 
            : 'bg-gray-900 border-gray-800 text-gray-200'
        }`}>
          <div className="flex justify-between items-center text-[10px] uppercase font-bold text-gray-400">
            <span>Projected Systemic Risk (S_sys)</span>
            {projectedSSys > baselineSSys ? (
              <span className="text-red-400 flex items-center gap-0.5"><TrendingUp size={12} /> +{(projectedSSys - baselineSSys).toFixed(3)}</span>
            ) : (
              <span className="text-emerald-400 flex items-center gap-0.5"><TrendingDown size={12} /> 0.000</span>
            )}
          </div>
          <div className="text-2xl font-bold font-mono text-white">
            {projectedSSys}
          </div>
          <div className="text-[10px] text-gray-400 flex justify-between">
            <span>Statutory Ceiling: 0.350</span>
            <span className={projectedSSys > 0.350 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
              {projectedSSys > 0.350 ? 'BREACH PREDICTED' : 'NOMINAL'}
            </span>
          </div>
        </div>

        {/* Projected Compliance Score */}
        <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
          <div className="text-[10px] uppercase font-bold text-gray-400">Projected Compliance Score</div>
          <div className="text-2xl font-bold font-mono text-cyan-400">
            {projectedCompliancePct}%
          </div>
          <div className="text-[10px] text-gray-400 flex justify-between">
            <span>Active Frameworks: {enabledFrameworks.length}/{frameworks.length}</span>
            <span className={projectedCompliancePct < 85 ? 'text-amber-400' : 'text-emerald-400'}>
              {projectedCompliancePct >= 85 ? 'Statutory Pass' : 'Audit Finding'}
            </span>
          </div>
        </div>

        {/* Projected Capital Surcharge */}
        <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
          <div className="text-[10px] uppercase font-bold text-gray-400">Basel III Capital Add-On</div>
          <div className={`text-2xl font-bold font-mono ${capitalSurchargeBps > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
            {capitalSurchargeBps > 0 ? `+${capitalSurchargeBps} bps` : '0 bps'}
          </div>
          <div className="text-[10px] text-gray-400">
            {capitalSurchargeBps > 0 ? 'Pillar 2 capital penalty triggered' : 'Zero capital surcharge required'}
          </div>
        </div>
      </div>

      {/* Interactive Policy Framework Toggles */}
      <div className="space-y-3 font-mono text-xs">
        <span className="text-gray-400 text-[11px] block uppercase font-bold">
          Toggle Regulatory Frameworks to Simulate Enforcement Shifts:
        </span>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {frameworks.map(fw => (
            <div
              key={fw.id}
              onClick={() => toggleFramework(fw.id)}
              className={`p-3.5 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                fw.enabled
                  ? 'bg-indigo-950/20 border-indigo-500/50 text-white shadow-sm'
                  : 'bg-gray-900/40 border-gray-800 text-gray-500 opacity-60 hover:opacity-80'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <div className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[9px] ${
                      fw.enabled ? 'bg-indigo-600 text-white' : 'border border-gray-700 bg-gray-950'
                    }`}>
                      {fw.enabled && <CheckCircle2 size={10} />}
                    </div>
                    <span className="font-bold text-xs">{fw.shortCode}</span>
                  </div>
                  <p className="text-[11px] text-gray-400 font-sans mt-1">
                    {fw.name}
                  </p>
                </div>
                <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                  {fw.category}
                </span>
              </div>

              <div className="mt-3 pt-2 border-t border-gray-800/80 flex items-center justify-between text-[10px] text-gray-400">
                <span>Damping Impact: {fw.sSysImpactDelta} S_sys</span>
                <span className={fw.enabled ? 'text-emerald-400 font-bold' : 'text-gray-500'}>
                  {fw.enabled ? 'ACTIVE' : 'MUTED'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Supervisory Insight Box */}
      {disabledFrameworks.length > 0 && (
        <div className="p-3.5 bg-amber-950/25 border border-amber-500/30 rounded-xl text-xs font-mono text-amber-200 flex items-start gap-2.5">
          <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <strong>Simulation Advisory: </strong>
            <span>
              Muting <strong>{disabledFrameworks.map(f => f.shortCode).join(', ')}</strong> causes simulated S_sys to rise to <strong>{projectedSSys}</strong>. 
              {projectedSSys > 0.350 && ' This breaches statutory ceilings, triggering mandatory G-SIFI capital surcharges and throttling automated market-making queues.'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
