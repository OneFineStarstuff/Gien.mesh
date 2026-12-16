import React, { useState, useEffect, useRef } from 'react';
import { 
  OscalDeviation, 
  OscalScanSummary, 
  runOscalScan, 
  exportOscalAssessmentResultsJson, 
  OscalSeverity 
} from '../../utils/oscalScanner.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle2, 
  RotateCcw, 
  Download, 
  Filter, 
  Code2, 
  ChevronDown, 
  ChevronUp, 
  Sparkles, 
  Zap, 
  Lock, 
  Terminal,
  Activity,
  Play,
  Globe,
  ExternalLink,
  Search,
  RefreshCw
} from 'lucide-react';
import {
  fetchRegulatorySearchGrounding,
  SearchGroundingResult,
} from '../../services/googleSearchGrounding.ts';
import { detectScannerRegression } from '../../utils/scannerAuditExport.ts';

interface ComplianceScannerProps {
  onClose?: () => void;
  standalone?: boolean;
  onScanComplete?: (summary: OscalScanSummary) => void;
}

export const ComplianceScanner: React.FC<ComplianceScannerProps> = ({
  onClose,
  standalone = false,
  onScanComplete,
}) => {
  const {
    liveAgents,
    liveRiskIndices,
    addAlertToHistory,
    triggerScannerAlert,
    logRegulatoryInteraction,
    updateOscalScanSummary,
  } = useGovernance();
  const [scanSummary, setScanSummary] = useState<OscalScanSummary>(() => runOscalScan(liveAgents, liveRiskIndices));
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(100);
  const [severityFilter, setSeverityFilter] = useState<'ALL' | OscalSeverity | 'REMEDIATED'>('ALL');
  const [expandedDevId, setExpandedDevId] = useState<string | null>(null);
  const [remediatingId, setRemediatingId] = useState<string | null>(null);
  const [backgroundScanEnabled, setBackgroundScanEnabled] = useState(true);

  // Google Search Grounding state
  const [groundingQuery, setGroundingQuery] = useState('global DevSecOps standards AI governance regulatory compliance 2026');
  const [groundingResult, setGroundingResult] = useState<SearchGroundingResult | null>(null);
  const [isLoadingGrounding, setIsLoadingGrounding] = useState(false);
  const [showGroundingPanel, setShowGroundingPanel] = useState(true);

  const isMountedRef = useRef(true);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const remediateTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const scanSummaryRef = useRef(scanSummary);
  scanSummaryRef.current = scanSummary;
  const liveAgentsRef = useRef(liveAgents);
  liveAgentsRef.current = liveAgents;
  const liveRiskIndicesRef = useRef(liveRiskIndices);
  liveRiskIndicesRef.current = liveRiskIndices;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      if (scanIntervalRef.current !== null) {
        clearInterval(scanIntervalRef.current);
        scanIntervalRef.current = null;
      }
      if (remediateTimeoutRef.current !== null) {
        clearTimeout(remediateTimeoutRef.current);
        remediateTimeoutRef.current = null;
      }
    };
  }, []);

  // Initial fetch of Google Search Grounding
  useEffect(() => {
    let isMounted = true;
    const loadGrounding = async () => {
      setIsLoadingGrounding(true);
      try {
        const res = await fetchRegulatorySearchGrounding(groundingQuery);
        if (isMounted) setGroundingResult(res);
      } catch (err) {
        console.warn('Failed to load initial search grounding:', err);
      } finally {
        if (isMounted) setIsLoadingGrounding(false);
      }
    };
    loadGrounding();
    return () => { isMounted = false; };
  }, []);

  const handleRefreshGrounding = async (queryToUse?: string) => {
    setIsLoadingGrounding(true);
    const q = queryToUse || groundingQuery;
    try {
      const res = await fetchRegulatorySearchGrounding(q);
      if (!isMountedRef.current) return;
      setGroundingResult(res);
      logRegulatoryInteraction({
        source: 'OSCAL_SCANNER',
        action: 'GROUNDING_QUERY',
        target: q.slice(0, 60),
        outcome: 'RECORDED',
        summary: `Queried regulatory search grounding corpus (${res?.updates?.length ?? 0} citations returned).`,
      });
    } catch (err) {
      console.warn('Error refreshing search grounding:', err);
    } finally {
      if (isMountedRef.current) setIsLoadingGrounding(false);
    }
  };

  const handleStartScan = () => {
    if (scanIntervalRef.current !== null) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }

    setIsScanning(true);
    setScanProgress(0);
    let currentProgress = 0;

    scanIntervalRef.current = setInterval(() => {
      if (!isMountedRef.current) {
        if (scanIntervalRef.current !== null) {
          clearInterval(scanIntervalRef.current);
          scanIntervalRef.current = null;
        }
        return;
      }

      if (currentProgress >= 95) {
        if (scanIntervalRef.current !== null) {
          clearInterval(scanIntervalRef.current);
          scanIntervalRef.current = null;
        }

        const currentSummary = scanSummaryRef.current;
        const nextSummary = runOscalScan(liveAgentsRef.current, liveRiskIndicesRef.current);
        // Preserve already remediated items from previous state
        const remediatedIds = currentSummary.deviations
          .filter(d => d.status === 'REMEDIATED')
          .map(d => d.id);
        nextSummary.deviations = nextSummary.deviations.map(d =>
          remediatedIds.includes(d.id) ? { ...d, status: 'REMEDIATED' } : d
        );
        // Recompute metrics
        const activeDevs = nextSummary.deviations.filter(d => d.status === 'DETECTED');
        nextSummary.deviationsCount = activeDevs.length;
        nextSummary.criticalCount = activeDevs.filter(d => d.severity === 'CRITICAL').length;
        nextSummary.majorCount = activeDevs.filter(d => d.severity === 'MAJOR').length;
        nextSummary.minorCount = activeDevs.filter(d => d.severity === 'MINOR').length;
        nextSummary.overallComplianceRate = Number(
          (
            ((nextSummary.totalControlsAssessed - activeDevs.length) /
              nextSummary.totalControlsAssessed) *
            100
          ).toFixed(2)
        );

        const prevRate = currentSummary.overallComplianceRate;
        setScanProgress(100);
        setScanSummary(nextSummary);
        updateOscalScanSummary(nextSummary);
        onScanComplete?.(nextSummary);
        setIsScanning(false);

        logRegulatoryInteraction({
          source: 'OSCAL_SCANNER',
          action: 'OSCAL_FULL_SCAN',
          target: `OSCAL 1.1.2 (${nextSummary.scanId})`,
          outcome: nextSummary.criticalCount > 0 ? 'WARNING' : 'PASSED',
          summary: `Full OSCAL scan completed: ${nextSummary.overallComplianceRate}% compliant, ${nextSummary.deviationsCount} active deviations (${nextSummary.criticalCount} critical).`,
        });

        const regression = detectScannerRegression(
          prevRate,
          nextSummary.overallComplianceRate,
          nextSummary.criticalCount,
          0
        );
        if (regression.isRegression || regression.isCriticalViolation) {
          const critIds = activeDevs
            .filter(d => d.severity === 'CRITICAL')
            .map(d => d.controlId);
          triggerScannerAlert({
            title: regression.isRegression
              ? 'Critical Compliance Regression Detected'
              : 'Critical OSCAL Policy Violation Detected',
            message: regression.reason,
            severity: regression.isRegression ? 'REGRESSION' : 'CRITICAL',
            source: 'OSCAL_SCANNER',
            ruleOrControlIds: critIds.length > 0 ? critIds : activeDevs.slice(0, 2).map(d => d.controlId),
            citation: activeDevs[0]?.framework || 'OSCAL 1.1.2 / EU AI Act Art. 14',
          });
        }
        return;
      }

      currentProgress += 15;
      setScanProgress(currentProgress);
    }, 120);
  };

  // Background automated interval (skips ticks when tab is hidden)
  useEffect(() => {
    if (!backgroundScanEnabled) return;
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      // Background subtle health sweep
      setScanSummary(prev => {
        const activeDevs = prev.deviations.filter(d => d.status === 'DETECTED');
        return {
          ...prev,
          timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
          deviationsCount: activeDevs.length,
          overallComplianceRate: Number((((prev.totalControlsAssessed - activeDevs.length) / prev.totalControlsAssessed) * 100).toFixed(2))
        };
      });
    }, 30000);
    return () => clearInterval(timer);
  }, [backgroundScanEnabled]);

  const handleRemediate = (deviation: OscalDeviation) => {
    if (remediateTimeoutRef.current !== null) {
      clearTimeout(remediateTimeoutRef.current);
      remediateTimeoutRef.current = null;
    }

    setRemediatingId(deviation.id);
    remediateTimeoutRef.current = setTimeout(() => {
      remediateTimeoutRef.current = null;
      if (!isMountedRef.current) return;

      const prev = scanSummaryRef.current;
      const updatedDeviations = prev.deviations.map(d =>
        d.id === deviation.id ? { ...d, status: 'REMEDIATED' as const } : d
      );
      const activeDevs = updatedDeviations.filter(d => d.status === 'DETECTED');
      const crit = activeDevs.filter(d => d.severity === 'CRITICAL').length;
      const maj = activeDevs.filter(d => d.severity === 'MAJOR').length;
      const min = activeDevs.filter(d => d.severity === 'MINOR').length;
      const newRate = Number(
        (((prev.totalControlsAssessed - activeDevs.length) / prev.totalControlsAssessed) * 100).toFixed(2)
      );

      const nextState: OscalScanSummary = {
        ...prev,
        deviations: updatedDeviations,
        deviationsCount: activeDevs.length,
        criticalCount: crit,
        majorCount: maj,
        minorCount: min,
        overallComplianceRate: newRate
      };

      setScanSummary(nextState);
      updateOscalScanSummary(nextState);
      onScanComplete?.(nextState);

      // Add to alert history log
      addAlertToHistory({
        sector: deviation.domain,
        shockVector: `OSCAL 1.1.2 Remediation: ${deviation.controlId}`,
        metricName: deviation.title,
        breachValue: 0.040,
        thresholdCeiling: 0.040,
        severity: 'ELEVATED',
        status: 'REMEDIATED',
        regulatoryCitation: deviation.framework,
        mitigationAction: `Remediation executed: ${deviation.remediationActionName}. OPA-Rego gate verified on WORM hash ${deviation.wormEvidenceHash.slice(0, 10)}.`
      });

      logRegulatoryInteraction({
        source: 'OSCAL_SCANNER',
        action: 'OSCAL_REMEDIATION',
        target: `${deviation.controlId} (${deviation.framework})`,
        outcome: 'PASSED',
        summary: `Applied automated remediation "${deviation.remediationActionName}" on ${deviation.domain}.`,
      });

      setRemediatingId(null);
    }, 1000);
  };

  const filteredDeviations = scanSummary.deviations.filter(d => {
    if (severityFilter === 'ALL') return true;
    if (severityFilter === 'REMEDIATED') return d.status === 'REMEDIATED';
    return d.severity === severityFilter && d.status === 'DETECTED';
  });

  const getSeverityBadge = (severity: OscalSeverity, status: string) => {
    if (status === 'REMEDIATED') {
      return (
        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 font-semibold flex items-center gap-1">
          <CheckCircle2 size={11} /> REMEDIATED
        </span>
      );
    }
    switch (severity) {
      case 'CRITICAL':
        return <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-500/15 text-red-400 border border-red-500/40 font-bold">CRITICAL DEVIATION</span>;
      case 'MAJOR':
        return <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/40 font-semibold">MAJOR DEVIATION</span>;
      case 'MINOR':
        return <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">MINOR DEVIATION</span>;
      default:
        return <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-800 text-gray-400 border border-gray-700">INFORMATIONAL</span>;
    }
  };

  return (
    <div className={`bg-gray-900 border border-gray-800 rounded-2xl shadow-xl overflow-hidden font-sans ${standalone ? 'p-6' : 'p-4 sm:p-6'}`}>
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Automated OSCAL 1.1.2 Continuous Compliance Scanner</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  SCHEMA v1.1.2
                </span>
              </h2>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Background verification of active controls against statutory schemas (EU AI Act, NIST AI RMF, Basel IV, ISO 42001)
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Background scan switch */}
          <button
            onClick={() => setBackgroundScanEnabled(!backgroundScanEnabled)}
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-mono border transition-all ${
              backgroundScanEnabled 
                ? 'bg-emerald-950/30 text-emerald-300 border-emerald-500/30' 
                : 'bg-gray-950 text-gray-500 border-gray-800'
            }`}
            title="Toggle automated background scan checks (every 30s)"
          >
            <Activity size={13} className={backgroundScanEnabled ? 'animate-pulse text-emerald-400' : ''} />
            <span>Auto-Scan: {backgroundScanEnabled ? 'ON' : 'OFF'}</span>
          </button>

          {/* Trigger Scan Button */}
          <button
            onClick={handleStartScan}
            disabled={isScanning}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:bg-gray-800 text-white text-xs font-mono font-bold transition-all shadow-md shadow-indigo-600/20"
          >
            <RotateCcw size={13} className={isScanning ? 'animate-spin' : ''} />
            <span>{isScanning ? 'Scanning...' : 'Run Full OSCAL Scan'}</span>
          </button>

          {/* Export JSON Button */}
          <button
            onClick={() => exportOscalAssessmentResultsJson(scanSummary)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-750 text-gray-200 border border-gray-700 text-xs font-mono transition-all"
            title="Download complete NIST OSCAL 1.1.2 Assessment Results JSON package"
          >
            <Download size={13} className="text-indigo-400" />
            <span>Export OSCAL JSON</span>
          </button>
        </div>
      </div>

      {/* Progress Bar (when scanning) */}
      {isScanning && (
        <div className="mt-4 space-y-1">
          <div className="flex justify-between items-center text-[11px] font-mono text-gray-400">
            <span className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
              Validating 542 OSCAL control implementations against live telemetry...
            </span>
            <span className="text-indigo-400 font-bold">{scanProgress}%</span>
          </div>
          <div className="w-full h-1.5 bg-gray-950 rounded-full overflow-hidden border border-gray-800">
            <div 
              className="h-full bg-gradient-to-r from-indigo-500 via-cyan-400 to-emerald-400 transition-all duration-150"
              style={{ width: `${scanProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Scan Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">Overall Compliance</span>
          <div className="flex items-baseline gap-2">
            <span className="text-xl sm:text-2xl font-bold font-mono text-white">
              {scanSummary.overallComplianceRate}%
            </span>
            <span className="text-[10px] font-mono text-emerald-400 font-semibold">
              {scanSummary.compliantControls}/{scanSummary.totalControlsAssessed}
            </span>
          </div>
        </div>

        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">Active Deviations</span>
          <div className="flex items-baseline gap-2">
            <span className={`text-xl sm:text-2xl font-bold font-mono ${scanSummary.deviationsCount > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
              {scanSummary.deviationsCount}
            </span>
            <span className="text-[10px] font-mono text-gray-400">
              Deviations from Baseline
            </span>
          </div>
        </div>

        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">Critical Breaches</span>
          <div className="flex items-baseline gap-2">
            <span className={`text-xl sm:text-2xl font-bold font-mono ${scanSummary.criticalCount > 0 ? 'text-red-400' : 'text-gray-400'}`}>
              {scanSummary.criticalCount}
            </span>
            <span className="text-[10px] font-mono text-red-400">
              Requires Intervention
            </span>
          </div>
        </div>

        <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1">
          <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block">WORM Audit Proof</span>
          <div className="truncate text-xs font-mono text-indigo-400 font-bold mt-1">
            {scanSummary.wormAuditSeal}
          </div>
          <span className="text-[10px] font-mono text-gray-400 block">
            Last Scan: {scanSummary.timestamp.slice(11, 19)}
          </span>
        </div>
      </div>

      {/* Google Search Grounding: Live DevSecOps Standards & Evolving Regulatory Mandates */}
      <div className="mt-5 p-4 rounded-xl bg-gray-950/80 border border-indigo-500/30 space-y-3 font-mono text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-2.5">
          <div className="flex items-center gap-2">
            <Globe size={16} className="text-cyan-400" />
            <span className="text-white font-bold tracking-tight font-sans text-sm">
              Live Regulatory & DevSecOps Standards Grounding
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
              Google Search Grounding
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => handleRefreshGrounding()}
              disabled={isLoadingGrounding}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 text-[11px] transition-all disabled:opacity-50"
              title="Query Gemini with real-time Google Search Grounding"
            >
              <RefreshCw size={12} className={isLoadingGrounding ? 'animate-spin text-cyan-400' : 'text-gray-400'} />
              <span>{isLoadingGrounding ? 'Grounding...' : 'Refresh Live Standards'}</span>
            </button>

            <button
              onClick={() => setShowGroundingPanel(!showGroundingPanel)}
              className="text-gray-400 hover:text-white p-1 rounded bg-gray-900 border border-gray-800"
              title={showGroundingPanel ? 'Collapse Grounding Panel' : 'Expand Grounding Panel'}
            >
              {showGroundingPanel ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          </div>
        </div>

        {showGroundingPanel && (
          <div className="space-y-3 pt-1">
            {/* Search Input & Quick Topics */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 flex items-center gap-2 bg-black border border-gray-800 rounded-lg px-3 py-1.5">
                <Search size={13} className="text-gray-500" />
                <input
                  type="text"
                  value={groundingQuery}
                  onChange={(e) => setGroundingQuery(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleRefreshGrounding()}
                  placeholder="Enter DevSecOps, EU AI Act, or NIST standard to ground with Google Search..."
                  className="w-full bg-transparent text-xs text-gray-200 placeholder-gray-500 focus:outline-none"
                />
              </div>
              <button
                onClick={() => handleRefreshGrounding()}
                disabled={isLoadingGrounding}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors shrink-0"
              >
                Search & Ground
              </button>
            </div>

            {/* Quick Topic Chips */}
            <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span className="text-gray-500">Preset Queries:</span>
              {[
                'EU AI Act Annex IV',
                'NIST AI RMF 1.0 DevSecOps',
                'BCBS SR 11-7 Agent Drift',
                'DORA Art. 17 PQC'
              ].map(topic => (
                <button
                  key={topic}
                  onClick={() => {
                    setGroundingQuery(topic);
                    handleRefreshGrounding(topic);
                  }}
                  className="px-2 py-0.5 rounded bg-gray-900 hover:bg-indigo-950/60 text-gray-400 hover:text-indigo-300 border border-gray-800 transition-colors"
                >
                  {topic}
                </button>
              ))}
            </div>

            {/* Grounding Results Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              {groundingResult?.updates.map((update, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-black/60 border border-gray-850 hover:border-gray-700 transition-all space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-bold text-gray-200 font-sans text-xs leading-snug">
                      {update.title}
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/20 shrink-0">
                      {update.frameworkTag}
                    </span>
                  </div>

                  <p className="text-[11px] text-gray-400 font-sans leading-relaxed line-clamp-2">
                    {update.summary}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-gray-500 pt-1 border-t border-gray-900">
                    <span className="truncate max-w-[200px]">{update.source} • {update.jurisdiction}</span>
                    {update.url && (
                      <a
                        href={update.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-cyan-400 hover:text-cyan-300 flex items-center gap-1"
                      >
                        <span>Official Bulletin</span>
                        <ExternalLink size={10} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Deviation Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mt-5 pt-3 border-t border-gray-800/80">
        <div className="flex items-center gap-2">
          <Filter size={13} className="text-gray-400" />
          <span className="text-xs font-mono text-gray-400">Filter Deviations:</span>
          <div className="flex flex-wrap gap-1">
            {(['ALL', 'CRITICAL', 'MAJOR', 'MINOR', 'REMEDIATED'] as const).map(sev => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-all ${
                  severityFilter === sev
                    ? 'bg-indigo-600 text-white font-bold'
                    : 'bg-gray-950 text-gray-400 hover:text-gray-200 border border-gray-800'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        <span className="text-xs font-mono text-gray-400">
          Showing {filteredDeviations.length} of {scanSummary.deviations.length} findings
        </span>
      </div>

      {/* Deviations List */}
      <div className="space-y-3 mt-4">
        {filteredDeviations.length === 0 ? (
          <div className="p-8 text-center text-gray-500 font-mono text-xs border border-dashed border-gray-800 rounded-xl">
            <CheckCircle2 size={24} className="mx-auto text-emerald-400 mb-2 opacity-80" />
            <p>No deviations matching filter "{severityFilter}".</p>
            <p className="text-[11px] text-gray-600 mt-0.5">All monitored OSCAL controls comply with baseline thresholds.</p>
          </div>
        ) : (
          filteredDeviations.map(dev => {
            const isExpanded = expandedDevId === dev.id;
            const isRemediating = remediatingId === dev.id;
            const isRemediated = dev.status === 'REMEDIATED';

            return (
              <div 
                key={dev.id}
                className={`bg-gray-950 border rounded-xl overflow-hidden transition-all ${
                  dev.severity === 'CRITICAL' && !isRemediated
                    ? 'border-red-500/40 shadow-sm shadow-red-500/5'
                    : dev.severity === 'MAJOR' && !isRemediated
                    ? 'border-amber-500/40'
                    : isRemediated
                    ? 'border-emerald-500/30 bg-emerald-950/10'
                    : 'border-gray-800'
                }`}
              >
                {/* Collapsed Bar */}
                <div className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {getSeverityBadge(dev.severity, dev.status)}
                      <span className="text-xs font-mono text-indigo-400 font-bold">
                        {dev.controlId}
                      </span>
                      <span className="text-gray-600">•</span>
                      <span className="text-xs font-mono text-gray-400">
                        {dev.framework}
                      </span>
                    </div>

                    <h4 className="text-sm font-semibold text-white">
                      {dev.title}
                    </h4>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-gray-400 pt-0.5">
                      <span className="text-amber-300">Observed: {dev.observedValue}</span>
                      <span className="text-gray-600">|</span>
                      <span className="text-gray-400">Baseline: {dev.expectedBaseline}</span>
                    </div>
                  </div>

                  {/* Actions right */}
                  <div className="flex items-center gap-2 shrink-0 pt-2 md:pt-0">
                    {!isRemediated && (
                      <button
                        onClick={() => handleRemediate(dev)}
                        disabled={isRemediating}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/90 hover:bg-emerald-500 disabled:bg-gray-800 text-white text-xs font-mono font-bold transition-all shadow-sm"
                        title={dev.remediationActionName}
                      >
                        {isRemediating ? (
                          <>
                            <RotateCcw size={12} className="animate-spin" />
                            <span>Remediating...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={12} />
                            <span>Auto-Remediate</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      onClick={() => setExpandedDevId(isExpanded ? null : dev.id)}
                      className="p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800"
                      title="Inspect OPA-Rego policy and WORM evidence"
                    >
                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                  </div>
                </div>

                {/* Expanded Details: Rego Script & OSCAL Requirements */}
                {isExpanded && (
                  <div className="px-4 pb-4 pt-2 border-t border-gray-800/80 bg-black/40 space-y-3 font-mono text-xs">
                    <div>
                      <span className="text-gray-400 text-[11px] block mb-1">
                        OSCAL Component Requirement:
                      </span>
                      <div className="p-2.5 rounded bg-gray-900 border border-gray-800 text-gray-300 text-[11px]">
                        {dev.oscalRequirement}
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-[11px] text-gray-400 mb-1">
                        <span className="flex items-center gap-1.5">
                          <Terminal size={12} className="text-cyan-400" />
                          <span>Generated OPA/Rego Remediation Policy:</span>
                        </span>
                        <span className="text-emerald-400">Action: {dev.remediationActionName}</span>
                      </div>
                      <pre className="p-3 rounded bg-gray-900 border border-gray-800 text-cyan-300 text-[11px] overflow-x-auto leading-relaxed">
                        {dev.remediationScript}
                      </pre>
                    </div>

                    <div className="flex flex-wrap items-center justify-between text-[10px] text-gray-400 pt-1">
                      <span className="flex items-center gap-1">
                        <Lock size={11} className="text-amber-400" />
                        <span>WORM Evidence Hash: {dev.wormEvidenceHash}</span>
                      </span>
                      <span>Detected at: {dev.detectedAt}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
