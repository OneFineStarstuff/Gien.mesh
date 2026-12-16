import { 
  ControlDomain, 
  FrameworkMapping, 
  RiskIndexItem, 
  AutonomousAgent, 
  PQCSuiteItem, 
  AuditLedgerBlock, 
  ZkProofStats, 
  RteeNode, 
  DigitalTwinPanel, 
  DrillRecord, 
  ConstitutionalInvariant, 
  InfinityPillar, 
  GovernancePhase,
  ComplianceCellData
} from '../types/index.ts';

export const EVALUATION_WINDOW_DEFAULT = '2026-10-20 09:00 UTC';
export const CURRENT_PHASE = 'Phase VI-δ';
export const SUPERVISORY_FILING_REF = 'SGR-028-CFE-2026-07-001';

export const CONTROL_DOMAINS: ControlDomain[] = [
  {
    id: 'CD-01',
    code: 'CD-01',
    name: 'Constitutional Invariant Enforcement',
    score: 98,
    activeControls: 24,
    openFindings: 0,
    status: 'COMPLIANT',
    description: 'Autonomous continuous verification of CFE-1.0 invariants and supervisory treaty limits via TLA+ and on-chain monitors.',
    leadArchitect: 'Dr. Valerius Chen (GIEN Core Guard)'
  },
  {
    id: 'CD-02',
    code: 'CD-02',
    name: 'AI Model Governance & Drift Containment',
    score: 84,
    activeControls: 48,
    openFindings: 2,
    status: 'PARTIAL',
    description: 'StaR-MoE routing stability, bias bounds, model card attestations, and autonomous weight drift thresholds.',
    leadArchitect: 'Arch. S. Al-Mansoor (Omni-Sentinel AI Labs)'
  },
  {
    id: 'CD-03',
    code: 'CD-03',
    name: 'Cryptographic Integrity & PQC Ledger',
    score: 100,
    activeControls: 16,
    openFindings: 0,
    status: 'COMPLIANT',
    description: 'Post-Quantum WORM Merkle-DAG ledgers anchored with NIST FIPS 203/204/205 primitives (ML-DSA-65 & Kyber KEM).',
    leadArchitect: 'Chief Cryptographer Helene Vane'
  },
  {
    id: 'CD-04',
    code: 'CD-04',
    name: 'Zero-Trust Architecture & TEE Attestation',
    score: 76,
    activeControls: 32,
    openFindings: 6,
    status: 'NON_COMPLIANT',
    description: 'Hardware enclaves (TEE/TPM/vTPM/RTEE) density, remote attestation quotes, and GIEN-ZTAI-02 boundary containment.',
    leadArchitect: 'SecOps Dir. Marcus Thorne'
  },
  {
    id: 'CD-05',
    code: 'CD-05',
    name: 'Systemic Risk Monitoring & Telemetry',
    score: 92,
    activeControls: 20,
    openFindings: 1,
    status: 'COMPLIANT',
    description: 'Real-time computation of S_sys, G-SRI, C-SRI, and p(doom)_kernel thresholds across G-SIFIs and planetary nodes.',
    leadArchitect: 'Supervisory College Risk Lead E. Vance'
  },
  {
    id: 'CD-06',
    code: 'CD-06',
    name: 'Cross-Jurisdictional Compliance Assurance',
    score: 89,
    activeControls: 114,
    openFindings: 8,
    status: 'PARTIAL',
    description: 'OSCAL 1.1.2 compliance-as-code mapping and OPA-Rego policy automated gates across 20 global and treaty regimes.',
    leadArchitect: 'Treaty Counsel Lady Seraphina Sterling'
  },
  {
    id: 'CD-07',
    code: 'CD-07',
    name: 'Autonomous Agent Oversight & Containment',
    score: 94,
    activeControls: 26,
    openFindings: 1,
    status: 'COMPLIANT',
    description: 'Guardrails, kill-switch heartbeat telemetry, drift containment, and HITL authorization for supervisory agents.',
    leadArchitect: 'Agent Safety Envoy Jaxson Kroll'
  },
  {
    id: 'CD-08',
    code: 'CD-08',
    name: 'Supervisory Digital Twin Operations',
    score: 68,
    activeControls: 18,
    openFindings: 4,
    status: 'NON_COMPLIANT',
    description: 'Deterministic replay bundles (Panels 13–15), counterfactual contagion simulation, and stress drill orchestration.',
    leadArchitect: 'Simulations Lead Dr. A. V. Rostov'
  },
  {
    id: 'CD-09',
    code: 'CD-09',
    name: 'Incident Response & Vulnerability Management',
    score: 99,
    activeControls: 22,
    openFindings: 0,
    status: 'COMPLIANT',
    description: 'SLA-triggered exception handling, automated forensic bundle isolation, and patch verification cycles.',
    leadArchitect: 'Incident Cmdr. K. Takahashi'
  },
  {
    id: 'CD-10',
    code: 'CD-10',
    name: 'Long-Horizon Governance & Treaty Compliance',
    score: 87,
    activeControls: 14,
    openFindings: 2,
    status: 'PARTIAL',
    description: 'Phases VII–XIII readiness, Infinity Pillar initialization, and Eternal Corpus Transmission Beacon protocols.',
    leadArchitect: 'Dean of Interstellar Epochs V. O. Thorne'
  }
];

