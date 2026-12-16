import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Clock,
  RefreshCw,
  ArrowUpRight,
  Lock,
  FileDown,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  aggregateExecutiveComplianceSummary,
  computeComplianceDonutGeometry,
} from '../../utils/executiveComplianceSummary.ts';
import { exportExecutiveComplianceBoardPdf } from '../../utils/executiveCompliancePdfExporter.ts';

export const ExecutiveComplianceSummary: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const navigate = useNavigate();
  const {
    state,
    oscalScanSummary,
    oscal123Report,
    runComplianceSummarySweep,
    triggerExportToast,
    logRegulatoryInteraction,
  } = useGovernance();
  const [boardPdfNotice, setBoardPdfNotice] = React.useState(false);

  const summary = React.useMemo(
    () => aggregateExecutiveComplianceSummary(oscalScanSummary, oscal123Report),
    [oscalScanSummary, oscal123Report]
  );

  const handleExportBoardPdf = () => {
    const filename = exportExecutiveComplianceBoardPdf(summary, {
      governancePhase: state.phase,
      evaluationWindow: state.evaluationWindow,
    });
    setBoardPdfNotice(true);
    triggerExportToast('Executive Compliance Board Brief', 'PDF', filename);
    logRegulatoryInteraction({
      source: 'OSCAL_SCANNER',
      action: 'MATRIX_EXPORT',
      target: filename,
      outcome: 'RECORDED',
      summary: `Exported Board Executive Compliance PDF (${summary.verifiedControls}/${summary.totalControls} controls verified, ${summary.verifiedPct.toFixed(1)}%).`,
    });
    setTimeout(() => setBoardPdfNotice(false), 3000);
  };

  const donut = React.useMemo(
    () =>
      computeComplianceDonutGeometry(
        summary.verifiedControls,
        summary.pendingControls,
        48
      ),
    [summary.verifiedControls, summary.pendingControls]
  );

  const postureStyle =
    summary.postureStatus === 'VERIFIED'
      ? {
          badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
          label: 'ALL CONTROLS VERIFIED',
        }
      : summary.postureStatus === 'CRITICAL_GAPS'
      ? {
          badge: 'bg-red-500/15 text-red-300 border-red-500/35',
          label: `${summary.criticalPending} CRITICAL PENDING`,
        }
      : {
          badge: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
          label: `${summary.pendingControls} PENDING REVIEW`,
        };

  return (
    <section
      aria-label="Executive Compliance Summary"
      data-testid="executive-compliance-summary"
      className={`bg-gray-900/95 border border-gray-800 rounded-2xl p-4 sm:p-5 space-y-4 font-sans ${className}`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 shrink-0">
            <ShieldCheck size={18} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-bold text-white tracking-tight">
                Executive Compliance Summary
              </h3>
              <span
                data-testid="exec-compliance-posture-badge"
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${postureStyle.badge}`}
              >
                {postureStyle.label}
              </span>
            </div>
            <p className="text-xs font-mono text-gray-400 mt-0.5">
              Aggregated from OSCAL 1.1.2 &amp; OSCAL 1.2.3 Compliance Scanners · {summary.totalControls} controls
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
          <button
            type="button"
            data-testid="exec-export-board-pdf-btn"
            onClick={handleExportBoardPdf}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/40 font-semibold transition-colors whitespace-nowrap"
            title="Export formatted PDF containing the compliance donut chart and control verification stats for board distribution"
          >
            <FileDown size={13} className="text-emerald-300" />
            <span>{boardPdfNotice ? 'Board PDF ✓' : 'Export Board PDF'}</span>
          </button>
          <button
            type="button"
            data-testid="exec-refresh-scan-btn"
            onClick={() => runComplianceSummarySweep()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-emerald-300 border border-gray-700 hover:border-emerald-500/40 font-semibold transition-colors whitespace-nowrap"
          >
            <RefreshCw size={13} />
            <span>Sync Scanner</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/compliance-scanner')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors whitespace-nowrap"
          >
            <span>Compliance Scanner</span>
            <ArrowUpRight size={13} />
          </button>
        </div>
      </div>

      {/* Main Content: SVG Donut Chart + Verified vs Pending Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* Donut Chart */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center p-4 rounded-xl bg-gray-950 border border-gray-800">
          <div className="relative w-40 h-40 flex items-center justify-center">
            <svg
              viewBox="0 0 120 120"
              className="w-40 h-40 -rotate-90"
              role="img"
              aria-label={`Compliance donut chart: ${summary.verifiedControls} Verified controls (${summary.verifiedPct}%) vs ${summary.pendingControls} Pending controls (${summary.pendingPct}%)`}
              data-testid="executive-compliance-donut"
            >
              {/* Background Track */}
              <circle
                cx="60"
                cy="60"
                r={donut.radius}
                fill="none"
                stroke="#1f2937"
                strokeWidth="12"
              />
              {/* Verified Segment */}
              <circle
                cx="60"
                cy="60"
                r={donut.radius}
                fill="none"
                stroke="#10b981"
                strokeWidth="12"
                strokeDasharray={donut.verifiedDasharray}
                strokeDashoffset={0}
                strokeLinecap="butt"
                data-testid="donut-segment-verified"
              />
              {/* Pending Segment */}
              {summary.pendingControls > 0 && (
                <circle
                  cx="60"
                  cy="60"
                  r={donut.radius}
                  fill="none"
                  stroke={summary.criticalPending > 0 ? '#ef4444' : '#f59e0b'}
                  strokeWidth="12"
                  strokeDasharray={donut.pendingDasharray}
                  strokeDashoffset={donut.pendingDashoffset}
                  strokeLinecap="butt"
                  data-testid="donut-segment-pending"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
              <span
                data-testid="exec-verified-pct"
                className="text-2xl font-extrabold font-mono text-white tabular-nums leading-none"
              >
                {summary.verifiedPct.toFixed(1)}%
              </span>
              <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 mt-1 font-bold">
                Verified
              </span>
            </div>
          </div>

          {/* Inline Legend */}
          <div className="flex items-center justify-center gap-4 mt-3 text-[11px] font-mono">
            <span className="flex items-center gap-1.5 text-emerald-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
              Verified ({summary.verifiedControls})
            </span>
            <span className="flex items-center gap-1.5 text-amber-300">
              <span
                className={`w-2.5 h-2.5 rounded-full inline-block ${
                  summary.criticalPending > 0 ? 'bg-red-500' : 'bg-amber-500'
                }`}
              />
              Pending ({summary.pendingControls})
            </span>
          </div>
        </div>

        {/* Breakdown Cards */}
        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 font-mono">
          {/* Verified Controls Card */}
          <div className="p-4 rounded-xl bg-gray-950 border border-emerald-500/25 space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-emerald-400" />
                Verified Controls
              </span>
              <span className="text-[11px] text-emerald-400 font-bold tabular-nums">
                {summary.verifiedPct.toFixed(1)}%
              </span>
            </div>
            <div
              data-testid="exec-verified-controls"
              className="text-2xl font-extrabold text-white tabular-nums"
            >
              {summary.verifiedControls}{' '}
              <span className="text-xs font-normal text-gray-400">
                / {summary.totalControls}
              </span>
            </div>
            <div className="text-[11px] text-gray-400 space-y-1 pt-1 border-t border-gray-800/80">
              <div className="flex justify-between tabular-nums">
                <span>OSCAL 1.1.2 Continuous:</span>
                <span className="text-emerald-300 font-semibold">
                  {summary.oscal112ComplianceRatePct}%
                </span>
              </div>
              <div className="flex justify-between tabular-nums">
                <span>OSCAL 1.2.3 Rego Gate:</span>
                <span className="text-cyan-300 font-semibold">
                  {summary.oscal123Verified} satisfied
                </span>
              </div>
            </div>
          </div>

          {/* Pending Controls Card */}
          <div className="p-4 rounded-xl bg-gray-950 border border-amber-500/25 space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span className="font-bold text-amber-300 flex items-center gap-1.5">
                <Clock size={14} className="text-amber-400" />
                Pending Controls
              </span>
              <span className="text-[11px] text-amber-400 font-bold tabular-nums">
                {summary.pendingPct.toFixed(1)}%
              </span>
            </div>
            <div
              data-testid="exec-pending-controls"
              className={`text-2xl font-extrabold tabular-nums ${
                summary.pendingControls > 0 ? 'text-amber-300' : 'text-emerald-400'
              }`}
            >
              {summary.pendingControls}{' '}
              <span className="text-xs font-normal text-gray-400">
                awaiting remediation
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-gray-800/80 text-[10px]">
              <span className="px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/30 font-bold tabular-nums">
                {summary.criticalPending} Critical
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold tabular-nums">
                {summary.majorPending} Major
              </span>
              <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 tabular-nums">
                {summary.minorPending} Minor
              </span>
              <span className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 tabular-nums">
                {summary.oscal123Pending} Rego 1.2.3
              </span>
            </div>
          </div>

          {/* Bottom Seal Footer */}
          <div className="sm:col-span-2 px-3.5 py-2.5 rounded-xl bg-gray-950/70 border border-gray-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-400">
            <span className="inline-flex items-center gap-1.5 text-indigo-300">
              <Lock size={12} className="text-indigo-400 shrink-0" />
              <span className="truncate">WORM Audit Seal: {summary.wormAuditSeal}</span>
            </span>
            <span className="inline-flex items-center gap-1 text-gray-400 tabular-nums">
              {summary.pendingControls > 0 ? (
                <AlertTriangle size={12} className="text-amber-400 shrink-0" />
              ) : (
                <CheckCircle2 size={12} className="text-emerald-400 shrink-0" />
              )}
              Last Sync: {summary.lastScanTimestamp}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};
