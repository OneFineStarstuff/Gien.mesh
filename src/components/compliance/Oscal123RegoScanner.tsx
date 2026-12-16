import React, { useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Play,
  Wrench,
  CheckCircle2,
  FileCode,
  RotateCcw,
} from 'lucide-react';
import {
  MOCK_OSCAL_123_ASSESSMENT_JSON,
  MOCK_OPA_REGO_POLICY,
  OSCAL123_PRESETS,
  Oscal123RegoScanReport,
  scanOscal123WithRego,
  applyOscal123Remediation,
} from '../../utils/oscal123RegoScanner.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';

export const Oscal123RegoScanner: React.FC = () => {
  const { logRegulatoryInteraction, addAlertToHistory, updateOscal123Report } = useGovernance();

  const [oscalJson, setOscalJson] = useState<string>(MOCK_OSCAL_123_ASSESSMENT_JSON);
  const [regoPolicy, setRegoPolicy] = useState<string>(MOCK_OPA_REGO_POLICY);
  const [scanReport, setScanReport] = useState<Oscal123RegoScanReport>(() =>
    scanOscal123WithRego(MOCK_OSCAL_123_ASSESSMENT_JSON, MOCK_OPA_REGO_POLICY)
  );
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleRunScan = (jsonOverride?: string, regoOverride?: string) => {
    const targetJson = jsonOverride ?? oscalJson;
    const targetRego = regoOverride ?? regoPolicy;
    const report = scanOscal123WithRego(targetJson, targetRego, new Date().toISOString());
    setScanReport(report);
    updateOscal123Report(report);

    if (!report.valid) {
      setStatusMessage(report.errorMessage || 'OSCAL 1.2.3 validation error.');
      logRegulatoryInteraction({
        source: 'OSCAL_SCANNER',
        action: 'OSCAL_FULL_SCAN',
        target: 'OSCAL-1.2.3',
        outcome: 'FAILED',
        summary: `OSCAL 1.2.3 + OPA-Rego scan rejected input: ${report.errorMessage}`,
      });
      return;
    }

    setStatusMessage(
      `Scan complete (${report.policyPackage}): ${report.compliantCount} COMPLIANT, ${report.nonCompliantCount} NON-COMPLIANT.`
    );

    logRegulatoryInteraction({
      source: 'OSCAL_SCANNER',
      action: 'OSCAL_FULL_SCAN',
      target: `OSCAL-1.2.3 (${report.policyPackage})`,
      outcome: report.nonCompliantCount > 0 ? 'WARNING' : 'PASSED',
      summary: `Evaluated ${report.totalControls} OSCAL 1.2.3 controls against OPA-Rego policy (${report.complianceRatePct}% compliant).`,
    });

    if (report.nonCompliantCount > 0) {
      const firstBreach = report.findings.find((f) => f.status === 'NON-COMPLIANT');
      if (firstBreach) {
        addAlertToHistory({
          sector: firstBreach.framework,
          shockVector: `OSCAL 1.2.3 Control Breach (${firstBreach.controlId})`,
          metricName: firstBreach.ruleId,
          breachValue: report.nonCompliantCount,
          thresholdCeiling: 0,
          severity: 'ELEVATED',
          status: 'ACTIVE',
          regulatoryCitation: firstBreach.framework,
          mitigationAction: firstBreach.remediationActionLabel ?? 'Apply OSCAL 1.2.3 Remediation',
        });
      }
    }
  };

  const handleTriggerRemediation = (controlId: string) => {
    const { updatedJson, patched } = applyOscal123Remediation(oscalJson, controlId, regoPolicy);
    if (!patched) return;
    setOscalJson(updatedJson);
    const updatedReport = scanOscal123WithRego(updatedJson, regoPolicy, new Date().toISOString());
    setScanReport(updatedReport);
    updateOscal123Report(updatedReport);
    setStatusMessage(`Remediation applied for ${controlId}; control re-scanned as COMPLIANT.`);

    logRegulatoryInteraction({
      source: 'OSCAL_SCANNER',
      action: 'OSCAL_REMEDIATION',
      target: controlId,
      outcome: 'PASSED',
      summary: `Applied OPA-Rego remediation patch to OSCAL 1.2.3 finding ${controlId}.`,
    });
  };

  const handleRemediateAll = () => {
    const nonCompliantIds = scanReport.findings
      .filter((f) => f.status === 'NON-COMPLIANT')
      .map((f) => f.controlId);
    if (nonCompliantIds.length === 0) return;

    let currentJson = oscalJson;
    for (const id of nonCompliantIds) {
      currentJson = applyOscal123Remediation(currentJson, id, regoPolicy).updatedJson;
    }
    setOscalJson(currentJson);
    const updatedReport = scanOscal123WithRego(currentJson, regoPolicy, new Date().toISOString());
    setScanReport(updatedReport);
    updateOscal123Report(updatedReport);
    setStatusMessage(`Applied remediation across ${nonCompliantIds.length} controls; 100% COMPLIANT.`);

    logRegulatoryInteraction({
      source: 'OSCAL_SCANNER',
      action: 'OSCAL_REMEDIATION',
      target: nonCompliantIds.join(', '),
      outcome: 'PASSED',
      summary: `Bulk remediated ${nonCompliantIds.length} OSCAL 1.2.3 controls.`,
    });
  };

  const handleLoadPreset = (presetId: string) => {
    const found = OSCAL123_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setOscalJson(found.json);
    setRegoPolicy(found.rego);
    handleRunScan(found.json, found.rego);
  };

  return (
    <div
      data-testid="oscal-123-rego-scanner"
      className="space-y-6 bg-gray-950 border border-gray-800 rounded-xl p-6"
    >
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-gray-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
              <FileCode size={18} className="text-indigo-400 shrink-0" aria-hidden="true" />
              <span>OSCAL 1.2.3 + OPA-Rego Compliance Scanning Engine</span>
            </h2>
            <span className="text-xs font-mono text-cyan-400">
              Schema v1.2.3 · Simulated Assessment
            </span>
          </div>
          <p className="text-xs text-gray-400 font-sans mt-1">
            Evaluate an editable OSCAL 1.2.3 assessment JSON payload against an OPA-Rego policy snippet and trigger automated control remediation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {OSCAL123_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadPreset(preset.id)}
              className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-700 text-xs font-mono transition-colors whitespace-nowrap shrink-0"
            >
              {preset.label}
            </button>
          ))}

          <button
            type="button"
            data-testid="run-oscal-123-scan-btn"
            onClick={() => handleRunScan()}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Play size={14} aria-hidden="true" />
            <span>Run Compliance Scan</span>
          </button>

          {scanReport.valid && scanReport.nonCompliantCount > 0 && (
            <button
              type="button"
              data-testid="remediate-all-oscal-123-btn"
              onClick={handleRemediateAll}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-colors whitespace-nowrap shrink-0"
            >
              <Wrench size={14} aria-hidden="true" />
              <span>Remediate All ({scanReport.nonCompliantCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Status Notification */}
      {statusMessage && (
        <div
          role={scanReport.valid ? 'status' : 'alert'}
          data-testid="oscal-123-scan-status"
          className={`p-3 rounded-lg border text-xs font-mono flex items-center justify-between gap-2 ${
            scanReport.valid
              ? scanReport.nonCompliantCount === 0
                ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                : 'bg-amber-950/35 border-amber-500/40 text-amber-200'
              : 'bg-red-950/40 border-red-500/40 text-red-200'
          }`}
        >
          <span className="flex items-center gap-2">
            {scanReport.valid && scanReport.nonCompliantCount === 0 ? (
              <CheckCircle2 size={15} className="text-emerald-400 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle size={15} className="text-amber-400 shrink-0" aria-hidden="true" />
            )}
            <span>{statusMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => handleLoadPreset('DEFAULT_BREACHES')}
            className="text-gray-300 hover:text-white inline-flex items-center gap-1 underline shrink-0"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>Reset Mock</span>
          </button>
        </div>
      )}

      {/* Editable OSCAL 1.2.3 JSON & OPA-Rego Policy Snippet */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label
            htmlFor="oscal-123-json-input"
            className="block text-xs font-mono font-semibold text-gray-200"
          >
            OSCAL 1.2.3 Assessment Results JSON
          </label>
          <textarea
            id="oscal-123-json-input"
            data-testid="oscal-123-json-textarea"
            value={oscalJson}
            onChange={(e) => setOscalJson(e.target.value)}
            rows={12}
            spellCheck={false}
            className="w-full rounded-lg bg-black border border-gray-800 focus:border-indigo-500 p-3 font-mono text-[11px] text-gray-200 leading-relaxed focus:outline-none"
          />
        </div>

        <div className="space-y-2">
          <label
            htmlFor="oscal-123-rego-input"
            className="block text-xs font-mono font-semibold text-gray-200"
          >
            OPA-Rego Policy Snippet (Threshold Gate)
          </label>
          <textarea
            id="oscal-123-rego-input"
            data-testid="oscal-123-rego-textarea"
            value={regoPolicy}
            onChange={(e) => setRegoPolicy(e.target.value)}
            rows={12}
            spellCheck={false}
            className="w-full rounded-lg bg-black border border-gray-800 focus:border-cyan-500 p-3 font-mono text-[11px] text-cyan-200 leading-relaxed focus:outline-none"
          />
        </div>
      </div>

      {/* Scan Summary Metrics */}
      {scanReport.valid && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs">
            <div className="p-3.5 rounded-lg bg-gray-900 border border-gray-800">
              <div className="text-gray-400 text-[11px]">OSCAL Schema Version</div>
              <div className="text-lg font-bold text-white tabular-nums mt-0.5">
                {scanReport.oscalVersion}
              </div>
              <div className="text-[11px] text-gray-500 truncate">{scanReport.policyPackage}</div>
            </div>

            <div className="p-3.5 rounded-lg bg-gray-900 border border-gray-800">
              <div className="text-gray-400 text-[11px]">Compliant Controls</div>
              <div
                data-testid="oscal-123-compliant-count"
                className="text-lg font-bold text-emerald-400 tabular-nums mt-0.5"
              >
                {scanReport.compliantCount} / {scanReport.totalControls}
              </div>
              <div className="text-[11px] text-gray-500">OPA Allow Gate Passed</div>
            </div>

            <div className="p-3.5 rounded-lg bg-gray-900 border border-gray-800">
              <div className="text-gray-400 text-[11px]">Non-Compliant Controls</div>
              <div
                data-testid="oscal-123-noncompliant-count"
                className={`text-lg font-bold tabular-nums mt-0.5 ${
                  scanReport.nonCompliantCount > 0 ? 'text-red-400' : 'text-emerald-400'
                }`}
              >
                {scanReport.nonCompliantCount}
              </div>
              <div className="text-[11px] text-gray-500">Remediation Triggers Ready</div>
            </div>

            <div className="p-3.5 rounded-lg bg-gray-900 border border-gray-800">
              <div className="text-gray-400 text-[11px]">Compliance Rate</div>
              <div className="text-lg font-bold text-indigo-300 tabular-nums mt-0.5">
                {scanReport.complianceRatePct}%
              </div>
              <div className="text-[11px] text-gray-500 truncate">
                Audit {scanReport.policyAuditHash.slice(0, 14)}…
              </div>
            </div>
          </div>

          {/* Scan Findings List */}
          <div className="overflow-x-auto border border-gray-800 rounded-xl">
            <table className="w-full text-left font-mono text-xs border-collapse">
              <thead>
                <tr className="bg-gray-900 border-b border-gray-800 text-gray-400 text-[11px]">
                  <th className="py-2.5 px-3">Control</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Rego Rule &amp; Observed</th>
                  <th className="py-2.5 px-3">Threshold</th>
                  <th className="py-2.5 px-3 text-right">Remediation Trigger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/80 text-gray-200">
                {scanReport.findings.map((finding) => {
                  const isCompliant = finding.status === 'COMPLIANT';
                  return (
                    <tr
                      key={finding.controlId}
                      data-testid={`oscal-123-row-${finding.controlId}`}
                      className="hover:bg-gray-900/50 transition-colors"
                    >
                      <td className="py-3 px-3 align-top">
                        <div className="font-bold text-white">{finding.controlId}</div>
                        <div className="font-sans text-xs text-gray-300 mt-0.5">{finding.title}</div>
                        <div className="text-[11px] text-gray-500 mt-0.5">{finding.framework}</div>
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[11px] font-bold ${
                            isCompliant
                              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                              : 'bg-red-500/15 text-red-300 border-red-500/40'
                          }`}
                        >
                          {isCompliant ? (
                            <ShieldCheck size={12} aria-hidden="true" />
                          ) : (
                            <AlertTriangle size={12} aria-hidden="true" />
                          )}
                          <span>{finding.status}</span>
                        </span>
                      </td>

                      <td className="py-3 px-3 align-top">
                        <div className="text-cyan-300">{finding.ruleId}</div>
                        <div className="text-gray-200 tabular-nums mt-0.5">{finding.observedDisplay}</div>
                        {finding.breachReason && (
                          <div className="text-[11px] font-sans text-red-300 mt-1">
                            {finding.breachReason}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 align-top whitespace-nowrap tabular-nums text-gray-300">
                        {finding.expectedDisplay}
                      </td>

                      <td className="py-3 px-3 align-top text-right whitespace-nowrap">
                        {isCompliant ? (
                          <span className="text-emerald-400 text-[11px] inline-flex items-center gap-1">
                            <CheckCircle2 size={13} aria-hidden="true" />
                            <span>Verified</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            data-testid={`remediate-oscal-123-${finding.controlId}`}
                            onClick={() => handleTriggerRemediation(finding.controlId)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-bold transition-colors whitespace-nowrap"
                          >
                            <Wrench size={12} aria-hidden="true" />
                            <span>Trigger Remediation</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};