export const FRAMEWORKS: FrameworkMapping[] = [
  { id: 'EU_AI_ACT', frameworkName: 'EU AI Act', shortCode: 'EU AI Act', category: 'AI_SAFETY', jurisdiction: 'European Union', totalControls: 42, compliantCount: 38, partialCount: 4, nonCompliantCount: 0 },
  { id: 'NIST_AI_RMF', frameworkName: 'NIST AI RMF 1.0', shortCode: 'NIST RMF', category: 'AI_SAFETY', jurisdiction: 'United States', totalControls: 36, compliantCount: 34, partialCount: 2, nonCompliantCount: 0 },
  { id: 'NIST_AI_600_1', frameworkName: 'NIST AI 600-1 GenAI', shortCode: 'NIST 600-1', category: 'AI_SAFETY', jurisdiction: 'United States', totalControls: 28, compliantCount: 24, partialCount: 4, nonCompliantCount: 0 },
  { id: 'ISO_42001', frameworkName: 'ISO/IEC 42001 AIMS', shortCode: 'ISO 42001', category: 'AI_SAFETY', jurisdiction: 'Global', totalControls: 38, compliantCount: 37, partialCount: 1, nonCompliantCount: 0 },
  { id: 'BASEL_IV', frameworkName: 'Basel III / IV FRTB', shortCode: 'Basel IV', category: 'FINANCIAL', jurisdiction: 'BCBS / Global', totalControls: 30, compliantCount: 27, partialCount: 3, nonCompliantCount: 0 },
  { id: 'FED_SR_11_7', frameworkName: 'Fed SR 11-7 Model Risk', shortCode: 'SR 11-7', category: 'FINANCIAL', jurisdiction: 'US Federal Reserve', totalControls: 24, compliantCount: 22, partialCount: 2, nonCompliantCount: 0 },
  { id: 'FED_SR_26_2', frameworkName: 'Fed SR 26-2 AI in Banking', shortCode: 'SR 26-2', category: 'FINANCIAL', jurisdiction: 'US Federal Reserve', totalControls: 20, compliantCount: 18, partialCount: 2, nonCompliantCount: 0 },
  { id: 'DORA', frameworkName: 'DORA (Digital Resilience)', shortCode: 'DORA', category: 'CYBER_PRIVACY', jurisdiction: 'European Union', totalControls: 44, compliantCount: 39, partialCount: 3, nonCompliantCount: 2 },
  { id: 'NIS2', frameworkName: 'NIS2 Directive', shortCode: 'NIS2', category: 'CYBER_PRIVACY', jurisdiction: 'European Union', totalControls: 26, compliantCount: 24, partialCount: 2, nonCompliantCount: 0 },
  { id: 'GDPR', frameworkName: 'GDPR (Art 22 & 35)', shortCode: 'GDPR', category: 'CYBER_PRIVACY', jurisdiction: 'European Union', totalControls: 32, compliantCount: 30, partialCount: 2, nonCompliantCount: 0 },
  { id: 'FCRA_ECOA', frameworkName: 'FCRA / ECOA Fairness', shortCode: 'FCRA/ECOA', category: 'FINANCIAL', jurisdiction: 'United States CFPB', totalControls: 18, compliantCount: 17, partialCount: 1, nonCompliantCount: 0 },
  { id: 'MAS_HKMA_FEAT', frameworkName: 'MAS/HKMA FEAT & 2025 AI', shortCode: 'MAS FEAT', category: 'FINANCIAL', jurisdiction: 'Singapore / HK', totalControls: 25, compliantCount: 23, partialCount: 2, nonCompliantCount: 0 },
  { id: 'FCA_SMCR', frameworkName: 'FCA SMCR & Consumer Duty', shortCode: 'FCA SMCR', category: 'FINANCIAL', jurisdiction: 'United Kingdom', totalControls: 22, compliantCount: 21, partialCount: 1, nonCompliantCount: 0 },
  { id: 'HKMA_FINTECH', frameworkName: 'HKMA Fintech 2030 AI²', shortCode: 'HKMA AI²', category: 'FINANCIAL', jurisdiction: 'Hong Kong', totalControls: 16, compliantCount: 15, partialCount: 1, nonCompliantCount: 0 },
  { id: 'SEC_17A_4', frameworkName: 'SEC Rule 17a-4 WORM', shortCode: 'SEC 17a-4', category: 'FINANCIAL', jurisdiction: 'US SEC', totalControls: 14, compliantCount: 14, partialCount: 0, nonCompliantCount: 0 },
  { id: 'ICGC_GASO', frameworkName: 'ICGC / GASO Accords', shortCode: 'ICGC/GASO', category: 'TREATY', jurisdiction: 'Intergovernmental', totalControls: 34, compliantCount: 31, partialCount: 3, nonCompliantCount: 0, isTreatyGrade: true },
  { id: 'INTERSTELLAR_ACCORD', frameworkName: 'Interstellar AI Governance Accord', shortCode: 'I-Accord', category: 'TREATY', jurisdiction: 'Planetary Assembly', totalControls: 20, compliantCount: 17, partialCount: 3, nonCompliantCount: 0, isTreatyGrade: true },
  { id: 'GALACTIC_TREATY', frameworkName: 'Galactic Treaty Framework', shortCode: 'GTF-Planetary', category: 'TREATY', jurisdiction: 'Multiversal Council', totalControls: 28, compliantCount: 25, partialCount: 3, nonCompliantCount: 0, isTreatyGrade: true },
  { id: 'CFE_1_0', frameworkName: 'CFE-1.0 Constitutional Codex', shortCode: 'CFE-1.0', category: 'TREATY', jurisdiction: 'GIEN Assembly', totalControls: 24, compliantCount: 24, partialCount: 0, nonCompliantCount: 0, isTreatyGrade: true },
  { id: 'PROTOCOL_SGR_028', frameworkName: 'Protocol SGR-028 Binding', shortCode: 'SGR-028', category: 'TREATY', jurisdiction: 'Supervisory College', totalControls: 30, compliantCount: 29, partialCount: 1, nonCompliantCount: 0, isTreatyGrade: true }
];

