import React, { useMemo, useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { CONTROL_DOMAINS } from '../../data/mockData.ts';
import {
  buildRegoTelemetryInput,
  evaluateOpaRegoPolicy,
  OPA_REGO_PRESETS,
  RegoSimulationResult,
} from '../../utils/opaRegoPolicyEngine.ts';
import {
  Sliders,
  TrendingUp,
  TrendingDown,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Code2,
  Play,
  Download,
  XCircle,
} from 'lucide-react';

export interface SimPolicyFramework {
  id: string;
  name: string;
  shortCode: string;
  category: string;
  enabled: boolean;
  complianceImpactPct: number;
  sSysImpactDelta: number;
  capitalBufferImpactBps: number;
}

const INITIAL_SIM_FRAMEWORKS: SimPolicyFramework[] = [
  { id: 'EU_AI_ACT', name: 'EU AI Act (2024/1689)', shortCode: 'EU AI Act', category: 'Mandatory', enabled: true, complianceImpactPct: 18.5, sSysImpactDelta: -0.065, capitalBufferImpactBps: 0 },
  { id: 'NIST_AI_RMF', name: 'NIST AI RMF 1.0 & AI 600-1', shortCode: 'NIST AI RMF', category: 'Standard', enabled: true, complianceImpactPct: 15.0, sSysImpactDelta: -0.045, capitalBufferImpactBps: 0 },
  { id: 'BASEL_IV', name: 'Basel III / Basel IV (BCBS 239)', shortCode: 'Basel IV', category: 'Financial', enabled: true, complianceImpactPct: 16.0, sSysImpactDelta: -0.07, capitalBufferImpactBps: -50 },
  { id: 'DORA', name: 'DORA (Regulation 2022/2554)', shortCode: 'DORA', category: 'Resilience', enabled: true, complianceImpactPct: 12.0, sSysImpactDelta: -0.035, capitalBufferImpactBps: 0 },
  { id: 'GDPR_22', name: 'GDPR Article 22 & 35', shortCode: 'GDPR Art. 22', category: 'Privacy', enabled: true, complianceImpactPct: 11.5, sSysImpactDelta: -0.025, capitalBufferImpactBps: 0 },
  { id: 'CFE_TREATY', name: 'CFE-1.0 Constitutional Invariant Accord', shortCode: 'CFE-1.0', category: 'Treaty', enabled: true, complianceImpactPct: 19.4, sSysImpactDelta: -0.09, capitalBufferImpactBps: -100 },
];

export const GovernancePolicySimulator: React.FC = () => {
  const {
    state,
    liveRiskIndices,
    liveAgents,
    safeguardMode,
    pqcLedgerLocked,
    triggerExportToast,
    logRegulatoryInteraction,
  } = useGovernance();
  const [frameworks, setFrameworks] = useState<SimPolicyFramework[]>(INITIAL_SIM_FRAMEWORKS);
  const [simMode, setSimMode] = useState<'FRAMEWORKS' | 'OPA_REGO'>('OPA_REGO');
  const [selectedPresetId, setSelectedPresetId] = useState<string>(OPA_REGO_PRESETS[0].id);
  const [regoSource, setRegoSource] = useState<string>(OPA_REGO_PRESETS[0].policyCode);

  const liveRegoInput = useMemo(
    () =>
      buildRegoTelemetryInput(liveRiskIndices, liveAgents, CONTROL_DOMAINS, {
        safeguardMode,
        pqcLedgerLocked,
        killSwitchArmed: state.killSwitchArmed,
      }),
    [liveRiskIndices, liveAgents, safeguardMode, pqcLedgerLocked, state.killSwitchArmed]
  );

  const [regoResult, setRegoResult] = useState<RegoSimulationResult>(() =>
    evaluateOpaRegoPolicy(OPA_REGO_PRESETS[0].policyCode, liveRegoInput)
  );

  const handleEvaluateRego = (sourceOverride?: string) => {
    const src = sourceOverride ?? regoSource;
    const res = evaluateOpaRegoPolicy(src, liveRegoInput);
    setRegoResult(res);
    logRegulatoryInteraction({
      source: 'OSCAL_SCANNER',
      action: 'POLICY_CHANGE',
      target: res.policyPackage,
      outcome: res.verdict === 'DENY' ? 'WARNING' : res.valid ? 'PASSED' : 'FAILED',
      summary: res.valid
        ? `OPA-Rego simulator evaluated ${res.ruleCount} rules (${res.verdict}).`
        : `OPA-Rego parse error: ${res.errorMessage}`,
    });
  };

  const handleExportRego = () => {
    const filename = `${regoResult.policyPackage.replace(/[^a-zA-Z0-9_.-]/g, '-') || 'policy'}.rego`;
    if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
      const blob = new Blob([regoSource], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
    triggerExportToast('OPA-Rego Governance Policy Bundle', 'JSON', filename);
  };

  const baselineSSys = liveRiskIndices.find(i => i.id === 's_sys')?.value || 0.242;
  const enabledFrameworks = frameworks.filter(f => f.enabled);
  const disabledFrameworks = frameworks.filter(f => !f.enabled);

  const totalPossibleCompliance = frameworks.reduce((acc, f) => acc + f.complianceImpactPct, 0);
  const currentComplianceSum = enabledFrameworks.reduce((acc, f) => acc + f.complianceImpactPct, 0);
  const projectedCompliancePct = Math.round((currentComplianceSum / totalPossibleCompliance) * 100);

  const penaltyFromDisabled = disabledFrameworks.reduce((acc, f) => acc + Math.abs(f.sSysImpactDelta), 0);
  const projectedSSys = Number((baselineSSys + penaltyFromDisabled).toFixed(3));
  const capitalSurchargeBps = projectedSSys > 0.35 ? Math.round((projectedSSys - 0.35) * 1500) + 150 : 0;

  const toggleFramework = (id: string) => {
    setFrameworks(prev => prev.map(f => (f.id === id ? { ...f, enabled: !f.enabled } : f)));
  };

  const handleResetAll = () => {
    setFrameworks(INITIAL_SIM_FRAMEWORKS);
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shrink-0">
            <Sliders size={20} />
          </div>
          <div>
            <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2 flex-wrap">
              <span>Governance Policy Impact Simulator</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                WHAT-IF ENGINE
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Write, validate, and test OPA-Rego policies or toggle regulatory regimes against live systemic risk telemetry.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
          <div className="flex items-center bg-gray-900 border border-gray-800 rounded-lg p-0.5 font-mono text-xs shrink-0">
            <button
              type="button"
              data-testid="policy-sim-tab-rego"
              onClick={() => setSimMode('OPA_REGO')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 ${
                simMode === 'OPA_REGO' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Code2 size={12} className="shrink-0" />
              <span>OPA-Rego Editor</span>
            </button>
            <button
              type="button"
              data-testid="policy-sim-tab-frameworks"
              onClick={() => setSimMode('FRAMEWORKS')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 ${
                simMode === 'FRAMEWORKS' ? 'bg-indigo-600 text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Sliders size={12} className="shrink-0" />
              <span>What-If Frameworks</span>
            </button>
          </div>

          {simMode === 'FRAMEWORKS' && (
            <button
              type="button"
              onClick={handleResetAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white border border-gray-800 text-xs font-mono transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw size={13} className="shrink-0" />
              <span>Reset All Active</span>
            </button>
          )}
        </div>
      </div>

      {simMode === 'OPA_REGO' && (
        <div className="space-y-4 font-mono text-xs" data-testid="opa-rego-policy-simulator">
          {/* Preset selector + Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {OPA_REGO_PRESETS.map(preset => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedPresetId(preset.id);
                    setRegoSource(preset.policyCode);
                    handleEvaluateRego(preset.policyCode);
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] transition-colors whitespace-nowrap ${
                    selectedPresetId === preset.id
                      ? 'bg-indigo-600/25 border-indigo-400 text-indigo-200 font-bold'
                      : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-testid="rego-evaluate-btn"
                onClick={() => handleEvaluateRego()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold whitespace-nowrap"
              >
                <Play size={12} />
                <span>Evaluate Policy</span>
              </button>
              <button
                type="button"
                onClick={handleExportRego}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-700 whitespace-nowrap"
              >
                <Download size={12} />
                <span>Export .rego</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Editor */}
            <div className="space-y-1.5">
              <label htmlFor="opa-rego-editor" className="text-[11px] text-gray-400 block font-bold uppercase">
                OPA-Rego Policy Source
              </label>
              <textarea
                id="opa-rego-editor"
                data-testid="opa-rego-editor-textarea"
                value={regoSource}
                onChange={e => setRegoSource(e.target.value)}
                rows={16}
                spellCheck={false}
                className="w-full rounded-xl bg-black border border-gray-800 focus:border-indigo-500 p-3.5 text-[11px] leading-relaxed text-cyan-200 focus:outline-none resize-y"
              />
            </div>

            {/* Evaluation Verdict + Live Input */}
            <div className="space-y-3">
              <div
                data-testid="rego-evaluation-verdict"
                className={`p-3.5 rounded-xl border space-y-2 ${
                  regoResult.verdict === 'PASS'
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : regoResult.verdict === 'WARN'
                    ? 'bg-amber-950/30 border-amber-500/40'
                    : 'bg-red-950/30 border-red-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white truncate">
                    Evaluation Verdict ({regoResult.policyPackage})
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                        regoResult.verdict === 'PASS'
                          ? 'bg-emerald-600 text-white'
                          : regoResult.verdict === 'WARN'
                          ? 'bg-amber-600 text-white'
                          : 'bg-red-600 text-white'
                      }`}
                    >
                      {regoResult.verdict}
                    </span>
                    <span className="text-[10px] text-gray-300">{regoResult.ruleCount} Rules</span>
                  </div>
                </div>

                {!regoResult.valid && (
                  <div className="flex items-start gap-2 text-red-300 text-[11px]">
                    <XCircle size={14} className="shrink-0 mt-0.5" />
                    <span>{regoResult.errorMessage}</span>
                  </div>
                )}

                {regoResult.valid && regoResult.findings.length === 0 && (
                  <div className="flex items-center gap-2 text-emerald-300 text-[11px]">
                    <CheckCircle2 size={14} />
                    <span>All rules passed against live systemic risk telemetry and compliance matrix.</span>
                  </div>
                )}

                {regoResult.findings.map(f => (
                  <div
                    key={f.id}
                    className={`p-2.5 rounded-lg border text-[11px] space-y-0.5 ${
                      f.severity === 'DENY'
                        ? 'bg-red-950/60 border-red-500/40 text-red-200'
                        : 'bg-amber-950/60 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <div className="font-bold">{f.severity}: {f.message}</div>
                    <div className="text-[10px] opacity-80">Expr: {f.expression}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-1">
                <span className="text-[10px] text-gray-400 font-bold uppercase block">
                  Live Telemetry &amp; Compliance JSON Input
                </span>
                <pre className="max-h-56 overflow-auto rounded-xl bg-black border border-gray-800 p-3 text-[10px] text-gray-300 leading-relaxed">
                  {JSON.stringify(liveRegoInput, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}

      {simMode === 'FRAMEWORKS' && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
            <div
              className={`p-4 rounded-xl border space-y-1 transition-all ${
                projectedSSys > 0.35
                  ? 'bg-red-950/20 border-red-500/40 text-red-200'
                  : projectedSSys > 0.3
                  ? 'bg-amber-950/20 border-amber-500/40 text-amber-200'
                  : 'bg-gray-900 border-gray-800 text-gray-200'
              }`}
            >
              <div className="flex justify-between items-center text-[10px] uppercase font-bold text-gray-400">
                <span>Projected Systemic Risk (S_sys)</span>
                {projectedSSys > baselineSSys ? (
                  <span className="text-red-400 flex items-center gap-0.5">
                    <TrendingUp size={12} /> +{(projectedSSys - baselineSSys).toFixed(3)}
                  </span>
                ) : (
                  <span className="text-emerald-400 flex items-center gap-0.5">
                    <TrendingDown size={12} /> 0.000
                  </span>
                )}
              </div>
              <div className="text-2xl font-bold font-mono text-white">{projectedSSys}</div>
              <div className="text-[10px] text-gray-400 flex justify-between">
                <span>Statutory Ceiling: 0.350</span>
                <span className={projectedSSys > 0.35 ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                  {projectedSSys > 0.35 ? 'BREACH PREDICTED' : 'NOMINAL'}
                </span>
              </div>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <div className="text-[10px] uppercase font-bold text-gray-400">Projected Compliance Score</div>
              <div className="text-2xl font-bold font-mono text-cyan-400">{projectedCompliancePct}%</div>
              <div className="text-[10px] text-gray-400 flex justify-between">
                <span>
                  Active Frameworks: {enabledFrameworks.length}/{frameworks.length}
                </span>
                <span className={projectedCompliancePct < 85 ? 'text-amber-400' : 'text-emerald-400'}>
                  {projectedCompliancePct >= 85 ? 'Statutory Pass' : 'Audit Finding'}
                </span>
              </div>
            </div>

            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <div className="text-[10px] uppercase font-bold text-gray-400">Basel III Capital Add-On</div>
              <div
                className={`text-2xl font-bold font-mono ${
                  capitalSurchargeBps > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {capitalSurchargeBps > 0 ? `+${capitalSurchargeBps} bps` : '0 bps'}
              </div>
              <div className="text-[10px] text-gray-400">
                {capitalSurchargeBps > 0 ? 'Pillar 2 capital penalty triggered' : 'Zero capital surcharge required'}
              </div>
            </div>
          </div>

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
                        <div
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center text-[9px] ${
                            fw.enabled ? 'bg-indigo-600 text-white' : 'border border-gray-700 bg-gray-950'
                          }`}
                        >
                          {fw.enabled && <CheckCircle2 size={10} />}
                        </div>
                        <span className="font-bold text-xs">{fw.shortCode}</span>
                      </div>
                      <p className="text-[11px] text-gray-400 font-sans mt-1">{fw.name}</p>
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

          {disabledFrameworks.length > 0 && (
            <div className="p-3.5 bg-amber-950/25 border border-amber-500/30 rounded-xl text-xs font-mono text-amber-200 flex items-start gap-2.5">
              <AlertTriangle size={16} className="text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <strong>Simulation Advisory: </strong>
                <span>
                  Muting <strong>{disabledFrameworks.map(f => f.shortCode).join(', ')}</strong> causes simulated S_sys to rise to{' '}
                  <strong>{projectedSSys}</strong>.
                  {projectedSSys > 0.35 &&
                    ' This breaches statutory ceilings, triggering mandatory G-SIFI capital surcharges and throttling automated market-making queues.'}
                </span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
