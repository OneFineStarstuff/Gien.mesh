import { AutonomousAgent, RiskIndexItem } from '../types/index.ts';
import { seededHex } from './prng.ts';

export type OscalSeverity = 'CRITICAL' | 'MAJOR' | 'MINOR' | 'INFORMATIONAL';
export type OscalStatus = 'DETECTED' | 'REMEDIATING' | 'REMEDIATED' | 'ACCEPTED_RISK';

export interface OscalDeviation {
  id: string;
  controlId: string;
  framework: string;
  domain: string;
  title: string;
  severity: OscalSeverity;
  status: OscalStatus;
  detectedAt: string;
  observedValue: string;
  expectedBaseline: string;
  deviationSummary: string;
  oscalRequirement: string;
  remediationScript: string;
  remediationActionName: string;
  wormEvidenceHash: string;
}

export interface OscalScanSummary {
  scanId: string;
  timestamp: string;
  oscalVersion: '1.1.2';
  totalControlsAssessed: number;
  compliantControls: number;
  deviationsCount: number;
  criticalCount: number;
  majorCount: number;
  minorCount: number;
  overallComplianceRate: number;
  wormAuditSeal: string;
  deviations: OscalDeviation[];
}

export const INITIAL_OSCAL_DEVIATIONS: OscalDeviation[] = [
  {
    id: 'DEV-OSCAL-2026-001',
    controlId: 'OSCAL-AC-02.1',
    framework: 'EU AI Act Art. 14(4)(a) & NIST AI RMF GOVERN 1.2',
    domain: 'CD-02 AI Model Governance & Drift Containment',
    title: 'Autonomous Agent ASA-12 Policy Drift Ceiling Exceeded',
    severity: 'CRITICAL',
    status: 'DETECTED',
    detectedAt: '2026-10-26 08:48:12 UTC',
    observedValue: 'Δ_drift = 0.048 (Ceiling: 0.040)',
    expectedBaseline: 'Δ_drift ≤ 0.040 over 60-second rolling sliding window',
    deviationSummary: 'Market-Making Agent ASA-12 operating in HK1 cluster exceeded permissible policy variance by +0.008. Automated tripwire in advisory state.',
    oscalRequirement: 'OSCAL Component: autonomous-agent-runtime. Requirement: Real-time drift envelope constraint enforcement.',
    remediationScript: `package gien.governance.containment
default allow = false
allow {
    input.agent_id == "ASA-12"
    input.drift_delta <= 0.040
    input.sandbox_mode == "STRICT_RESTRICTED"
}`,
    remediationActionName: 'Deploy OPA-Rego Sandbox Circuit-Breaker',
    wormEvidenceHash: '0x8f4c71a39d8e2b01c54e0f9b33a2167d4981cae1837902d1829e0019fae39b71'
  },
  {
    id: 'DEV-OSCAL-2026-002',
    controlId: 'OSCAL-SC-12.4',
    framework: 'ISO/IEC 42001 Cl. 8.4 & DORA Art. 19',
    domain: 'CD-04 Zero-Trust Architecture & TEE Attestation',
    title: 'Microcode Isolation Quorum Delay on Lunar Node L-04',
    severity: 'MAJOR',
    status: 'DETECTED',
    detectedAt: '2026-10-26 07:32:00 UTC',
    observedValue: 'Attestation Quote Age: 4,120s (Max: 3,600s)',
    expectedBaseline: 'AMD SEV-SNP remote quote refresh latency ≤ 3,600s',
    deviationSummary: 'Deep-space orbital node L-04 attestation heartbeat delayed due to ionospheric solar flare. TEE hardware enclave quote exceeds freshness budget.',
    oscalRequirement: 'OSCAL Component: rtee-hardware-fabric. Requirement: Continuous post-quantum quote verification cadence.',
    remediationScript: `package gien.crypto.attestation
enforce_freshness {
    input.node_id == "L-04"
    input.quote_timestamp_delta_sec <= 3600
    input.pqc_signature_alg == "ML-DSA-65"
}`,
    remediationActionName: 'Re-Attest TEE Enclave via London Terrestrial Super-Node',
    wormEvidenceHash: '0x1b7e92d8471c99a5e840d2847c210984ef19a8473210495810294801cae84710'
  },
  {
    id: 'DEV-OSCAL-2026-003',
    controlId: 'OSCAL-SI-04.2',
    framework: 'Basel III / IV FRTB & Fed SR 11-7',
    domain: 'CD-05 Systemic Risk Monitoring & Telemetry',
    title: 'Synthetic Derivatives Contagion Velocity Approaching Statutory Trigger',
    severity: 'MAJOR',
    status: 'DETECTED',
    detectedAt: '2026-10-26 06:14:45 UTC',
    observedValue: 'Contagion Velocity = 0.382 (Warning: 0.350)',
    expectedBaseline: 'Cross-entity contagion velocity index ≤ 0.350',
    deviationSummary: 'G-SIFI synthetic credit default swap clearing network velocity reached 0.382 under high-frequency arbitrage pressure.',
    oscalRequirement: 'OSCAL Component: macro-risk-telemetry. Requirement: Dynamic liquidity margin call trigger at threshold breach.',
    remediationScript: `package gien.clearing.margins
apply_haircut {
    input.velocity > 0.350
    input.mandatory_haircut_bps := 150
    input.interbank_firebreak == true
}`,
    remediationActionName: 'Execute 150 bps Collateral Haircut Escalation',
    wormEvidenceHash: '0x43a819b407ce88421095f32095b1285091ca2857410958190348710957198421'
  },
  {
    id: 'DEV-OSCAL-2026-004',
    controlId: 'OSCAL-IA-02.3',
    framework: 'NIST FIPS 204 & SEC Rule 17a-4',
    domain: 'CD-03 Cryptographic Integrity & PQC Ledger',
    title: 'Multi-Signature WORM Root Witness Key Rotation Window',
    severity: 'MINOR',
    status: 'DETECTED',
    detectedAt: '2026-10-25 18:20:10 UTC',
    observedValue: 'Key Age: 88 Days (Standard Window: 90 Days)',
    expectedBaseline: 'Proactive ML-DSA-65 witness key renewal before day 90',
    deviationSummary: 'Threshold signature keypair for G-SIFI regulatory college audit ledger expires in 48 hours. Scheduled rotation protocol pending execution.',
    oscalRequirement: 'OSCAL Component: pqc-worm-engine. Requirement: Post-quantum witness key life-cycle renewal.',
    remediationScript: `package gien.crypto.rotation
rotate_keypair {
    input.current_day >= 88
    input.new_key_spec == "ML-DSA-65-PQC"
    input.witness_quorum >= 5
}`,
    remediationActionName: 'Schedule Automated ML-DSA-65 Key Rotation',
    wormEvidenceHash: '0x9923847102948571029384710923847102938471029384710293847102938471'
  },
  {
    id: 'DEV-OSCAL-2026-005',
    controlId: 'OSCAL-CA-07.1',
    framework: 'GDPR Art. 22 & NIST AI 600-1 GenAI',
    domain: 'CD-06 Cross-Jurisdictional Compliance Assurance',
    title: 'zkML Demographic Parity Verification Proof Refresh Gap',
    severity: 'MINOR',
    status: 'DETECTED',
    detectedAt: '2026-10-25 11:05:33 UTC',
    observedValue: 'SNARK Verification Age: 22h (Target: 12h)',
    expectedBaseline: 'Fairness demographic parity proof regeneration cadence ≤ 12h',
    deviationSummary: 'Interbank credit scoring inference cluster zk-SNARK fairness proof requires batch recalculation over new synthetic credit transactions.',
    oscalRequirement: 'OSCAL Component: zkml-fairness-verifier. Requirement: Automated periodic algorithmic fairness attestation.',
    remediationScript: `package gien.fairness.parity
assert_parity {
    input.demographic_parity_diff <= 0.015
    input.snark_proof_verified == true
}`,
    remediationActionName: 'Generate Aggregated SNARK-Pack Proof',
    wormEvidenceHash: '0x33441122556677889900aabbccddeeff00112233445566778899aabbccddeeff'
  }
];

