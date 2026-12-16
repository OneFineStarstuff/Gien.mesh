import {
  ExportNotificationItem,
  GovernanceState,
  RegulatoryAuditEvent,
  ScannerAlertNotification,
  StakeholderActivityLogItem,
  SystemicRiskAlertItem,
} from '../types/index.ts';
import { PqcWormLogEntry } from './cryptoSigner.ts';

export type OperationFeedCategory =
  | 'SYSTEM_EVENT'
  | 'COMPLIANCE_FINDING'
  | 'USER_ACTION';

export type OperationFeedSeverity = 'CRITICAL' | 'ELEVATED' | 'NOMINAL' | 'INFO';

export interface ActiveOperationItem {
  id: string;
  timestamp: string;
  category: OperationFeedCategory;
  severity: OperationFeedSeverity;
  title: string;
  summary: string;
  actorOrSource: string;
  reference: string;
  route: string;
  badge: string;
}

export interface BuildActiveOperationsFeedInput {
  state: GovernanceState;
  alertHistory: SystemicRiskAlertItem[];
  scannerAlerts: ScannerAlertNotification[];
  regulatoryAuditLog: RegulatoryAuditEvent[];
  stakeholderActivityLog: StakeholderActivityLogItem[];
  exportNotifications: ExportNotificationItem[];
  wormLogEntries: PqcWormLogEntry[];
}

function normalizeSortTimestamp(ts: string): string {
  // Accept both 'YYYY-MM-DD HH:MM:SS UTC' and 'HH:MM:SS UTC'
  if (/^\d{4}-\d{2}-\d{2}/.test(ts)) {
    return ts;
  }
  return `9999-99-99 ${ts}`;
}

