import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { Role } from '../types/index.ts';
import { 
  TaggedDocument 
} from '../components/common/TaggedDocument.tsx';
import { MetricCard } from '../components/common/MetricCard.tsx';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ProgressBar } from '../components/common/ProgressBar.tsx';
import { SystemicRiskHeatmap } from '../components/charts/SystemicRiskHeatmap.tsx';
import { D3SystemicRiskHeatmap } from '../components/charts/D3SystemicRiskHeatmap.tsx';
import { RiskHeatmap } from '../components/charts/RiskHeatmap.tsx';
import { SystemicRiskTrendLine } from '../components/charts/SystemicRiskTrendLine.tsx';
import { LiveRiskIndicesBarChart } from '../components/charts/LiveRiskIndicesBarChart.tsx';
import { SystemicRiskHistory } from '../components/charts/SystemicRiskHistory.tsx';
import { RiskTrendAnalysisWidget } from '../components/charts/RiskTrendAnalysisWidget.tsx';
import { RealTimeD3TelemetryChart } from '../components/charts/RealTimeD3TelemetryChart.tsx';
import { DriftVelocity7DayChart } from '../components/charts/DriftVelocity7DayChart.tsx';
import { RegulatoryAlertTicker } from '../components/common/RegulatoryAlertTicker.tsx';
import { SectorInfluenceGraph } from '../components/charts/SectorInfluenceGraph.tsx';
import { StakeholderImpactHeatmap } from '../components/charts/StakeholderImpactHeatmap.tsx';
import { StakeholderPersona } from '../components/common/StakeholderPersona.tsx';
import { SensitiveDataMask } from '../components/common/SensitiveDataMask.tsx';
import { RAGHealthMonitor } from '../components/compliance/RAGHealthMonitor.tsx';
import { RAGDataAuditLog } from '../components/compliance/RAGDataAuditLog.tsx';
import { StakeholderActivityLog } from '../components/dashboard/StakeholderActivityLog.tsx';
import { RecentRiskAlerts } from '../components/dashboard/RecentRiskAlerts.tsx';
import { SystemDiagnostics } from '../components/dashboard/SystemDiagnostics.tsx';
import { SupervisoryMiniMap } from '../components/common/SupervisoryMiniMap.tsx';
import { RiskThresholdAssessmentModal } from '../components/common/RiskThresholdAssessmentModal.tsx';
import { RiskIndexLabel } from '../components/common/GlobalRiskIndexTooltip.tsx';
import { RagDocumentSample } from '../utils/ragTelemetry.ts';
import { 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  ShieldCheck, 
  Cpu, 
  Lock, 
  Binary, 
  GitBranch, 
  Scale, 
  FileText, 
  Infinity as InfinityIcon, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  Layers, 
  Server,
  Zap,
  ArrowRight,
  Activity,
  Eye,
  Sliders,
  BarChart3,
  Download,
  Printer,
  Network
} from 'lucide-react';
import { SUPERVISORY_FILING_REF, EVALUATION_WINDOW_DEFAULT } from '../data/mockData.ts';
import { GovernancePhaseSlider } from '../components/common/GovernancePhaseSlider.tsx';
import { HeatmapThresholdOverlay } from '../components/charts/HeatmapThresholdOverlay.tsx';
import { ZkVerificationBadge } from '../components/dashboard/ZkVerificationBadge.tsx';
import { SystemStatusCard } from '../components/dashboard/SystemStatusCard.tsx';
import { TelemetrySpringDials } from '../components/dashboard/TelemetrySpringDials.tsx';
import { DashboardNavigator } from '../components/dashboard/DashboardNavigator.tsx';
import { ActiveGovernanceOperationsFeed } from '../components/dashboard/ActiveGovernanceOperationsFeed.tsx';
import { ExecutiveComplianceSummary } from '../components/dashboard/ExecutiveComplianceSummary.tsx';
import { AlertRuleBuilder } from '../components/dashboard/AlertRuleBuilder.tsx';
import { WebSocketConnectionBadge } from '../components/common/WebSocketConnectionBadge.tsx';
import { RegulatorySearchGroundingPanel } from '../components/compliance/RegulatorySearchGroundingPanel.tsx';
import { exportDashboardToPdf, downloadTelemetryJsonReport } from '../utils/pdfExportUtil.ts';
import { triggerTelemetryCsvDownload } from '../utils/csvTelemetryExport.ts';
import { runOscalScan } from '../utils/oscalScanner.ts';
import { evaluateIaCManifest, SAMPLE_IAC_MANIFESTS } from '../utils/iacRegoScanner.ts';
import { exportSecurityComplianceDossierPdf } from '../utils/securityComplianceDossierPdf.ts';