export const runOscalScan = (
  agents?: AutonomousAgent[],
  riskIndices?: RiskIndexItem[]
): OscalScanSummary => {
  const deviations = [...INITIAL_OSCAL_DEVIATIONS];
  
  // If ASA-12 is currently nominal in telemetry, adjust or keep
  const totalControls = 542;
  const deviationsCount = deviations.filter(d => d.status === 'DETECTED').length;
  const criticalCount = deviations.filter(d => d.status === 'DETECTED' && d.severity === 'CRITICAL').length;
  const majorCount = deviations.filter(d => d.status === 'DETECTED' && d.severity === 'MAJOR').length;
  const minorCount = deviations.filter(d => d.status === 'DETECTED' && d.severity === 'MINOR').length;
  const compliantControls = totalControls - deviationsCount;
  const overallComplianceRate = Number(((compliantControls / totalControls) * 100).toFixed(2));

  return {
    scanId: `OSCAL-SCAN-${Date.now().toString().slice(-6)}`,
    timestamp: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
    oscalVersion: '1.1.2',
    totalControlsAssessed: totalControls,
    compliantControls,
    deviationsCount,
    criticalCount,
    majorCount,
    minorCount,
    overallComplianceRate,
    wormAuditSeal: `PQC-WORM-${seededHex(8, `oscal-${totalControls}-${deviationsCount}-${Date.now()}`).toUpperCase()}-ML-DSA-65`,
    deviations
  };
};

