import React, { useState } from 'react';
import {
  evaluateIaCManifest,
  IaCScanReport,
  SAMPLE_IAC_MANIFESTS,
} from '../../utils/iacRegoScanner.ts';
import {
  FileCode2,
  Play,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Terminal,
  Copy,
  Check,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';

interface IaCManifestScannerProps {
  onReportChange?: (report: IaCScanReport) => void;
}

export const IaCManifestScanner: React.FC<IaCManifestScannerProps> = ({ onReportChange }) => {
  const { triggerScannerAlert, addAlertToHistory, logRegulatoryInteraction } = useGovernance();
  const [manifestText, setManifestText] = useState<string>(SAMPLE_IAC_MANIFESTS[0].content);
  const [report, setReport] = useState<IaCScanReport>(() =>
    evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[0].content)
  );
  const [copiedRuleId, setCopiedRuleId] = useState<string | null>(null);

  const emitViolationAlertsIfAny = (nextReport: IaCScanReport) => {
    if (nextReport.failedCount === 0) return;
    const failedRules = nextReport.findings.filter(f => !f.passed);
    const hasCritical = failedRules.some(f => f.severity === 'CRITICAL');

    triggerScannerAlert({
      title: hasCritical ? 'Critical OPA-Rego Policy Violation' : 'IaC Policy Gate Failure',
      message: `${nextReport.failedCount} of ${nextReport.totalRules} OPA-Rego controls failed (${nextReport.complianceScorePct}% score) on ${nextReport.manifestFormat}.`,
      severity: hasCritical ? 'CRITICAL' : 'HIGH',
      source: 'OPA_REGO_IAC',
      ruleOrControlIds: failedRules.map(f => f.ruleId),
      citation: failedRules[0]?.frameworkCitation || 'Protocol SGR-028 / NIST FIPS 204',
    });

    addAlertToHistory({
      sector: 'IaC Deployment Pipeline',
      shockVector: `OPA-Rego Violation (${failedRules.map(f => f.ruleId).join(', ')})`,
      metricName: 'IaC Policy Compliance Score',
      breachValue: nextReport.complianceScorePct,
      thresholdCeiling: 100,
      severity: hasCritical ? 'CRITICAL' : 'BREACH',
      status: 'ACTIVE',
      regulatoryCitation: failedRules[0]?.frameworkCitation || 'DORA Art. 9 & NIS2 Art. 21',
      mitigationAction: failedRules[0]?.remediationHint || 'Patch manifest before deployment.',
    });
  };

  const handleScanManifest = () => {
    const nextReport = evaluateIaCManifest(manifestText);
    setReport(nextReport);
    onReportChange?.(nextReport);
    emitViolationAlertsIfAny(nextReport);
    logRegulatoryInteraction({
      source: 'IAC_REGO_SCANNER',
      action: 'IAC_REGO_SCAN',
      target: `${nextReport.manifestFormat} Manifest`,
      outcome: nextReport.overallVerdict === 'PASS' ? 'PASSED' : 'FAILED',
      summary: `OPA-Rego IaC scan verdict: ${nextReport.overallVerdict} (${nextReport.passedCount}/${nextReport.totalRules} rules passed, ${nextReport.complianceScorePct}%).`,
    });
  };

  const handleLoadSample = (content: string) => {
    setManifestText(content);
    const nextReport = evaluateIaCManifest(content);
    setReport(nextReport);
    onReportChange?.(nextReport);
    emitViolationAlertsIfAny(nextReport);
    logRegulatoryInteraction({
      source: 'IAC_REGO_SCANNER',
      action: 'IAC_REGO_SCAN',
      target: `${nextReport.manifestFormat} Sample Preset`,
      outcome: nextReport.overallVerdict === 'PASS' ? 'PASSED' : 'WARNING',
      summary: `Loaded & scanned preset manifest (${nextReport.passedCount}/${nextReport.totalRules} rules passed).`,
    });
  };

  const handleCopySnippet = (ruleId: string, snippet: string) => {
    navigator.clipboard?.writeText(snippet);
    setCopiedRuleId(ruleId);
    setTimeout(() => setCopiedRuleId(null), 1500);
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-5 font-sans shadow-xl">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <FileCode2 size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-lg font-bold text-white tracking-tight">
                OPA-Rego Infrastructure-as-Code Manifest Scanner
              </h3>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold border ${
                  report.overallVerdict === 'PASS'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-red-500/15 text-red-400 border-red-500/30'
                }`}
              >
                VERDICT: {report.overallVerdict} ({report.passedCount}/{report.totalRules} PASSED)
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Evaluate Kubernetes YAML, Terraform HCL, or JSON deployment manifests against GIEN OPA-Rego regulatory policies.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {SAMPLE_IAC_MANIFESTS.map(sample => (
            <button
              key={sample.id}
              type="button"
              onClick={() => handleLoadSample(sample.content)}
              className="px-2.5 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-800 transition-colors"
            >
              {sample.label}
            </button>
          ))}
        </div>
      </div>

      {/* Manifest Input + Live Pass/Fail Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-gray-300 font-bold">Submitted IaC Manifest ({report.manifestFormat})</span>
            <button
              type="button"
              onClick={handleScanManifest}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-md shadow-indigo-600/20 transition-all"
            >
              <Play size={13} />
              <span>Scan IaC Manifest</span>
            </button>
          </div>

          <textarea
            value={manifestText}
            onChange={e => setManifestText(e.target.value)}
            rows={15}
            spellCheck={false}
            aria-label="Infrastructure-as-Code Manifest Input"
            className="w-full bg-black border border-gray-800 rounded-xl p-3.5 text-xs font-mono text-cyan-300 focus:outline-none focus:border-indigo-500 leading-relaxed"
          />
        </div>

        {/* Pass / Fail Report */}
        <div className="lg:col-span-7 space-y-3">
          <div className="grid grid-cols-3 gap-3 font-mono text-xs">
            <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
              <span className="text-[10px] text-gray-400 uppercase block">Rules Passed</span>
              <span className="text-xl font-bold text-emerald-400">{report.passedCount}</span>
            </div>
            <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
              <span className="text-[10px] text-gray-400 uppercase block">Rules Failed</span>
              <span className={`text-xl font-bold ${report.failedCount > 0 ? 'text-red-400' : 'text-gray-400'}`}>
                {report.failedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
              <span className="text-[10px] text-gray-400 uppercase block">Policy Score</span>
              <span className="text-xl font-bold text-white">{report.complianceScorePct}%</span>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
            {report.findings.map(finding => (
              <div
                key={finding.ruleId}
                className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                  finding.passed
                    ? 'bg-emerald-950/15 border-emerald-500/30'
                    : 'bg-red-950/20 border-red-500/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-mono">
                    {finding.passed ? (
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0" />
                    ) : (
                      <XCircle size={15} className="text-red-400 shrink-0" />
                    )}
                    <span className="font-bold text-white">{finding.ruleId}</span>
                    <span className="text-gray-400">{finding.title}</span>
                  </div>
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold ${
                      finding.passed
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {finding.passed ? 'PASS' : `FAIL (${finding.severity})`}
                  </span>
                </div>

                <p className="text-gray-300 font-sans">{finding.message}</p>

                {!finding.passed && (
                  <div className="text-[11px] font-mono text-amber-300 bg-black/50 p-2 rounded border border-amber-500/20 flex items-center gap-1.5">
                    <ShieldAlert size={12} className="shrink-0" />
                    <span>Remediation: {finding.remediationHint}</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1 text-[10px] font-mono text-gray-400">
                  <span>{finding.frameworkCitation} • {finding.packageName}</span>
                  <button
                    type="button"
                    onClick={() => handleCopySnippet(finding.ruleId, finding.regoSnippet)}
                    className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300"
                  >
                    {copiedRuleId === finding.ruleId ? <Check size={11} /> : <Copy size={11} />}
                    <span>{copiedRuleId === finding.ruleId ? 'Copied Rego' : 'Copy Rego'}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
