export interface StatutoryCitation {
  id: string;
  framework: 'EU_AI_ACT' | 'GDPR' | 'BASEL_III';
  frameworkName: string;
  article: string;
  paragraph: string;
  title: string;
  category: 'RISK_MANAGEMENT' | 'DATA_GOVERNANCE' | 'HUMAN_OVERSIGHT' | 'TRANSPARENCY' | 'CYBERSECURITY' | 'PRIVACY_RIGHTS' | 'CAPITAL_ADEQUACY' | 'MODEL_RISK';
  statutoryText: string;
  statutoryRequirement: string;
  
  // Real-time linkage
  linkedRiskIndexId?: string; // e.g. 's_sys', 'delta_drift', 'g_sri'
  linkedAgentIds?: string[];  // e.g. ['ASA-09', 'ASA-12']
  linkedDomainId: string;     // e.g. 'CD-02', 'CD-05'

  // Audit Evidence
  evidenceType: 'OPA_REGO_GATE' | 'ZKML_PROOF' | 'WORM_MERKLE_ROOT' | 'TEE_QUOTE' | 'TLA_SPEC';
  evidenceArtifactRef: string;
  merkleLeafHash: string;
  externalCitationUrl: string;
  opaPolicySnippet: string;
  auditCheckProcedure: string;
  lastVerifiedTimestamp: string;
  remediationAction?: string;
}

