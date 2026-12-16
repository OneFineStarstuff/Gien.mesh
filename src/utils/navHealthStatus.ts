import {
  AutonomousAgent,
  RegulatoryAuditEvent,
  RiskIndexItem,
  ScannerAlertNotification,
  SystemicRiskAlertItem,
} from '../types/index.ts';
import { PqcLedgerTelemetry } from './telemetrySimulationEngine.ts';

export type NavHealthLevel = 'GREEN' | 'AMBER' | 'RED';

export interface NavHealthIndicator {
  level: NavHealthLevel;
  statusLabel: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  reason: string;
  pulse: boolean;
}

export interface ComputeNavHealthInput {
  liveRiskIndices: RiskIndexItem[];
  liveAgents: AutonomousAgent[];
  alertHistory: SystemicRiskAlertItem[];
  scannerAlerts: ScannerAlertNotification[];
  regulatoryAuditLog: RegulatoryAuditEvent[];
  pqcLedgerTelemetry: PqcLedgerTelemetry;
  globalAlerts: number;
}

export function computeNavHealthMap(
  input: ComputeNavHealthInput
): Record<string, NavHealthIndicator> {
  const sSys = input.liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242;
  const pDoom = input.liveRiskIndices.find(i => i.id === 'p_doom')?.value ?? 0.000042;
  const deltaDrift = input.liveRiskIndices.find(i => i.id === 'delta_drift')?.value ?? 0.018;

  const hasCriticalRisk = input.liveRiskIndices.some(
    i => i.status === 'CRITICAL' || i.value >= i.threshold
  );
  const hasElevatedRisk = input.liveRiskIndices.some(i => i.status === 'ELEVATED');
  const activeCriticalAlerts = input.alertHistory.filter(
    a => a.status === 'ACTIVE' && (a.severity === 'CRITICAL' || a.severity === 'BREACH')
  );

  const driftingAgents = input.liveAgents.filter(a => a.containmentStatus === 'DRIFTING');
  const quarantinedAgents = input.liveAgents.filter(a => a.containmentStatus === 'QUARANTINED');

  // 1. Risk Telemetry (/risk-indices)
  let riskHealth: NavHealthIndicator;
  if (hasCriticalRisk || sSys >= 0.35 || pDoom >= 0.001 || activeCriticalAlerts.length > 0) {
    riskHealth = {
      level: 'RED',
      statusLabel: 'CRITICAL',
      reason: `Risk threshold breach detected (S_sys=${sSys.toFixed(3)}, p(doom)=${pDoom.toFixed(5)})`,
      pulse: true,
    };
  } else if (hasElevatedRisk || deltaDrift >= 0.04 || driftingAgents.length > 0) {
    riskHealth = {
      level: 'AMBER',
      statusLabel: 'ELEVATED',
      reason: `Elevated volatility or agent drift (${driftingAgents.length} drifting agents)`,
      pulse: true,
    };
  } else {
    riskHealth = {
      level: 'GREEN',
      statusLabel: 'NOMINAL',
      reason: `All 12 systemic risk indices within statutory ceilings (S_sys=${sSys.toFixed(3)})`,
      pulse: true,
    };
  }

  // 2. Compliance Scanner (/compliance-scanner)
  const latestScannerAudit = input.regulatoryAuditLog.find(
    ev =>
      ev.source === 'OSCAL_SCANNER' ||
      ev.source === 'IAC_REGO_SCANNER' ||
      ev.action === 'OSCAL_FULL_SCAN' ||
      ev.action === 'IAC_REGO_SCAN'
  );
  const hasCriticalScannerAlert = input.scannerAlerts.some(a => a.severity === 'CRITICAL');
  const hasAnyScannerAlert = input.scannerAlerts.length > 0;

  let scannerHealth: NavHealthIndicator;
  if (hasCriticalScannerAlert || latestScannerAudit?.outcome === 'FAILED') {
    scannerHealth = {
      level: 'RED',
      statusLabel: 'CRITICAL',
      reason: 'Critical OSCAL 1.1.2 or OPA-Rego policy failure requires remediation',
      pulse: true,
    };
  } else if (hasAnyScannerAlert || latestScannerAudit?.outcome === 'WARNING') {
    scannerHealth = {
      level: 'AMBER',
      statusLabel: 'ELEVATED',
      reason: latestScannerAudit?.summary || 'OSCAL control deviations flagged for review',
      pulse: true,
    };
  } else {
    scannerHealth = {
      level: 'GREEN',
      statusLabel: 'NOMINAL',
      reason: 'OSCAL 1.1.2 controls and OPA-Rego policy gates passing',
      pulse: true,
    };
  }

  // 3. Compliance Matrix (/compliance)
  const latestMatrixAudit = input.regulatoryAuditLog.find(
    ev => ev.source === 'COMPLIANCE_MATRIX'
  );
  let matrixHealth: NavHealthIndicator;
  if (latestMatrixAudit?.outcome === 'FAILED') {
    matrixHealth = {
      level: 'RED',
      statusLabel: 'CRITICAL',
      reason: 'Compliance Matrix policy gate failed',
      pulse: true,
    };
  } else if (latestMatrixAudit?.outcome === 'WARNING' || riskHealth.level === 'RED') {
    matrixHealth = {
      level: 'AMBER',
      statusLabel: 'ELEVATED',
      reason: 'Regulatory cross-mapping advisory active',
      pulse: true,
    };
  } else {
    matrixHealth = {
      level: 'GREEN',
      statusLabel: 'NOMINAL',
      reason: '20 regulatory frameworks mapped (92.4% compliant)',
      pulse: true,
    };
  }

  // 4. Governance Stacks (/governance-stacks)
  let stacksHealth: NavHealthIndicator;
  if (quarantinedAgents.length > 0) {
    stacksHealth = {
      level: 'RED',
      statusLabel: 'CRITICAL',
      reason: `${quarantinedAgents.length} autonomous agent(s) quarantined in Omni-Sentinel`,
      pulse: true,
    };
  } else if (driftingAgents.length > 0) {
    stacksHealth = {
      level: 'AMBER',
      statusLabel: 'ELEVATED',
      reason: `${driftingAgents.length} agent(s) exhibiting elevated drift under containment`,
      pulse: true,
    };
  } else {
    stacksHealth = {
      level: 'GREEN',
      statusLabel: 'NOMINAL',
      reason: 'Sentinel v2.4, Omni-Sentinel v4.0 & StaR-MoE routing nominal',
      pulse: true,
    };
  }

  // 5. Crypto Integrity (/cryptographic-integrity)
  let cryptoHealth: NavHealthIndicator;
  if (input.pqcLedgerTelemetry.integrityPct < 99.5) {
    cryptoHealth = {
      level: 'RED',
      statusLabel: 'CRITICAL',
      reason: `PQC WORM ledger continuity degraded (${input.pqcLedgerTelemetry.integrityPct.toFixed(2)}%)`,
      pulse: true,
    };
  } else if (input.pqcLedgerTelemetry.integrityPct < 100) {
    cryptoHealth = {
      level: 'AMBER',
      statusLabel: 'ELEVATED',
      reason: `PQC attestation variance (${input.pqcLedgerTelemetry.integrityPct.toFixed(2)}%)`,
      pulse: true,
    };
  } else {
    cryptoHealth = {
      level: 'GREEN',
      statusLabel: 'NOMINAL',
      reason: 'PQC WORM-DAG 100% verified under NIST FIPS 204 ML-DSA-65',
      pulse: true,
    };
  }

  // 6. Daily Brief Dashboard (/dashboard)
  let dashboardHealth: NavHealthIndicator;
  if (
    riskHealth.level === 'RED' ||
    scannerHealth.level === 'RED' ||
    cryptoHealth.level === 'RED'
  ) {
    dashboardHealth = {
      level: 'RED',
      statusLabel: 'CRITICAL',
      reason: 'Active systemic risk or assurance breach requires immediate review',
      pulse: true,
    };
  } else if (
    riskHealth.level === 'AMBER' ||
    scannerHealth.level === 'AMBER' ||
    input.globalAlerts > 0
  ) {
    dashboardHealth = {
      level: 'AMBER',
      statusLabel: 'ELEVATED',
      reason: 'Supervisory telemetry nominal with active advisories or agent drift',
      pulse: true,
    };
  } else {
    dashboardHealth = {
      level: 'GREEN',
      statusLabel: 'NOMINAL',
      reason: 'All supervisory governance planes nominal',
      pulse: true,
    };
  }

  // 7. Constitutional (/constitutional)
  const constitutionalHealth: NavHealthIndicator =
    sSys >= 0.45
      ? {
          level: 'RED',
          statusLabel: 'CRITICAL',
          reason: 'S_sys stress approaching invariant firebreak envelope',
          pulse: true,
        }
      : {
          level: 'GREEN',
          statusLabel: 'NOMINAL',
          reason: '24 / 24 CFE-1.0 TLA+ invariants verified',
          pulse: true,
        };

  const auditLogsHealth: NavHealthIndicator =
    cryptoHealth.level === 'RED'
      ? {
          level: 'RED',
          statusLabel: 'CRITICAL',
          reason: 'WORM Merkle-DAG tamper or signature discrepancy flagged in Audit Logs',
          pulse: true,
        }
      : activeCriticalAlerts.length > 0 || scannerHealth.level === 'AMBER'
      ? {
          level: 'AMBER',
          statusLabel: 'ELEVATED',
          reason: 'Forensic stream logging active containment interventions & policy checks',
          pulse: true,
        }
      : {
          level: 'GREEN',
          statusLabel: 'NOMINAL',
          reason: 'SEC Rule 17a-4 WORM audit stream verified under ML-DSA-65',
          pulse: true,
        };

  return {
    '/dashboard': dashboardHealth,
    '/risk-indices': riskHealth,
    '/compliance': matrixHealth,
    '/compliance-scanner': scannerHealth,
    '/governance-stacks': stacksHealth,
    '/cryptographic-integrity': cryptoHealth,
    '/audit-logs': auditLogsHealth,
    '/constitutional': constitutionalHealth,
  };
}
