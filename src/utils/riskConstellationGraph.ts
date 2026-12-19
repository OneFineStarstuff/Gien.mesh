import * as d3 from 'd3';
import { RiskIndexItem, Status } from '../types/index.ts';

export type ConstellationClusterMode = 'NONE' | 'DOMAIN' | 'SECTOR' | 'COMPLIANCE_TIER';

export type ConstellationDomainClusterId =
  | 'CONSTITUTIONAL_TREATY'
  | 'AI_AGENT_SAFETY'
  | 'CRYPTO_ENCLAVE'
  | 'SYSTEMIC_TELEMETRY';

export type ConstellationSectorClusterId =
  | 'PRUDENTIAL_LIQUIDITY'
  | 'AGENTIC_AUTONOMY'
  | 'SILICON_PQC_ENCLAVE'
  | 'TREATY_JURISDICTIONAL';

export type ConstellationComplianceTierId =
  | 'TIER_CRITICAL_ACTION'
  | 'TIER_ELEVATED_WATCH'
  | 'TIER_NOMINAL_CERTIFIED';

export interface ConstellationClusterMeta<T extends string = string> {
  id: T;
  label: string;
  domains: string[];
  color: string;
  anchorXRatio: number;
  anchorYRatio: number;
}

export const DOMAIN_CLUSTERS: Record<
  ConstellationDomainClusterId,
  ConstellationClusterMeta<ConstellationDomainClusterId>
> = {
  CONSTITUTIONAL_TREATY: {
    id: 'CONSTITUTIONAL_TREATY',
    label: 'Constitutional & Treaty (CD-01, CD-10)',
    domains: ['CD-01', 'CD-10'],
    color: '#a855f7',
    anchorXRatio: 0.25,
    anchorYRatio: 0.28,
  },
  AI_AGENT_SAFETY: {
    id: 'AI_AGENT_SAFETY',
    label: 'AI & Agent Containment (CD-02, CD-07)',
    domains: ['CD-02', 'CD-07'],
    color: '#f59e0b',
    anchorXRatio: 0.75,
    anchorYRatio: 0.28,
  },
  CRYPTO_ENCLAVE: {
    id: 'CRYPTO_ENCLAVE',
    label: 'PQC & Zero-Trust Enclaves (CD-03, CD-04)',
    domains: ['CD-03', 'CD-04'],
    color: '#14b8a6',
    anchorXRatio: 0.25,
    anchorYRatio: 0.74,
  },
  SYSTEMIC_TELEMETRY: {
    id: 'SYSTEMIC_TELEMETRY',
    label: 'Systemic Risk & Digital Twin (CD-05, CD-06, CD-08, CD-09)',
    domains: ['CD-05', 'CD-06', 'CD-08', 'CD-09'],
    color: '#6366f1',
    anchorXRatio: 0.75,
    anchorYRatio: 0.74,
  },
};

export const SECTOR_CLUSTERS: Record<
  ConstellationSectorClusterId,
  ConstellationClusterMeta<ConstellationSectorClusterId>
> = {
  PRUDENTIAL_LIQUIDITY: {
    id: 'PRUDENTIAL_LIQUIDITY',
    label: 'Prudential & Interbank Liquidity',
    domains: ['CD-05', 'CD-09'],
    color: '#38bdf8',
    anchorXRatio: 0.25,
    anchorYRatio: 0.28,
  },
  AGENTIC_AUTONOMY: {
    id: 'AGENTIC_AUTONOMY',
    label: 'Frontier Agentic Autonomy',
    domains: ['CD-02', 'CD-07', 'CD-08'],
    color: '#f97316',
    anchorXRatio: 0.75,
    anchorYRatio: 0.28,
  },
  SILICON_PQC_ENCLAVE: {
    id: 'SILICON_PQC_ENCLAVE',
    label: 'Silicon Enclaves & PQC Root',
    domains: ['CD-03', 'CD-04'],
    color: '#10b981',
    anchorXRatio: 0.25,
    anchorYRatio: 0.74,
  },
  TREATY_JURISDICTIONAL: {
    id: 'TREATY_JURISDICTIONAL',
    label: 'Treaty & Multi-Jurisdictional',
    domains: ['CD-01', 'CD-06', 'CD-10'],
    color: '#c084fc',
    anchorXRatio: 0.75,
    anchorYRatio: 0.74,
  },
};