export const DashboardPage: React.FC = () => {
  const { 
    state, 
    liveRiskIndices, 
    liveAgents, 
    crossSectorRisks,
    pqcLedgerTelemetry,
    preferences,
    setProfileModalOpen,
    setAlertHistoryDrawerOpen,
    setWebhookModalOpen,
    setRegressionModalOpen,
    alertHistory,
    oscal123Report,
    logRegulatoryInteraction,
    triggerExportToast,
    awardGovernanceActivity,
  } = useGovernance();
  const navigate = useNavigate();
  const [operationalOpen, setOperationalOpen] = useState(true);
  const [heatmapView, setHeatmapView] = useState<'D3_DOMAIN' | 'D3_MATRIX' | 'SECTOR_GRAPH' | 'BAR_CHART'>('D3_DOMAIN');
  const [viewMode, setViewMode] = useState<'FULL' | 'SIMPLIFIED'>(() =>
    state.role === 'EXECUTIVE' ? 'SIMPLIFIED' : 'FULL'
  );
  const [ragSamples, setRagSamples] = useState<RagDocumentSample[] | undefined>(undefined);

  useEffect(() => {
    setViewMode(state.role === 'EXECUTIVE' ? 'SIMPLIFIED' : 'FULL');
  }, [state.role]);

  const handleDownloadPdfReport = () => {
    if (typeof window !== 'undefined' && typeof window.print === 'function') {
      window.print();
    } else {
      exportDashboardToPdf({
        state,
        riskIndices: liveRiskIndices,
        agents: liveAgents,
        crossSectorRisks,
        filingRef: SUPERVISORY_FILING_REF
      });
    }
  };

  const handleDownloadReport = () => {
    const filename = downloadTelemetryJsonReport({
      state,
      riskIndices: liveRiskIndices,
      agents: liveAgents,
      crossSectorRisks,
      filingRef: SUPERVISORY_FILING_REF
    });
    triggerExportToast('System Risk Telemetry Report', 'JSON', filename);
  };

  const handleDownloadCsvSnapshot = () => {
    const res = triggerTelemetryCsvDownload({
      state,
      riskIndices: liveRiskIndices,
      agents: liveAgents,
      crossSectorRisks,
      pqcLedgerTelemetry,
      filingRef: SUPERVISORY_FILING_REF,
    });
    triggerExportToast('Telemetry Snapshot', 'CSV', res.filename);
  };

  const handleExportComplianceDossierPdf = () => {
    const oscalSummary = runOscalScan(liveAgents, liveRiskIndices);
    const iacReport = evaluateIaCManifest(SAMPLE_IAC_MANIFESTS[0].content);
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
      source: 'COMPLIANCE_MATRIX',
      action: 'MATRIX_EXPORT',
      target: filename,
      outcome: payload.postureMetrics.criticalDeviations > 0 ? 'WARNING' : 'PASSED',
      summary: `Exported regulatory compliance PDF briefing dossier (${payload.postureMetrics.overallSecurityPosturePct}% composite posture).`,
    });
    awardGovernanceActivity({
      id: 'ACT_DASHBOARD_PDF_DOSSIER',
      category: 'GOVERNANCE_REVIEW',
      label: 'Completed executive Security & Compliance PDF assessment',
      points: 75,
    });
    triggerExportToast('Regulatory Compliance PDF Dossier', 'PDF', filename);
  };

  // Role-tailored emphasis notice
  const roleNotices: Record<Role, { title: string; text: string; color: string }> = {
    REGULATOR: {
      title: 'Supervisory Authority College Directives (Confidential)',
      text: 'Filing SGR-028 is certified. PQC signatures match NIST FIPS 204 requirements. Full unredacted supervisory audit log access and ceiling enforcement powers active.',
      color: 'border-amber-500/30 bg-amber-950/20 text-amber-300'
    },
    FINANCIAL_INSTITUTION: {
      title: 'Financial Institution (G-SIFI / LFI) Risk Operations',
      text: 'Model risk governance (SR 11-7 / SR 26-2) active. AMD SEV-SNP TEE remote attestation valid. zkML model weight proofs verified for interbank clearing.',
      color: 'border-cyan-500/30 bg-cyan-950/20 text-cyan-300'
    },
    ENGINEER: {
      title: 'DevSecOps & Enclave Telemetry Priority',
      text: 'GIEN-ZTAI-02 patch cycle is at 94%. vkFMv2 to vkFMv3 verification key rotation is scheduled for block #1850000.',
      color: 'border-emerald-500/30 bg-emerald-950/20 text-emerald-300'
    },
    EXECUTIVE: {
      title: 'Enterprise AI Governance & Strategic Solvency',
      text: 'Systemic risk S_sys is nominal (0.242). Total mesh clearing exposure $2.84T with zero capital buffer add-ons triggered across G-SIFI network.',
      color: 'border-purple-500/30 bg-purple-950/20 text-purple-300'
    },
    RESEARCHER: {
      title: 'Educational Stakeholder & Formal Alignment Scholar',
      text: 'All 24 CFE-1.0 constitutional invariants verified via Apalache TLA+ model checks. Curriculum-grade telemetry, educational scenario simulations, and transparent public proofs active.',
      color: 'border-purple-500/30 bg-purple-950/20 text-purple-300'
    }
  };

  const currentNotice = roleNotices[state.role] || roleNotices.REGULATOR;

  return (
    <div className="space-y-6">
      {/* Page Title & Status Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Daily Supervisory Brief & Technical Dossier
            </h1>
            <StatusBadge status="NOMINAL" pulse size="sm" />
            <ZkVerificationBadge telemetry={pqcLedgerTelemetry} />
            <WebSocketConnectionBadge compact />
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            24-Hour Evaluation Window: <span className="text-white font-semibold">{state.evaluationWindow}</span> | Governance Mesh: <span className="text-indigo-400 font-bold">{state.phase}</span>
          </p>
        </div>

        {/* Action Buttons: View Mode Toggle, Download PDF Report & Supervisory Package */}
        <div className="flex flex-wrap items-center gap-2 no-print">
          {/* Full View / Simplified Supervisory View Toggle */}
          <div
            className="flex items-center bg-gray-900 border border-gray-800 rounded-lg p-0.5 text-xs font-mono"
            role="group"
            aria-label="Dashboard Telemetry Density Toggle"
          >
            <button
              type="button"
              onClick={() => setViewMode('FULL')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'FULL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Full View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('SIMPLIFIED')}
              className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                viewMode === 'SIMPLIFIED'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              Simplified Supervisory View
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadCsvSnapshot}
            data-testid="dashboard-download-csv"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-semibold shadow-lg shadow-cyan-600/20 transition-all font-mono whitespace-nowrap shrink-0"
            title="Export real-time telemetry snapshot metrics as a local CSV file for audits"
          >
            <Download size={14} />
            <span>Download CSV</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadReport}
            data-testid="dashboard-download-report"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-lg shadow-emerald-600/20 transition-all font-mono whitespace-nowrap shrink-0"
            title="Download current systemic risk telemetry indices as a JSON report"
          >
            <Download size={14} />
            <span>Download Report</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdfReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-100 border border-gray-700 hover:border-indigo-500/50 text-xs font-semibold transition-all font-mono whitespace-nowrap shrink-0"
            title="Print current supervisory dashboard view to PDF using index.css print styles"
          >
            <Printer size={14} className="text-cyan-400" />
            <span>Download PDF Report</span>
          </button>

          <button
            type="button"
            data-testid="dashboard-export-pdf-dossier-btn"
            onClick={handleExportComplianceDossierPdf}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-lg shadow-purple-600/20 transition-all font-mono whitespace-nowrap shrink-0"
            title="Generate full regulatory compliance briefing PDF dossier report"
          >
            <FileText size={14} />
            <span>Export PDF Dossier</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/submission-packages')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-lg shadow-indigo-600/20 transition-all font-mono"
          >
            <span>Supervisory Package</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </div>

      {/* Global Regulatory Wire Feed (Gemini Search Grounding) */}
      <RegulatoryAlertTicker />

      {/* Sticky Dashboard Navigator Mini-Map when dashboard contains many cards */}
      <DashboardNavigator viewMode={viewMode} />

      {/* Real-Time System Status Health Score, Spring Telemetry Dials & Diagnostics */}
      <div id="section-system-status" className="scroll-mt-32 space-y-6">
        <SystemStatusCard />
        <TelemetrySpringDials />
        <SystemDiagnostics />
      </div>

      {viewMode === 'SIMPLIFIED' && (
        <div className="p-3.5 rounded-xl border border-purple-500/30 bg-purple-950/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono text-purple-200">
          <div className="flex items-center gap-2">
            <Eye size={15} className="text-purple-400 shrink-0" />
            <span>
              <strong>Simplified Supervisory View Active:</strong> Non-essential operational telemetry, hardware enclave quotes, and Tier 2/3 drilldowns hidden for executive focus.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('FULL')}
            className="text-cyan-300 hover:text-cyan-200 underline shrink-0 text-left sm:text-right"
          >
            Switch to Full View
          </button>
        </div>
      )}

      {/* Timeline Slider for Shifting Between GIEN Governance Phases (VI-δ through Ω-GAR) */}
      {viewMode === 'FULL' && <GovernancePhaseSlider />}

      {/* Stakeholder Telemetry Profile & Progressive Disclosure Filter Bar */}
      <div className="bg-gray-900/60 border border-gray-800 rounded-xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-indigo-400">
            <Sliders size={13} />
            <span className="font-bold">Persona Profile:</span>
          </div>
          <span className="text-gray-300">
            Cadence: <span className="text-white font-semibold">{preferences.reportingFrequency.replace(/_/g, ' ')}</span>
          </span>
          <span className="text-gray-600 hidden sm:inline">•</span>
          <span className="text-gray-300 hidden sm:inline">
            Active Domains: <span className="text-cyan-400 font-semibold">{preferences.focusGovernanceDomains.length} / 8</span>
          </span>
          <span className="text-gray-600 hidden md:inline">•</span>
          <span className="text-gray-300 hidden md:inline">
            Sensitivity: <span className="text-amber-400 font-semibold">{preferences.thresholdSensitivity.replace(/_/g, ' ')}</span>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setProfileModalOpen(true)}
            className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 hover:underline"
          >
            <span>Customize Preferences</span>
            <ArrowRight size={11} />
          </button>
          <span className="text-gray-700">|</span>
          <button
            type="button"
            data-testid="dashboard-open-regression-btn"
            onClick={() => setRegressionModalOpen(true)}
            className="flex items-center gap-1 text-[11px] text-cyan-400 hover:text-cyan-300 hover:underline"
          >
            <span>Regression &amp; Comparison</span>
          </button>
          <span className="text-gray-700">|</span>
          <button
            type="button"
            data-testid="dashboard-open-webhook-btn"
            onClick={() => setWebhookModalOpen(true)}
            className="flex items-center gap-1 text-[11px] text-emerald-400 hover:text-emerald-300 hover:underline"
          >
            <span>Security Webhooks</span>
          </button>
          <span className="text-gray-700">|</span>
          <button
            type="button"
            onClick={() => setAlertHistoryDrawerOpen(true)}
            className="flex items-center gap-1 text-[11px] text-red-400 hover:text-red-300 hover:underline"
          >
            <span>Alert History ({alertHistory.filter(a => a.status === 'ACTIVE').length} active)</span>
          </button>
        </div>
      </div>

      {viewMode === 'FULL' && (
        <>
          {/* Stakeholder Persona Switcher & Role-Based Progressive Disclosure */}
          <StakeholderPersona variant="full" />

          {/* Sensitive Data Filtering & Supervisory Deliberation Panel */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-4 lg:p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
              <div className="flex items-center gap-2">
                <Lock size={16} className="text-amber-400" />
                <h3 className="text-sm font-bold text-white font-mono">
                  Sensitive Supervisory Intelligence & RBAC Filter Status
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
                  Active Persona: {state.role}
                </span>
                <span className="text-[10px] font-mono text-gray-400">
                  (Toggle persona above to see dynamic redacting)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 font-mono text-xs">
              {/* Regulatory Sanction Warnings */}
              <div className="p-3 bg-gray-950 border border-gray-800 rounded-lg space-y-1.5">
                <div className="text-[10px] text-gray-400 uppercase font-semibold flex items-center justify-between">
                  <span>Supervisory Action Directive</span>
                  <span className="text-[9px] text-amber-400">Regulator Only</span>
                </div>
                <SensitiveDataMask 
                  allowedPersonas={['REGULATOR']}
                  fieldLabel="Supervisory Disciplinary Directive"
                  maskedFallback="[CLASSIFIED SUPERVISORY DELIBERATION — REGULATOR ACCESS ONLY]"
                >
                  <div className="text-amber-300 font-semibold text-[11px] bg-amber-500/10 p-2.5 rounded-lg border border-amber-500/20">
                    DIRECTIVE SGR-028-D4: G-SIFI Clearing Node #042 issued formal inquiry for liquidity threshold drift. Supervisory college hearing set for 14:00 CET.
                  </div>
                </SensitiveDataMask>
              </div>

              {/* Model Weights & TEE Integrity */}
              <div className="p-3 bg-gray-950 border border-gray-800 rounded-lg space-y-1.5">
                <div className="text-[10px] text-gray-400 uppercase font-semibold flex items-center justify-between">
                  <span>Enclave Hardware Quote & zkML</span>
                  <span className="text-[9px] text-cyan-400">LFI / Regulator</span>
                </div>
                <SensitiveDataMask 
                  allowedPersonas={['FINANCIAL_INSTITUTION', 'REGULATOR']}
                  fieldLabel="TEE Enclave Quote"
                  abstractedForExecutive={
                    <div className="text-purple-300 font-semibold text-[11px] bg-purple-500/10 p-2.5 rounded-lg border border-purple-500/20">
                      AMD SEV-SNP Enclaves: 100% HEALTHY • Hardware Attestation Valid • Zero Violations
                    </div>
                  }
                  maskedFallback="[OPERATIONAL TELEMETRY MASKED FOR EXECUTIVE]"
                >
                  <div className="text-cyan-300 font-mono text-[10px] bg-cyan-500/10 p-2.5 rounded-lg border border-cyan-500/20 truncate">
                    QUOTE: 0x9f4a...b31c | CHIP: AMD EPYC 9654 | TCB_SVN: 0x08 | zkML: Halo2-KZG Valid
                  </div>
                </SensitiveDataMask>
              </div>

              {/* Board Capital Exposure */}
              <div className="p-3 bg-gray-950 border border-gray-800 rounded-lg space-y-1.5">
                <div className="text-[10px] text-gray-400 uppercase font-semibold flex items-center justify-between">
                  <span>Strategic Fiduciary Brief</span>
                  <span className="text-[9px] text-purple-400">Board Level</span>
                </div>
                <div className="text-emerald-300 font-semibold text-[11px] bg-emerald-500/10 p-2.5 rounded-lg border border-emerald-500/20">
                  Mesh Exposure: $2.84T • Capital Surplus: +340 bps • Risk Floor: Nominal (CI-002 Invariant Holds)
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Role-tailored advisory banner */}
      <div className={`p-4 rounded-xl border flex items-start gap-3 text-xs font-mono ${currentNotice.color}`}>
        <ShieldCheck size={18} className="shrink-0 mt-0.5" />
        <div>
          <span className="font-bold uppercase tracking-wider block mb-0.5">{currentNotice.title}</span>
          <p className="leading-relaxed opacity-90">{currentNotice.text}</p>
        </div>
      </div>

      {/* Tier 1: Executive Summary Panel with TaggedDocument & Executive Compliance Summary Donut */}
      <div id="section-executive-summary" className="scroll-mt-32 space-y-6">
      <TaggedDocument
        title="GIEN Planetary & Multiversal Governance Mesh 24h Executive Attestation"
        abstract="Executive evaluation of planetary AI governance, systemic risk propagation, cryptographic verification integrity, and supervisory college alignment for the 24-hour cycle ending 09:00 UTC."
        content={
          <div className="space-y-5">
            <p className="text-sm leading-relaxed text-gray-300">
              During the 24-hour evaluation cycle ending 09:00 UTC, the GIEN planetary mesh maintained an aggregate 
              compliance posture of <strong className="text-emerald-400 font-bold">92.4%</strong> across 20 international 
              and treaty-grade regulatory frameworks. The post-quantum Write-Once-Read-Many (WORM) Merkle-DAG ledger achieved 
              uninterrupted cryptographic continuity anchored with NIST FIPS 204 <span className="font-mono text-indigo-400">ML-DSA-65</span> signatures. 
              Zero breaches of CFE-1.0 Constitutional Invariants were recorded. Systemic risk score{' '}
              <RiskIndexLabel indexKey="S_sys" className="font-mono text-emerald-400 font-semibold">
                S_sys = 0.242
              </RiskIndexLabel>{' '}
              remained comfortably below the 0.350 regulatory threshold. (Telemetry figures labeled as synthetic deterministic simulation placeholders for supervisory validation.)
            </p>

            {/* Top-line 4-column Stat Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <MetricCard
                label="Cross-Reg Compliance"
                symbol="SCORE"
                value="92.4%"
                threshold="85%"
                status="COMPLIANT"
                trend={[90.1, 90.8, 91.5, 92.0, 92.4]}
                subtext="20 frameworks monitored"
                onClick={() => navigate('/compliance')}
              />
              <MetricCard
                label="Active Vulnerabilities"
                symbol="ZTAI-02"
                value="1"
                threshold="< 3"
                status="ELEVATED"
                trend={[5, 4, 3, 2, 1]}
                subtext="94% patched in RTEE"
                onClick={() => navigate('/cryptographic-integrity')}
              />
              <MetricCard
                label="PQC Ledger Integrity"
                symbol="WORM-DAG"
                value={`${pqcLedgerTelemetry.integrityPct.toFixed(pqcLedgerTelemetry.integrityPct === 100 ? 0 : 2)}%`}
                threshold="100%"
                status="NOMINAL"
                trend={[100, 100, 100, 100, pqcLedgerTelemetry.integrityPct]}
                subtext={`#${pqcLedgerTelemetry.blockHeight.toLocaleString()} blocks unbroken`}
                onClick={() => navigate('/cryptographic-integrity')}
              />
              <MetricCard
                label="Invariants Proved"
                symbol="CFE-1.0"
                value="24 / 24"
                threshold="24"
                status="VERIFIED"
                trend={[24, 24, 24, 24, 24]}
                subtext="TLA+ Apalache proofs"
                onClick={() => navigate('/constitutional')}
              />
            </div>

            {/* Supervisory College Transmission Status Row */}
            <div className="p-3.5 bg-gray-900 border border-gray-800 rounded-lg">
              <div className="text-[11px] font-mono text-gray-400 uppercase font-semibold mb-2 flex items-center justify-between">
                <span>Supervisory College Transmission Protocol Status (Filing {SUPERVISORY_FILING_REF})</span>
                <span className="text-emerald-400">4 of 5 Stages Complete</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 text-xs font-mono">
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span className="truncate">08:00 Archive Tx</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span className="truncate">Merkle Validation</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span className="truncate">ML-DSA Signature</span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 size={13} className="shrink-0" />
                  <span className="truncate">Bundle Derivation</span>
                </div>
                <div className="flex items-center gap-1.5 text-amber-400">
                  <Clock size={13} className="shrink-0 animate-spin" />
                  <span className="truncate">23:59 Seal Pending</span>
                </div>
              </div>
            </div>
          </div>
        }
      />
      <ExecutiveComplianceSummary />
      </div>

      {/* Risk Threshold Breach Assessment Modal & Active Breach Banner */}
      <RiskThresholdAssessmentModal />

      {/* Real-Time High-Severity Notifications Feed */}
      <RecentRiskAlerts />

      {/* Active Governance Operations Unified Feed (System Events, Compliance Findings, User Actions) */}
      <div id="section-active-operations" className="scroll-mt-40">
        <ActiveGovernanceOperationsFeed />
      </div>

      {/* Supervisory Telemetry Modules Interactive SVG Mini-Map */}
      <SupervisoryMiniMap />

      {/* Recharts 24h Risk Trend Analysis, Real-Time D3 Telemetry Stream & Live Indices */}
      <div id="section-risk-trends" className="scroll-mt-40 space-y-6">
        <RealTimeD3TelemetryChart />
        <RiskTrendAnalysisWidget />
        <AlertRuleBuilder />
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <SystemicRiskTrendLine />
          <LiveRiskIndicesBarChart />
        </div>
      </div>

      {/* 7-Day Historical Drift Velocity & 30-Day Historical G-SRI Recharts Trend */}
      <div id="section-historical-risk" className="scroll-mt-40 space-y-6">
        <DriftVelocity7DayChart />
        <SystemicRiskHistory />
      </div>

      {/* Real-Time RAG Health Monitor (with Embedded RAGStressTest) & Provenance Audit Log */}
      <div id="section-rag-health" className="space-y-6">
        <RAGHealthMonitor onSamplesChange={setRagSamples} />
        {viewMode === 'FULL' && <RAGDataAuditLog samples={ragSamples} />}
      </div>

      {/* Real-time Systemic Risk Heatmap (Full View Only) */}
      {viewMode === 'FULL' && (
        <div id="section-risk-heatmaps" className="space-y-3">
          {/* Real-time Regulatory Threshold Notification Overlay */}
          <HeatmapThresholdOverlay />

          <div className="flex justify-end">
            <div className="flex items-center gap-1 bg-gray-900 p-1 rounded-lg border border-gray-800 text-xs font-mono">
              <button
                onClick={() => setHeatmapView('D3_DOMAIN')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${
                  heatmapView === 'D3_DOMAIN'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Activity size={13} />
                <span>D3 Governance Domains</span>
              </button>
              <button
                onClick={() => setHeatmapView('D3_MATRIX')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${
                  heatmapView === 'D3_MATRIX'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Activity size={13} />
                <span>D3 Sector Fragility</span>
              </button>
              <button
                onClick={() => setHeatmapView('SECTOR_GRAPH')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${
                  heatmapView === 'SECTOR_GRAPH'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Network size={13} />
                <span>Shock Propagation Graph</span>
              </button>
              <button
                onClick={() => setHeatmapView('BAR_CHART')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md font-bold transition-all ${
                  heatmapView === 'BAR_CHART'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <BarChart3 size={13} />
                <span>Sector Telemetry Bars</span>
              </button>
            </div>
          </div>

          {heatmapView === 'D3_DOMAIN' && <RiskHeatmap />}
          {heatmapView === 'D3_MATRIX' && <D3SystemicRiskHeatmap />}
          {heatmapView === 'SECTOR_GRAPH' && <SectorInfluenceGraph />}
          {heatmapView === 'BAR_CHART' && <SystemicRiskHeatmap />}

          {/* Stakeholder Organizational Risk-Tolerance Impact Heatmap */}
          <StakeholderImpactHeatmap />
        </div>
      )}

      {/* Tier 2: Operational Status Summary (Expandable Accordion - Full View Only) */}
      {viewMode === 'FULL' && (
      <div id="section-operational-stacks" className="bg-gray-900/90 border border-gray-800 rounded-xl overflow-hidden">
        <button
          onClick={() => setOperationalOpen(!operationalOpen)}
          className="w-full px-6 py-4 flex items-center justify-between bg-gray-900 hover:bg-gray-850 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Cpu size={18} />
            </div>
            <div>
              <h3 className="text-sm lg:text-base font-bold text-white tracking-tight">
                Tier 2: Operational Governance Stacks & Vulnerability Telemetry
              </h3>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Sentinel v2.4, Omni-Sentinel v4.0, Unified SCP v3.0, StaR-MoE & GIEN-ZTAI-02 Status
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-gray-400">
            <span className="text-xs font-mono hidden sm:inline">
              {operationalOpen ? 'Collapse Operational Detail' : 'Expand Operational Detail'}
            </span>
            {operationalOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
          </div>
        </button>

        {operationalOpen && (
          <div className="p-6 border-t border-gray-800/80 space-y-6 bg-gray-950/40">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Sentinel AI Governance Stack v2.4 */}
              <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs font-mono">Sentinel v2.4</span>
                  <StatusBadge status="NOMINAL" />
                </div>
                <div className="space-y-1 text-xs font-mono text-gray-400">
                  <div className="flex justify-between"><span>Heartbeat:</span> <span className="text-emerald-400">0.8s ago</span></div>
                  <div className="flex justify-between"><span>Active Models:</span> <span className="text-white">1,024</span></div>
                  <div className="flex justify-between"><span>Avg Drift:</span> <span className="text-emerald-400">0.018</span></div>
                  <div className="flex justify-between"><span>Fairness:</span> <span className="text-indigo-400">99.4%</span></div>
                </div>
                <ProgressBar label="vkFMv2 → vkFMv3 Rotation" value={88} threshold={95} subtext="Verification Key Rotation" />
              </div>

              {/* Omni-Sentinel Governance Mesh v4.0 */}
              <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs font-mono">Omni-Sentinel v4.0</span>
                  <StatusBadge status="ELEVATED" />
                </div>
                <div className="space-y-1 text-xs font-mono text-gray-400">
                  <div className="flex justify-between"><span>Mesh Coherence:</span> <span className="text-emerald-400">99.82%</span></div>
                  <div className="flex justify-between"><span>Active Nodes:</span> <span className="text-white">9 Planetary</span></div>
                  <div className="flex justify-between"><span>Anomalies:</span> <span className="text-amber-400">2 (Drifting)</span></div>
                  <div className="flex justify-between"><span>Consensus:</span> <span className="text-emerald-400">100% Signed</span></div>
                </div>
                <ProgressBar label="Mesh Anomaly Containment" value={92} threshold={85} color="bg-amber-500" subtext="ASA-09 & ASA-12 Sandboxed" />
              </div>

              {/* Unified Supervisory Control Plane v3.0 */}
              <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs font-mono">SCP v3.0 Core</span>
                  <StatusBadge status="NOMINAL" />
                </div>
                <div className="space-y-1 text-xs font-mono text-gray-400">
                  <div className="flex justify-between"><span>Current Cycle:</span> <span className="text-white">Phase 3</span></div>
                  <div className="flex justify-between"><span>SLA Exceptions:</span> <span className="text-emerald-400">0 Critical</span></div>
                  <div className="flex justify-between"><span>Archive Seal:</span> <span className="text-indigo-400">Pre-Verified</span></div>
                  <div className="flex justify-between"><span>Regime:</span> <span className="text-emerald-400">{state.computeMode}</span></div>
                </div>
                <ProgressBar label="Daily Cycle Progress" value={65} subtext="14:00 UTC Exception Phase" />
              </div>
            </div>

            {/* Vulnerability GIEN-ZTAI-02 & StaR-MoE Routing */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-white text-xs font-mono">GIEN-ZTAI-02 Remediation</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/30">
                      HIGH SEVERITY
                    </span>
                  </div>
                  <span className="text-xs font-mono text-emerald-400 font-bold">94% CLOSED</span>
                </div>
                <p className="text-xs text-gray-400 font-mono leading-relaxed">
                  Zero-Trust AI-Interface microcode isolation leak identified in legacy vTPM driver. 
                  Patching applied across 962 of 1,024 RTEE clusters. Final Lunar L-04 validation in progress.
                </p>
                <ProgressBar label="Enclave Patch Completion" value={94} threshold={100} color="bg-emerald-500" subtext="Target Closure: 14:00 UTC" />
              </div>

              <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white text-xs font-mono">StaR-MoE Mixture-of-Experts Routing</span>
                  <span className="text-xs font-mono text-emerald-400 font-bold">σ = 0.02 (STABLE)</span>
                </div>
                <p className="text-xs text-gray-400 font-mono leading-relaxed">
                  Routing stability across 16 specialized governance experts. Minor routing oscillation in Ethical Constraint Expert resolved via local cache.
                </p>
                {/* Mini Expert Heatmap */}
                <div className="grid grid-cols-8 gap-1 pt-1">
                  {[85, 92, 78, 95, 88, 90, 84, 91, 89, 76, 94, 97, 82, 86, 93, 88].map((load, i) => (
                    <div
                      key={i}
                      className="h-6 rounded bg-indigo-950/80 border border-indigo-500/30 flex items-center justify-center text-[9px] font-mono text-indigo-300"
                      title={`Expert ${i + 1}: ${load}% load`}
                    >
                      E{i + 1}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
      )}

      {/* Tier 3: Technical Deep-Dive Navigation Grid (8 cards - Full View Only) */}
      {viewMode === 'FULL' && (
      <div id="section-deep-dive-modules">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base lg:text-lg font-bold text-white tracking-tight flex items-center gap-2">
            <Layers size={18} className="text-indigo-400" />
            Tier 3: Technical Deep-Dive Modules & Sub-Systems
          </h2>
          <span className="text-xs font-mono text-gray-500">8 Modules Available</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: 'Systemic Risk Telemetry',
              route: '/risk-indices',
              icon: Activity,
              desc: 'S_sys, G-SRI, C-SRI, p(doom), radar charts & agent drift table',
              badge: 'NOMINAL',
            },
            {
              title: 'Compliance Matrix',
              route: '/compliance',
              icon: ShieldCheck,
              desc: '20 frameworks, OSCAL 1.1.2 mapping & OPA-Rego policy code',
              badge: '92.4%',
            },
            {
              title: 'Cryptographic Integrity',
              route: '/cryptographic-integrity',
              icon: Lock,
              desc: 'PQC ledger, zkML proof pipeline & hardware TEE attestation',
              badge: 'PQC ACTIVE',
            },
            {
              title: 'Supervisory Digital Twin',
              route: '/digital-twin',
              icon: Binary,
              desc: 'Panels 13–15 deterministic stress-test replays & DRILL-042–045',
              badge: 'DETERMINISTIC',
            },
            {
              title: 'Governance Stacks',
              route: '/governance-stacks',
              icon: Cpu,
              desc: 'Sentinel v2.4, Omni-Sentinel v4.0 & Control Domains 01–10',
              badge: 'OPERATIONAL',
            },
            {
              title: 'Scenario Simulator',
              route: '/scenario-planner',
              icon: GitBranch,
              desc: 'Interactive phase transition & Ω-GAR dissolution arc simulator',
              badge: 'SIMULATOR',
            },
            {
              title: 'Constitutional Architecture',
              route: '/constitutional',
              icon: Scale,
              desc: 'Invariants CI-001–024, TLA+ specs & Infinity Pillars I–VII',
              badge: '24 PROVED',
            },
            {
              title: 'Submission Package Builder',
              route: '/submission-packages',
              icon: FileText,
              desc: 'Regulator-ready XML/PDF export & college transmission protocol',
              badge: 'BUILDER',
            },
          ].map(module => {
            const Icon = module.icon;
            return (
              <div
                key={module.route}
                onClick={() => navigate(module.route)}
                className="group p-4 bg-gray-900 border border-gray-800 hover:border-indigo-500/60 rounded-xl cursor-pointer transition-all hover:shadow-xl hover:shadow-indigo-500/5 hover:-translate-y-1 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-800 text-gray-300 border border-gray-700 group-hover:border-indigo-500/40">
                      {module.badge}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors">
                    {module.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-1.5 leading-relaxed font-sans">
                    {module.desc}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-gray-800/80 flex items-center justify-between text-xs font-mono text-indigo-400 group-hover:text-indigo-300">
                  <span>Enter Module</span>
                  <ChevronDown size={14} className="-rotate-90 group-hover:translate-x-1 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
      )}

      {/* Stakeholder Profile Modification Audit Log (Chronological Scrollable Timeline - Full View Only) */}
      {viewMode === 'FULL' && (
        <StakeholderActivityLog maxItems={25} />
      )}

      {/* Real-Time Regulatory Search Grounding Panel (NIST & EU AI Act) */}
      <RegulatorySearchGroundingPanel />

      {/* Filing Reference Block */}
      <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl font-mono text-xs text-gray-400 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pb-2 border-b border-gray-800 text-gray-300">
          <div className="flex items-center gap-2">
            <Lock size={14} className="text-indigo-400" />
            <span className="font-bold text-white">Supervisory Corpus Filing Manifest: {SUPERVISORY_FILING_REF}</span>
          </div>
          <span className="text-emerald-400 font-semibold">STATUS: ARCHIVE_SEALED</span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-[11px] pt-1">
          <div><span className="text-gray-500">Manifest Hash:</span> <span className="text-gray-300 truncate block">0x8f2e9a71b4c3e80d21a9f0e4b8d7...</span></div>
          <div><span className="text-gray-500">Merkle Root:</span> <span className="text-gray-300 truncate block">0xbc1142e098a7654321fedcba0987...</span></div>
          <div><span className="text-gray-500">PQC Algorithm:</span> <span className="text-indigo-400 block font-bold">ML-DSA-65 (NIST FIPS 204)</span></div>
          <div><span className="text-gray-500">Signatory:</span> <span className="text-cyan-400 block truncate">Supervisory Agent Omega-1</span></div>
        </div>
      </div>

    </div>
  );
};
