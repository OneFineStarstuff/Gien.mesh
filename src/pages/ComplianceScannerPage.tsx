import React, { useState } from 'react';
import { ComplianceScanner } from '../components/compliance/ComplianceScanner.tsx';
import { IaCManifestScanner } from '../components/compliance/IaCManifestScanner.tsx';
import { ScannerTestRunner } from '../components/compliance/ScannerTestRunner.tsx';
import { SecurityScoreTrendChart } from '../components/compliance/SecurityScoreTrendChart.tsx';
import { RegulatoryAuditLog } from '../components/compliance/RegulatoryAuditLog.tsx';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { runOscalScan, OscalScanSummary } from '../utils/oscalScanner.ts';
import { evaluateIaCManifest, IaCScanReport, SAMPLE_IAC_MANIFESTS } from '../utils/iacRegoScanner.ts';
import {
  buildSignedScannerAuditArtifact,
  downloadSignedScannerJson,
  exportScannerSignedPdfReport,
} from '../utils/scannerAuditExport.ts';
import { exportSecurityComplianceDossierPdf } from '../utils/securityComplianceDossierPdf.ts';
import {
  ArrowLeft,
  Printer,
  FileJson,
  FileCheck2,
  FileText,
  Lock,
  Radar,
  ClipboardList,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const ComplianceScannerPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    state,
    liveAgents,
    liveRiskIndices,
    pqcLedgerTelemetry,
    oscal123Report,
    triggerExportToast,
    regulatoryAuditLog,
    logRegulatoryInteraction,
    awardGovernanceActivity,
  } = useGovernance();

  const [activeTab, setActiveTab] = useState<'SCANNER' | 'AUDIT_LOG'>('SCANNER');
  const [oscalSummary, setOscalSummary] = useState<OscalScanSummary>(() =>
    runOscalScan(liveAgents, liveRiskIndices)
  );
  const [iacReport, setIacReport] = useState<IaCScanReport>(() =>
    evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[0].content)
  );

  const handleExportSignedPdfArtifact = () => {
    const filename = exportScannerSignedPdfReport({
      oscalSummary,
      iacReport,
      signerRole: state.role,
      evaluationWindow: state.evaluationWindow,
    });
    triggerExportToast('Signed Scanner Vulnerability Report', 'PDF', filename);
  };

  const handleExportFormattedAssessmentDossier = () => {
    const { filename, payload } = exportSecurityComplianceDossierPdf({
      oscalSummary,
      iacReport,
      oscal123Report,
      riskIndices: liveRiskIndices,
      agents: liveAgents,
      pqcLedgerTelemetry,
      signerRole: state.role,
      governancePhase: state.phase,
      evaluationWindow: state.evaluationWindow,
    });
    logRegulatoryInteraction({
      source: 'OSCAL_SCANNER',
      action: 'MATRIX_EXPORT',
      target: filename,
      outcome: payload.postureMetrics.criticalDeviations > 0 ? 'WARNING' : 'PASSED',
      summary: `Exported formatted Security & Compliance Assessment PDF Dossier (${payload.postureMetrics.overallSecurityPosturePct}% composite posture, ${payload.actionPlan.length} priority action items).`,
    });
    awardGovernanceActivity({
      id: 'ACT_SCANNER_PDF_DOSSIER',
      category: 'GOVERNANCE_REVIEW',
      label: 'Exported formatted Scanner Security & Compliance PDF dossier',
      points: 75,
    });
    triggerExportToast('Security & Compliance Assessment PDF Dossier', 'PDF', filename);
  };

  const handlePrintPdfReport = () => {
    triggerExportToast(
      'Printable Scanner Audit Dossier',
      'PDF',
      `GIEN-Printable-Scanner-Report-${new Date().toISOString().slice(0, 10)}.pdf`
    );
    window.print();
  };

  const handleExportSignedJsonArtifact = () => {
    const artifact = buildSignedScannerAuditArtifact({
      oscalSummary,
      iacReport,
      signerRole: state.role,
      evaluationWindow: state.evaluationWindow,
    });
    const filename = downloadSignedScannerJson(artifact);
    triggerExportToast('ML-DSA-65 Signed Scanner Audit Artifact', 'JSON', filename);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Top Action & Export Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-gray-800 no-print">
        <div className="flex items-center gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => navigate('/compliance')}
            className="flex items-center gap-1.5 text-xs font-mono text-gray-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Back to Compliance Matrix</span>
          </button>

          <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            OPA-REGO &amp; OSCAL 1.1.2 ENGINE
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportSignedJsonArtifact}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-cyan-300 border border-cyan-500/30 text-xs font-mono font-semibold transition-all whitespace-nowrap shrink-0"
            title="Export ML-DSA-65 signed JSON audit trail of OSCAL and OPA-Rego findings"
          >
            <FileJson size={13} />
            <span>Export Signed JSON</span>
          </button>

          <button
            type="button"
            onClick={handleExportFormattedAssessmentDossier}
            data-testid="export-security-compliance-dossier-pdf"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-bold transition-all shadow-md shadow-indigo-600/20 whitespace-nowrap shrink-0"
            title="Export full Security & Compliance Assessment Dossier (OSCAL 1.1.2/1.2.3, OPA-Rego, ASA Drift & FIPS 204 Seal) as formatted PDF"
          >
            <FileText size={13} />
            <span>Export PDF Dossier</span>
          </button>

          <button
            type="button"
            onClick={handleExportSignedPdfArtifact}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold transition-all shadow-md shadow-emerald-600/20 whitespace-nowrap shrink-0"
            title="Generate PQC-signed downloadable PDF compliance report"
          >
            <FileCheck2 size={13} />
            <span>Download Signed PDF</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdfReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-200 border border-gray-700 text-xs font-mono font-semibold transition-all whitespace-nowrap shrink-0"
            title="Print formatted compliance vulnerability report via browser print-to-PDF"
          >
            <Printer size={13} className="text-indigo-400" />
            <span>Print Report</span>
          </button>
        </div>
      </div>

      {/* Section Switcher Tabs: Scanner & Remediation vs Audit Trail */}
      <div
        className="flex items-center gap-2 bg-gray-900/90 p-1.5 rounded-xl border border-gray-800 font-mono text-xs w-fit no-print"
        role="tablist"
        aria-label="Compliance Scanner Workspace Tabs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'SCANNER'}
          onClick={() => setActiveTab('SCANNER')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold transition-all ${
            activeTab === 'SCANNER'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Radar size={14} />
          <span>Scanner &amp; Remediation</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'AUDIT_LOG'}
          onClick={() => setActiveTab('AUDIT_LOG')}
          className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold transition-all ${
            activeTab === 'AUDIT_LOG'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <ClipboardList size={14} />
          <span>Audit Trail</span>
          <span className="px-1.5 py-0.2 rounded bg-black/30 text-[10px] tabular-nums">
            {regulatoryAuditLog.length}
          </span>
        </button>
      </div>

      {/* Print-Only Formal Vulnerability & Compliance Summary (Used during Print-to-PDF) */}
      <section className="hidden print:block print-document p-6 rounded-xl space-y-4">
        <div className="flex items-center justify-between border-b border-gray-300 pb-3">
          <div>
            <h1 className="text-xl font-bold">GIEN Compliance Scanner — Printable Audit Report</h1>
            <p className="text-xs font-mono">
              Signer Role: {state.role} | Phase: {state.phase} | Window: {state.evaluationWindow}
            </p>
          </div>
          <div className="text-xs font-mono flex items-center gap-1">
            <Lock size={12} />
            <span>NIST FIPS 204 ML-DSA-65</span>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3 text-xs font-mono">
          <div>OSCAL Compliance: <strong>{oscalSummary.overallComplianceRate}%</strong></div>
          <div>Open Deviations: <strong>{oscalSummary.deviationsCount}</strong></div>
          <div>IaC OPA Verdict: <strong>{iacReport.overallVerdict}</strong></div>
          <div>IaC Policy Score: <strong>{iacReport.complianceScorePct}%</strong></div>
        </div>
      </section>

      {activeTab === 'AUDIT_LOG' ? (
        <RegulatoryAuditLog />
      ) : (
        <>
          {/* 30-Day Recharts Security Score Improvement Line Chart */}
          <SecurityScoreTrendChart liveSecurityScore={oscalSummary.overallComplianceRate} />

          {/* OPA-Rego Infrastructure-as-Code Manifest Scanner */}
          <IaCManifestScanner onReportChange={setIacReport} />

          {/* Engineer Manual OPA Policy Unit Test Runner (JSON Results) */}
          <ScannerTestRunner />

          {/* Continuous Runtime OSCAL & Drift Compliance Scanner */}
          <ComplianceScanner standalone onScanComplete={setOscalSummary} />
        </>
      )}
    </div>
  );
};
