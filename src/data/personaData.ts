import type { Role } from '../types/index.ts';

export type StakeholderPersonaType = 'REGULATOR' | 'FINANCIAL_INSTITUTION' | 'EXECUTIVE';

export interface PersonaDataFilteringRules {
  showRawTelemetry: boolean;
  showConfidentialSupervisoryNotes: boolean;
  showEngineeringProofs: boolean;
  showExecutiveSummary: boolean;
  showArticleCitations: boolean;
  maskSensitiveInternalLogs: boolean;
  maskClassifiedSupervisoryNotes: boolean;
  abstractTechnicalComplexity: boolean;
}

export interface PersonaConfig {
  id: StakeholderPersonaType;
  roleEquivalent: Role;
  title: string;
  shortLabel: string;
  badge: string;
  badgeColor: string;
  description: string;
  targetAudience: string;
  clearanceLevel: string;
  icon: 'ShieldCheck' | 'Building2' | 'Briefcase';
  primaryMandate: string;
  visibleDataCategories: string[];
  restrictedDataCategories: string[];
  regulatoryGuidanceFocus: string;
  supervisoryGuidanceText: string;
  actionCallout: string;
  dataFilteringRules: PersonaDataFilteringRules;
}

export const STAKEHOLDER_PERSONAS: Record<StakeholderPersonaType, PersonaConfig> = {
  REGULATOR: {
    id: 'REGULATOR',
    roleEquivalent: 'REGULATOR',
    title: 'Financial Regulator & Supervisory Authority',
    shortLabel: 'Regulator View',
    badge: 'Statutory Authority',
    badgeColor: 'border-amber-500/30 bg-amber-500/10 text-amber-400',
    description: 'Supervisory college view for central banks and international oversight authorities monitoring GIEN planetary mesh compliance and systemic risk ceilings.',
    targetAudience: 'ECB, Federal Reserve, Bank of England (PRA/FCA), EBA, BIS, FINMA, SEC, MAS, HKMA',
    clearanceLevel: 'SUPERVISORY-COLLEGE-CONFIDENTIAL (Tier 1)',
    icon: 'ShieldCheck',
    primaryMandate: 'Enforce statutory compliance under EU AI Act Art. 9/14, Basel III/IV Pillar 2 capital buffers, SGR-028 filing protocols, and trigger mandatory supervisory interventions.',
    visibleDataCategories: [
      'Unmasked Statutory Article Citations (EU AI Act, GDPR, Basel III/IV, DORA)',
      'Classified Supervisory College Deliberations & Warning Directives',
      'Systemic Risk Ceiling Breach Indices (S_sys > 0.40, G-SRI > 0.35)',
      'Cross-Border Jurisdictional Sanction & Escalation Powers',
      'Official SGR-028 Sovereign Filing Registry Records',
      'Non-Repudiable Post-Quantum WORM Audit Ledger'
    ],
    restrictedDataCategories: [
      'Proprietary Bank Trading Model Weights & Commercial IP (Protected by zkML Verifier)',
      'Institutional Internal Cost Allocations & Proprietary Strategy Heuristics'
    ],
    regulatoryGuidanceFocus: 'Statutory compliance verification, enforcement triggers, and mandatory capital add-ons under supervisory mandate.',
    supervisoryGuidanceText: 'ACTIVE REGULATORY DIRECTIVE: Monitor systemic volatility across interbank clearing. Invariant CI-002 requires autonomous liquidity firebreaks if contagion velocity exceeds 70%. Review SGR-028 attestation packages.',
    actionCallout: 'Execute Supervisory Action Notice or Export Regulatory Brief',
    dataFilteringRules: {
      showRawTelemetry: true,
      showConfidentialSupervisoryNotes: true,
      showEngineeringProofs: true,
      showExecutiveSummary: false,
      showArticleCitations: true,
      maskSensitiveInternalLogs: false,
      maskClassifiedSupervisoryNotes: false,
      abstractTechnicalComplexity: false,
    }
  },

  FINANCIAL_INSTITUTION: {
    id: 'FINANCIAL_INSTITUTION',
    roleEquivalent: 'FINANCIAL_INSTITUTION',
    title: 'Financial Institution & G-SIFI Risk Ops',
    shortLabel: 'Financial Institution',
    badge: 'G-SIFI / LFI Operations',
    badgeColor: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-400',
    description: 'Internal governance and engineering console for G-SIFIs and Large Financial Institutions managing model risk, TEE enclaves, and OSCAL audit readiness.',
    targetAudience: 'Global Systemically Important Banks (G-SIBs), Asset Managers, Chief Risk Officers, Model Risk Management (MRM/SR 11-7), ML Engineers',
    clearanceLevel: 'INTERNAL-INSTITUTION-OPERATIONAL (Tier 2)',
    icon: 'Building2',
    primaryMandate: 'Maintain SR 11-7 / SR 26-2 model validation, zero-knowledge weight proofs, TEE remote attestation quotes, and avoid regulatory capital penalties.',
    visibleDataCategories: [
      'Zero-Knowledge ML (zkML) Proof Circuit Status & Commitments',
      'RTEE Hardware Enclave Quotes (AMD SEV-SNP & Intel TDX)',
      'Autonomous Agent Drift Deltas (Δ drift) & Routing Health',
      'Internal Stress Test Scenarios & Capital Add-on Estimations',
      'Machine-Readable OSCAL 1.1.2 & OPA/Rego Policy Rules',
      'Real-Time Interbank Contagion & Clearing Telemetry'
    ],
    restrictedDataCategories: [
      'Classified Cross-Firm Supervisory College Deliberations (Redacted)',
      'Confidential Multi-Bank Regulatory Sanction Memoranda (Redacted)',
      'Peer Institution Raw Proprietary Telemetry & Reserve Positions'
    ],
    regulatoryGuidanceFocus: 'Operational compliance, model validation benchmarks, TEE attestation maintenance, and self-remediation protocols.',
    supervisoryGuidanceText: 'OPERATIONAL COMPLIANCE ADVISORY: 2 agents exhibit elevated drift (Δ drift ≥ 0.040). Verify AMD SEV-SNP TEE remote attestation quotes and refresh zkML weight commitments prior to end-of-day clearing batch.',
    actionCallout: 'Re-calibrate Model Weights or Submit OSCAL Evidence',
    dataFilteringRules: {
      showRawTelemetry: true,
      showConfidentialSupervisoryNotes: false,
      showEngineeringProofs: true,
      showExecutiveSummary: false,
      showArticleCitations: true,
      maskSensitiveInternalLogs: false,
      maskClassifiedSupervisoryNotes: true,
      abstractTechnicalComplexity: false,
    }
  },

  EXECUTIVE: {
    id: 'EXECUTIVE',
    roleEquivalent: 'EXECUTIVE',
    title: 'Executive Leadership & Board of Directors',
    shortLabel: 'Executive View',
    badge: 'Board & Strategic',
    badgeColor: 'border-purple-500/30 bg-purple-500/10 text-purple-400',
    description: 'Strategic macro-level executive summary tailored for Board Risk Committees, Group CEOs, and Senior Management Function (SMCR) decision-makers.',
    targetAudience: 'Board of Directors, Group CEOs, Chief Risk Officers, Audit Committee Chairs, Executive Risk Committees',
    clearanceLevel: 'BOARD-EXECUTIVE-STRATEGIC (Tier 1)',
    icon: 'Briefcase',
    primaryMandate: 'Maintain corporate fiduciary duty, protect institutional balance sheets against systemic contagion, ensure capital adequacy, and authorize strategic risk actions.',
    visibleDataCategories: [
      'Macro Systemic Risk Index Dashboard ($S_{sys}$ = 0.284 - Nominal)',
      'Total Mesh Capital Exposure ($2.84 Trillion in Clearing Channels)',
      'Executive Risk Appetite Status & Board Fiduciary Thresholds',
      'Plain-Language Regulatory Compliance Summaries',
      'High-Level Strategic Scenarios & Contingency Drawdown Limits',
      'Strategic Fiduciary Governance Decisions & Treaty Deadlines'
    ],
    restrictedDataCategories: [
      'Low-Level Cryptographic Polynomial Commitments & Verification Keys (Abstracted to "VERIFIED")',
      'Raw Rego AST Code Snippets & TLA+ Mathematical Proofs (Abstracted to High-Level Rules)',
      'Raw Nanosecond Hardware Packet Streams & Enclave Signature Dumps (Abstracted to Status Ratings)'
    ],
    regulatoryGuidanceFocus: 'Executive fiduciary compliance, board risk governance, capital reserve thresholds, and strategic risk appetite.',
    supervisoryGuidanceText: 'BOARD RISK COMMITTEE BRIEFING: Mesh risk indices remain within Board Risk Appetite ceilings ($S_{sys} \\le 0.35$). Basel III Tier 1 capital buffer holds a 340 bps surplus above regulatory minimums. No emergency capital calls required.',
    actionCallout: 'Download Executive Board Report or Authorize Strategic Buffer',
    dataFilteringRules: {
      showRawTelemetry: false,
      showConfidentialSupervisoryNotes: false,
      showEngineeringProofs: false,
      showExecutiveSummary: true,
      showArticleCitations: true,
      maskSensitiveInternalLogs: true,
      maskClassifiedSupervisoryNotes: true,
      abstractTechnicalComplexity: true,
    }
  }
};