export function buildActiveOperationsFeed(
  input: BuildActiveOperationsFeedInput
): ActiveOperationItem[] {
  const items: ActiveOperationItem[] = [];
  const seenIds = new Set<string>();

  const pushUnique = (item: ActiveOperationItem) => {
    if (seenIds.has(item.id)) return;
    seenIds.add(item.id);
    items.push(item);
  };

  // 1. System Events from Systemic Risk Alert History
  for (const alert of input.alertHistory) {
    const severity: OperationFeedSeverity =
      alert.severity === 'CRITICAL'
        ? 'CRITICAL'
        : alert.severity === 'BREACH' || alert.severity === 'CAUTION' || alert.severity === 'ELEVATED'
        ? 'ELEVATED'
        : 'NOMINAL';

    pushUnique({
      id: `sys-alert-${alert.id}`,
      timestamp: alert.timestamp,
      category: 'SYSTEM_EVENT',
      severity,
      title: `${alert.sector}: ${alert.shockVector}`,
      summary:
        alert.mitigationAction ||
        `${alert.metricName} recorded ${alert.breachValue} (ceiling ${alert.thresholdCeiling}).`,
      actorOrSource: `Telemetry Monitor · ${alert.metricName}`,
      reference: alert.regulatoryCitation,
      route: '/risk-indices',
      badge: alert.status,
    });
  }

  // 2. System Events from latest PQC WORM Ledger Entries
  for (const entry of input.wormLogEntries.slice(0, 4)) {
    const severity: OperationFeedSeverity =
      entry.signatureStatus === 'TAMPER_DETECTED'
        ? 'CRITICAL'
        : entry.signatureStatus === 'PENDING_VERIFICATION'
        ? 'ELEVATED'
        : 'NOMINAL';

    pushUnique({
      id: `sys-worm-${entry.id}`,
      timestamp: entry.timestampUtc,
      category: 'SYSTEM_EVENT',
      severity,
      title: `WORM-DAG ${entry.actionCategory.replace(/_/g, ' ')}: ${entry.actionTitle}`,
      summary: `Block #${entry.blockHeight} sealed by ${entry.actorName} (${entry.actorRole}) under ${entry.retentionClass}.`,
      actorOrSource: `PQC Ledger · ${entry.pqcAlgorithm}`,
      reference: entry.pqcSignature.slice(0, 28) + '…',
      route: '/cryptographic-integrity',
      badge: entry.signatureStatus,
    });
  }

  // 3. Compliance Findings from Live Scanner Alerts
  for (const finding of input.scannerAlerts) {
    pushUnique({
      id: `comp-alert-${finding.id}`,
      timestamp: finding.timestamp,
      category: 'COMPLIANCE_FINDING',
      severity: finding.severity === 'CRITICAL' ? 'CRITICAL' : 'ELEVATED',
      title: finding.title,
      summary: finding.message,
      actorOrSource: finding.source.replace(/_/g, ' '),
      reference: `${finding.citation} (${finding.ruleOrControlIds.join(', ')})`,
      route: '/compliance-scanner',
      badge: finding.severity,
    });
  }

  // 4. Compliance Findings & User Actions from Regulatory Audit Log
  const findingActions = new Set([
    'OSCAL_FULL_SCAN',
    'OSCAL_REMEDIATION',
    'IAC_REGO_SCAN',
    'REGO_EVALUATION',
  ]);

  for (const ev of input.regulatoryAuditLog) {
    const isFinding =
      findingActions.has(ev.action) ||
      ev.source === 'OSCAL_SCANNER' ||
      ev.source === 'IAC_REGO_SCANNER';

    const severity: OperationFeedSeverity =
      ev.outcome === 'FAILED'
        ? 'CRITICAL'
        : ev.outcome === 'WARNING'
        ? 'ELEVATED'
        : 'NOMINAL';

    pushUnique({
      id: `reg-${ev.id}`,
      timestamp: ev.timestamp,
      category: isFinding ? 'COMPLIANCE_FINDING' : 'USER_ACTION',
      severity,
      title: `${ev.action.replace(/_/g, ' ')} — ${ev.target}`,
      summary: ev.summary,
      actorOrSource: `${ev.delegateName} (${ev.actorRole})`,
      reference: ev.merkleDigest.slice(0, 28) + '…',
      route:
        ev.source === 'COMPLIANCE_MATRIX'
          ? '/compliance'
          : ev.source === 'SYSTEMIC_RISK'
          ? '/risk-indices'
          : '/compliance-scanner',
      badge: ev.outcome,
    });
  }

  // 5. User Actions from Stakeholder Profile Modification Log
  for (const act of input.stakeholderActivityLog) {
    pushUnique({
      id: `act-${act.id}`,
      timestamp: act.timestamp,
      category: 'USER_ACTION',
      severity: 'INFO',
      title: `${act.action.replace(/_/g, ' ')} (${act.role})`,
      summary: act.details,
      actorOrSource: `${act.delegateName} · ${act.institutionCode}`,
      reference: act.pqcAttestationDigest.slice(0, 28) + '…',
      route: '/dashboard',
      badge: 'ATTESTED',
    });
  }

  // 6. User Actions from Export Notifications
  for (const exp of input.exportNotifications) {
    pushUnique({
      id: `exp-${exp.id}`,
      timestamp: exp.timestamp,
      category: 'USER_ACTION',
      severity: 'INFO',
      title: `Exported ${exp.format} Report: ${exp.title}`,
      summary: `Generated downloadable file ${exp.filename || exp.title} under role ${input.state.role}.`,
      actorOrSource: `Supervisory Operator (${input.state.role})`,
      reference: exp.merkleSeal ? `${exp.merkleSeal.slice(0, 20)}…` : exp.format,
      route: '/submission-packages',
      badge: exp.format,
    });
  }

  return items.sort((a, b) => {
    const cmp = normalizeSortTimestamp(b.timestamp).localeCompare(
      normalizeSortTimestamp(a.timestamp)
    );
    if (cmp !== 0) return cmp;
    const rank: Record<OperationFeedSeverity, number> = {
      CRITICAL: 0,
      ELEVATED: 1,
      NOMINAL: 2,
      INFO: 3,
    };
    return rank[a.severity] - rank[b.severity];
  });
}

export function filterActiveOperations(
  items: ActiveOperationItem[],
  category: 'ALL' | OperationFeedCategory,
  searchQuery: string = '',
  severity: 'ALL' | OperationFeedSeverity = 'ALL'
): ActiveOperationItem[] {
  const q = searchQuery.trim().toLowerCase();
  return items.filter(item => {
    if (category !== 'ALL' && item.category !== category) return false;
    if (severity !== 'ALL' && item.severity !== severity) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.actorOrSource.toLowerCase().includes(q) ||
      item.reference.toLowerCase().includes(q) ||
      item.badge.toLowerCase().includes(q)
    );
  });
}

export function summarizeOperationsCounts(items: ActiveOperationItem[]) {
  let systemEvents = 0;
  let complianceFindings = 0;
  let userActions = 0;
  let critical = 0;
  let elevated = 0;
  let nominal = 0;
  let info = 0;

  for (const item of items) {
    if (item.category === 'SYSTEM_EVENT') systemEvents += 1;
    else if (item.category === 'COMPLIANCE_FINDING') complianceFindings += 1;
    else if (item.category === 'USER_ACTION') userActions += 1;

    if (item.severity === 'CRITICAL') critical += 1;
    else if (item.severity === 'ELEVATED') elevated += 1;
    else if (item.severity === 'NOMINAL') nominal += 1;
    else if (item.severity === 'INFO') info += 1;
  }

  return {
    total: items.length,
    systemEvents,
    complianceFindings,
    userActions,
    severityCounts: {
      critical,
      elevated,
      nominal,
      info,
    },
  };
}
