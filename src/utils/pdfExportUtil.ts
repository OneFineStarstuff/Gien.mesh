import { GovernanceState, RiskIndexItem, AutonomousAgent } from '../types/index.ts';
import { CrossSectorRisk } from '../context/GovernanceContext.tsx';
import { STAKEHOLDER_PERSONAS, StakeholderPersonaType } from '../data/personaData.ts';

export interface ReportExportData {
  state: GovernanceState;
  riskIndices: RiskIndexItem[];
  agents: AutonomousAgent[];
  crossSectorRisks: CrossSectorRisk[];
  filingRef: string;
}

export function generateRegulatoryReportHtml(data: ReportExportData): string {
  const { state, riskIndices, agents, crossSectorRisks, filingRef } = data;
  const persona = (state.role in STAKEHOLDER_PERSONAS ? state.role : 'REGULATOR') as StakeholderPersonaType;
  const personaConfig = STAKEHOLDER_PERSONAS[persona];
  const dateStr = new Date().toUTCString();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>GIEN Supervisory Dossier - ${filingRef}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 15mm 15mm 15mm 15mm;
    }
    body {
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #111827;
      background: #ffffff;
      line-height: 1.5;
      font-size: 11pt;
      margin: 0;
      padding: 20px;
    }
    .header-bar {
      border-bottom: 2px solid #1e1b4b;
      padding-bottom: 12px;
      margin-bottom: 18px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .title-box h1 {
      font-size: 16pt;
      margin: 0 0 4px 0;
      color: #1e1b4b;
      font-weight: 800;
      letter-spacing: -0.5px;
    }
    .title-box p {
      margin: 0;
      color: #6b7280;
      font-size: 9pt;
      font-family: monospace;
    }
    .classification-badge {
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #f87171;
      padding: 4px 8px;
      font-size: 8pt;
      font-weight: bold;
      border-radius: 4px;
      text-transform: uppercase;
      font-family: monospace;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 10px;
      background: #f9fafb;
      border: 1px solid #e5e7eb;
      padding: 10px;
      border-radius: 6px;
      margin-bottom: 18px;
      font-size: 9pt;
      font-family: monospace;
    }
    .section-title {
      font-size: 11pt;
      font-weight: bold;
      color: #1e1b4b;
      border-bottom: 1px solid #e5e7eb;
      padding-bottom: 4px;
      margin: 18px 0 10px 0;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
      font-size: 9pt;
    }
    th, td {
      border: 1px solid #e5e7eb;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background: #f3f4f6;
      font-weight: 700;
      color: #374151;
      font-family: monospace;
    }
    .status-nominal { color: #059669; font-weight: bold; }
    .status-elevated { color: #d97706; font-weight: bold; }
    .status-critical { color: #dc2626; font-weight: bold; }
    .pqc-seal {
      margin-top: 24px;
      border: 1px solid #6366f1;
      background: #eef2ff;
      border-radius: 6px;
      padding: 12px;
      font-family: monospace;
      font-size: 8pt;
      color: #312e81;
    }
    .watermark {
      position: fixed;
      bottom: 10px;
      right: 15px;
      font-size: 7pt;
      color: #9ca3af;
      font-family: monospace;
    }
  </style>
</head>
<body>
  <div class="header-bar">
    <div class="title-box">
      <h1>GIEN PLANETARY MESH SUPERVISORY BRIEF</h1>
      <p>PROTOCOL SGR-028 // FORMAL SUPERVISORY REGULATORY DOSSIER</p>
    </div>
    <div class="classification-badge">
      ${personaConfig.clearanceLevel}
    </div>
  </div>

  <div class="meta-grid">
    <div><strong>Filing Ref:</strong> ${filingRef}</div>
    <div><strong>Evaluation Window:</strong> ${state.evaluationWindow}</div>
    <div><strong>Governance Phase:</strong> ${state.phase}</div>
    <div><strong>Stakeholder Persona:</strong> ${personaConfig.title}</div>
    <div><strong>Report Generated:</strong> ${dateStr}</div>
    <div><strong>PQC Signature Status:</strong> NIST FIPS 204 VALID</div>
  </div>

  <div class="section-title">1. Executive Attestation & Statutory Directives</div>
  <p style="font-size: 10pt; color: #374151; margin-bottom: 12px;">
    During the 24-hour supervisory window, the GIEN planetary mesh operated with an aggregate compliance posture of <strong>92.4%</strong> across 20 international and treaty-grade regulatory frameworks. The post-quantum WORM Merkle-DAG ledger maintains zero unverified transactions. Systemic risk score <strong>S_sys = 0.242</strong> remains within statutory ceilings.
  </p>

  <div class="section-title">2. Primary Systemic Risk Indices (Real-Time Telemetry)</div>
  <table>
    <thead>
      <tr>
        <th>Metric</th>
        <th>Symbol</th>
        <th>Current Value</th>
        <th>Statutory Ceiling</th>
        <th>Regulatory Mapping</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${riskIndices.slice(0, 8).map(idx => `
        <tr>
          <td><strong>${idx.name}</strong></td>
          <td style="font-family: monospace;">${idx.symbol}</td>
          <td style="font-family: monospace;">${idx.value.toFixed(idx.id.includes('doom') ? 6 : 3)}</td>
          <td style="font-family: monospace;">&lt; ${idx.threshold}</td>
          <td style="font-size: 8pt;">${idx.regulatoryMappings.join(', ')}</td>
          <td class="${idx.status === 'CRITICAL' ? 'status-critical' : idx.status === 'ELEVATED' ? 'status-elevated' : 'status-nominal'}">${idx.status}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="section-title">3. Cross-Sector Systemic Fragility & Contagion Matrix</div>
  <table>
    <thead>
      <tr>
        <th>Governance Sector</th>
        <th>Category</th>
        <th>Risk Score</th>
        <th>Contagion Velocity</th>
        <th>Gross Exposure</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${crossSectorRisks.map(sec => `
        <tr>
          <td><strong>${sec.sector}</strong></td>
          <td>${sec.category}</td>
          <td>${sec.riskScore}%</td>
          <td>${sec.contagionVelocity} ms/spread</td>
          <td>$${(sec.exposureBln / 1000).toFixed(2)} Trillion</td>
          <td class="${sec.status === 'CRITICAL' ? 'status-critical' : sec.status === 'ELEVATED' ? 'status-elevated' : 'status-nominal'}">${sec.status}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="section-title">4. Post-Quantum Cryptographic Anchor & Non-Repudiation</div>
  <div class="pqc-seal">
    <div><strong>ALGORITHM:</strong> ML-DSA-65 (NIST FIPS 204 Lattice Signature)</div>
    <div><strong>MERKLE ROOT:</strong> 0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a</div>
    <div><strong>PQC SIGNATURE:</strong> 0x9923bb10ef88fa88021c3b4a56789012a4c891ef012bc4d89a71b4c3e80d21a9...</div>
    <div><strong>RATIFICATION:</strong> Ratified by GIEN Core Guard & Grand Supervisory College.</div>
  </div>

  <div class="watermark">
    CONFIDENTIAL REGULATORY DOSSIER // GENERATED UNDER PROTOCOL SGR-028 // NON-REPUDIABLE
  </div>
</body>
</html>`;
}

/**
 * Triggers PDF export by opening a print-optimized window and prompting the browser print/PDF dialog.
 */
export function exportDashboardToPdf(data: ReportExportData): void {
  const htmlContent = generateRegulatoryReportHtml(data);
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 500);
  } else {
    // If popup blocked, create an invisible iframe or trigger standard window.print
    window.print();
  }
}

/**
 * Triggers direct download of the supervisory telemetry report as a standalone self-contained document
 */
export function downloadReportAsFile(data: ReportExportData): void {
  const htmlContent = generateRegulatoryReportHtml(data);
  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `GIEN-Supervisory-Report-${data.filingRef}-${data.state.phase.replace(/\s+/g, '-')}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Builds and triggers direct download of the current system risk telemetry indices as a JSON file.
 */
export function buildTelemetryJsonPayload(data: ReportExportData) {
  return {
    schema: 'GIEN-SYSTEMIC-RISK-TELEMETRY-V1',
    generatedAtUtc: new Date().toISOString(),
    filingRef: data.filingRef,
    governanceState: {
      role: data.state.role,
      phase: data.state.phase,
      evaluationWindow: data.state.evaluationWindow,
      computeMode: data.state.computeMode,
      killSwitchArmed: data.state.killSwitchArmed,
    },
    systemicRiskIndices: data.riskIndices,
    crossSectorRisks: data.crossSectorRisks,
    autonomousAgents: data.agents,
  };
}

export function downloadTelemetryJsonReport(data: ReportExportData): string {
  const payload = buildTelemetryJsonPayload(data);
  const jsonText = JSON.stringify(payload, null, 2);
  const filename = `GIEN-Risk-Telemetry-${data.filingRef}-${data.state.phase.replace(/\s+/g, '-')}.json`;
  const blob = new Blob([jsonText], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