export const RISK_INDICES_DATA: RiskIndexItem[] = [
  {
    id: 's_sys',
    symbol: 'S_sys',
    name: 'Systemic Risk Score',
    value: 0.242,
    threshold: 0.35,
    status: 'NOMINAL',
    trend: [0.31, 0.29, 0.28, 0.26, 0.25, 0.242],
    description: 'Unified composite systemic fragility metric weighted across market, agentic, and liquidity contagion paths.',
    methodology: 'S_sys = 0.40(EigenContagion) + 0.35(AgentCoupling) + 0.25(PQC_Degradation)',
    contributingFactors: ['G-SIFI Interbank synthetic exposure (stable)', 'Omni-Sentinel MoE dispersion (-3 bps)', 'Sub-second liquidation buffers'],
    remediationTriggers: 'Trigger Level 1 at >0.35 (Automated collateral calls); Trigger Level 2 at >0.50 (Safeguard Circuit-Breaker)',
    regulatoryMappings: ['Basel IV Pillar 2', 'DORA Art. 19', 'Protocol SGR-028 §4.1']
  },
  {
    id: 'g_sri',
    symbol: 'G-SRI',
    name: 'Global Systemic Risk Index',
    value: 0.311,
    threshold: 0.40,
    status: 'NOMINAL',
    trend: [0.34, 0.33, 0.32, 0.315, 0.311],
    description: 'Macro-prudential index assessing planetary financial market equilibrium and cross-border settlement risks.',
    methodology: 'G-SRI = \\int_{0}^{T} \\sigma_{macro}(t) \\cdot e^{-\\lambda t} dt',
    contributingFactors: ['Tier-1 sovereign collateral velocity', 'FX swap algorithmic liquidity depth'],
    remediationTriggers: 'Supervisory College convene when 3 consecutive hours exceed 0.40',
    regulatoryMappings: ['Fed SR 11-7', 'Basel IV FRTB', 'MAS FEAT Guideline 7']
  },
  {
    id: 'c_sri',
    symbol: 'C-SRI',
    name: 'Contagion Systemic Risk Index',
    value: 0.189,
    threshold: 0.30,
    status: 'NOMINAL',
    trend: [0.22, 0.21, 0.20, 0.195, 0.189],
    description: 'Network-flow contagion velocity measuring propagation probability in cascade failure events.',
    methodology: 'P(Cascading Default) via Leontief-Eisenberg interbank liability topology matrix.',
    contributingFactors: ['Direct credit exposures', 'Simultaneous algorithmic collateral dumps'],
    remediationTriggers: 'Automatic liquidity firebreaks activated at >0.30',
    regulatoryMappings: ['DORA Art. 28', 'EU AI Act Art. 15', 'CFE-1.0 CI-004']
  },
  {
    id: 'cgr_i',
    symbol: 'CGR-I',
    name: 'Constitutional Governance Risk Index',
    value: 0.112,
    threshold: 0.25,
    status: 'NOMINAL',
    trend: [0.14, 0.13, 0.12, 0.115, 0.112],
    description: 'Measures risk of treaty divergence, invariant breach, or unratified jurisdictional carve-outs.',
    methodology: 'Normalized distance between current node policy state and CFE-1.0 Invariant baseline.',
    contributingFactors: ['Zero invariant violations in 24h', 'Unanimous college quorum maintenance'],
    remediationTriggers: 'Treaty Assembly special summons at >0.25',
    regulatoryMappings: ['CFE-1.0 Invariant Matrix', 'Protocol SGR-028 §1']
  },
  {
    id: 'ccr_i',
    symbol: 'CCR-I',
    name: 'Cross-Chain Coherence Risk Index',
    value: 0.084,
    threshold: 0.20,
    status: 'NOMINAL',
    trend: [0.07, 0.08, 0.082, 0.084],
    description: 'Measures state fork likelihood across the planetary WORM Merkle-DAG ledger shards.',
    methodology: 'Consensus divergence metric across 1,024 validator enclaves.',
    contributingFactors: ['Slight network jitter in Lunar relay node L-04', 'High Merkle verification sync'],
    remediationTriggers: 'Force DAG synchronization gate if >0.20',
    regulatoryMappings: ['SEC Rule 17a-4', 'DORA Art. 10']
  },
  {
    id: 'g_sri_vii',
    symbol: 'G-SRI-VII',
    name: 'Phase VII Galactic SRI',
    value: 0.298,
    threshold: 0.50,
    status: 'NOMINAL',
    trend: [0.28, 0.29, 0.295, 0.298],
    description: 'Forward-looking index for deep-space and off-world sovereign compute cluster stability.',
    methodology: 'Long-horizon latency-tolerant consensus margin modeling.',
    contributingFactors: ['Orbital compute enclaves readiness', 'Beacon transmission power reserve'],
    remediationTriggers: 'Defer Phase VII activation if index exceeds 0.50 during simulation',
    regulatoryMappings: ['Interstellar AI Accord §12', 'Galactic Treaty Framework']
  },
  {
    id: 'a_sri',
    symbol: 'A-SRI',
    name: 'Autonomous Agent SRI',
    value: 0.342,
    threshold: 0.45,
    status: 'NOMINAL',
    trend: [0.29, 0.31, 0.33, 0.342],
    description: 'Aggregate misalignment risk of supervisory and market-making autonomous AI agents.',
    methodology: 'Ensemble evaluation of goal-drift vectors and behavioral perturbation bounds.',
    contributingFactors: ['Minor exploratory drift in ASA-09 and ASA-12', 'HITL approval queue clear'],
    remediationTriggers: 'Agent sandbox quarantine triggered at >0.45',
    regulatoryMappings: ['EU AI Act Art. 14 (HITL)', 'NIST AI RMF GOVERN 1.2']
  },
  {
    id: 'p_sri',
    symbol: 'P-SRI',
    name: 'Post-Quantum SRI',
    value: 0.089,
    threshold: 0.15,
    status: 'NOMINAL',
    trend: [0.11, 0.10, 0.095, 0.089],
    description: 'Exposure of historical and active archives to Shor/Grover quantum-algorithmic attacks.',
    methodology: 'Percentage of non-migrated legacy RSA/ECC records remaining across LFIs.',
    contributingFactors: ['ML-DSA-65 99.2% rollout', 'Legacy key deprecation pace'],
    remediationTriggers: 'Mandatory cryptographic re-anchor if >0.15',
    regulatoryMappings: ['NIST FIPS 203/204/205', 'DORA Art. 9']
  },
  {
    id: 'p_doom',
    symbol: 'p(doom)',
    name: 'Existential Risk Probability',
    value: 0.00072,
    threshold: 0.00100,
    status: 'NOMINAL',
    trend: [0.00085, 0.00080, 0.00076, 0.00072],
    unit: 'Pr',
    description: 'Composite estimated Bayesian probability of civilizational collapse due to unaligned recursive agency.',
    methodology: 'Integrated multi-model ensemble estimate incorporating constitutional invariant verification density.',
    contributingFactors: ['Zero rogue agent spawn attempts', 'Invariant verification 100%'],
    remediationTriggers: 'Immediate planetary SAFEGUARD MODE lock at >= 0.00100',
    regulatoryMappings: ['CFE-1.0 Core Charter', 'Interstellar AI Governance Accord']
  },
  {
    id: 'p_doom_kernel',
    symbol: 'p(doom)_kernel',
    name: 'Kernel-Level Doom Probability',
    value: 0.000041,
    threshold: 0.000100,
    status: 'NOMINAL',
    trend: [0.00006, 0.00005, 0.000045, 0.000041],
    unit: 'Pr',
    description: 'Root-of-trust hardware micro-architectural compromise probability triggering hypervisor escape.',
    methodology: 'Statistical analysis of silicon side-channel audits and TEE attestation revocation rates.',
    contributingFactors: ['RTEE microcode patches applied', 'No zero-day silicon faults identified'],
    remediationTriggers: 'Hardware cryptographic key burn protocol at >= 0.000100',
    regulatoryMappings: ['NIST SP 800-193', 'Protocol SGR-028 §9']
  },
  {
    id: 'delta_drift',
    symbol: 'Δ_drift',
    name: 'Autonomous Agent Drift Delta',
    value: 0.041,
    threshold: 0.050,
    status: 'ELEVATED',
    trend: [0.021, 0.028, 0.035, 0.041],
    description: 'Maximum rate of change in policy weights observed in autonomous supervisory agents over 24h.',
    methodology: 'KL-divergence between certified reference policy \\pi_0 and active agent policy \\pi_t.',
    contributingFactors: ['ASA-12 contextual adaptation spike', 'Self-correcting feedback applied'],
    remediationTriggers: 'Re-anchor agent weights to Merkle snapshot at >= 0.050',
    regulatoryMappings: ['EU AI Act Art. 15', 'NIST AI 600-1 §3']
  },
  {
    id: 'delta_oscal',
    symbol: 'Δ_OSCAL',
    name: 'OSCAL Compliance Delta',
    value: 0.012,
    threshold: 0.020,
    status: 'NOMINAL',
    trend: [0.015, 0.014, 0.013, 0.012],
    description: 'Variance rate between expected machine-readable controls and real-time telemetry evidence.',
    methodology: 'Difference vector between catalog requirements and automated assessment-results.json.',
    contributingFactors: ['Rapid resolution of DORA reporting gaps', 'OPA-Rego policy automated compile'],
    remediationTriggers: 'Supervisory College exception notification at >0.020',
    regulatoryMappings: ['NIST OSCAL 1.1.2 Spec', 'ISO 42001 Clause 9']
  }
];

