import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { 
  CONTROL_DOMAINS, 
  FRAMEWORKS 
} from '../data/mockData.ts';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { 
  ControlDomain, 
  FrameworkMapping, 
  Status, 
  ComplianceCellData 
} from '../types/index.ts';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ExpandableComplianceDetailDrawer } from '../components/compliance/ExpandableComplianceDetailDrawer.tsx';
import { ProgressBar } from '../components/common/ProgressBar.tsx';
import { OscalComplianceTimeline } from '../components/charts/OscalComplianceTimeline.tsx';
import { AutomatedCitationsEngine } from '../components/compliance/AutomatedCitationsEngine.tsx';
import { RegulatoryInsightSidebar } from '../components/compliance/RegulatoryInsightSidebar.tsx';
import { ComplianceScanner } from '../components/compliance/ComplianceScanner.tsx';
import { Oscal123RegoScanner } from '../components/compliance/Oscal123RegoScanner.tsx';
import { OSCALValidator } from '../components/compliance/OSCALValidator.tsx';
import { GovernancePolicySimulator } from '../components/compliance/GovernancePolicySimulator.tsx';
import { ComplianceAuditLog } from '../components/compliance/ComplianceAuditLog.tsx';
import { RegulatoryAuditLog } from '../components/compliance/RegulatoryAuditLog.tsx';
import { AuditLogStorage } from '../components/compliance/AuditLogStorage.tsx';
import { ReportExporter } from '../components/compliance/ReportExporter.tsx';
import { RegulatoryChecklistWidget } from '../components/compliance/RegulatoryChecklistWidget.tsx';
import { RegulatoryRoadmap } from '../components/compliance/RegulatoryRoadmap.tsx';
import { exportCompliancePdf } from '../utils/compliancePdfExporter.ts';
import { triggerComplianceMatrixPrintPdf } from '../utils/compliancePrintExport.ts';
import {
  SubControlItem,
  SUB_CONTROLS_BY_DOMAIN,
  ComplianceStandardFilter,
  ComplianceSeverityFilter,
  COMPLIANCE_STANDARD_LABELS,
  getFrameworkStandards,
  getCellSeverity,
  filterFrameworks,
  filterControlDomains,
  getCellData,
  fetchComplianceCellDetails,
  evaluateRegoPolicySnippet,
  RegoEvaluationResult,
} from '../utils/complianceMatrixEngine.ts';
import {
  PinnedFrameworkId,
  computeDeltaOscalDiff,
} from '../utils/opaBundleDiff.ts';
import { 
  ShieldCheck, 
  Filter, 
  Search, 
  Download, 
  CheckCircle2, 
  AlertCircle, 
  FileCode, 
  Check, 
  ChevronRight,
  ChevronDown,
  SlidersHorizontal,
  ExternalLink,
  Scale,
  Layers,
  Sparkles,
  FileSpreadsheet,
  History,
  Sliders,
  Printer,
  GitCompare,
  Calendar
} from 'lucide-react';

