import { GovernanceState, RiskIndexItem, AutonomousAgent } from '../types/index.ts';
import { CrossSectorRisk } from '../context/GovernanceContext.tsx';
import { PqcLedgerTelemetry } from './telemetrySimulationEngine.ts';

export interface TelemetryCsvExportInput {
  state: GovernanceState;
  riskIndices: RiskIndexItem[];
  agents: AutonomousAgent[];
  crossSectorRisks: CrossSectorRisk[];
  pqcLedgerTelemetry: PqcLedgerTelemetry;
  filingRef: string;
  exportedAtIso?: string;
}

export interface TelemetryCsvExportResult {
  csv: string;
  filename: string;
  rowCount: number;
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildTelemetrySnapshotCsv(
  input: TelemetryCsvExportInput
): TelemetryCsvExportResult {
  const exportedAt = input.exportedAtIso || new Date().toISOString();
  const safePhase = input.state.phase.replace(/\s+/g, '-');
  const dateSlug = exportedAt.slice(0, 19).replace(/[:T]/g, '-');
  const filename = `GIEN-Telemetry-Snapshot-${input.filingRef}-${safePhase}-${dateSlug}.csv`;

  const rows: string[] = [
    [
      'section',
      'id',
      'label',
      'symbol',
      'value',
      'threshold',
      'status',
      'metadata',
      'filing_ref',
      'governance_phase',
      'exported_at_utc',
    ].join(','),
  ];

  for (const idx of input.riskIndices) {
    rows.push(
      [
        'SYSTEMIC_RISK_INDEX',
        idx.id,
        idx.name,
        idx.symbol,
        idx.id.includes('doom') ? idx.value.toFixed(6) : idx.value.toFixed(3),
        idx.threshold,
        idx.status,
        idx.regulatoryMappings.join(' | '),
        input.filingRef,
        input.state.phase,
        exportedAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const agent of input.agents) {
    rows.push(
      [
        'AUTONOMOUS_AGENT',
        agent.id,
        agent.role,
        agent.cluster,
        agent.driftDelta.toFixed(4),
        '0.045',
        agent.containmentStatus,
        `Interventions 24h: ${agent.interventions24h}`,
        input.filingRef,
        input.state.phase,
        exportedAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  for (const sector of input.crossSectorRisks) {
    rows.push(
      [
        'CROSS_SECTOR_FRAGILITY',
        sector.sector,
        sector.category,
        'SCORE_PCT',
        sector.riskScore,
        sector.contagionVelocity,
        sector.status,
        `Exposure $${sector.exposureBln}B`,
        input.filingRef,
        input.state.phase,
        exportedAt,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  rows.push(
    [
      'PQC_WORM_LEDGER',
      'WORM-MERKLE-DAG',
      'PQC Audit Ledger Integrity',
      'FIPS-204',
      input.pqcLedgerTelemetry.integrityPct.toFixed(2),
      '100',
      input.pqcLedgerTelemetry.integrityPct >= 99.9 ? 'VERIFIED' : 'ALERT',
      `Block #${input.pqcLedgerTelemetry.blockHeight} | Root ${input.pqcLedgerTelemetry.merkleRoot}`,
      input.filingRef,
      input.state.phase,
      exportedAt,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  return {
    csv: rows.join('\n'),
    filename,
    rowCount: rows.length - 1,
  };
}

export function triggerTelemetryCsvDownload(input: TelemetryCsvExportInput): TelemetryCsvExportResult {
  const result = buildTelemetrySnapshotCsv(input);
  const blob = new Blob([result.csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = result.filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
  return result;
}