export const STATUTORY_CITATIONS: StatutoryCitation[] = [
  // ==================== EU AI ACT ====================
  {
    id: 'EUAI-ART-09-P2',
    framework: 'EU_AI_ACT',
    frameworkName: 'EU AI Act (Regulation 2024/1689)',
    article: 'Article 9',
    paragraph: 'Paragraph 2(a)-(d)',
    title: 'Risk Management System for High-Risk AI Systems',
    category: 'RISK_MANAGEMENT',
    statutoryText: 'The risk management system shall consist of a continuous iterative process planned and run throughout the entire lifecycle of a high-risk AI system, requiring regular systematic review and updating... including identification and analysis of known and foreseeable systemic risks.',
    statutoryRequirement: 'Continuous real-time systemic risk indexing (S_sys <= 0.35 ceiling) and automated threshold breach alerting across all financial AI agents.',
    linkedRiskIndexId: 's_sys',
    linkedDomainId: 'CD-05',
    evidenceType: 'OPA_REGO_GATE',
    evidenceArtifactRef: 'OPA-BUNDLE::eu.ai.act.art9.risk_ceiling.rego',
    merkleLeafHash: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
    externalCitationUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689#art_9',
    opaPolicySnippet: `package eu.ai_act.article9

default compliant = false

# Real-time validation of systemic risk ceiling S_sys <= 0.35
compliant {
    input.s_sys_score <= 0.35
    input.merkle_proof_valid == true
    input.risk_evaluation_window_hours <= 24
}

alert_supervisory_college {
    input.s_sys_score > 0.35
}`,
    auditCheckProcedure: 'Continuous telemetry poll every 2000ms. Verifies S_sys weighted composite against Article 9(2) statutory ceiling of 0.35. Non-compliance triggers mandatory college dispatch.',
    lastVerifiedTimestamp: '2026-10-20 08:59:45 UTC'
  },
  {
    id: 'EUAI-ART-14-P1',
    framework: 'EU_AI_ACT',
    frameworkName: 'EU AI Act (Regulation 2024/1689)',
    article: 'Article 14',
    paragraph: 'Paragraphs 1-4',
    title: 'Human Oversight & Autonomous Containment',
    category: 'HUMAN_OVERSIGHT',
    statutoryText: 'High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use... enabling the human overseer to remain aware of the possible tendency of automatically relying on the system (automation bias) and to decide not to use the system or disregard, override or reverse the output.',
    statutoryRequirement: 'Autonomous agent drift monitor (Δ_drift <= 0.05) and instant hardware-level Kill-Switch mechanism (SCP v3.0 circuit-breaker).',
    linkedRiskIndexId: 'delta_drift',
    linkedAgentIds: ['ASA-09', 'ASA-12'],
    linkedDomainId: 'CD-07',
    evidenceType: 'TEE_QUOTE',
    evidenceArtifactRef: 'RTEE-ATTESTATION-QUOTE::GIEN-ZTAI-02-KILLSWITCH',
    merkleLeafHash: '0xbc1142e098a7654321fedcba0987654321abcdef0123456789abcdef01234567',
    externalCitationUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689#art_14',
    opaPolicySnippet: `package eu.ai_act.article14

default human_override_armed = false

# Verifies kill-switch state & drift threshold
human_override_armed {
    input.kill_switch_state == "ARMED"
    input.max_agent_drift <= 0.05
    input.hitl_authorization_active == true
}

containment_required {
    input.agent_drift_delta > 0.045
}`,
    auditCheckProcedure: 'Real-time telemetry checks delta_drift across 12 supervisory agents. ASA-09 (0.046) and ASA-12 (0.048) currently trigger automated containment advisory per Article 14(4).',
    lastVerifiedTimestamp: '2026-10-20 08:58:30 UTC',
    remediationAction: 'Recalibrate StaR-MoE prompt weights for ASA-09 and ASA-12 to reduce drift delta below 0.040.'
  },
  {
    id: 'EUAI-ART-15-P1',
    framework: 'EU_AI_ACT',
    frameworkName: 'EU AI Act (Regulation 2024/1689)',
    article: 'Article 15',
    paragraph: 'Paragraph 1 & 3',
    title: 'Accuracy, Robustness and Cybersecurity',
    category: 'CYBERSECURITY',
    statutoryText: 'High-risk AI systems shall be designed and developed in such a way that they achieve an appropriate level of accuracy, robustness, and cybersecurity, and that they perform consistently in those respects throughout their lifecycle... shall be resilient against errors, faults, inconsistencies, and adversarial attacks.',
    statutoryRequirement: 'Post-Quantum WORM Merkle-DAG ledger with NIST FIPS 204 ML-DSA-65 signatures ensuring zero branch divergences and tamper-evident audit trails.',
    linkedDomainId: 'CD-03',
    evidenceType: 'WORM_MERKLE_ROOT',
    evidenceArtifactRef: 'DAG-ROOT::0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
    merkleLeafHash: '0x456789ab0123cdef890123456789abcdef0123456789abcdef0123456789abcd',
    externalCitationUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689#art_15',
    opaPolicySnippet: `package eu.ai_act.article15

default crypto_resilient = false

crypto_resilient {
    input.pqc_suite == "ML-DSA-65"
    input.fips_standard == "FIPS-204"
    input.worm_integrity_verified == true
    input.branch_divergence_count == 0
}`,
    auditCheckProcedure: 'Continuous cryptographic signature validation on block height #1,849,204. Zero branch divergences across 1.84M historical transaction blocks.',
    lastVerifiedTimestamp: '2026-10-20 08:59:45 UTC'
  },
  {
    id: 'EUAI-ART-10-P2',
    framework: 'EU_AI_ACT',
    frameworkName: 'EU AI Act (Regulation 2024/1689)',
    article: 'Article 10',
    paragraph: 'Paragraph 2(f) & 3',
    title: 'Data Governance & Bias Mitigation',
    category: 'DATA_GOVERNANCE',
    statutoryText: 'Training, validation and testing data sets shall be subject to appropriate data governance and management practices... including examination in view of possible biases that may affect health, safety, fundamental rights or lead to prohibited discrimination.',
    statutoryRequirement: 'Zero-knowledge machine learning (zkML) demographic parity & counterfactual fairness proofs verifying zero demographic divergence without revealing sensitive customer attributes.',
    linkedDomainId: 'CD-02',
    evidenceType: 'ZKML_PROOF',
    evidenceArtifactRef: 'ZKML-SNARKPACK::BATCH-128-FAIRNESS-PROOFS',
    merkleLeafHash: '0xef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abc0',
    externalCitationUrl: 'https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32024R1689#art_10',
    opaPolicySnippet: `package eu.ai_act.article10

default bias_invariant_met = false

bias_invariant_met {
    input.zk_demographic_parity_proof == true
    input.max_parity_divergence <= 0.02
    input.counterfactual_fairness_verified == true
}`,
    auditCheckProcedure: 'Automated verification of 12,400 demographic parity zk-SNARK proofs. Current maximum divergence is 0.8%, comfortably below the 2.0% statutory threshold.',
    lastVerifiedTimestamp: '2026-10-20 08:45:10 UTC'
  },

  // ==================== GDPR ====================
  {
    id: 'GDPR-ART-22-P1',
    framework: 'GDPR',
    frameworkName: 'GDPR (Regulation EU 2016/679)',
    article: 'Article 22',
    paragraph: 'Paragraph 1 & 3',
    title: 'Automated Individual Decision-Making & Profiling',
    category: 'PRIVACY_RIGHTS',
    statutoryText: 'The data subject shall have the right not to be subject to a decision based solely on automated processing, including profiling, which produces legal effects concerning him or her or similarly significantly affects him or her... the data controller shall implement suitable measures to safeguard data subjects rights, freedoms and legitimate interests, at least the right to obtain human intervention on the part of the controller, to express his or her point of view and to contest the decision.',
    statutoryRequirement: 'Dedicated Article 22 human appeal dispatcher (ASA-11) and automated explanation generation for credit and capital allocation interventions.',
    linkedAgentIds: ['ASA-11'],
    linkedDomainId: 'CD-06',
    evidenceType: 'OPA_REGO_GATE',
    evidenceArtifactRef: 'OPA-BUNDLE::gdpr.art22.automated_decision_remedy.rego',
    merkleLeafHash: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
    externalCitationUrl: 'https://eur-lex.europa.eu/eli/reg/2016/679/art_22/oj',
    opaPolicySnippet: `package gdpr.article22

default human_recourse_available = false

human_recourse_available {
    input.hitl_appeal_queue_latency_sec <= 300
    input.explanation_vector_derived == true
    input.asa_11_assessor_status == "NOMINAL"
}`,
    auditCheckProcedure: 'Audit trail confirms ASA-11 processed 4 appeal escalations in the last 24h with a mean latency of 84 seconds; human adjudication options presented on all adverse automated credit scoring.',
    lastVerifiedTimestamp: '2026-10-20 08:48:00 UTC'
  },
  {
    id: 'GDPR-ART-25-P1',
    framework: 'GDPR',
    frameworkName: 'GDPR (Regulation EU 2016/679)',
    article: 'Article 25',
    paragraph: 'Paragraph 1 & 2',
    title: 'Data Protection by Design and by Default',
    category: 'PRIVACY_RIGHTS',
    statutoryText: 'Taking into account the state of the art, the cost of implementation and the nature, scope, context and purposes of processing... the controller shall implement appropriate technical and organisational measures, such as pseudonymisation, which are designed to implement data-protection principles, such as data minimisation.',
    statutoryRequirement: 'Zero-Knowledge execution pipeline: Model inference validation via zk-STARKs without ingesting unmasked PII into the model reasoning substrate.',
    linkedDomainId: 'CD-03',
    evidenceType: 'ZKML_PROOF',
    evidenceArtifactRef: 'ZK-STARK::PRIVACY-PRESERVING-PIPELINE',
    merkleLeafHash: '0x3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef01234567',
    externalCitationUrl: 'https://eur-lex.europa.eu/eli/reg/2016/679/art_25/oj',
    opaPolicySnippet: `package gdpr.article25

default data_minimization_proven = false

data_minimization_proven {
    input.zk_proof_system == "Halo2-IPA"
    input.raw_pii_exposed == false
    input.public_inputs_masked == true
}`,
    auditCheckProcedure: 'Verifies that zero raw user identifiers or unmasked training tuples transit the network. All inference requests are verified using zero-knowledge public inputs only.',
    lastVerifiedTimestamp: '2026-10-20 08:30:00 UTC'
  },
  {
    id: 'GDPR-ART-32-P1',
    framework: 'GDPR',
    frameworkName: 'GDPR (Regulation EU 2016/679)',
    article: 'Article 32',
    paragraph: 'Paragraph 1(a)-(d)',
    title: 'Security of Processing & Confidential Enclaves',
    category: 'CYBERSECURITY',
    statutoryText: 'Taking into account the state of the art, the costs of implementation and the nature, scope, context and purposes of processing... the controller and the processor shall implement appropriate technical and organisational measures to ensure a level of security appropriate to the risk, including... the pseudonymisation and encryption of personal data... the ability to ensure the ongoing confidentiality, integrity, availability and resilience of processing systems and services.',
    statutoryRequirement: 'Hardware-enforced confidential computing via Intel TDX / AMD SEV-SNP Remote Trusted Execution Environments (RTEE).',
    linkedDomainId: 'CD-04',
    evidenceType: 'TEE_QUOTE',
    evidenceArtifactRef: 'RTEE-CLUSTER::INTEL-TDX-AMD-SEV-QUOTES',
    merkleLeafHash: '0x2c3b4a567890123456789abcdef0123456789abcdef0123456789abcdef01234567',
    externalCitationUrl: 'https://eur-lex.europa.eu/eli/reg/2016/679/art_32/oj',
    opaPolicySnippet: `package gdpr.article32

default confidential_enclave_verified = false

confidential_enclave_verified {
    input.rtee_attestation_pct >= 95
    input.pcr_consistency_score >= 0.99
    input.spiffe_mtls_enforced == true
}`,
    auditCheckProcedure: 'Attestation density across cluster stands at 98.4%. PCR consistency score 0.994 confirms no unverified hypervisor or microcode tampering.',
    lastVerifiedTimestamp: '2026-10-20 08:58:00 UTC'
  },

  // ==================== BASEL III / IV ====================
  {
    id: 'BASEL-P2-MRM',
    framework: 'BASEL_III',
    frameworkName: 'Basel Committee on Banking Supervision (BCBS)',
    article: 'Pillar 2 / BCBS 239',
    paragraph: 'Principle 3 & 6 (Risk Data Aggregation)',
    title: 'Model Risk Management & Automated Data Lineage',
    category: 'MODEL_RISK',
    statutoryText: 'Supervisory Review Process & BCBS 239: A bank should aggregate all material risk data across the banking group. Data should be accurate and reliable, with robust automated reconciliation and verifiable lineage... Model risk governance must continuously validate assumptions, parameter drift, and algorithmic interdependencies.',
    statutoryRequirement: 'Continuous Model Drift Delta (Δ_drift <= 0.05) and OSCAL 1.1.2 automated data lineage across all G-SIFI risk calculation nodes.',
    linkedRiskIndexId: 'delta_drift',
    linkedDomainId: 'CD-02',
    evidenceType: 'OPA_REGO_GATE',
    evidenceArtifactRef: 'BCBS-239::DATA-LINEAGE-DAG-BLOCKS',
    merkleLeafHash: '0x1b2c3d4567890123456789abcdef0123456789abcdef0123456789abcdef01234567',
    externalCitationUrl: 'https://www.bis.org/bcbs/publ/d239.htm',
    opaPolicySnippet: `package basel.pillar2.bcbs239

default model_risk_contained = false

model_risk_contained {
    input.aggregate_drift_delta <= 0.05
    input.automated_lineage_verified == true
    input.reconciliation_error_rate == 0.0
}`,
    auditCheckProcedure: 'Daily supervisory audit checks parameter drift on trading and risk models. Real-time drift currently at 0.040, within Pillar 2 statutory tolerance bounds.',
    lastVerifiedTimestamp: '2026-10-20 08:50:00 UTC'
  },
  {
    id: 'BASEL-P1-FRTB',
    framework: 'BASEL_III',
    frameworkName: 'Basel Committee on Banking Supervision (BCBS)',
    article: 'Pillar 1 / FRTB',
    paragraph: 'Standard MAR11 / MAR22 (Internal Models Approach)',
    title: 'Fundamental Review of the Trading Book & Contagion Velocity',
    category: 'CAPITAL_ADEQUACY',
    statutoryText: 'Banks using internal models for market risk must calculate Expected Shortfall (ES) at a 97.5% confidence level under stressed conditions... Models must capture systemic liquidity risk, market illiquidity horizons, and cascade correlation breakdown across asset classes.',
    statutoryRequirement: 'Real-time Global Systemic Risk Index (G-SRI <= 0.40) and Contagion Velocity monitoring (C-SRI <= 0.30) to backstop capital reserves.',
    linkedRiskIndexId: 'g_sri',
    linkedDomainId: 'CD-05',
    evidenceType: 'WORM_MERKLE_ROOT',
    evidenceArtifactRef: 'FRTB-ES-STRESS-CALC::BLOCK-1849204',
    merkleLeafHash: '0x0a1b2c3456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0',
    externalCitationUrl: 'https://www.bis.org/bcbs/publ/d457.htm',
    opaPolicySnippet: `package basel.pillar1.frtb

default capital_buffer_sufficient = false

capital_buffer_sufficient {
    input.g_sri <= 0.40
    input.c_sri <= 0.30
    input.expected_shortfall_confidence >= 0.975
}`,
    auditCheckProcedure: 'Current G-SRI is 0.311 (threshold 0.40) and C-SRI is 0.189 (threshold 0.30). Stressed liquidity buffer requirement satisfies Basel FRTB standards.',
    lastVerifiedTimestamp: '2026-10-20 08:59:45 UTC'
  },
  {
    id: 'BASEL-P3-DISCLOSURE',
    framework: 'BASEL_III',
    frameworkName: 'Basel Committee on Banking Supervision (BCBS)',
    article: 'Pillar 3 / DIS',
    paragraph: 'Standard DIS20 & DIS40',
    title: 'Market Discipline, Transparency & Audit-Ready Disclosures',
    category: 'TRANSPARENCY',
    statutoryText: 'Pillar 3 requires standardized, timely, and machine-readable public disclosures of qualitative and quantitative risk metrics, governance frameworks, and model validation methodologies... Disclosures must allow supervisory authorities and market participants to assess capital adequacy and model reliability.',
    statutoryRequirement: 'Machine-readable OSCAL 1.1.2 compliance-as-code export with ML-DSA-65 post-quantum root signature for automated supervisory transmission.',
    linkedDomainId: 'CD-06',
    evidenceType: 'OPA_REGO_GATE',
    evidenceArtifactRef: 'OSCAL-1.1.2-CATALOG::SGR-028-DISCLOSURE',
    merkleLeafHash: '0xfa0b1c23456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
    externalCitationUrl: 'https://www.bis.org/basel_framework/chapter/DIS/20.htm',
    opaPolicySnippet: `package basel.pillar3.disclosure

default disclosure_valid = false

disclosure_valid {
    input.oscal_version == "1.1.2"
    input.pqc_signature_present == true
    input.supervisory_submission_ready == true
}`,
    auditCheckProcedure: 'OSCAL 1.1.2 continuous assessment engine confirms machine-verifiable disclosure bundle prepared under Treaty Protocol SGR-028.',
    lastVerifiedTimestamp: '2026-10-20 08:00:00 UTC'
  }
];