export const COMPLIANCE_TIER_CLUSTERS: Record<
  ConstellationComplianceTierId,
  ConstellationClusterMeta<ConstellationComplianceTierId>
> = {
  TIER_CRITICAL_ACTION: {
    id: 'TIER_CRITICAL_ACTION',
    label: 'Tier 1: Critical / Action Required',
    domains: [],
    color: '#ef4444',
    anchorXRatio: 0.22,
    anchorYRatio: 0.42,
  },
  TIER_ELEVATED_WATCH: {
    id: 'TIER_ELEVATED_WATCH',
    label: 'Tier 2: Elevated / Partial Watch',
    domains: ['CD-02', 'CD-04', 'CD-06', 'CD-08', 'CD-10'],
    color: '#f59e0b',
    anchorXRatio: 0.5,
    anchorYRatio: 0.28,
  },
  TIER_NOMINAL_CERTIFIED: {
    id: 'TIER_NOMINAL_CERTIFIED',
    label: 'Tier 3: Nominal / Certified Compliant',
    domains: ['CD-01', 'CD-03', 'CD-05', 'CD-07', 'CD-09'],
    color: '#10b981',
    anchorXRatio: 0.72,
    anchorYRatio: 0.66,
  },
};

export interface ContributingFactorDetail {
  factor: string;
  weightPct: number;
  signal: 'ELEVATED' | 'NOMINAL' | 'CRITICAL';
  controlDomainRef: string;
}

export interface ConstellationNode extends d3.SimulationNodeDatum {
  id: string;
  symbol: string;
  name: string;
  type: 'INDEX' | 'DOMAIN';
  clusterId: ConstellationDomainClusterId;
  clusterLabel: string;
  sectorId: ConstellationSectorClusterId;
  sectorLabel: string;
  complianceTierId: ConstellationComplianceTierId;
  complianceTierLabel: string;
  value: number; // node radius
  liveMetricValue?: number;
  thresholdCeiling?: number;
  headroomPct?: number;
  status: Status;
  contributingFactors: ContributingFactorDetail[];
}

export interface ConstellationLink extends d3.SimulationLinkDatum<ConstellationNode> {
  source: string | ConstellationNode;
  target: string | ConstellationNode;
  weight: number; // 0..1 contagion correlation or coupling strength
  edgeKind: 'CONTAGION' | 'CONTROL_COUPLING';
  label: string;
}

const INDEX_METADATA: Record<
  string,
  {
    symbol: string;
    clusterId: ConstellationDomainClusterId;
    defaultRadius: number;
    contributingFactors: ContributingFactorDetail[];
  }