export const ComplianceMatrixPage: React.FC = () => {
  const { triggerExportToast, logRegulatoryInteraction, awardGovernanceActivity } = useGovernance();
  const [complianceTab, setComplianceTab] = useState<'MATRIX' | 'ROADMAP' | 'CITATIONS' | 'SCANNER' | 'OSCAL123_SCANNER' | 'VALIDATOR' | 'SIMULATOR' | 'AUDIT_LOG' | 'EXPORTER'>('MATRIX');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedDomainFilter, setSelectedDomainFilter] = useState<string>('ALL');
  const [selectedFrameworkFilter, setSelectedFrameworkFilter] = useState<string>('ALL');
  const [selectedStandardFilter, setSelectedStandardFilter] = useState<ComplianceStandardFilter>('ALL');
  const [selectedSeverityFilter, setSelectedSeverityFilter] = useState<ComplianceSeverityFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [treatyOnly, setTreatyOnly] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCell, setActiveCell] = useState<{ domain: ControlDomain; framework: FrameworkMapping; cellData: ComplianceCellData; subControlLabel?: string } | null>(null);
  const [regoDriftInput, setRegoDriftInput] = useState<number>(0.032);
  const [regoMerkleValid, setRegoMerkleValid] = useState<boolean>(true);
  const [regoRteeValid, setRegoRteeValid] = useState<boolean>(true);
  const [regoEvalResult, setRegoEvalResult] = useState<RegoEvaluationResult | null>(null);
  const [pinnedDiffFw, setPinnedDiffFw] = useState<PinnedFrameworkId>('EU_AI_ACT');
  const [exportNotice, setExportNotice] = useState(false);
  const [insightSidebarOpen, setInsightSidebarOpen] = useState(false);
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({
    'CD-01': true,
    'CD-04': true,
  });

  const toggleDomainExpand = (domainId: string) => {
    const nextOpen = !expandedDomains[domainId];
    setExpandedDomains(prev => ({ ...prev, [domainId]: nextOpen }));
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'DOMAIN_EXPAND',
      target: domainId,
      outcome: 'RECORDED',
      summary: `${nextOpen ? 'Expanded' : 'Collapsed'} sub-control hierarchy for ${domainId}.`,
    });
  };

  const allExpanded = CONTROL_DOMAINS.every(d => expandedDomains[d.id]);
  const toggleExpandAll = () => {
    const nextState = !allExpanded;
    const mapped: Record<string, boolean> = {};
    CONTROL_DOMAINS.forEach(d => {
      mapped[d.id] = nextState;
    });
    setExpandedDomains(mapped);
  };

  // Filter frameworks & domains via shared engine
  const filteredFrameworks = filterFrameworks(FRAMEWORKS, {
    selectedFrameworkFilter,
    treatyOnly,
    selectedCategory,
    searchQuery,
    selectedStandardFilter,
    selectedSeverityFilter,
  });

  const filteredDomains = filterControlDomains(
    CONTROL_DOMAINS,
    filteredFrameworks,
    selectedDomainFilter,
    statusFilter,
    selectedSeverityFilter
  );

  const hasActiveFilters =
    selectedCategory !== 'ALL' ||
    selectedDomainFilter !== 'ALL' ||
    selectedFrameworkFilter !== 'ALL' ||
    selectedStandardFilter !== 'ALL' ||
    selectedSeverityFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    treatyOnly ||
    searchQuery.trim() !== '';

  const handleResetFilters = () => {
    setSelectedCategory('ALL');
    setSelectedDomainFilter('ALL');
    setSelectedFrameworkFilter('ALL');
    setSelectedStandardFilter('ALL');
    setSelectedSeverityFilter('ALL');
    setStatusFilter('ALL');
    setTreatyOnly(false);
    setSearchQuery('');
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'MATRIX_FILTER',
      target: 'RESET_ALL',
      outcome: 'RECORDED',
      summary: 'Reset all Compliance Matrix category, standard, severity, and status filters.',
    });
  };

  const deltaOscalReport = computeDeltaOscalDiff(pinnedDiffFw);

  const [cellFetchState, setCellFetchState] = useState<'idle' | 'fetching' | 'fetched'>('idle');
  const [cellFetchSource, setCellFetchSource] = useState<string | null>(null);

  const handleOpenCellDrawer = (
    domain: ControlDomain,
    framework: FrameworkMapping,
    cellData: ComplianceCellData,
    subControlLabel?: string
  ) => {
    setRegoDriftInput(cellData.status === 'NON_COMPLIANT' ? 0.062 : 0.032);
    setRegoMerkleValid(true);
    setRegoRteeValid(cellData.status !== 'NON_COMPLIANT');
    setRegoEvalResult(
      evaluateRegoPolicySnippet({
        controlDomain: cellData.domainId,
        merkleLeafValid: true,
        pqcAlgorithm: 'ML-DSA-65',
        driftDelta: cellData.status === 'NON_COMPLIANT' ? 0.062 : 0.032,
        rteeAttestation: cellData.status !== 'NON_COMPLIANT',
      })
    );
    setCellFetchState('fetching');
    setCellFetchSource(null);
    setActiveCell({ domain, framework, cellData, subControlLabel });
    void fetchComplianceCellDetails(domain, framework).then(fetched => {
      setCellFetchSource(fetched.fetchedSource);
      setCellFetchState('fetched');
    });
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'CELL_INSPECT',
      target: `${cellData.domainId} :: ${framework.shortCode}`,
      outcome:
        cellData.status === 'COMPLIANT'
          ? 'PASSED'
          : cellData.status === 'NON_COMPLIANT'
          ? 'FAILED'
          : 'WARNING',
      summary: `Opened OSCAL/OPA-Rego detail drawer for ${cellData.oscalControlId} (${cellData.status}).`,
    });
  };

  const handleSimulateRegoInDrawer = () => {
    if (!activeCell) return;
    const result = evaluateRegoPolicySnippet({
      controlDomain: activeCell.cellData.domainId,
      merkleLeafValid: regoMerkleValid,
      pqcAlgorithm: 'ML-DSA-65',
      driftDelta: regoDriftInput,
      rteeAttestation: regoRteeValid,
    });
    setRegoEvalResult(result);
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'REGO_EVALUATION',
      target: `${activeCell.cellData.domainId} :: ${activeCell.framework.shortCode}`,
      outcome: result.allow ? 'PASSED' : 'FAILED',
      summary: `Simulated OPA-Rego policy gate (Δ_drift=${regoDriftInput.toFixed(3)}, RTEE=${regoRteeValid}, Merkle=${regoMerkleValid}): ${result.allow ? 'ALLOW' : 'DENY'}.`,
    });
  };

  const handleExportOscal = () => {
    const oscalExport = {
      $schema: 'https://raw.githubusercontent.com/usnistgov/OSCAL/v1.1.2/json/schema/oscal_assessment_results_schema.json',
      'assessment-results': {
        uuid: '5bbede71-7180-45de-b925-01fafceccb6d',
        metadata: {
          title: 'GIEN Planetary Mesh OSCAL 1.1.2 Assessment Results',
          'last-modified': '2026-10-20T08:30:00Z',
          version: '2026.10.20-rev4',
          'oscal-version': '1.1.2',
          'pqc-signature-algorithm': 'ML-DSA-65'
        },
        'import-ap': { href: '#catalog-sgr-028' },
        results: CONTROL_DOMAINS.map(cd => ({
          'control-id': cd.id,
          title: cd.name,
          score: cd.score,
          status: cd.status,
          frameworks: FRAMEWORKS.map(f => f.shortCode)
        }))
      }
    };

    const filename = `OSCAL-1.1.2-GIEN-AssessmentResults-${Date.now()}.json`;
    const blob = new Blob([JSON.stringify(oscalExport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    setExportNotice(true);
    triggerExportToast('OSCAL 1.1.2 Assessment Results', 'OSCAL', filename);
    awardGovernanceActivity({
      id: 'ACT_COMPLIANCE_MATRIX_VERIFY',
      category: 'COMPLIANCE_VERIFIED',
      label: 'Verified Compliance Matrix & exported OSCAL assessment',
      points: 100,
    });
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'MATRIX_EXPORT',
      target: filename,
      outcome: 'RECORDED',
      summary: `Exported OSCAL 1.1.2 assessment results JSON across ${FRAMEWORKS.length} frameworks.`,
    });
    setTimeout(() => setExportNotice(false), 3000);
  };

  const [reportDownloadNotice, setReportDownloadNotice] = useState(false);
  const [pdfExportNotice, setPdfExportNotice] = useState(false);
  const [csvExportNotice, setCsvExportNotice] = useState(false);

  const handleExportCsv = () => {
    // Generate audit CSV containing only relevant regulatory columns for filtered matrix
    const headers = [
      'Domain ID',
      'Domain Name',
      'Domain Status',
      'Domain Score (%)',
      'Framework Code',
      'Framework Name',
      'Jurisdiction',
      'Regulatory Category',
      'Compliance Standards',
      'Treaty Grade',
      'Compliance Cell Status',
      'Cell Severity',
      'Statutory Article Reference',
      'OSCAL Control Identifier',
      'Evidence Merkle Leaf Hash',
      'Rego Gate Policy Valid'
    ];

    const rows: string[] = [];

    filteredDomains.forEach(domain => {
      filteredFrameworks.forEach(fw => {
        const cell = getCellData(domain, fw);
        const cellSeverity = getCellSeverity(domain, fw, cell.status);
        if (statusFilter !== 'ALL' && cell.status !== statusFilter) return;
        if (selectedSeverityFilter !== 'ALL' && cellSeverity !== selectedSeverityFilter) return;
        rows.push([
          domain.id,
          `"${domain.name.replace(/"/g, '""')}"`,
          domain.status,
          domain.score.toString(),
          fw.shortCode,
          `"${fw.frameworkName.replace(/"/g, '""')}"`,
          `"${fw.jurisdiction.replace(/"/g, '""')}"`,
          fw.category,
          `"${getFrameworkStandards(fw).join('; ')}"`,
          fw.isTreatyGrade ? 'TRUE' : 'FALSE',
          cell.status,
          cellSeverity,
          `"${cell.articleRef.replace(/"/g, '""')}"`,
          `"${cell.oscalControlId.replace(/"/g, '""')}"`,
          cell.evidenceMerkleHash,
          cell.status === 'COMPLIANT' ? 'PASS' : 'GATE_HOLD'
        ].join(','));
      });
    });

    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const filename = `GIEN-ComplianceMatrix-AuditData-${selectedCategory}-${Date.now()}.csv`;
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setCsvExportNotice(true);
    triggerExportToast('Compliance Matrix Regulatory Audit Dataset', 'CSV', filename);
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'MATRIX_EXPORT',
      target: filename,
      outcome: 'RECORDED',
      summary: `Exported filtered CSV (${rows.length} cells, category=${selectedCategory}, standard=${selectedStandardFilter}, severity=${selectedSeverityFilter}, status=${statusFilter}).`,
    });
    setTimeout(() => setCsvExportNotice(false), 3000);
  };

  const handleDownloadPdfReport = () => {
    const filename = exportCompliancePdf({
      frameworks: filteredFrameworks,
      controlDomains: filteredDomains,
      overallComplianceScore: overallPercent,
      activeCategory: selectedCategory,
      statusFilter,
      standardFilter: selectedStandardFilter,
      severityFilter: selectedSeverityFilter,
      treatyOnly,
      searchQuery,
    });
    setPdfExportNotice(true);
    triggerExportToast('Supervisory Compliance Dossier', 'PDF', filename);
    awardGovernanceActivity({
      id: 'ACT_COMPLIANCE_MATRIX_VERIFY',
      category: 'COMPLIANCE_VERIFIED',
      label: 'Verified Compliance Matrix & exported supervisory PDF dossier',
      points: 100,
    });
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'MATRIX_EXPORT',
      target: filename,
      outcome: 'RECORDED',
      summary: `Generated jsPDF regulatory dossier for ${filteredDomains.length} domains × ${filteredFrameworks.length} frameworks (category=${selectedCategory}, standard=${selectedStandardFilter}, severity=${selectedSeverityFilter}, status=${statusFilter}).`,
    });
    setTimeout(() => setPdfExportNotice(false), 3000);
  };

  const handlePrintPdfMatrix = () => {
    const titleSlug = triggerComplianceMatrixPrintPdf({
      activeCategory: selectedCategory,
      statusFilter,
      frameworksCount: filteredFrameworks.length,
      domainsCount: filteredDomains.length,
    });
    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'MATRIX_EXPORT',
      target: titleSlug,
      outcome: 'RECORDED',
      summary: `Triggered browser print-to-PDF export for ${filteredDomains.length} domains × ${filteredFrameworks.length} frameworks.`,
    });
  };

  const handleDownloadComplianceReport = () => {
    // Generate cell matrix data for currently visible frameworks & domains
    const matrixTelemetry = filteredFrameworks.map(fw => {
      const domainEvaluations = CONTROL_DOMAINS.map(cd => {
        const cell = getCellData(cd, fw);
        return {
          controlDomainId: cd.id,
          controlDomainName: cd.name,
          domainScore: cd.score,
          cellStatus: cell.status,
          statutoryArticleRef: cell.articleRef,
          oscalControlId: cell.oscalControlId,
          merkleHash: cell.evidenceMerkleHash,
          regoPolicyValid: cell.status === 'COMPLIANT'
        };
      });

      return {
        frameworkId: fw.id,
        frameworkName: fw.frameworkName,
        jurisdiction: fw.jurisdiction,
        category: fw.category,
        isTreatyGrade: fw.isTreatyGrade,
        totalControls: fw.totalControls,
        compliantCount: fw.compliantCount,
        partialCount: fw.partialCount,
        nonCompliantCount: fw.nonCompliantCount,
        complianceScorePercent: Math.round((fw.compliantCount / fw.totalControls) * 100),
        domainEvaluations
      };
    });

    const reportData = {
      $schema: 'https://gien.mesh/schemas/compliance-telemetry-snapshot-v1.json',
      reportType: 'CROSS_JURISDICTIONAL_COMPLIANCE_TELEMETRY_REPORT',
      classification: 'SUPERVISORY_AUTHORITY_OSCAL_AUDIT',
      timestampUtc: new Date().toISOString(),
      activeStandard: 'OSCAL 1.1.2 & NIST SP 800-53 Rev 5',
      pqcSignatureAlgorithm: 'ML-DSA-65 (NIST FIPS 204)',
      fictionalSimulationNotice: 'Synthetically generated deterministic PRNG research data for AGI/ASI governance stress modeling.',
      activeFilters: {
        selectedCategory,
        statusFilter,
        treatyOnly,
        searchQuery: searchQuery || null
      },
      summaryStatistics: {
        totalFrameworksMonitored: FRAMEWORKS.length,
        visibleFrameworksCount: filteredFrameworks.length,
        totalControlDomains: CONTROL_DOMAINS.length,
        aggregateControlsCount: totalControls,
        compliantControlsCount: totalCompliant,
        partialControlsCount: totalPartial,
        nonCompliantControlsCount: totalNonCompliant,
        overallCompliancePercent: overallPercent
      },
      controlDomainsTelemetry: CONTROL_DOMAINS.map(cd => ({
        id: cd.id,
        code: cd.code,
        name: cd.name,
        score: cd.score,
        status: cd.status,
        description: cd.description,
        activeControls: cd.activeControls,
        openFindings: cd.openFindings,
        leadArchitect: cd.leadArchitect
      })),
      frameworksTelemetry: matrixTelemetry,
      cryptographicAttestationRoot: {
        merkleDigest: '0x992fa619b024ee18230198bbda9942a4128f117bc099182309e4a3b8901f44e1',
        teeEnclaveCluster: 'RTEE-Silicon-Fabric-SGX3-SEV',
        wormStorageLedger: 'PQC_WORM_LOGGER_ACTIVE'
      }
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `GIEN-ComplianceTelemetry-Report-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setReportDownloadNotice(true);
    setTimeout(() => setReportDownloadNotice(false), 3000);
  };

  // High-level statistics
  const totalControls = FRAMEWORKS.reduce((acc, f) => acc + f.totalControls, 0);
  const totalCompliant = FRAMEWORKS.reduce((acc, f) => acc + f.compliantCount, 0);
  const totalPartial = FRAMEWORKS.reduce((acc, f) => acc + f.partialCount, 0);
  const totalNonCompliant = FRAMEWORKS.reduce((acc, f) => acc + f.nonCompliantCount, 0);
  const overallPercent = Math.round((totalCompliant / totalControls) * 100);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2 border-b border-gray-800">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Cross-Jurisdictional Compliance Matrix
            </h1>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
              20 REGIMES ACTIVE
            </span>
          </div>
          <p className="text-xs lg:text-sm text-gray-400 font-mono mt-1">
            OSCAL 1.1.2 compliance-as-code mapping and continuous OPA-Rego policy automated gates across 20 international and treaty frameworks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setInsightSidebarOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold shadow-lg shadow-indigo-600/20 transition-all"
            title="Scan Regulatory Friction Points with Gemini 3.8 Flash"
          >
            <Sparkles size={14} className="animate-pulse text-indigo-200" />
            <span>AI Regulatory Insight (Gemini)</span>
          </button>

          <button
            type="button"
            data-testid="compliance-print-pdf"
            onClick={handlePrintPdfMatrix}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-200 border border-gray-700 text-xs font-mono font-bold transition-all shadow-sm"
            title="Print Compliance Matrix table cleanly via standard browser print-to-PDF"
          >
            <Printer size={14} className="text-emerald-400" />
            <span>PDF Export (Print)</span>
          </button>

          <button
            type="button"
            data-testid="compliance-export-pdf"
            onClick={handleDownloadPdfReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold shadow-lg shadow-indigo-600/25 transition-all"
            title="Generate structured, branded PDF report of filtered compliance data via jsPDF"
          >
            <Printer size={14} className={pdfExportNotice ? 'text-emerald-300' : 'text-indigo-200'} />
            <span>{pdfExportNotice ? 'PDF Exported ✓' : 'Export to PDF'}</span>
          </button>

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold transition-all shadow-sm"
            title="Convert current compliance table view into downloadable CSV file for offline auditing"
          >
            <FileSpreadsheet size={14} className={csvExportNotice ? 'text-emerald-200' : 'text-emerald-400'} />
            <span>{csvExportNotice ? 'CSV Exported ✓' : 'Export Data (CSV)'}</span>
          </button>

          <button
            onClick={handleDownloadComplianceReport}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-mono font-bold transition-colors shadow-sm"
            title="Download visible compliance telemetry snapshot as JSON"
          >
            <Download size={14} className={reportDownloadNotice ? 'text-emerald-400' : 'text-indigo-400'} />
            <span>{reportDownloadNotice ? 'Report Downloaded ✓' : 'Download JSON'}</span>
          </button>

          <button
            onClick={handleExportOscal}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-white border border-gray-700 text-xs font-mono transition-colors"
          >
            <Download size={14} className="text-indigo-400" />
            <span>{exportNotice ? 'OSCAL Downloaded ✓' : 'Export OSCAL'}</span>
          </button>
        </div>
      </div>

      {/* Navigation Pills */}
      <div className="flex flex-wrap items-center bg-gray-900 p-1.5 rounded-xl border border-gray-800 text-xs font-mono gap-1">
        <button
          onClick={() => setComplianceTab('MATRIX')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'MATRIX'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Layers size={14} />
          <span>Matrix & Progress</span>
        </button>
        <button
          data-testid="tab-regulatory-roadmap"
          onClick={() => setComplianceTab('ROADMAP')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'ROADMAP'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Calendar size={14} />
          <span>Regulatory Roadmap</span>
        </button>
        <button
          onClick={() => setComplianceTab('CITATIONS')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'CITATIONS'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Scale size={14} />
          <span>Citations Engine</span>
        </button>
        <button
          onClick={() => setComplianceTab('SCANNER')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'SCANNER'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <ShieldCheck size={14} />
          <span>OSCAL Scanner</span>
        </button>
        <button
          data-testid="tab-oscal-123-scanner"
          onClick={() => setComplianceTab('OSCAL123_SCANNER')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all whitespace-nowrap shrink-0 ${
            complianceTab === 'OSCAL123_SCANNER'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <FileCode size={14} />
          <span>OSCAL 1.2.3 + Rego</span>
        </button>
        <button
          onClick={() => setComplianceTab('VALIDATOR')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'VALIDATOR'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <FileCode size={14} />
          <span>OSCAL Validator</span>
        </button>
        <button
          onClick={() => setComplianceTab('SIMULATOR')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'SIMULATOR'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Sliders size={14} />
          <span>Policy Simulator</span>
        </button>
        <button
          data-testid="tab-audit-logs"
          onClick={() => setComplianceTab('AUDIT_LOG')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'AUDIT_LOG'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <History size={14} />
          <span>Audit Logs</span>
        </button>
        <button
          onClick={() => setComplianceTab('EXPORTER')}
          className={`px-3 py-2 rounded-lg flex items-center justify-center gap-1.5 font-bold transition-all ${
            complianceTab === 'EXPORTER'
              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
              : 'text-gray-400 hover:text-white'
          }`}
        >
          <Download size={14} />
          <span>Report Exporter</span>
        </button>
      </div>

      {/* Conditional Content Rendering with Framer Motion Fade-In & Slide Transitions */}
      <AnimatePresence initial={false}>
        <motion.div
          key={complianceTab}
          data-testid="compliance-tab-motion-wrapper"
          data-active-tab={complianceTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="space-y-6"
        >
      {complianceTab === 'ROADMAP' ? (
        <RegulatoryRoadmap />
      ) : complianceTab === 'SCANNER' ? (
        <ComplianceScanner standalone />
      ) : complianceTab === 'OSCAL123_SCANNER' ? (
        <Oscal123RegoScanner />
      ) : complianceTab === 'CITATIONS' ? (
        <AutomatedCitationsEngine />
      ) : complianceTab === 'VALIDATOR' ? (
        <OSCALValidator />
      ) : complianceTab === 'SIMULATOR' ? (
        <GovernancePolicySimulator />
      ) : complianceTab === 'AUDIT_LOG' ? (
        <div className="space-y-6">
          <ComplianceAuditLog />
          <RegulatoryAuditLog />
          <AuditLogStorage />
        </div>
      ) : complianceTab === 'EXPORTER' ? (
        <div className="space-y-6">
          <ReportExporter
            frameworks={filteredFrameworks}
            controlDomains={filteredDomains}
            overallComplianceScore={overallPercent}
            activeCategory={selectedCategory}
            statusFilter={statusFilter}
            treatyOnly={treatyOnly}
            searchQuery={searchQuery}
          />
        </div>
      ) : (
        <>
          {/* Summary Score Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
          <div className="text-xs font-mono text-gray-400">Total Statutory Controls</div>
          <div className="text-2xl font-bold font-mono text-white">{totalControls}</div>
          <ProgressBar label="Overall Compliance" value={overallPercent} subtext={`${totalCompliant} controls fully compliant`} />
        </div>

        <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
          <div className="text-xs font-mono text-gray-400">Treaty-Grade Compliance (CFE / SGR)</div>
          <div className="text-2xl font-bold font-mono text-cyan-400">99.1%</div>
          <ProgressBar label="Constitutional Accord" value={99} color="bg-cyan-500" subtext="CFE-1.0 & Protocol SGR-028" />
        </div>

        <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
          <div className="text-xs font-mono text-gray-400">Remediation Gaps</div>
          <div className="text-2xl font-bold font-mono text-amber-400">{totalPartial + totalNonCompliant}</div>
          <div className="text-xs font-mono text-gray-400">
            {totalNonCompliant} Critical Gaps | {totalPartial} Partial Findings
          </div>
        </div>

        <div className="p-4 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
          <div className="text-xs font-mono text-gray-400">OSCAL 1.1.2 / 1.2.3 Validation</div>
          <div className="text-2xl font-bold font-mono text-emerald-400">VALIDATED</div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-mono text-gray-500 flex items-center gap-1">
              <CheckCircle2 size={12} className="text-emerald-400" />
              <span>ML-DSA-65 Root Verified</span>
            </span>
            <button
              type="button"
              onClick={() => setComplianceTab('OSCAL123_SCANNER')}
              className="text-[11px] font-mono text-indigo-300 hover:text-indigo-200 underline whitespace-nowrap"
            >
              Launch 1.2.3 Scan
            </button>
          </div>
        </div>
      </div>

      {/* OSCAL 1.1.2 Vertical Progress Timeline (Recharts) */}
      <OscalComplianceTimeline />

      {/* Filter and Control Bar */}
      <div className="p-4 bg-gray-900/90 border border-gray-800 rounded-xl flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {/* Category Tabs */}
          <div className="flex items-center bg-gray-950 p-1 rounded-lg border border-gray-800 text-xs font-mono">
            {['ALL', 'AI_SAFETY', 'FINANCIAL', 'CYBER_PRIVACY', 'TREATY'].map(cat => (
              <button
                key={cat}
                onClick={() => {
                  setSelectedCategory(cat);
                  logRegulatoryInteraction({
                    source: 'COMPLIANCE_MATRIX',
                    action: 'MATRIX_FILTER',
                    target: `category=${cat}`,
                    outcome: 'RECORDED',
                    summary: `Filtered Compliance Matrix by category: ${cat}.`,
                  });
                }}
                className={`px-3 py-1 rounded transition-colors ${
                  selectedCategory === cat ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                }`}
              >
                {cat.replace('_', ' ')}
              </button>
            ))}
          </div>

          {/* Treaty Grade Toggle */}
          <button
            type="button"
            onClick={() => {
              const next = !treatyOnly;
              setTreatyOnly(next);
              logRegulatoryInteraction({
                source: 'COMPLIANCE_MATRIX',
                action: 'MATRIX_FILTER',
                target: `treatyOnly=${next}`,
                outcome: 'RECORDED',
                summary: `Toggled Treaty-Grade filter: ${next ? 'ENABLED' : 'ALL'}.`,
              });
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono transition-all ${
              treatyOnly
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 font-bold'
                : 'bg-gray-950 text-gray-400 border-gray-800 hover:border-gray-700'
            }`}
          >
            <span>Treaty-Grade Only</span>
          </button>

          {/* Control Domain Filter */}
          <select
            aria-label="Filter Matrix by Control Domain"
            value={selectedDomainFilter}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedDomainFilter(val);
              logRegulatoryInteraction({
                source: 'COMPLIANCE_MATRIX',
                action: 'MATRIX_FILTER',
                target: `domain=${val}`,
                outcome: 'RECORDED',
                summary: `Scoped Compliance Matrix to control domain filter: ${val}.`,
              });
            }}
            className="bg-gray-950 border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="ALL">All Control Domains (01–10)</option>
            {CONTROL_DOMAINS.map(cd => (
              <option key={cd.id} value={cd.id}>
                {cd.id}: {cd.name}
              </option>
            ))}
          </select>

          {/* Specific Framework Filter */}
          <select
            aria-label="Filter Matrix by Framework"
            value={selectedFrameworkFilter}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedFrameworkFilter(val);
              logRegulatoryInteraction({
                source: 'COMPLIANCE_MATRIX',
                action: 'MATRIX_FILTER',
                target: `framework=${val}`,
                outcome: 'RECORDED',
                summary: `Scoped Compliance Matrix to regulatory framework filter: ${val}.`,
              });
            }}
            className="bg-gray-950 border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="ALL">All Frameworks ({FRAMEWORKS.length})</option>
            {FRAMEWORKS.map(fw => (
              <option key={fw.id} value={fw.id}>
                {fw.shortCode} — {fw.jurisdiction}
              </option>
            ))}
          </select>

          {/* Compliance Standard Filter */}
          <select
            data-testid="filter-compliance-standard"
            aria-label="Filter Matrix by Compliance Standard"
            value={selectedStandardFilter}
            onChange={(e) => {
              const val = e.target.value as ComplianceStandardFilter;
              setSelectedStandardFilter(val);
              logRegulatoryInteraction({
                source: 'COMPLIANCE_MATRIX',
                action: 'MATRIX_FILTER',
                target: `standard=${val}`,
                outcome: 'RECORDED',
                summary: `Filtered Compliance Matrix by compliance standard: ${COMPLIANCE_STANDARD_LABELS[val]}.`,
              });
            }}
            className="bg-gray-950 border border-gray-800 text-cyan-200 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-cyan-500 cursor-pointer"
          >
            {(Object.keys(COMPLIANCE_STANDARD_LABELS) as ComplianceStandardFilter[]).map(stdKey => (
              <option key={stdKey} value={stdKey}>
                {COMPLIANCE_STANDARD_LABELS[stdKey]}
              </option>
            ))}
          </select>

          {/* Severity Level Filter */}
          <select
            data-testid="filter-compliance-severity"
            aria-label="Filter Matrix by Severity Level"
            value={selectedSeverityFilter}
            onChange={(e) => {
              const val = e.target.value as ComplianceSeverityFilter;
              setSelectedSeverityFilter(val);
              logRegulatoryInteraction({
                source: 'COMPLIANCE_MATRIX',
                action: 'MATRIX_FILTER',
                target: `severity=${val}`,
                outcome: 'RECORDED',
                summary: `Filtered Compliance Matrix by severity level: ${val}.`,
              });
            }}
            className="bg-gray-950 border border-gray-800 text-amber-200 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-amber-500 cursor-pointer"
          >
            <option value="ALL">All Severity Levels</option>
            <option value="CRITICAL">CRITICAL Severity</option>
            <option value="HIGH">HIGH Severity</option>
            <option value="MEDIUM">MEDIUM Severity</option>
            <option value="LOW">LOW Severity</option>
          </select>

          {/* Status Filter */}
          <select
            aria-label="Filter Matrix by Control Status"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              logRegulatoryInteraction({
                source: 'COMPLIANCE_MATRIX',
                action: 'MATRIX_FILTER',
                target: `status=${val}`,
                outcome: 'RECORDED',
                summary: `Filtered Compliance Matrix by cell status: ${val}.`,
              });
            }}
            className="bg-gray-950 border border-gray-800 text-gray-300 text-xs rounded-lg px-2.5 py-1.5 font-mono focus:outline-none focus:border-indigo-500 cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="COMPLIANT">COMPLIANT</option>
            <option value="PARTIAL">PARTIAL</option>
            <option value="NON_COMPLIANT">NON_COMPLIANT</option>
            <option value="PENDING">PENDING</option>
            <option value="NOT_APPLICABLE">NOT_APPLICABLE</option>
          </select>

          {/* Expand / Collapse All Sub-Controls */}
          <button
            type="button"
            onClick={toggleExpandAll}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-indigo-300 border border-indigo-500/30 text-xs font-mono transition-all"
          >
            {allExpanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
            <span>{allExpanded ? 'Collapse Sub-Controls' : 'Expand All Sub-Controls'}</span>
          </button>

          {hasActiveFilters && (
            <button
              type="button"
              data-testid="reset-compliance-filters-btn"
              onClick={handleResetFilters}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 text-rose-200 border border-rose-500/35 text-xs font-mono transition-colors"
            >
              <Filter size={12} />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        {/* Search */}
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search framework..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-black border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder-gray-400 focus:outline-none focus:border-indigo-500 font-mono w-56"
          />
        </div>
      </div>

      {/* Master Matrix Table */}
      <div className="bg-gray-950 border border-gray-800 rounded-xl overflow-hidden shadow-2xl">
        <div className="hidden print:block p-3 border-b border-gray-300 text-xs font-mono">
          <div className="font-bold text-sm">GIEN Cross-Jurisdictional Compliance Matrix (Print-to-PDF)</div>
          <div>
            Category: {selectedCategory} | Standard: {selectedStandardFilter} | Severity: {selectedSeverityFilter} | Status: {statusFilter} | Domains: {filteredDomains.length} | Frameworks: {filteredFrameworks.length}
          </div>
        </div>
        <div className="overflow-x-auto max-h-[620px] overflow-y-auto compliance-matrix-scroll-container">
          <table className="w-full text-left border-collapse compliance-matrix-table">
            <thead className="sticky top-0 bg-gray-900 z-20 shadow-md">
              <tr className="border-b border-gray-800 text-[10px] font-mono uppercase tracking-wider text-gray-400">
                <th className="p-3.5 border-r border-gray-800 sticky left-0 bg-gray-900 z-30 min-w-[260px]">
                  GIEN Control Domain (CD-01 – 10) &amp; Sub-Controls
                </th>
                {filteredFrameworks.map(fw => (
                  <th key={fw.id} className="p-3 border-r border-gray-800 min-w-[125px] text-center">
                    <div className="font-bold text-gray-200">{fw.shortCode}</div>
                    <div className="text-[9px] text-gray-500 normal-case">{fw.jurisdiction}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/80 text-xs font-mono">
              {filteredDomains.map(domain => {
                const subControls = SUB_CONTROLS_BY_DOMAIN[domain.id] || [];
                const isExpanded = !!expandedDomains[domain.id];

                return (
                  <React.Fragment key={domain.id}>
                    <tr className="hover:bg-gray-900/50 transition-colors">
                      {/* Sticky Domain Column with Sub-Control Disclosure */}
                      <td className="p-3.5 border-r border-gray-800 sticky left-0 bg-gray-950 z-10">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => toggleDomainExpand(domain.id)}
                            aria-expanded={isExpanded}
                            aria-label={`Toggle sub-controls for ${domain.id}`}
                            className="flex items-center gap-1.5 text-left font-bold text-white hover:text-indigo-300 transition-colors"
                          >
                            {isExpanded ? <ChevronDown size={14} className="text-indigo-400 shrink-0" /> : <ChevronRight size={14} className="text-gray-400 shrink-0" />}
                            <span>{domain.id}: {domain.name}</span>
                          </button>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-900 text-gray-400 border border-gray-800 shrink-0">
                            {domain.score}%
                          </span>
                        </div>
                        <div className="text-[10px] text-gray-500 font-sans mt-0.5 truncate max-w-[240px] pl-5">
                          {domain.description}
                        </div>
                      </td>

                      {/* Framework Cells */}
                      {filteredFrameworks.map(fw => {
                        const cellData = getCellData(domain, fw);
                        const cellSeverity = getCellSeverity(domain, fw, cellData.status);
                        const dimmed =
                          (statusFilter !== 'ALL' && cellData.status !== statusFilter) ||
                          (selectedSeverityFilter !== 'ALL' && cellSeverity !== selectedSeverityFilter);
                        return (
                          <td
                            key={fw.id}
                            className={`p-1.5 border-r border-gray-800/80 text-center transition-all ${
                              dimmed ? 'opacity-30' : ''
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenCellDrawer(domain, fw, cellData)}
                              aria-label={`Inspect ${domain.id} vs ${fw.shortCode}`}
                              data-severity={cellSeverity}
                              title="Click to inspect OSCAL mapping & OPA policy"
                              className="w-full p-1 rounded-lg hover:bg-indigo-600/15 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer flex flex-col items-center gap-1 transition-all"
                            >
                              <StatusBadge status={cellData.status} size="xs" />
                              <span className="text-[9px] text-gray-500 opacity-75">{cellSeverity}</span>
                            </button>
                          </td>
                        );
                      })}
                    </tr>

                    {/* Expandable Sub-Controls Rows */}
                    {isExpanded &&
                      subControls.map(sub => (
                        <tr key={sub.id} className="bg-gray-900/30 hover:bg-gray-900/70 transition-colors">
                          <td className="py-2.5 pr-3.5 pl-8 border-r border-gray-800 sticky left-0 bg-gray-950/95 z-10">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-cyan-300">
                                ↳ {sub.id}: <span className="text-gray-300 font-sans">{sub.name}</span>
                              </span>
                              <span className="text-[10px] text-gray-400">{sub.score}%</span>
                            </div>
                          </td>

                          {filteredFrameworks.map(fw => {
                            const subCellData = getCellData(domain, fw, sub);
                            const subSeverity = getCellSeverity(domain, fw, subCellData.status);
                            const subDimmed =
                              (statusFilter !== 'ALL' && subCellData.status !== statusFilter) ||
                              (selectedSeverityFilter !== 'ALL' && subSeverity !== selectedSeverityFilter);
                            return (
                              <td
                                key={`${sub.id}-${fw.id}`}
                                className={`p-1.5 border-r border-gray-800/60 text-center transition-colors ${
                                  subDimmed ? 'opacity-30' : ''
                                }`}
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleOpenCellDrawer(
                                      domain,
                                      fw,
                                      subCellData,
                                      `${sub.id} (${sub.name})`
                                    )
                                  }
                                  aria-label={`Inspect ${sub.id} vs ${fw.shortCode}`}
                                  title={`Inspect ${sub.id} under ${fw.shortCode} (Severity: ${subSeverity})`}
                                  className="w-full p-1 rounded-lg hover:bg-cyan-600/15 focus:outline-none focus:ring-1 focus:ring-cyan-500 cursor-pointer flex items-center justify-center transition-colors"
                                >
                                  <StatusBadge status={subCellData.status} size="xs" />
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-3 bg-gray-900/70 border-t border-gray-800 flex flex-wrap justify-between items-center text-xs font-mono text-gray-400">
          <span>Click any domain title to toggle sub-controls, or click any cell to inspect OSCAL IDs, evidence, and simulate OPA-Rego policy gates.</span>
          <span className="text-indigo-400 font-semibold">{filteredFrameworks.length} Frameworks Displayed</span>
        </div>
      </div>

      {/* OPA Bundle Pinning & Δ_OSCAL Diff (EU AI Act & DORA) */}
      <div
        className="p-5 bg-gray-900/90 border border-gray-800 rounded-xl space-y-4 font-sans"
        data-testid="opa-bundle-diff-panel"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
              <GitCompare size={18} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white tracking-tight">
                OPA Bundle Pinning &amp; Δ_OSCAL Diff (EU AI Act &amp; DORA)
              </h3>
              <p className="text-[11px] font-mono text-gray-400">
                Cryptographic SHA-256 bundle pinning and control delta tracking between v2.3.1 and v2.4.0 supervisory baselines.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 bg-gray-950 p-1 rounded-lg border border-gray-800 text-xs font-mono">
            {(['EU_AI_ACT', 'DORA'] as PinnedFrameworkId[]).map(fwId => (
              <button
                key={fwId}
                type="button"
                onClick={() => setPinnedDiffFw(fwId)}
                className={`px-3 py-1 rounded transition-colors ${
                  pinnedDiffFw === fwId
                    ? 'bg-cyan-600 text-white font-bold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {fwId === 'EU_AI_ACT' ? 'EU AI Act' : 'DORA'}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs font-mono">
          <div className="p-3 rounded-lg bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-500 uppercase block">Candidate Bundle</span>
            <span className="text-cyan-300 font-bold">{deltaOscalReport.candidateVersion}</span>
            <span className="text-[10px] text-gray-500 block truncate mt-0.5">
              {deltaOscalReport.candidateDigest}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-500 uppercase block">Computed Δ_OSCAL</span>
            <span className="text-lg font-bold text-indigo-300 tabular-nums">
              {deltaOscalReport.deltaOscalScore.toFixed(4)}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-500 uppercase block">Controls Remediated</span>
            <span className="text-lg font-bold text-emerald-400 tabular-nums">
              {deltaOscalReport.remediatedCount}
            </span>
          </div>
          <div className="p-3 rounded-lg bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-500 uppercase block">Modified / Added</span>
            <span className="text-lg font-bold text-amber-300 tabular-nums">
              {deltaOscalReport.modifiedCount} / {deltaOscalReport.addedCount}
            </span>
          </div>
        </div>

        <div className="space-y-2 text-xs font-mono">
          {deltaOscalReport.changes.map(ch => (
            <div
              key={ch.controlId}
              className="p-3 rounded-lg bg-gray-950 border border-gray-800 flex flex-wrap items-center justify-between gap-2"
            >
              <div>
                <span className="font-bold text-white">{ch.controlId}</span>
                <span className="text-gray-400 ml-2 font-sans">{ch.title}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-gray-500">{ch.hashDelta}</span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    ch.changeType === 'REMEDIATED'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : ch.changeType === 'ADDED'
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                      : ch.changeType === 'MODIFIED'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-gray-900 text-gray-400 border-gray-800'
                  }`}
                >
                  {ch.changeType}: {ch.previousStatus} → {ch.currentStatus}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Regulatory Compliance Milestones Checklist (persisted in GovernanceContext) */}
      <RegulatoryChecklistWidget />

      {/* Embedded Regulator-Ready Report Exporter */}
      <ReportExporter
        frameworks={filteredFrameworks}
        controlDomains={filteredDomains}
        overallComplianceScore={overallPercent}
        activeCategory={selectedCategory}
        statusFilter={statusFilter}
        treatyOnly={treatyOnly}
        searchQuery={searchQuery}
      />
      </>
      )}
        </motion.div>
      </AnimatePresence>

      {/* Expandable Compliance Detail Drawer for Selected Cell */}
      <ExpandableComplianceDetailDrawer
        activeCell={activeCell}
        fetchState={cellFetchState}
        fetchSource={cellFetchSource}
        onClose={() => {
          setActiveCell(null);
          setCellFetchState('idle');
        }}
        regoDriftInput={regoDriftInput}
        onRegoDriftChange={setRegoDriftInput}
        regoMerkleValid={regoMerkleValid}
        onRegoMerkleChange={setRegoMerkleValid}
        regoRteeValid={regoRteeValid}
        onRegoRteeChange={setRegoRteeValid}
        regoEvalResult={regoEvalResult}
        onSimulateRego={handleSimulateRegoInDrawer}
      />

      {/* Gemini AI Regulatory Insight Sidebar */}
      <RegulatoryInsightSidebar 
        isOpen={insightSidebarOpen} 
        onClose={() => setInsightSidebarOpen(false)} 
      />
    </div>
  );
};
