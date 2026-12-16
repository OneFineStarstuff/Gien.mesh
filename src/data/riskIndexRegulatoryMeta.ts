export interface RiskIndexRegulatoryMeta {
  id: string;
  symbol: string;
  name: string;
  statutoryCeiling: string;
  fullDefinition: string;
  euAiActRelevance: string;
  doraRelevance: string;
}

export const RISK_INDEX_REGULATORY_META: RiskIndexRegulatoryMeta[] = [
  {
    id: 's_sys',
    symbol: 'S_sys',
    name: 'Systemic Risk Score',
    statutoryCeiling: '< 0.350',
    fullDefinition:
      'Unified composite systemic fragility metric combining eigenvalue contagion velocity (0.40), autonomous agent coupling (0.35), and post-quantum cryptographic degradation (0.25).',
    euAiActRelevance:
      'EU AI Act (Reg. (EU) 2024/1689) Art. 51 & Art. 55 — Systemic risk classification and mandatory adversarial evaluation / mitigation for GPAI models with systemic impact.',
    doraRelevance:
      'DORA (Reg. (EU) 2022/2554) Art. 5 & Art. 19 — ICT governance accountability, major operational resilience incident classification, and systemic financial contagion thresholds.',
  },
  {
    id: 'g_sri',
    symbol: 'G-SRI',
    name: 'Global Systemic Risk Index',
    statutoryCeiling: '< 0.400',
    fullDefinition:
      'Macro-prudential exponentially weighted integral of cross-border financial market volatility, Tier-1 sovereign collateral velocity, and algorithmic liquidity depth.',
    euAiActRelevance:
      'EU AI Act Art. 9 & Art. 61 — Post-market monitoring and continuous risk-management lifecycle across high-risk AI systems deployed in critical infrastructure.',
    doraRelevance:
      'DORA Art. 6 & Art. 28 — ICT risk management framework and macro-level concentration risk monitoring across critical ICT third-party AI service providers.',
  },
  {
    id: 'c_sri',
    symbol: 'C-SRI',
    name: 'Contagion Systemic Risk Index',
    statutoryCeiling: '< 0.300',
    fullDefinition:
      'Leontief-Eisenberg network-flow clearing metric quantifying cascading default probability across interconnected clearinghouses and autonomous liquidity pools.',
    euAiActRelevance:
      'EU AI Act Art. 15 — Accuracy, robustness, and cybersecurity resilience preventing correlated failure cascades in interdependent AI decision pipelines.',
    doraRelevance:
      'DORA Art. 26 & Art. 28 — Threat-led penetration testing (TLPT) and cross-entity counterparty concentration firebreaks against systemic ICT propagation.',
  },
  {
    id: 'cgr_i',
    symbol: 'CGR-I',
    name: 'Constitutional Governance Risk Index',
    statutoryCeiling: '< 0.250',
    fullDefinition:
      'Normalized geometric distance between live mesh OPA-Rego policy state and the CFE-1.0 Constitutional Invariant baseline (CI-001 through CI-024).',
    euAiActRelevance:
      'EU AI Act Art. 16 & Art. 27 — Fundamental rights impact assessments and binding compliance obligations for high-risk AI providers and deployers.',
    doraRelevance:
      'DORA Art. 5(2) — Governance body oversight over non-delegable policy baselines, exception waivers, and jurisdictional resilience mandates.',
  },
  {
    id: 'ccr_i',
    symbol: 'CCR-I',
    name: 'Cross-Chain Coherence Risk Index',
    statutoryCeiling: '< 0.200',
    fullDefinition:
      'Consensus divergence and state-fork likelihood across 1,024 planetary WORM Merkle-DAG validator enclaves and inter-node replication channels.',
    euAiActRelevance:
      'EU AI Act Art. 12 — Tamper-evident automatic event logging ensuring continuous, uncorrupted traceability throughout a high-risk AI system lifetime.',
    doraRelevance:
      'DORA Art. 10 & Art. 12 — Rapid anomaly detection and verified immutable backup/restoration coherence preventing split-brain audit records.',
  },
  {
    id: 'g_sri_vii',
    symbol: 'G-SRI-VII',
    name: 'Phase VII Galactic SRI',
    statutoryCeiling: '< 0.500',
    fullDefinition:
      'Forward-looking latency-tolerant consensus margin index tracking orbital, lunar (L-04), and successor epoch sovereign compute cluster stability.',
    euAiActRelevance:
      'EU AI Act Art. 55 & Annex XIII — Forward-looking capability evaluation and long-horizon compute-cluster governance safeguards under extreme autonomy regimes.',
    doraRelevance:
      'DORA Art. 11 & Art. 24 — Business continuity response, geographic redundancy testing, and recovery time objectives for distributed sovereign infrastructure.',
  },
  {
    id: 'a_sri',
    symbol: 'A-SRI',
    name: 'Autonomous Agent SRI',
    statutoryCeiling: '< 0.450',
    fullDefinition:
      'Ensemble misalignment risk index aggregating goal-drift vectors, tool-invocation boundary probes, and behavioral perturbation bounds across ASA-01–12.',
    euAiActRelevance:
      'EU AI Act Art. 14 — Mandatory human-oversight (HITL) capability, stop-button responsiveness, and prevention of automation bias or unmonitored goal drift.',
    doraRelevance:
      'DORA Art. 9 & Art. 13 — Automated prevention, containment, and runbook learning for anomalous autonomous software processes within financial systems.',
  },
  {
    id: 'p_sri',
    symbol: 'P-SRI',
    name: 'Post-Quantum SRI',
    statutoryCeiling: '< 0.150',
    fullDefinition:
      'Quantum-cryptographic harvest-now-decrypt-later exposure metric measuring the remaining fraction of non-migrated legacy RSA/ECC keys versus NIST FIPS 203/204/205.',
    euAiActRelevance:
      'EU AI Act Art. 15(4) — State-of-the-art cybersecurity protection of AI model weights, training provenance logs, and signing keys against cryptographic compromise.',
    doraRelevance:
      'DORA Art. 9(2) — Cryptographic key management policies and post-quantum resilience controls protecting confidentiality and integrity of ICT assets.',
  },
  {
    id: 'p_doom',
    symbol: 'p(doom)',
    name: 'Existential Risk Probability',
    statutoryCeiling: '< 0.00100 Pr',
    fullDefinition:
      'Synthetic Bayesian tail-risk indicator estimating probability of catastrophic unaligned recursive agency, calibrated against verified TLA+ invariant density.',
    euAiActRelevance:
      'EU AI Act Art. 55(1)(b) & Recital 110 — Assessment and mitigation of catastrophic or irreversible systemic risks at European and international treaty scale.',
    doraRelevance:
      'DORA Art. 11 & Art. 19 — Extreme severe-but-plausible tail-risk scenario planning and emergency supervisory circuit-breaker triggers.',
  },
  {
    id: 'p_doom_kernel',
    symbol: 'p(doom)_kernel',
    name: 'Kernel-Level Doom Probability',
    statutoryCeiling: '< 0.000100 Pr',
    fullDefinition:
      'Micro-architectural silicon and hypervisor-escape probability synthesized from Intel TDX / AMD SEV-SNP / NVIDIA H100 RTEE side-channel revocation audits.',
    euAiActRelevance:
      'EU AI Act Art. 15 — Technical robustness and hardware-enforced isolation protecting high-risk inference execution environments from adversarial escape.',
    doraRelevance:
      'DORA Art. 9 & Art. 25 — Continuous vulnerability scanning, microcode patch verification, and hardware root-of-trust testing for critical ICT enclaves.',
  },
  {
    id: 'delta_drift',
    symbol: 'Δ_drift',
    name: 'Autonomous Agent Drift Delta',
    statutoryCeiling: '< 0.050',
    fullDefinition:
      'Maximum 24-hour Kullback-Leibler divergence between certified baseline policy pi_0 and live autonomous supervisory agent policy pi_t.',
    euAiActRelevance:
      'EU AI Act Art. 15 & Art. 72 — Continuous post-market performance monitoring detecting unauthorized behavioral drift beyond certified conformity bounds.',
    doraRelevance:
      'DORA Art. 9(4)(c) & Art. 17 — Real-time anomaly detection and immediate automated rollback when operational thresholds deviate from approved change baselines.',
  },
  {
    id: 'delta_oscal',
    symbol: 'Δ_OSCAL',
    name: 'OSCAL Compliance Delta',
    statutoryCeiling: '< 0.020',
    fullDefinition:
      'Continuous divergence vector between pinned OPA-Rego / OSCAL 1.1.2 control catalogs and attested runtime assessment-results evidence.',
    euAiActRelevance:
      'EU AI Act Art. 11 & Art. 43 — Machine-readable technical documentation accuracy and continuous conformity assessment evidence synchronization.',
    doraRelevance:
      'DORA Art. 18 & Art. 28(3) — Standardized regulatory reporting readiness, register of information accuracy, and zero-gap audit trail compliance.',
  },
];

const LOOKUP_MAP = new Map<string, RiskIndexRegulatoryMeta>();

function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace('δ', 'delta')
    .replace('Δ', 'delta');
}

for (const meta of RISK_INDEX_REGULATORY_META) {
  LOOKUP_MAP.set(normalizeKey(meta.id), meta);
  LOOKUP_MAP.set(normalizeKey(meta.symbol), meta);
  LOOKUP_MAP.set(normalizeKey(meta.name), meta);
}

// Common UI display aliases
const pdKernel = RISK_INDEX_REGULATORY_META.find(m => m.id === 'p_doom_kernel');
if (pdKernel) {
  LOOKUP_MAP.set('p(doom)_k', pdKernel);
  LOOKUP_MAP.set('pdoom_kernel', pdKernel);
}

export function getRiskIndexRegulatoryMeta(key?: string | null): RiskIndexRegulatoryMeta | null {
  if (!key) return null;
  return LOOKUP_MAP.get(normalizeKey(key)) ?? null;
}
