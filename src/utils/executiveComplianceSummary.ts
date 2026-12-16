import { OscalScanSummary } from './oscalScanner.ts';
import { Oscal123RegoScanReport } from './oscal123RegoScanner.ts';

export interface ExecutiveComplianceSummaryMetrics {
  totalControls: number;
  verifiedControls: number;
  pendingControls: number;
  verifiedPct: number;
  pendingPct: number;
  criticalPending: number;
  majorPending: number;
  minorPending: number;
  oscal112ComplianceRatePct: number;
  oscal123ComplianceRatePct: number;
  oscal123Verified: number;
  oscal123Pending: number;
  postureStatus: 'VERIFIED' | 'ATTENTION_REQUIRED' | 'CRITICAL_GAPS';
  wormAuditSeal: string;
  lastScanTimestamp: string;
}

export interface DonutGeometry {
  radius: number;
  circumference: number;
  verifiedLength: number;
  pendingLength: number;
  verifiedDasharray: string;
  pendingDasharray: string;
  pendingDashoffset: number;
}

/**
 * Aggregates live compliance scanner results (OSCAL 1.1.2 continuous assessment + OSCAL 1.2.3
 * OPA-Rego policy gate) into executive Verified vs Pending control totals.
 */
export function aggregateExecutiveComplianceSummary(
  oscalSummary: OscalScanSummary,
  oscal123Report?: Oscal123RegoScanReport | null
): ExecutiveComplianceSummaryMetrics {
  const oscal112Total = Math.max(0, oscalSummary.totalControlsAssessed);
  const oscal112Pending = Math.max(0, oscalSummary.deviationsCount);
  const oscal112Verified = Math.max(0, oscal112Total - oscal112Pending);

  const hasValid123 = Boolean(oscal123Report && oscal123Report.valid && oscal123Report.totalControls > 0);
  const oscal123Verified = hasValid123 ? oscal123Report!.compliantCount : 0;
  const oscal123Pending = hasValid123 ? oscal123Report!.nonCompliantCount : 0;
  const oscal123Total = oscal123Verified + oscal123Pending;

  const totalControls = oscal112Total + oscal123Total;
  const verifiedControls = oscal112Verified + oscal123Verified;
  const pendingControls = oscal112Pending + oscal123Pending;

  const verifiedPct =
    totalControls > 0 ? Number(((verifiedControls / totalControls) * 100).toFixed(1)) : 100;
  const pendingPct =
    totalControls > 0 ? Number((100 - verifiedPct).toFixed(1)) : 0;

  const criticalPending = oscalSummary.criticalCount;
  const majorPending = oscalSummary.majorCount;
  const minorPending = oscalSummary.minorCount;

  const postureStatus: ExecutiveComplianceSummaryMetrics['postureStatus'] =
    pendingControls === 0
      ? 'VERIFIED'
      : criticalPending > 0
      ? 'CRITICAL_GAPS'
      : 'ATTENTION_REQUIRED';

  return {
    totalControls,
    verifiedControls,
    pendingControls,
    verifiedPct,
    pendingPct,
    criticalPending,
    majorPending,
    minorPending,
    oscal112ComplianceRatePct: oscalSummary.overallComplianceRate,
    oscal123ComplianceRatePct: hasValid123 ? oscal123Report!.complianceRatePct : 100,
    oscal123Verified,
    oscal123Pending,
    postureStatus,
    wormAuditSeal: oscalSummary.wormAuditSeal,
    lastScanTimestamp: oscalSummary.timestamp,
  };
}

/**
 * Computes stroke-dasharray / stroke-dashoffset geometry for an SVG donut chart
 * representing Verified vs Pending controls.
 */
export function computeComplianceDonutGeometry(
  verifiedControls: number,
  pendingControls: number,
  radius = 48
): DonutGeometry {
  const safeVerified = Math.max(0, verifiedControls);
  const safePending = Math.max(0, pendingControls);
  const total = safeVerified + safePending;
  const circumference = Number((2 * Math.PI * radius).toFixed(3));

  if (total === 0) {
    return {
      radius,
      circumference,
      verifiedLength: circumference,
      pendingLength: 0,
      verifiedDasharray: `${circumference} ${circumference}`,
      pendingDasharray: `0 ${circumference}`,
      pendingDashoffset: 0,
    };
  }

  const verifiedLength = Number(((safeVerified / total) * circumference).toFixed(3));
  const pendingLength = Number(Math.max(0, circumference - verifiedLength).toFixed(3));

  return {
    radius,
    circumference,
    verifiedLength,
    pendingLength,
    verifiedDasharray: `${verifiedLength} ${circumference}`,
    pendingDasharray: `${pendingLength} ${circumference}`,
    pendingDashoffset: Number((-verifiedLength).toFixed(3)),
  };
}
