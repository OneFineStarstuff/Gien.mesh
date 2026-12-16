import React, { useMemo, useState } from 'react';
import {
  SANDBOX_SCENARIOS,
  SandboxScenarioId,
  runTlaInvariantProofEngine,
} from '../../utils/tlaInvariantSandbox.ts';
import { CodeBlock } from '../common/CodeBlock.tsx';
import {
  FlaskConical,
  CheckCircle2,
  XCircle,
  RotateCcw,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  Cpu,
} from 'lucide-react';

export const ConstitutionalInvariantSandbox: React.FC = () => {
  const [activeScenarios, setActiveScenarios] = useState<SandboxScenarioId[]>([]);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PASS' | 'FAIL'>('ALL');
  const [expandedInvariantId, setExpandedInvariantId] = useState<string | null>(null);

  const report = useMemo(
    () => runTlaInvariantProofEngine(activeScenarios),
    [activeScenarios]
  );

  const toggleScenario = (scenarioId: SandboxScenarioId) => {
    setActiveScenarios((prev) =>
      prev.includes(scenarioId)
        ? prev.filter((id) => id !== scenarioId)
        : [...prev, scenarioId]
    );
  };

  const applyAllScenarios = () => {
    setActiveScenarios(SANDBOX_SCENARIOS.map((s) => s.id));
  };

  const resetScenarios = () => {
    setActiveScenarios([]);
    setStatusFilter('ALL');
    setExpandedInvariantId(null);
  };

  const filteredResults = useMemo(() => {
    if (statusFilter === 'ALL') return report.results;
    return report.results.filter((r) => r.status === statusFilter);
  }, [report.results, statusFilter]);

  return (
    <section
      aria-label="Constitutional Invariant Sandbox"
      data-testid="constitutional-invariant-sandbox"
      className="bg-gray-900/95 border border-indigo-500/35 rounded-2xl p-5 space-y-5 shadow-xl"
    >
      {/* Sandbox Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-300">
              <FlaskConical size={18} />
            </div>
            <h2 className="text-lg font-extrabold text-white tracking-tight">
              Constitutional Invariant Sandbox (CI-001–CI-024)
            </h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 font-bold">
              MOCK TLA+ PROOF ENGINE
            </span>
          </div>
          <p className="text-xs text-gray-400 font-mono">
            Toggle hypothetical governance stress scenarios to evaluate symbolic Pass/Fail verdicts across all 24 CFE-1.0 constitutional invariants via {report.engineName}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
          <button
            type="button"
            onClick={applyAllScenarios}
            className="px-3 py-1.5 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-200 border border-red-500/40 font-semibold transition-colors"
          >
            Trigger All Scenarios
          </button>
          <button
            type="button"
            onClick={resetScenarios}
            disabled={activeScenarios.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 disabled:opacity-40 text-gray-200 border border-gray-700 font-semibold transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Baseline</span>
          </button>
        </div>
      </div>

      {/* Hypothetical Scenario Toggles */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-mono">
          <span className="text-gray-300 font-bold uppercase tracking-wider">
            Hypothetical Governance Stress Scenarios ({activeScenarios.length} active)
          </span>
          <span className="text-gray-400">
            Toggle any scenario to synthesize deterministic TLA+ counterexamples
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {SANDBOX_SCENARIOS.map((scenario) => {
            const isChecked = activeScenarios.includes(scenario.id);
            return (
              <label
                key={scenario.id}
                data-testid={`sandbox-scenario-${scenario.id}`}
                className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                  isChecked
                    ? 'bg-red-950/35 border-red-500/60 shadow-md shadow-red-950/30'
                    : 'bg-gray-950/80 border-gray-800 hover:border-indigo-500/40'
                }`}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleScenario(scenario.id)}
                  aria-label={scenario.label}
                  className="mt-1 h-4 w-4 rounded border-gray-600 bg-gray-900 text-red-500 focus:ring-indigo-500 shrink-0 cursor-pointer"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono font-bold text-indigo-300">
                      {scenario.code}
                    </span>
                    <span
                      className={`text-[9px] font-mono px-1.5 py-0.5 rounded font-bold border ${
                        scenario.severity === 'CRITICAL'
                          ? 'bg-red-500/20 text-red-300 border-red-500/40'
                          : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      }`}
                    >
                      {scenario.severity}
                    </span>
                  </div>
                  <div className="text-xs font-bold text-white leading-snug">
                    {scenario.label}
                  </div>
                  <div className="text-[11px] font-mono text-cyan-300/90">
                    {scenario.parameterSummary}
                  </div>
                  <p className="text-[11px] text-gray-400 leading-relaxed">
                    {scenario.description}
                  </p>
                  <div className="text-[10px] font-mono text-gray-400 pt-0.5">
                    Impacts: <span className="text-gray-200">{scenario.violatedInvariants.join(', ')}</span>
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      {/* TLA+ Proof Summary Strip */}
      <div
        data-testid="sandbox-pass-fail-summary"
        className={`p-4 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 font-mono text-xs ${
          report.overallStatus === 'PASS'
            ? 'bg-emerald-950/25 border-emerald-500/40'
            : 'bg-red-950/30 border-red-500/50'
        }`}
      >
        <div className="flex flex-wrap items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-xs border ${
              report.overallStatus === 'PASS'
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-red-500/20 text-red-200 border-red-500/50'
            }`}
          >
            {report.overallStatus === 'PASS' ? (
              <CheckCircle2 size={14} />
            ) : (
              <ShieldAlert size={14} />
            )}
            <span>ENGINE VERDICT: {report.overallStatus}</span>
          </span>

          <span className="text-emerald-300 font-bold tabular-nums">
            PASS: {report.passedCount} / {report.totalInvariants}
          </span>
          <span className="text-gray-600">|</span>
          <span className={`font-bold tabular-nums ${report.failedCount > 0 ? 'text-red-300' : 'text-gray-400'}`}>
            FAIL: {report.failedCount} / {report.totalInvariants}
          </span>
          <span className="text-gray-600 hidden sm:inline">|</span>
          <span className="text-gray-300 hidden sm:inline tabular-nums">
            <Cpu size={12} className="inline mr-1 text-cyan-400" />
            {report.totalStatesExplored.toLocaleString()} states ({report.verificationDurationMs}ms)
          </span>
        </div>

        {/* Status Filter Pills */}
        <div className="flex items-center gap-1 bg-gray-950 p-1 rounded-lg border border-gray-800">
          {(['ALL', 'FAIL', 'PASS'] as const).map((filterVal) => (
            <button
              key={filterVal}
              type="button"
              onClick={() => setStatusFilter(filterVal)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors ${
                statusFilter === filterVal
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {filterVal === 'ALL'
                ? `ALL (${report.totalInvariants})`
                : filterVal === 'PASS'
                ? `PASS (${report.passedCount})`
                : `FAIL (${report.failedCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* CI-001 through CI-024 Proof Verdict Matrix */}
      <div
        data-testid="sandbox-invariant-grid"
        className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
      >
        {filteredResults.map((item) => {
          const isFail = item.status === 'FAIL';
          const isExpanded = expandedInvariantId === item.id;

          return (
            <div
              key={item.id}
              data-testid={`sandbox-invariant-${item.id}`}
              className={`rounded-xl border p-3.5 space-y-2.5 transition-colors ${
                isFail
                  ? 'bg-red-950/25 border-red-500/50'
                  : 'bg-gray-950/75 border-gray-800 hover:border-emerald-500/35'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 font-mono">
                    <span className="text-[11px] font-bold px-1.5 py-0.5 rounded bg-indigo-950/70 text-indigo-300 border border-indigo-500/30">
                      {item.code}
                    </span>
                    <span className="text-[10px] text-gray-400 tabular-nums">
                      {item.proofLatencyMs}ms
                    </span>
                  </div>
                  <h3 className="text-xs font-bold text-white leading-snug">
                    {item.name}
                  </h3>
                </div>

                <span
                  data-testid={`sandbox-status-${item.id}`}
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-mono text-[11px] font-bold shrink-0 border ${
                    isFail
                      ? 'bg-red-500/20 text-red-200 border-red-400/50'
                      : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                  }`}
                >
                  {isFail ? <XCircle size={12} /> : <CheckCircle2 size={12} />}
                  <span>{item.status}</span>
                </span>
              </div>

              <p className="text-[11px] font-mono text-gray-300 leading-relaxed">
                {item.proofWitness}
              </p>

              {isFail && item.triggeredByScenarios.length > 0 && (
                <div className="text-[10px] font-mono text-red-300 bg-red-950/50 border border-red-500/30 rounded px-2 py-1">
                  Breach vectors: {item.triggeredByScenarios.join(', ')}
                </div>
              )}

              <div className="pt-1 flex items-center justify-between border-t border-gray-800/80 text-[10px] font-mono">
                <span className="text-gray-400 truncate">
                  {item.regulatoryMappings[0]}
                </span>
                <button
                  type="button"
                  onClick={() => setExpandedInvariantId(isExpanded ? null : item.id)}
                  className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 font-semibold shrink-0"
                >
                  <span>{isExpanded ? 'Hide Proof' : 'Inspect Proof'}</span>
                  {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                </button>
              </div>

              {isExpanded && (
                <div className="pt-2 border-t border-gray-800 space-y-2.5 text-[11px] font-mono">
                  <p className="font-sans text-gray-300 leading-relaxed">
                    {item.formalStatement}
                  </p>
                  <CodeBlock
                    code={item.tlaSpecification}
                    language="tla"
                    title={`${item.code.toLowerCase()}_theorem.tla`}
                  />
                  {item.counterexampleTrace && (
                    <div className="p-2.5 rounded-lg bg-red-950/50 border border-red-500/40 space-y-1 text-red-100">
                      <span className="text-[10px] font-bold uppercase text-red-300 block">
                        TLA+ Counterexample State Trace
                      </span>
                      {item.counterexampleTrace.map((step, i) => (
                        <div key={i} className="text-[10px] leading-relaxed">
                          {step}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