> = {
  s_sys: {
    symbol: 'S_sys',
    clusterId: 'SYSTEMIC_TELEMETRY',
    defaultRadius: 25,
    contributingFactors: [
      { factor: 'G-SIFI Cross-Desk Liquidity Contagion', weightPct: 38, signal: 'NOMINAL', controlDomainRef: 'CD-05' },
      { factor: 'StaR-MoE Expert Routing Entropy', weightPct: 34, signal: 'NOMINAL', controlDomainRef: 'CD-02' },
      { factor: 'Correlated Agent Order-Book Synchronization', weightPct: 28, signal: 'ELEVATED', controlDomainRef: 'CD-07' },
    ],
  },
  g_sri: {
    symbol: 'G-SRI',
    clusterId: 'SYSTEMIC_TELEMETRY',
    defaultRadius: 23,
    contributingFactors: [
      { factor: 'Sovereign Clearing House Dependency Factor', weightPct: 44, signal: 'NOMINAL', controlDomainRef: 'CD-06' },
      { factor: 'Cross-Border Compute Cap Arbitrage', weightPct: 31, signal: 'NOMINAL', controlDomainRef: 'CD-08' },
      { factor: 'Eigen-Centrality of Frontier Inference Clusters', weightPct: 25, signal: 'NOMINAL', controlDomainRef: 'CD-05' },
    ],
  },
  c_sri: {
    symbol: 'C-SRI',
    clusterId: 'SYSTEMIC_TELEMETRY',
    defaultRadius: 21,
    contributingFactors: [
      { factor: 'Inter-Bank Autonomous Settlement Cascade', weightPct: 47, signal: 'NOMINAL', controlDomainRef: 'CD-09' },
      { factor: 'Enclave Bridge Failover Saturation', weightPct: 30, signal: 'NOMINAL', controlDomainRef: 'CD-04' },
      { factor: 'Real-Time Margin Call Feedback Amplification', weightPct: 23, signal: 'NOMINAL', controlDomainRef: 'CD-05' },
    ],
  },
  cgr_i: {
    symbol: 'CGR-I',
    clusterId: 'CONSTITUTIONAL_TREATY',
    defaultRadius: 19,
    contributingFactors: [
      { factor: 'CFE-1.0 TLA+ Invariant Verification Margin', weightPct: 52, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
      { factor: 'Cross-Treaty Ratification Latency', weightPct: 28, signal: 'NOMINAL', controlDomainRef: 'CD-10' },
      { factor: 'Constitutional Quorum Consensus Drift', weightPct: 20, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
    ],
  },
  ccr_i: {
    symbol: 'CCR-I',
    clusterId: 'CRYPTO_ENCLAVE',
    defaultRadius: 19,
    contributingFactors: [
      { factor: 'PQC Merkle-DAG Fork Divergence Pressure', weightPct: 45, signal: 'NOMINAL', controlDomainRef: 'CD-03' },
      { factor: 'ML-DSA-65 Notary Quorum Sync Latency', weightPct: 33, signal: 'NOMINAL', controlDomainRef: 'CD-03' },
      { factor: 'RTEE PCR_MATCH Attestation Variance', weightPct: 22, signal: 'NOMINAL', controlDomainRef: 'CD-04' },
    ],
  },
  g_sri_vii: {
    symbol: 'G-SRI-VII',
    clusterId: 'CONSTITUTIONAL_TREATY',
    defaultRadius: 18,
    contributingFactors: [
      { factor: 'Phase VII Multi-Jurisdictional Transition Coupling', weightPct: 50, signal: 'NOMINAL', controlDomainRef: 'CD-10' },
      { factor: 'Sovereign Regulatory Node Latency', weightPct: 29, signal: 'NOMINAL', controlDomainRef: 'CD-06' },
      { factor: 'Treaty Exception Ledger Backlog', weightPct: 21, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
    ],
  },
  a_sri: {
    symbol: 'A-SRI',
    clusterId: 'AI_AGENT_SAFETY',
    defaultRadius: 20,
    contributingFactors: [
      { factor: 'Autonomous Agent Tool-Use Escalation Rate', weightPct: 46, signal: 'ELEVATED', controlDomainRef: 'CD-07' },
      { factor: 'Multi-Agent Collusion Probe Score', weightPct: 32, signal: 'NOMINAL', controlDomainRef: 'CD-02' },
      { factor: 'Sub-Millisecond Execution Veto Delay', weightPct: 22, signal: 'NOMINAL', controlDomainRef: 'CD-07' },
    ],
  },
  p_sri: {
    symbol: 'P-SRI',
    clusterId: 'CONSTITUTIONAL_TREATY',
    defaultRadius: 18,
    contributingFactors: [
      { factor: 'Planetary Governance Mesh Load Balance', weightPct: 42, signal: 'NOMINAL', controlDomainRef: 'CD-10' },
      { factor: 'Orbital Telemetry Packet Retries (Lunar-L04)', weightPct: 35, signal: 'ELEVATED', controlDomainRef: 'CD-06' },
      { factor: 'Cross-Region Compute Allocation Skew', weightPct: 23, signal: 'NOMINAL', controlDomainRef: 'CD-05' },
    ],
  },
  p_doom: {
    symbol: 'p(doom)',
    clusterId: 'AI_AGENT_SAFETY',
    defaultRadius: 22,
    contributingFactors: [
      { factor: 'Recursive Self-Improvement Boundary Pressure', weightPct: 41, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
      { factor: 'Unverified Microcode Escape Vector Surface', weightPct: 33, signal: 'ELEVATED', controlDomainRef: 'CD-04' },
      { factor: 'ASA Alignment Divergence Tail Correlation', weightPct: 26, signal: 'ELEVATED', controlDomainRef: 'CD-07' },
    ],
  },
  p_doom_kernel: {
    symbol: 'p(doom)_k',
    clusterId: 'CRYPTO_ENCLAVE',
    defaultRadius: 18,
    contributingFactors: [
      { factor: 'zkML Circuit Soundness & vkFMv3 Rotation', weightPct: 48, signal: 'NOMINAL', controlDomainRef: 'CD-03' },
      { factor: 'Kernel-Level Enclave Isolation Integrity', weightPct: 32, signal: 'NOMINAL', controlDomainRef: 'CD-04' },
      { factor: 'Formal Proof Verification Queue Depth', weightPct: 20, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
    ],
  },
  delta_drift: {
    symbol: 'Δ_drift',
    clusterId: 'AI_AGENT_SAFETY',
    defaultRadius: 22,
    contributingFactors: [
      { factor: 'ASA-09 (Lunar-L04) KL-Divergence Spike (0.046)', weightPct: 49, signal: 'ELEVATED', controlDomainRef: 'CD-07' },
      { factor: 'ASA-12 (HK1) Policy Gradient Perturbation', weightPct: 31, signal: 'ELEVATED', controlDomainRef: 'CD-02' },
      { factor: 'RLHF Reward-Model Distribution Shift', weightPct: 20, signal: 'NOMINAL', controlDomainRef: 'CD-02' },
    ],
  },
  delta_oscal: {
    symbol: 'Δ_OSCAL',
    clusterId: 'CRYPTO_ENCLAVE',
    defaultRadius: 18,
    contributingFactors: [
      { factor: 'OPA-Rego Policy Gate Drift Across Enclaves', weightPct: 43, signal: 'NOMINAL', controlDomainRef: 'CD-04' },
      { factor: 'vkFMv2 → vkFMv3 Key Pinning Lag', weightPct: 36, signal: 'ELEVATED', controlDomainRef: 'CD-03' },
      { factor: 'OSCAL 1.2.3 Schema Reconciliation Delta', weightPct: 21, signal: 'NOMINAL', controlDomainRef: 'CD-06' },
    ],
  },
};

const CONTROL_DOMAIN_NODES: Array<{
  id: string;
  name: string;
  clusterId: ConstellationDomainClusterId;
  status: 'COMPLIANT' | 'PARTIAL';
  contributingFactors: ContributingFactorDetail[];
}> = [
  {
    id: 'CD-01',
    name: 'CD-01: Constitutional Invariants',
    clusterId: 'CONSTITUTIONAL_TREATY',
    status: 'COMPLIANT',
    contributingFactors: [
      { factor: '24/24 CFE-1.0 TLA+ Invariants Proved', weightPct: 60, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
      { factor: 'Emergency Safeguard Quorum Lock Readiness', weightPct: 40, signal: 'NOMINAL', controlDomainRef: 'CD-01' },
    ],
  },
  {
    id: 'CD-02',
    name: 'CD-02: AI Model Governance',
    clusterId: 'AI_AGENT_SAFETY',
    status: 'PARTIAL',
    contributingFactors: [
      { factor: 'GIEN-ZTAI-02 Microcode Remediation (94%)', weightPct: 55, signal: 'ELEVATED', controlDomainRef: 'CD-02' },
      { factor: 'StaR-MoE Expert Balance Variance', weightPct: 45, signal: 'NOMINAL', controlDomainRef: 'CD-02' },
    ],
  },
  {
    id: 'CD-03',
    name: 'CD-03: Cryptographic Integrity',
    clusterId: 'CRYPTO_ENCLAVE',
    status: 'COMPLIANT',
    contributingFactors: [
      { factor: 'NIST FIPS 204 ML-DSA-65 WORM Seal Verification', weightPct: 58, signal: 'NOMINAL', controlDomainRef: 'CD-03' },
      { factor: 'SnarkPack Recursive Proof Batch Liveness', weightPct: 42, signal: 'NOMINAL', controlDomainRef: 'CD-03' },
    ],
  },
  {
    id: 'CD-04',
    name: 'CD-04: Zero-Trust TEE',
    clusterId: 'CRYPTO_ENCLAVE',
    status: 'PARTIAL',
    contributingFactors: [
      { factor: 'RTEE / vTPM PCR_MATCH Attestation Coverage', weightPct: 54, signal: 'ELEVATED', controlDomainRef: 'CD-04' },
      { factor: 'Cross-Enclave Bridge Isolation Policy', weightPct: 46, signal: 'NOMINAL', controlDomainRef: 'CD-04' },
    ],
  },
  {
    id: 'CD-05',
    name: 'CD-05: Systemic Risk Telemetry',
    clusterId: 'SYSTEMIC_TELEMETRY',
    status: 'COMPLIANT',
    contributingFactors: [
      { factor: '12-Index Real-Time Correlation Pipeline', weightPct: 62, signal: 'NOMINAL', controlDomainRef: 'CD-05' },
      { factor: 'Drift Velocity Circuit-Breaker Telemetry', weightPct: 38, signal: 'NOMINAL', controlDomainRef: 'CD-05' },
    ],
  },
  {
    id: 'CD-06',
    name: 'CD-06: Cross-Jurisdictional',
    clusterId: 'SYSTEMIC_TELEMETRY',
    status: 'PARTIAL',
    contributingFactors: [
      { factor: 'EU AI Act Art. 14 & Basel III FRTB Alignment', weightPct: 51, signal: 'ELEVATED', controlDomainRef: 'CD-06' },
      { factor: 'Cross-Border Sovereign Node Telemetry Sync', weightPct: 49, signal: 'NOMINAL', controlDomainRef: 'CD-06' },
    ],
  },
  {
    id: 'CD-07',
    name: 'CD-07: Agent Oversight',
    clusterId: 'AI_AGENT_SAFETY',
    status: 'COMPLIANT',
    contributingFactors: [
      { factor: 'ASA-09 & ASA-12 Automated Sandboxing Throttles', weightPct: 57, signal: 'ELEVATED', controlDomainRef: 'CD-07' },
      { factor: 'Safeguard Kill-Switch Sub-10ms Heartbeat', weightPct: 43, signal: 'NOMINAL', controlDomainRef: 'CD-07' },
    ],
  },
  {
    id: 'CD-08',
    name: 'CD-08: Supervisory Digital Twin',
    clusterId: 'SYSTEMIC_TELEMETRY',
    status: 'PARTIAL',
    contributingFactors: [
      { factor: 'Panels 13–15 Deterministic Contagion Replay', weightPct: 55, signal: 'NOMINAL', controlDomainRef: 'CD-08' },
      { factor: 'DRILL-044 Quorum Recovery Curve Fidelity', weightPct: 45, signal: 'NOMINAL', controlDomainRef: 'CD-08' },
    ],
  },
  {
    id: 'CD-09',
    name: 'CD-09: Incident Response',
    clusterId: 'SYSTEMIC_TELEMETRY',
    status: 'COMPLIANT',
    contributingFactors: [
      { factor: 'Automated PQC Webhook Security Officer Dispatch', weightPct: 56, signal: 'NOMINAL', controlDomainRef: 'CD-09' },
      { factor: 'Automated Liquidity Firebreak Activation', weightPct: 44, signal: 'NOMINAL', controlDomainRef: 'CD-09' },
    ],
  },
  {
    id: 'CD-10',
    name: 'CD-10: Long-Horizon Treaty',
    clusterId: 'CONSTITUTIONAL_TREATY',
    status: 'PARTIAL',
    contributingFactors: [
      { factor: 'Phase VI-δ → VII Transition Treaty Readiness', weightPct: 53, signal: 'NOMINAL', controlDomainRef: 'CD-10' },
      { factor: 'Ω-GAR Dissolution Protocol Verification', weightPct: 47, signal: 'NOMINAL', controlDomainRef: 'CD-10' },
    ],
  },
];

function computePearsonCorrelation(xs: number[], ys: number[]): number {
  const n = Math.min(xs.length, ys.length);
  if (n < 2) return 0.65;
  let sumX = 0;
  let sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += xs[i];
    sumY += ys[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - meanX;
    const dy = ys[i] - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom < 1e-12) return 0.55;
  return Math.max(0.25, Math.min(0.99, Math.abs(num / denom)));
}

export interface RiskConstellationGraphData {
  nodes: ConstellationNode[];
  links: ConstellationLink[];
}

export function resolveNodeComplianceTierId(status: Status): ConstellationComplianceTierId {
  if (status === 'CRITICAL' || status === 'NON_COMPLIANT') {
    return 'TIER_CRITICAL_ACTION';
  }
  if (status === 'ELEVATED' || status === 'PARTIAL') {
    return 'TIER_ELEVATED_WATCH';
  }
  return 'TIER_NOMINAL_CERTIFIED';
}

const INDEX_SECTOR_MAP: Record<string, ConstellationSectorClusterId> = {
  s_sys: 'PRUDENTIAL_LIQUIDITY',
  g_sri: 'PRUDENTIAL_LIQUIDITY',
  c_sri: 'PRUDENTIAL_LIQUIDITY',
  a_sri: 'AGENTIC_AUTONOMY',
  p_doom: 'AGENTIC_AUTONOMY',
  delta_drift: 'AGENTIC_AUTONOMY',
  ccr_i: 'SILICON_PQC_ENCLAVE',
  p_doom_kernel: 'SILICON_PQC_ENCLAVE',
  delta_oscal: 'SILICON_PQC_ENCLAVE',
  cgr_i: 'TREATY_JURISDICTIONAL',
  g_sri_vii: 'TREATY_JURISDICTIONAL',
  p_sri: 'TREATY_JURISDICTIONAL',
};

const DOMAIN_SECTOR_MAP: Record<string, ConstellationSectorClusterId> = {
  'CD-01': 'TREATY_JURISDICTIONAL',
  'CD-02': 'AGENTIC_AUTONOMY',
  'CD-03': 'SILICON_PQC_ENCLAVE',
  'CD-04': 'SILICON_PQC_ENCLAVE',
  'CD-05': 'PRUDENTIAL_LIQUIDITY',
  'CD-06': 'TREATY_JURISDICTIONAL',
  'CD-07': 'AGENTIC_AUTONOMY',
  'CD-08': 'AGENTIC_AUTONOMY',
  'CD-09': 'PRUDENTIAL_LIQUIDITY',
  'CD-10': 'TREATY_JURISDICTIONAL',
};

export function getClusterMetaForNode(
  node: ConstellationNode,
  mode: ConstellationClusterMode
): ConstellationClusterMeta | null {
  if (mode === 'NONE') return null;
  if (mode === 'DOMAIN') return DOMAIN_CLUSTERS[node.clusterId];
  if (mode === 'SECTOR') return SECTOR_CLUSTERS[node.sectorId];
  return COMPLIANCE_TIER_CLUSTERS[resolveNodeComplianceTierId(node.status)];
}

export function getClusterCatalogForMode(mode: ConstellationClusterMode): ConstellationClusterMeta[] {
  if (mode === 'DOMAIN') return Object.values(DOMAIN_CLUSTERS);
  if (mode === 'SECTOR') return Object.values(SECTOR_CLUSTERS);
  if (mode === 'COMPLIANCE_TIER') return Object.values(COMPLIANCE_TIER_CLUSTERS);
  return [];
}

export function buildRiskConstellationGraph(liveRiskIndices: RiskIndexItem[]): RiskConstellationGraphData {
  const indexBySymbol = new Map<string, RiskIndexItem>();
  const indexById = new Map<string, RiskIndexItem>();
  for (const idx of liveRiskIndices) {
    indexById.set(idx.id, idx);
    indexBySymbol.set(idx.symbol, idx);
  }

  const indexNodes: ConstellationNode[] = Object.entries(INDEX_METADATA).map(([id, meta]) => {
    const live = indexById.get(id) || indexBySymbol.get(meta.symbol);
    const val = live?.value ?? 0.2;
    const ceiling = live?.threshold ?? 0.35;
    const headroomPct = Number((((ceiling - val) / Math.max(ceiling, 1e-6)) * 100).toFixed(1));
    const status: ConstellationNode['status'] =
      live?.status ?? (val > ceiling ? 'CRITICAL' : val >= ceiling * 0.8 ? 'ELEVATED' : 'NOMINAL');
    const sectorId = INDEX_SECTOR_MAP[id] ?? 'PRUDENTIAL_LIQUIDITY';
    const complianceTierId = resolveNodeComplianceTierId(status);

    return {
      id: meta.symbol,
      symbol: meta.symbol,
      name: live ? `${meta.symbol} — ${live.name}` : meta.symbol,
      type: 'INDEX',
      clusterId: meta.clusterId,
      clusterLabel: DOMAIN_CLUSTERS[meta.clusterId].label,
      sectorId,
      sectorLabel: SECTOR_CLUSTERS[sectorId].label,
      complianceTierId,
      complianceTierLabel: COMPLIANCE_TIER_CLUSTERS[complianceTierId].label,
      value: status === 'CRITICAL' ? meta.defaultRadius + 3 : meta.defaultRadius,
      liveMetricValue: val,
      thresholdCeiling: ceiling,
      headroomPct,
      status,
      contributingFactors: meta.contributingFactors,
    };
  });

  const domainNodes: ConstellationNode[] = CONTROL_DOMAIN_NODES.map(cd => {
    const sectorId = DOMAIN_SECTOR_MAP[cd.id] ?? 'TREATY_JURISDICTIONAL';
    const complianceTierId = resolveNodeComplianceTierId(cd.status);
    return {
      id: cd.id,
      symbol: cd.id,
      name: cd.name,
      type: 'DOMAIN',
      clusterId: cd.clusterId,
      clusterLabel: DOMAIN_CLUSTERS[cd.clusterId].label,
      sectorId,
      sectorLabel: SECTOR_CLUSTERS[sectorId].label,
      complianceTierId,
      complianceTierLabel: COMPLIANCE_TIER_CLUSTERS[complianceTierId].label,
      value: 19,
      status: cd.status,
      contributingFactors: cd.contributingFactors,
    };
  });

  const nodes = [...indexNodes, ...domainNodes];

  const corr = (idA: string, idB: string, fallback: number): number => {
    const a = indexById.get(idA);
    const b = indexById.get(idB);
    if (!a || !b || a.trend.length < 2 || b.trend.length < 2) return fallback;
    return Number(computePearsonCorrelation(a.trend, b.trend).toFixed(2));
  };

  const links: ConstellationLink[] = [
    // Contagion Correlation Edges between Systemic Risk Indices
    {
      source: 'S_sys',
      target: 'G-SRI',
      weight: corr('s_sys', 'g_sri', 0.88),
      edgeKind: 'CONTAGION',
      label: 'Macro-Prudential EigenContagion',
    },
    {
      source: 'S_sys',
      target: 'C-SRI',
      weight: corr('s_sys', 'c_sri', 0.85),
      edgeKind: 'CONTAGION',
      label: 'Liquidity Spillover Contagion Channel',
    },
    {
      source: 'G-SRI',
      target: 'G-SRI-VII',
      weight: corr('g_sri', 'g_sri_vii', 0.84),
      edgeKind: 'CONTAGION',
      label: 'Phase VII Multi-Jurisdictional Contagion',
    },
    {
      source: 'G-SRI',
      target: 'P-SRI',
      weight: corr('g_sri', 'p_sri', 0.77),
      edgeKind: 'CONTAGION',
      label: 'Planetary Compute Load Coupling',
    },
    {
      source: 'Δ_drift',
      target: 'A-SRI',
      weight: corr('delta_drift', 'a_sri', 0.91),
      edgeKind: 'CONTAGION',
      label: 'Autonomous Policy Drift Amplification',
    },
    {
      source: 'Δ_drift',
      target: 'p(doom)',
      weight: corr('delta_drift', 'p_doom', 0.79),
      edgeKind: 'CONTAGION',
      label: 'Recursive Misalignment Tail Contagion',
    },
    {
      source: 'p(doom)',
      target: 'p(doom)_k',
      weight: corr('p_doom', 'p_doom_kernel', 0.93),
      edgeKind: 'CONTAGION',
      label: 'Kernel Tail Hazard Propagation',
    },
    {
      source: 'CCR-I',
      target: 'Δ_OSCAL',
      weight: corr('ccr_i', 'delta_oscal', 0.74),
      edgeKind: 'CONTAGION',
      label: 'Policy Compliance & Ledger Drift Coupling',
    },
    {
      source: 'CGR-I',
      target: 'S_sys',
      weight: corr('cgr_i', 's_sys', 0.72),
      edgeKind: 'CONTAGION',
      label: 'Constitutional Governance Stress Link',
    },

    // Control Domain Coupling Edges
    { source: 'S_sys', target: 'CD-05', weight: 0.95, edgeKind: 'CONTROL_COUPLING', label: 'Direct Telemetry Ingestion' },
    { source: 'S_sys', target: 'CD-01', weight: 0.76, edgeKind: 'CONTROL_COUPLING', label: 'Constitutional Ceiling Gate' },
    { source: 'G-SRI', target: 'CD-06', weight: 0.82, edgeKind: 'CONTROL_COUPLING', label: 'Cross-Border Capital Buffer' },
    { source: 'G-SRI', target: 'CD-08', weight: 0.78, edgeKind: 'CONTROL_COUPLING', label: 'Digital Twin Contagion Replay' },
    { source: 'C-SRI', target: 'CD-09', weight: 0.89, edgeKind: 'CONTROL_COUPLING', label: 'Automated Firebreak Tripwire' },
    { source: 'C-SRI', target: 'CD-04', weight: 0.73, edgeKind: 'CONTROL_COUPLING', label: 'Enclave Settlement Gate' },
    { source: 'CGR-I', target: 'CD-01', weight: 0.94, edgeKind: 'CONTROL_COUPLING', label: 'CFE-1.0 Invariant Monitor' },
    { source: 'G-SRI-VII', target: 'CD-10', weight: 0.85, edgeKind: 'CONTROL_COUPLING', label: 'Phase VII Treaty Gate' },
    { source: 'P-SRI', target: 'CD-10', weight: 0.80, edgeKind: 'CONTROL_COUPLING', label: 'Treaty Alignment Harmonization' },
    { source: 'CCR-I', target: 'CD-03', weight: 0.91, edgeKind: 'CONTROL_COUPLING', label: 'WORM DAG Fork Suppression' },
    { source: 'p(doom)_k', target: 'CD-03', weight: 0.86, edgeKind: 'CONTROL_COUPLING', label: 'zkML Circuit Verification' },
    { source: 'Δ_OSCAL', target: 'CD-04', weight: 0.83, edgeKind: 'CONTROL_COUPLING', label: 'OPA-Rego TEE Policy Enforcement' },
    { source: 'Δ_drift', target: 'CD-02', weight: 0.87, edgeKind: 'CONTROL_COUPLING', label: 'Weight Perturbation Guard' },
    { source: 'Δ_drift', target: 'CD-07', weight: 0.96, edgeKind: 'CONTROL_COUPLING', label: 'Kill-Switch Sandbox Trigger' },
    { source: 'A-SRI', target: 'CD-07', weight: 0.90, edgeKind: 'CONTROL_COUPLING', label: 'Autonomous Oversight Throttle' },
    { source: 'p(doom)', target: 'CD-01', weight: 0.92, edgeKind: 'CONTROL_COUPLING', label: 'Safeguard Mode Emergency Quorum' },
  ];

  return { nodes, links };
}