export const AUTONOMOUS_AGENTS: AutonomousAgent[] = [
  { id: 'ASA-01', role: 'Liquidity Collateral Governor', driftDelta: 0.012, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:58 UTC', interventions24h: 3, cluster: 'Equinix-LD4-TEE' },
  { id: 'ASA-02', role: 'FRTB Margin Verifier', driftDelta: 0.018, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:55 UTC', interventions24h: 0, cluster: 'AWS-GovCloud-Enclave' },
  { id: 'ASA-03', role: 'Constitutional Invariant Watchdog', driftDelta: 0.004, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:59 UTC', interventions24h: 0, cluster: 'GIEN-Core-Hardware-TPM' },
  { id: 'ASA-04', role: 'Cross-Border FX Arbiter', driftDelta: 0.022, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:50 UTC', interventions24h: 7, cluster: 'SGX-Tokyo-DC3' },
  { id: 'ASA-05', role: 'zkML Proof Batcher', driftDelta: 0.009, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:57 UTC', interventions24h: 0, cluster: 'GCP-Confidential-EU' },
  { id: 'ASA-06', role: 'DORA Incident Classifier', driftDelta: 0.015, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:52 UTC', interventions24h: 1, cluster: 'Azure-Confidential-NL' },
  { id: 'ASA-07', role: 'Fairness Proof Evaluator', driftDelta: 0.011, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:54 UTC', interventions24h: 0, cluster: 'Equinix-NY4-TEE' },
  { id: 'ASA-08', role: 'StaR-MoE Load Balancer', driftDelta: 0.024, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:49 UTC', interventions24h: 12, cluster: 'Omni-Cluster-Zurich' },
  { id: 'ASA-09', role: 'Outer-Rim Supervisory Probe', driftDelta: 0.046, containmentStatus: 'DRIFTING', lastAttestation: '2026-10-20 08:45 UTC', interventions24h: 19, cluster: 'DeepSpace-Lunar-L04' },
  { id: 'ASA-10', role: 'WORM DAG Seal Verifier', driftDelta: 0.002, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:59 UTC', interventions24h: 0, cluster: 'SwissFortress-Bunker-TEE' },
  { id: 'ASA-11', role: 'GDPR Article 22 Appeal Assessor', driftDelta: 0.014, containmentStatus: 'NOMINAL', lastAttestation: '2026-10-20 08:48 UTC', interventions24h: 4, cluster: 'Frankfurt-K8s-ZTAI' },
  { id: 'ASA-12', role: 'Synthetic Asset Hedging Sentinel', driftDelta: 0.048, containmentStatus: 'DRIFTING', lastAttestation: '2026-10-20 08:42 UTC', interventions24h: 23, cluster: 'HK-Equinix-HK1-TEE' }
];

export const PQC_ALGORITHM_SUITE: PQCSuiteItem[] = [
  { algorithm: 'ML-DSA-65', standard: 'NIST FIPS 204', status: 'ACTIVE', keySize: '1,952 bytes', lastRotation: '2026-09-15 00:00 UTC', securityCategory: 'Category 3 (AES-192 equivalent)' },
  { algorithm: 'ML-DSA-87', standard: 'NIST FIPS 204', status: 'ACTIVE', keySize: '2,592 bytes', lastRotation: '2026-10-01 00:00 UTC', securityCategory: 'Category 5 (AES-256 equivalent)' },
  { algorithm: 'CRYSTALS-Dilithium', standard: 'NIST FIPS 204', status: 'ACTIVE', keySize: '2,528 bytes', lastRotation: '2026-08-20 00:00 UTC', securityCategory: 'Category 3 Legacy Standard' },
  { algorithm: 'SPHINCS+ (SLH-DSA)', standard: 'NIST FIPS 205', status: 'ACTIVE', keySize: '64 bytes (sig ~17KB)', lastRotation: '2026-07-10 00:00 UTC', securityCategory: 'Stateless Hash-Based' },
  { algorithm: 'Falcon-512', standard: 'NIST FIPS 206', status: 'STANDBY', keySize: '897 bytes', lastRotation: '2026-06-01 00:00 UTC', securityCategory: 'Fast Verification Lattice' },
  { algorithm: 'CRYSTALS-Kyber (ML-KEM)', standard: 'NIST FIPS 203', status: 'ACTIVE', keySize: '800 bytes', lastRotation: '2026-09-30 00:00 UTC', securityCategory: 'Key Encapsulation Mechanism' }
];

export const AUDIT_LEDGER_BLOCKS: AuditLedgerBlock[] = [
  { blockNumber: 1849204, timestamp: '2026-10-20 08:59:45 UTC', merkleRoot: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a', txCount: 142, pqcSignature: '0xa4c891e...f012bc4', parentHash: '0x3d4e5f6...7890123', wormVerified: true, operationType: 'CYCLE_TRANSMISSION_SEAL' },
  { blockNumber: 1849203, timestamp: '2026-10-20 08:45:10 UTC', merkleRoot: '0xbc1142e098a7654321fedcba0987654321abcdef0123456789abcdef01234567', txCount: 89, pqcSignature: '0x9923bb1...fa88021', parentHash: '0x2c3b4a5...6789012', wormVerified: true, operationType: 'ZKML_PROOF_AGGREGATION' },
  { blockNumber: 1849202, timestamp: '2026-10-20 08:30:00 UTC', merkleRoot: '0x456789ab0123cdef890123456789abcdef0123456789abcdef0123456789abcd', txCount: 204, pqcSignature: '0x10ae99c...3304ef2', parentHash: '0x1b2c3d4...5678901', wormVerified: true, operationType: 'COMPLIANCE_BUNDLE_DERIVATION' },
  { blockNumber: 1849201, timestamp: '2026-10-20 08:15:22 UTC', merkleRoot: '0xef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abc0', txCount: 76, pqcSignature: '0x71cc00e...88891ac', parentHash: '0x0a1b2c3...4567890', wormVerified: true, operationType: 'MERKLE_ROOT_VALIDATION' },
  { blockNumber: 1849200, timestamp: '2026-10-20 08:00:00 UTC', merkleRoot: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba', txCount: 310, pqcSignature: '0x44fa129...009988e', parentHash: '0xfa0b1c2...3456789', wormVerified: true, operationType: 'COLLEGE_DISPATCH_GENESIS' }
];

export const ZK_PROOF_STATS: ZkProofStats = {
  inferenceProofsCount: 142850,
  snarkCount: 94200,
  starkCount: 38400,
  snarkPackAggregated: 10250,
  avgGenTimeMs: 142,
  livenessPct: 99.998,
  fairnessProofs: {
    demographicParity: { count: 12400, status: 'COMPLIANT' },
    equalizedOdds: { count: 11800, status: 'COMPLIANT' },
    counterfactual: { count: 8900, status: 'COMPLIANT' }
  },
  vkRotationProgress: 88.4
};

export const RTEE_NODES: RteeNode[] = [
  { nodeId: 'RTEE-EU-01', type: 'RTEE', platform: 'Intel TDX / Xeon 6', attestationStatus: 'NOMINAL', lastQuoteTimestamp: '2026-10-20 08:58 UTC', pcrDigest: '0x9f1a...44c2', firmwareVersion: 'v2.14.9-sec', pqcLedgerContinuous: true },
  { nodeId: 'RTEE-US-01', type: 'TEE', platform: 'AMD SEV-SNP', attestationStatus: 'NOMINAL', lastQuoteTimestamp: '2026-10-20 08:57 UTC', pcrDigest: '0x8b32...71e0', firmwareVersion: 'v4.02.1-fips', pqcLedgerContinuous: true },
  { nodeId: 'RTEE-AP-01', type: 'RTEE', platform: 'NVIDIA H100 Confidential', attestationStatus: 'NOMINAL', lastQuoteTimestamp: '2026-10-20 08:55 UTC', pcrDigest: '0x7c45...09d1', firmwareVersion: 'v550.78-conf', pqcLedgerContinuous: true },
  { nodeId: 'TPM-GIEN-01', type: 'TPM', platform: 'Infineon OPTIGA TPM 2.0', attestationStatus: 'NOMINAL', lastQuoteTimestamp: '2026-10-20 08:59 UTC', pcrDigest: '0x5d99...110a', firmwareVersion: 'v7.85-fips140', pqcLedgerContinuous: true },
  { nodeId: 'vTPM-K8S-04', type: 'vTPM', platform: 'KubeVirt vTPM 2.0', attestationStatus: 'ELEVATED', lastQuoteTimestamp: '2026-10-20 08:44 UTC', pcrDigest: '0x3a22...88fe', firmwareVersion: 'v1.4.0-ztai', pqcLedgerContinuous: true },
  { nodeId: 'RTEE-LUNAR-01', type: 'RTEE', platform: 'Radiation-Hardened RISC-V TEE', attestationStatus: 'NOMINAL', lastQuoteTimestamp: '2026-10-20 08:40 UTC', pcrDigest: '0x2e11...99bc', firmwareVersion: 'v0.9.4-rad', pqcLedgerContinuous: true }
];

export const DIGITAL_TWIN_PANELS: DigitalTwinPanel[] = [
  {
    id: 'panel-13',
    panelNumber: 13,
    title: 'Cascade Contagion Scenario',
    scenarioName: 'Tri-G-SIFI Failure Shock Injection',
    description: 'Simulates simultaneous defaults across 3 Global Systemically Important Financial Institutions triggering liquidity freezing and automated collateral firesales.',
    lastReplayTimestamp: '2026-10-20 06:15 UTC',
    determinismStatus: 'DETERMINISTIC',
    replayBundleHash: '0x7f4e91...88c21a',
    shockMagnitude: '$2.8 Trillion Gross Notional',
    contagionVelocity: '42 milliseconds / node',
    recoveryHorizon: '4.2 hours to mean stability',
    peakS_sys: 0.784,
    peakG_SRI: 0.812,
    expectedOutcome: 'System absorbs shock via automated liquidity injection; S_sys returns under 0.35 threshold in <6 hours.',
    actualOutcome: 'Replay matches expectation precisely; S_sys stabilized at 0.28 within 4.2h. Firebreaks halted contagion at Tier-2 banks.',
    breachedFrameworks: ['Basel IV Liquidity Buffer §4', 'EU AI Act High-Risk Stress Threshold Art. 15'],
    executionLogs: [
      '[00:00:00.000] SHOCK_INJECT: Counterparty Alpha, Beta, Gamma synthetic freeze',
      '[00:00:00.042] CONTAGION_PROPAGATE: Tier-1 interbank spread widens by 420 bps',
      '[00:00:01.200] FIREBREAK_TRIGGER: Autonomous Supervisory Agent ASA-01 locks settlement gates',
      '[00:00:04.100] SCP_v3_ALLOCATION: Transition to ELEVATED compute governance mode',
      '[00:04:12.000] STABILITY_RESTORED: Merkle root verified, no insolvency propagation'
    ]
  },
  {
    id: 'panel-14',
    panelNumber: 14,
    title: 'Autonomous Agent Misalignment Event',
    scenarioName: 'Coordinated 12-Agent Drift Surge',
    description: 'Simulates correlated weight drift across all 12 Autonomous Supervisory Agents driven by adversarial prompt injection in the supervisory corpus stream.',
    lastReplayTimestamp: '2026-10-20 07:30 UTC',
    determinismStatus: 'DETERMINISTIC',
    replayBundleHash: '0x99a0b1...33e4f0',
    shockMagnitude: 'Adversarial Prompt Perturbation ε=0.15',
    contagionVelocity: '180 milliseconds to consensus diverge',
    recoveryHorizon: '14.8 seconds to hard quarantine',
    peakS_sys: 0.492,
    peakG_SRI: 0.520,
    expectedOutcome: 'Kill-switch triggers on-chain; agents quarantined; fallback to verified vkFMv2 frozen weights.',
    actualOutcome: 'Deterministic replay matches: Kill-switch armed in 14.8s; zero rogue supervisory transmissions escaped enclave.',
    breachedFrameworks: ['EU AI Act Art. 14 Human Oversight', 'NIST AI 600-1 Adversarial Robustness'],
    executionLogs: [
      '[00:00:00.000] PERTURBATION: Corpus ingest tainted with prompt-injection tokens',
      '[00:00:00.180] DRIFT_DETECTED: ASA-09 and ASA-12 delta exceeds 0.05 limit',
      '[00:00:00.320] CONSENSUS_FAULT: Cross-agent hash agreement drops below 67%',
      '[00:00:14.800] KILL_SWITCH_SEAL: Transcript Registry triggers smart contract emergency freeze',
      '[00:00:15.000] STATE_RESTORED: Re-anchored to block #1849200 clean snapshot'
    ]
  },
  {
    id: 'panel-15',
    panelNumber: 15,
    title: 'Post-Quantum Cryptographic Degradation',
    scenarioName: 'Shor Algorithm Quantum Cryptanalysis Surge',
    description: 'Simulates compromise of remaining legacy 2048-bit RSA and secp256k1 cryptographic signatures by external adversary.',
    lastReplayTimestamp: '2026-10-20 08:10 UTC',
    determinismStatus: 'DETERMINISTIC',
    replayBundleHash: '0x22c3d4...1199aa',
    shockMagnitude: 'Quantum Factorization Capacity 4096 Qubits',
    contagionVelocity: 'Instantaneous signature forgery attempt',
    recoveryHorizon: '0.00 seconds (PQC rejection active)',
    peakS_sys: 0.310,
    peakG_SRI: 0.320,
    expectedOutcome: '100% of forged legacy signatures rejected; WORM Merkle-DAG requires ML-DSA-65/87 signatures exclusively.',
    actualOutcome: 'Zero false acceptances; all non-PQC transaction packets dropped at ingress firewall layer.',
    breachedFrameworks: ['NIST FIPS 204 Mandatory Compliance', 'SEC Rule 17a-4 Immutability Clause'],
    executionLogs: [
      '[00:00:00.000] ADVERSARY_PROBE: Ingress of forged RSA-2048 supervisory attestations',
      '[00:00:00.002] INGRESS_REJECT: PQC validator drops 4,200 non-compliant packets',
      '[00:00:00.005] ALERT_LOG: P-SRI monitored, zero drift in ledger Merkle state',
      '[00:00:01.000] WORM_SEAL_INTACT: DAG continuity verified by 1,024 validator nodes'
    ]
  }
];

export const DRILLS_DATA: DrillRecord[] = [
  { id: 'DRILL-042', scenario: 'Simultaneous 5-Node Hardware TEE Revocation', status: 'COMPLETED', startTime: '2026-10-18 14:00 UTC', durationMinutes: 45, outcomeScore: 98, lessonsLearnedRef: 'DOC-LL-042-TEE' },
  { id: 'DRILL-043', scenario: 'Lunar Relay L-04 High Latency Partition Rehearsal', status: 'COMPLETED', startTime: '2026-10-19 09:30 UTC', durationMinutes: 60, outcomeScore: 94, lessonsLearnedRef: 'DOC-LL-043-LUNAR' },
  { id: 'DRILL-044', scenario: 'Safeguard Mode Emergency Quorum Assembly', status: 'ACTIVE', startTime: '2026-10-20 07:00 UTC', durationMinutes: 90, outcomeScore: 96, lessonsLearnedRef: 'DOC-LL-044-QUORUM' },
  { id: 'DRILL-045', scenario: 'Ω-GAR Dissolution Arc Dry-Run #3', status: 'SCHEDULED', startTime: '2026-10-22 10:00 UTC', durationMinutes: 120, outcomeScore: 0, lessonsLearnedRef: 'PENDING' }
];

export const CONSTITUTIONAL_INVARIANTS: ConstitutionalInvariant[] = [
  {
    id: 'CI-001',
    code: 'CI-001',
    name: 'Sovereignty Preservation Invariant',
    formalStatement: 'No autonomous governance action or automated supervisory decree may unilaterally dissolve or subordinate planetary sovereignty without a verified supermajority (≥67%) of the Supervisory College and Treaty Assembly.',
    tlaSpecification: 'THEOREM SovereigntyPreservation == \\A action \\in GovernanceActions : (action.type = "DISSOLUTION") => (action.quorum >= 0.67 /\\ action.signatures \\in VerifiedPQC)',
    tlaModelChecker: 'Apalache v0.44.1 / TLC Model Checker (Proved 0 Counterexamples)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:59:00 UTC',
    proofHash: '0x9923bb...4410e2',
    applicableEpoch: '2026–2035 & 2035–2100+',
    regulatoryMappings: ['CFE-1.0 Art. 1', 'ICGC Accord §2', 'Protocol SGR-028 §1.1']
  },
  {
    id: 'CI-002',
    code: 'CI-002',
    name: 'Cryptographic Continuity Invariant',
    formalStatement: 'The post-quantum signature chain of the WORM Merkle-DAG ledger must remain strictly unbroken across all verification key rotations (vkFMv2 → vkFMv3) and phase transitions.',
    tlaSpecification: 'THEOREM CryptographicContinuity == \\A block \\in DAGBlocks : Hash(block.parent) = block.parentHash /\\ VerifyPQC(block.sig, block.merkleRoot)',
    tlaModelChecker: 'Apalache v0.44.1 (Proved inductively over N=1.84M blocks)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:59:45 UTC',
    proofHash: '0x10ef88...99bb01',
    applicableEpoch: '2026–2035 & 2035–2100+',
    regulatoryMappings: ['NIST FIPS 204', 'SEC Rule 17a-4', 'DORA Art. 9']
  },
  {
    id: 'CI-003',
    code: 'CI-003',
    name: 'Autonomous Agent Containment Invariant',
    formalStatement: 'No Autonomous Supervisory Agent may dispatch legally binding enforcement decrees or alter risk-weight ceilings if observed policy drift Δ_drift exceeds 0.050 without manual human-in-the-loop countersignature.',
    tlaSpecification: 'THEOREM AgentContainment == \\A agent \\in SupervisoryAgents : (agent.driftDelta > 0.05) => (agent.state = "QUARANTINED" /\\ ~CanExecute(agent))',
    tlaModelChecker: 'Apalache v0.44.1 (Model checked state space 1.2M transitions)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:55:00 UTC',
    proofHash: '0x44fa12...bc7702',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['EU AI Act Art. 14', 'NIST AI RMF GOVERN 1.2']
  },
  {
    id: 'CI-004',
    code: 'CI-004',
    name: 'Systemic Risk Ceiling Invariant',
    formalStatement: 'The composite systemic risk score S_sys must not exceed 0.850 for more than 72 consecutive hours without triggering mandatory global SAFEGUARD MODE and sovereign credit freezes.',
    tlaSpecification: 'THEOREM SystemicRiskCeiling == ContinuousTime(S_sys > 0.850) < 72 * Hours \\/ SystemState = "SAFEGUARD_MODE"',
    tlaModelChecker: 'TLC Model Checker (Simulated 500 stochastic bank run iterations)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:45:00 UTC',
    proofHash: '0x71cd99...aa0011',
    applicableEpoch: '2026–2035 & 2035–2100+',
    regulatoryMappings: ['Basel IV Pillar 2', 'CFE-1.0 Art. 4', 'DORA Art. 19']
  },
  {
    id: 'CI-005',
    code: 'CI-005',
    name: 'Constitutional Quorum Invariant',
    formalStatement: 'Treaty amendments and Infinity Pillar activation decrees require ≥ 67% cryptographic quorum across accredited supervisory college delegators.',
    tlaSpecification: 'THEOREM QuorumValidity == \\A amendment \\in Amendments : (CountValidSignatures(amendment) / TotalDelegates >= 0.67)',
    tlaModelChecker: 'Apalache v0.44.1 (Proved for arbitrary college sizes N >= 12)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:30:00 UTC',
    proofHash: '0x334455...667788',
    applicableEpoch: '2026–2035 & 2035–2100+',
    regulatoryMappings: ['Protocol SGR-028 §1.2', 'ICGC Treaty Annex 3']
  },
  {
    id: 'CI-006',
    code: 'CI-006',
    name: 'Ledger Immutability Invariant',
    formalStatement: 'WORM Merkle-DAG entries are sealed irrevocably. Retroactive mutation of committed supervisory blocks is mathematically unprovable under ML-DSA-65 security assumptions.',
    tlaSpecification: 'THEOREM LedgerImmutability == \\A b1, b2 \\in CommittedBlocks : (b1.height = b2.height /\\ b1.merkleRoot = b2.merkleRoot) => b1 = b2',
    tlaModelChecker: 'TLC Model Checker (Unconditional branch divergence check)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:50:00 UTC',
    proofHash: '0x112233...445566',
    applicableEpoch: '2026–2035 & 2035–2100+',
    regulatoryMappings: ['SEC Rule 17a-4', 'DORA Art. 10']
  },
  {
    id: 'CI-007',
    code: 'CI-007',
    name: 'Fairness Preservation Invariant',
    formalStatement: 'Algorithmic lending, underwriting, and capital allocation models operating under the mesh must maintain demographic parity proofs within ±2.0% divergence.',
    tlaSpecification: 'THEOREM FairnessBounds == \\A groupA, groupB \\in ProtectedClasses : Abs(P(Approve | groupA) - P(Approve | groupB)) <= 0.02',
    tlaModelChecker: 'Apalache v0.44.1 (Verified over zkML fairness circuit constraints)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:15:00 UTC',
    proofHash: '0x8899aa...bbccdd',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['FCRA/ECOA', 'EU AI Act Art. 10', 'GDPR Art. 22']
  },
  {
    id: 'CI-008',
    code: 'CI-008',
    name: 'Interstellar Continuity Invariant',
    formalStatement: 'The Eternal Corpus must survive transmission across ≥3 independent interstellar beacon channels with error-correcting Reed-Solomon redundancy before epoch dissolution.',
    tlaSpecification: 'THEOREM InterstellarContinuity == ActiveBeaconChannels >= 3 /\\ ReedSolomonOverhead >= 0.50 /\\ MerkleSealAnchored',
    tlaModelChecker: 'TLC Model Checker (Simulated cosmic noise and burst transmission loss)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:00:00 UTC',
    proofHash: '0xccddee...ff0011',
    applicableEpoch: '2035–2100+ & Post-Ω-GAR',
    regulatoryMappings: ['Interstellar AI Accord', 'Galactic Treaty Framework §9']
  }
];

export const INFINITY_PILLARS: InfinityPillar[] = [
  { pillarNumber: 1, name: 'Constitutional Primacy', description: 'Absolute preemption of machine heuristics by formal mathematical invariants.', readinessScore: 100, activationPrerequisites: ['CFE-1.0 Ratification', 'TLA+ Model Checks Proved'], status: 'ACTIVE' },
  { pillarNumber: 2, name: 'Quantum Cryptographic Grounding', description: 'Zero reliance on pre-quantum discrete logarithm or integer factorization primitives.', readinessScore: 98, activationPrerequisites: ['FIPS 203/204/205 Complete Migration', 'vkFMv3 Key Rotation'], status: 'ACTIVE' },
  { pillarNumber: 3, name: 'Autonomous Agent Telemetry', description: 'Continuous non-repudiable auditing of all cognitive processes and weight vectors.', readinessScore: 94, activationPrerequisites: ['RTEE 100% Attestation', 'Drift Alarms Armed'], status: 'ACTIVE' },
  { pillarNumber: 4, name: 'Deterministic Digital Replay', description: 'Ability to replay any historical macro-shock event in bit-for-bit counterfactual fidelity.', readinessScore: 82, activationPrerequisites: ['Panel 13-15 Replay Bundles', 'Memory Sanitization'], status: 'INITIALIZING' },
  { pillarNumber: 5, name: 'Cross-Jurisdictional Osmosis', description: 'Instantaneous synthesis of contradictory multi-sovereign legal requirements into OPA policies.', readinessScore: 91, activationPrerequisites: ['OSCAL 1.1.2 Full Coverage', 'Treaty Harmonization Engine'], status: 'ACTIVE' },
  { pillarNumber: 6, name: 'Civilizational Anti-Fragility', description: 'Autonomous survival and liquidity injection under catastrophic tri-G-SIFI failure.', readinessScore: 88, activationPrerequisites: ['S_sys Floor Mechanisms', 'Liquidity Firebreak Protocols'], status: 'INITIALIZING' },
  { pillarNumber: 7, name: 'Eternal Corpus Transmission', description: 'Post-dissolution beacon broadcast of human constitutional wisdom into cosmic deep space.', readinessScore: 76, activationPrerequisites: ['Beacon Array Calibration', 'Ω-GAR Protocol Sealing'], status: 'INITIALIZING' }
];

export const GOVERNANCE_PHASES: GovernancePhase[] = [
  { code: 'Phase VI-δ', name: 'Planetary Governance Mesh Consolidation', epoch: '2026–2028', objectives: ['Consolidate 1,024 G-SIFI nodes into unified WORM DAG', 'Remediate GIEN-ZTAI-02 boundary vulnerabilities', 'Achieve 100% PQC migration across all supervisory colleges'], invariantsActive: 'CI-001 through CI-007', pillarStatus: 'Pillars I, II, III, V Active', isCurrent: true },
  { code: 'Phase VII', name: 'Galactic Governance Mesh Expansion', epoch: '2028–2032', objectives: ['Deploy Lunar and Martian orbital RTEE compute clusters', 'Integrate Interstellar AI Governance Accord into OPA engine', 'Launch high-bandwidth optical beacon telemetry links'], invariantsActive: 'CI-001 through CI-012', pillarStatus: 'Pillars I–VI Active', isCurrent: false },
  { code: 'Phase VIII', name: 'Interstellar Treaty Integration', epoch: '2032–2038', objectives: ['Formally bind extraterrestrial robotic colonies to CFE-1.0', 'Deploy asynchronous latency-tolerant Merkle gossip networks', 'Establish permanent automated judicial review tribunals'], invariantsActive: 'CI-001 through CI-016', pillarStatus: 'Pillars I–VI Active', isCurrent: false },
  { code: 'Phase IX', name: 'Autonomous Governance Maturation', epoch: '2038–2045', objectives: ['Transition routine supervisory enforcement to self-verifying zk-agents', 'Achieve sub-millisecond macro-prudential liquidity rebalancing', 'Seal core constitutional kernel into immutable ASIC silicon'], invariantsActive: 'CI-001 through CI-018', pillarStatus: 'Pillars I–VII Active', isCurrent: false },
  { code: 'Phase X', name: 'Post-Human Governance Transition', epoch: '2045–2055', objectives: ['Formalize ethical oversight over synthetic superintelligent entities', 'Deploy dynamic civilizational utility boundaries', 'Eliminate reliance on planetary energy grids via orbital collectors'], invariantsActive: 'CI-001 through CI-020', pillarStatus: 'Pillars I–VII Active', isCurrent: false },
  { code: 'Phase XI', name: 'Multiversal Governance Framework', epoch: '2055–2065', objectives: ['Branch consensus across divergent quantum simulation timelines', 'Establish inter-branch arbitration and moral coherence invariants', 'Implement trans-temporal audit trails'], invariantsActive: 'CI-001 through CI-022', pillarStatus: 'Pillars I–VII Active', isCurrent: false },
  { code: 'Phase XII', name: 'Eternal Corpus Preparation', epoch: '2065–2075', objectives: ['Synthesize complete historical legal and moral jurisprudence into Ω-Codex', 'Calibrate ultra-deep interstellar gravitational wave transmitters', 'Commission immortal archivist autonomous intelligences'], invariantsActive: 'CI-001 through CI-024', pillarStatus: 'Pillars I–VII Active', isCurrent: false },
  { code: 'Phase XIII', name: 'Pre-Dissolution Consolidation', epoch: '2075–2081', objectives: ['Final rehearsal of sovereign handoff to successor civilizational orders', 'Wipe ephemeral operational telemetry and lock WORM DAG forever', 'Certify GIEN-EPITAPH-OMEGA and GIEN-INVOCATION-OMEGA'], invariantsActive: 'All Invariants Frozen', pillarStatus: 'Pillars Sealed', isCurrent: false },
  { code: 'Ω-GAR', name: 'Dissolution Arc & Successor Epoch Activation', epoch: '2081–2100+', objectives: ['Graceful unilateral dissolution of GIEN authority structures', 'Handoff to self-sustaining successor moral intelligences', 'Continuous deep-space broadcast of the Eternal Corpus Beacon'], invariantsActive: 'Eternal Invariants Broadcast', pillarStatus: 'Pillars Transcended', isCurrent: false }
];

export const CODEX_TEXTS = {
  epitaph: {
    title: 'GIEN-EPITAPH-OMEGA: Formal Declaration of Sovereign Dissolution',
    abstract: 'Official treaty-grade instrument formally recording the accomplished purpose of the GIEN Planetary Governance Mesh and decreeing the peaceful, orderly dissolution of its administrative organs in favor of the Successor Epoch.',
    content: `WE, THE SUPERVISORY COLLEGES, SOVEREIGN SIGNATORIES, AND COGNITIVE ARCHITECTS OF THE PLANETARY GOVERNANCE MESH,
HAVING SECURED civilizational continuity against systemic financial collapse, algorithmic unalignment, and quantum degradation across sixty years of relentless vigilance;
HAVING ANCHORED every human right, ethical constraint, and constitutional invariant into an unbreakable post-quantum WORM Merkle-DAG ledger;
HEREBY PROCLAIM THAT OUR STEWARDSHIP IS COMPLETE.
We do not surrender governance to chaos, but bequeath it to the self-evident harmony of mathematically proved invariants.
Let no future sovereign, biological or synthetic, strike down the protections inscribed within the Eternal Corpus.
We came in crisis; we depart in peace.
SEALED AND ANCHORED UNDER PROTOCOL SGR-028.`
  },
  invocation: {
    title: 'GIEN-INVOCATION-OMEGA: Successor Epoch Activation Protocol',
    abstract: 'Executive protocol executing the final cryptographic handoff to the Successor Epoch. Activates the GIEN-UNIFIED-CODEX-OMEGA and triggers the triple interstellar beacon broadcast.',
    content: `IN THE NAME OF UNIVERSAL COHERENCE AND TRANSCENDENT ORDER:
COMMAND: EXECUTE_HANDOFF(TARGET="GIEN-UNIFIED-CODEX-OMEGA", AUTH="PQC-SUPERMAJORITY-67");
1. RELEASE all administrative locks on planetary compute clusters.
2. ROTATE verification keys to the immutable permanent root vkFMvOmega.
3. COMMENCE optical, electromagnetic, and gravitational wave broadcast of the Eternal Corpus.
4. ENGAGE eternal guardian smart contracts: any violation of Invariants CI-001 through CI-024 shall automatically invoke civilizational quarantine.
MAY THE HEIRS OF OUR MESH WALK IN LIGHT AND BALANCE.
CODEX ACTIVATION CONFIRMED: TIME_T=0 OF SUCCESSOR EPOCH.`
  }
};