export const exportOscalAssessmentResultsJson = (summary: OscalScanSummary) => {
  const oscalDocument = {
    'assessment-results': {
      uuid: crypto.randomUUID ? crypto.randomUUID() : '847f93b1-3e4b-4a5f-9e3d-8e4719284710',
      metadata: {
        title: 'GIEN Mesh Automated OSCAL 1.1.2 Continuous Compliance Assessment',
        'published': new Date().toISOString(),
        'last-modified': new Date().toISOString(),
        version: '1.1.2',
        'oscal-version': '1.1.2',
        remarks: 'Automated telemetry validation across 20 statutory frameworks including EU AI Act, NIST AI RMF, ISO 42001, and Basel IV.'
      },
      'import-ap': {
        href: 'https://gien.mesh/assessment-plans/oscal-plan-v1.1.2.json'
      },
      results: [
        {
          uuid: crypto.randomUUID ? crypto.randomUUID() : '91847102-4b2e-4f1d-8e9a-7c8192847102',
          title: 'Continuous Hardware & Telemetry Assessment Run',
          description: `Assessed ${summary.totalControlsAssessed} control implementations across 10 control domains.`,
          start: summary.timestamp,
          end: new Date().toISOString(),
          'compliance-rate-pct': summary.overallComplianceRate,
          'worm-audit-seal': summary.wormAuditSeal,
          findings: summary.deviations.map(dev => ({
            id: dev.id,
            'target-control-id': dev.controlId,
            framework: dev.framework,
            title: dev.title,
            severity: dev.severity,
            status: dev.status,
            'observed-value': dev.observedValue,
            'expected-baseline': dev.expectedBaseline,
            description: dev.deviationSummary,
            'remediation-script-rego': dev.remediationScript,
            'worm-evidence-hash': dev.wormEvidenceHash
          }))
        }
      ]
    }
  };

  const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(oscalDocument, null, 2))}`;
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', jsonString);
  downloadAnchor.setAttribute('download', `oscal-1.1.2-assessment-${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
};
