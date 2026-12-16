export interface RegulatoryMilestone {
  id: string;
  frameworkId: string;
  frameworkName: string;
  controlCode: string;
  title: string;
  description: string;
  oscalRef: string;
  defaultCompleted: boolean;
}

export const REGULATORY_MILESTONES: RegulatoryMilestone[] = [
  // EU AI Act
  {
    id: 'EUAIA-01',
    frameworkId: 'EU_AI_ACT',
    frameworkName: 'EU AI Act',
    controlCode: 'Art. 9',
    title: 'Continuous Risk Management System Lifecycle',
    description: 'Maintain S_sys and p(doom) telemetry bounds across high-risk supervisory pipelines.',
    oscalRef: 'OSCAL-CTRL-CD05-EUAI',
    defaultCompleted: true,
  },
  {
    id: 'EUAIA-02',
    frameworkId: 'EU_AI_ACT',
    frameworkName: 'EU AI Act',
    controlCode: 'Art. 12',
    title: 'Immutable WORM Record-Keeping & Traceability',
    description: 'Seal automated agent decisions into PQC Merkle-DAG WORM ledgers.',
    oscalRef: 'OSCAL-CTRL-CD03-EUAI',
    defaultCompleted: true,
  },
  {
    id: 'EUAIA-03',
    frameworkId: 'EU_AI_ACT',
    frameworkName: 'EU AI Act',
    controlCode: 'Art. 14',
    title: 'Human-in-the-Loop Emergency Stop Verification',
    description: 'Verify hardware emergency stop quorum for drifting autonomous agents.',
    oscalRef: 'OSCAL-CTRL-CD07-EUAI',
    defaultCompleted: true,
  },
  {
    id: 'EUAIA-04',
    frameworkId: 'EU_AI_ACT',
    frameworkName: 'EU AI Act',
    controlCode: 'Art. 15',
    title: 'GIEN-ZTAI-02 RTEE Silicon Microcode Closure',
    description: 'Complete remaining 6% vTPM microcode isolation rollout across edge enclaves.',
    oscalRef: 'OSCAL-CTRL-CD04-EUAI',
    defaultCompleted: false,
  },

  // NIST AI RMF 1.0
  {
    id: 'NIST-01',
    frameworkId: 'NIST_AI_RMF',
    frameworkName: 'NIST AI RMF 1.0',
    controlCode: 'GOVERN 1.2',
    title: 'Role-Based Supervisory Accountability Matrix',
    description: 'Enforce 4-role separation of duties across Regulator, Engineer, Executive, and Educational stakeholders.',
    oscalRef: 'OSCAL-CTRL-CD01-NIST',
    defaultCompleted: true,
  },
  {
    id: 'NIST-02',
    frameworkId: 'NIST_AI_RMF',
    frameworkName: 'NIST AI RMF 1.0',
    controlCode: 'MAP 2.3',
    title: 'Cross-Sector Contagion Coupling Map',
    description: 'Validate Leontief-Eisenberg interbank liability topology across 10 GIEN sectors.',
    oscalRef: 'OSCAL-CTRL-CD05-NIST',
    defaultCompleted: true,
  },
  {
    id: 'NIST-03',
    frameworkId: 'NIST_AI_RMF',
    frameworkName: 'NIST AI RMF 1.0',
    controlCode: 'MEASURE 2.7',
    title: 'RAG Hallucination & Provenance Guardrails',
    description: 'Keep RAG hallucination risk below 3.0% and corpus provenance above 85%.',
    oscalRef: 'OSCAL-CTRL-CD02-NIST',
    defaultCompleted: false,
  },
  {
    id: 'NIST-04',
    frameworkId: 'NIST_AI_RMF',
    frameworkName: 'NIST AI RMF 1.0',
    controlCode: 'MANAGE 4.1',
    title: 'Post-Deployment Drift Containment & Replay',
    description: 'Verify deterministic Digital Twin replay bundles Panels 13–15.',
    oscalRef: 'OSCAL-CTRL-CD08-NIST',
    defaultCompleted: false,
  },

  // Basel IV
  {
    id: 'BASEL-01',
    frameworkId: 'BASEL_IV',
    frameworkName: 'Basel III / IV FRTB',
    controlCode: 'Pillar 2',
    title: 'G-SIFI Algorithmic Liquidity Stress Calibration',
    description: 'Confirm peak S_sys absorption under $2.8T notional shock within 6h horizon.',
    oscalRef: 'OSCAL-CTRL-CD05-BASEL',
    defaultCompleted: true,
  },
  {
    id: 'BASEL-02',
    frameworkId: 'BASEL_IV',
    frameworkName: 'Basel III / IV FRTB',
    controlCode: 'BCBS 239',
    title: 'Cryptographic Risk Data Aggregation Integrity',
    description: 'Anchor risk aggregation feeds with NIST FIPS 204 ML-DSA-65 signatures.',
    oscalRef: 'OSCAL-CTRL-CD03-BASEL',
    defaultCompleted: true,
  },
  {
    id: 'BASEL-03',
    frameworkId: 'BASEL_IV',
    frameworkName: 'Basel III / IV FRTB',
    controlCode: 'MAR 21',
    title: 'Synthetic Derivatives Automated Haircut Gate',
    description: 'Ratify OPA-Rego collateral haircut escalations for ASA-12 swaps.',
    oscalRef: 'OSCAL-CTRL-CD06-BASEL',
    defaultCompleted: false,
  },

  // DORA
  {
    id: 'DORA-01',
    frameworkId: 'DORA',
    frameworkName: 'DORA (Digital Resilience)',
    controlCode: 'Art. 10',
    title: 'Cross-Chain WORM Shard Resilience',
    description: 'Maintain CCR-I divergence below 0.20 across 1,024 validator nodes.',
    oscalRef: 'OSCAL-CTRL-CD03-DORA',
    defaultCompleted: true,
  },
  {
    id: 'DORA-02',
    frameworkId: 'DORA',
    frameworkName: 'DORA (Digital Resilience)',
    controlCode: 'Art. 19',
    title: '15-Minute ICT Incident Forensic Isolation',
    description: 'Verify SLA automated forensic bundle capture on elevated drift anomalies.',
    oscalRef: 'OSCAL-CTRL-CD09-DORA',
    defaultCompleted: true,
  },
  {
    id: 'DORA-03',
    frameworkId: 'DORA',
    frameworkName: 'DORA (Digital Resilience)',
    controlCode: 'Art. 26',
    title: 'Threat-Led Penetration & Red-Team Stress Drill',
    description: 'Complete DRILL-045 adversarial RAG and enclave stress rehearsal.',
    oscalRef: 'OSCAL-CTRL-CD08-DORA',
    defaultCompleted: false,
  },

  // CFE-1.0 & Protocol SGR-028
  {
    id: 'CFE-01',
    frameworkId: 'CFE_1_0',
    frameworkName: 'CFE-1.0 Constitutional Codex',
    controlCode: 'CI-001..024',
    title: 'Full TLA+ Apalache Constitutional Invariant Proof',
    description: '24/24 invariants mathematically verified without counterexamples.',
    oscalRef: 'OSCAL-CTRL-CD01-CFE',
    defaultCompleted: true,
  },
  {
    id: 'CFE-02',
    frameworkId: 'CFE_1_0',
    frameworkName: 'CFE-1.0 Constitutional Codex',
    controlCode: 'SGR-028 §7',
    title: '24h Supervisory College Transmission Seal',
    description: 'Finalize ML-DSA-65 signed archive seal prior to 23:59 UTC close.',
    oscalRef: 'OSCAL-CTRL-CD10-SGR',
    defaultCompleted: false,
  },
];

export const DEFAULT_COMPLETED_CHECKLIST_IDS: string[] = REGULATORY_MILESTONES
  .filter(m => m.defaultCompleted)
  .map(m => m.id);

export interface ChecklistProgressSummary {
  total: number;
  completed: number;
  percentage: number;
}

export function computeChecklistProgress(
  milestones: RegulatoryMilestone[],
  completedIds: string[],
  frameworkId?: string
): ChecklistProgressSummary {
  const scoped = frameworkId && frameworkId !== 'ALL'
    ? milestones.filter(m => m.frameworkId === frameworkId)
    : milestones;

  if (scoped.length === 0) {
    return { total: 0, completed: 0, percentage: 0 };
  }

  const completedSet = new Set(completedIds);
  const completed = scoped.filter(m => completedSet.has(m.id)).length;
  const percentage = Math.round((completed / scoped.length) * 100);

  return {
    total: scoped.length,
    completed,
    percentage,
  };
}
