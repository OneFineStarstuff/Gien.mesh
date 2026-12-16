import { GroundedRegulatoryUpdate } from '../services/googleSearchGrounding.ts';

export type RoadmapFrameworkId = 'EU_AI_ACT' | 'DORA';
export type MilestoneStatus = 'ENFORCED' | 'ACTIVE_WINDOW' | 'UPCOMING';

export interface RegulatoryRoadmapMilestone {
  id: string;
  framework: RoadmapFrameworkId;
  regulationRef: string;
  title: string;
  effectiveDateIso: string; // YYYY-MM-DD
  quarterLabel: string;
  articles: string;
  status: MilestoneStatus;
  gienPhaseAlignment: string;
  controlDomains: string[];
  summary: string;
  deliverableGate: string;
  eurLexUrl: string;
  liveGroundingNote?: string;
}

export const REGULATORY_ROADMAP_MILESTONES: RegulatoryRoadmapMilestone[] = [
  {
    id: 'DORA-2023-EIF',
    framework: 'DORA',
    regulationRef: 'Regulation (EU) 2022/2554',
    title: 'DORA Entry into Force',
    effectiveDateIso: '2023-01-16',
    quarterLabel: 'Q1 2023',
    articles: 'Art. 64 & OJ L 333 (27.12.2022)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-α Baseline',
    controlDomains: ['CD-01', 'CD-04'],
    summary: 'Digital Operational Resilience Act formally enters into force, initiating the 24-month implementation window for EU financial entities and critical ICT third-party providers.',
    deliverableGate: 'ICT Risk Management Governance Charter & Asset Inventory Baseline',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
  },
  {
    id: 'DORA-2024-RTS-B1',
    framework: 'DORA',
    regulationRef: 'Regulation (EU) 2022/2554',
    title: 'ESA Batch 1 Final Draft RTS/ITS Published',
    effectiveDateIso: '2024-01-17',
    quarterLabel: 'Q1 2024',
    articles: 'Art. 15, Art. 16(3), Art. 18(3), Art. 28(9)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-β Telemetry',
    controlDomains: ['CD-01', 'CD-05', 'CD-07'],
    summary: 'ESAs (EBA/ESMA/EIOPA) deliver technical standards on ICT risk management frameworks, major ICT-related incident classification, and Register of Information templates.',
    deliverableGate: 'OSCAL Control Catalog Calibration & Automated Incident Severity Classifier',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
  },
  {
    id: 'AIACT-2024-OJ',
    framework: 'EU_AI_ACT',
    regulationRef: 'Regulation (EU) 2024/1689',
    title: 'EU AI Act Published in Official Journal',
    effectiveDateIso: '2024-07-12',
    quarterLabel: 'Q3 2024',
    articles: 'OJ L, 2024/1689 (12.07.2024)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-γ Ratification',
    controlDomains: ['CD-02', 'CD-06'],
    summary: 'Harmonised rules on artificial intelligence published in the Official Journal of the European Union establishing risk-tiered statutory obligations.',
    deliverableGate: 'Risk-Tier Classification Registry & Model Provenance Manifest',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
  },
  {
    id: 'DORA-2024-RTS-B2',
    framework: 'DORA',
    regulationRef: 'Regulation (EU) 2022/2554',
    title: 'ESA Batch 2 Final Draft RTS/ITS (TLPT & Subcontracting)',
    effectiveDateIso: '2024-07-17',
    quarterLabel: 'Q3 2024',
    articles: 'Art. 20, Art. 26(11), Art. 30(5)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-γ Twin Stress',
    controlDomains: ['CD-03', 'CD-04', 'CD-09'],
    summary: 'Second technical standards batch covering Threat-Led Penetration Testing (TLPT), major incident reporting timelines, and ICT subcontracting chain conditions.',
    deliverableGate: 'Digital Twin Contagion Replay & Subcontractor Dependency Graph',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
  },
  {
    id: 'AIACT-2024-EIF',
    framework: 'EU_AI_ACT',
    regulationRef: 'Regulation (EU) 2024/1689',
    title: 'EU AI Act Entry into Force',
    effectiveDateIso: '2024-08-01',
    quarterLabel: 'Q3 2024',
    articles: 'Art. 113 (20th day post-OJ)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-γ Ratification',
    controlDomains: ['CD-02', 'CD-06', 'CD-10'],
    summary: 'Regulation enters into force across all EU Member States, triggering phased statutory compliance clocks (6, 12, 24, and 36 months).',
    deliverableGate: 'CFE-1.0 Constitutional Invariant Mapping & AI System Inventory',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
  },
  {
    id: 'DORA-2025-APPLY',
    framework: 'DORA',
    regulationRef: 'Regulation (EU) 2022/2554',
    title: 'DORA Full Statutory Application',
    effectiveDateIso: '2025-01-17',
    quarterLabel: 'Q1 2025',
    articles: 'Art. 64 (Full Enforcement)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-δ Mesh Guard',
    controlDomains: ['CD-01', 'CD-03', 'CD-04', 'CD-08'],
    summary: 'Full mandatory application of ICT risk management, incident reporting, digital operational resilience testing, and third-party risk oversight across EU financial sector.',
    deliverableGate: 'CI/CD OPA-Rego DORA Gate + WORM Immutable Incident Audit Ledger',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
  },
  {
    id: 'AIACT-2025-PROHIB',
    framework: 'EU_AI_ACT',
    regulationRef: 'Regulation (EU) 2024/1689',
    title: 'Prohibited AI Practices & AI Literacy Apply',
    effectiveDateIso: '2025-02-02',
    quarterLabel: 'Q1 2025',
    articles: 'Chapter I, Art. 4 & Chapter II (Art. 5)',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-δ Mesh Guard',
    controlDomains: ['CD-02', 'CD-05', 'CD-06'],
    summary: '6-month milestone: unacceptable-risk AI prohibitions (Art. 5) and organizational AI literacy obligations (Art. 4) become legally binding.',
    deliverableGate: 'Automated Prohibited-Use Policy Blocker & Stakeholder Clearance Training',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
  },
  {
    id: 'AIACT-2025-GPAI',
    framework: 'EU_AI_ACT',
    regulationRef: 'Regulation (EU) 2024/1689',
    title: 'Governance Bodies, GPAI Rules & Penalties Apply',
    effectiveDateIso: '2025-08-02',
    quarterLabel: 'Q3 2025',
    articles: 'Ch. III §4, Ch. V (Art. 51–56), Ch. VII & XII',
    status: 'ENFORCED',
    gienPhaseAlignment: 'Phase VI-δ Mesh Guard',
    controlDomains: ['CD-02', 'CD-05', 'CD-07', 'CD-10'],
    summary: '12-month milestone: General-Purpose AI (GPAI) model obligations, systemic-risk FLOP threshold disclosures, notifying authorities, and administrative fine regimes take effect.',
    deliverableGate: 'StaR-MoE Systemic Risk Evaluation + Model Card & Training Summary Anchor',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
  },
  {
    id: 'AIACT-2026-HIGHRISK',
    framework: 'EU_AI_ACT',
    regulationRef: 'Regulation (EU) 2024/1689',
    title: 'General Application & Annex III High-Risk AI Apply',
    effectiveDateIso: '2026-08-02',
    quarterLabel: 'Q3 2026',
    articles: 'Art. 113, Annex III, Art. 9–15 & Annex IV',
    status: 'ACTIVE_WINDOW',
    gienPhaseAlignment: 'Phase VI-δ Active Audit',
    controlDomains: ['CD-01', 'CD-02', 'CD-03', 'CD-05', 'CD-08'],
    summary: '24-month general application milestone: full Annex III high-risk AI conformity assessments, Annex IV technical documentation, Art. 12 logging, and Art. 14 human oversight apply.',
    deliverableGate: 'OSCAL 1.1.2 Signed Conformity Package + ML-DSA-65 Audit Log Seal',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
  },
  {
    id: 'DORA-2026-PQC',
    framework: 'DORA',
    regulationRef: 'Regulation (EU) 2022/2554',
    title: 'DORA Art. 17 Cryptographic Agility & TLPT Cycle',
    effectiveDateIso: '2026-10-20',
    quarterLabel: 'Q4 2026',
    articles: 'Art. 9, Art. 17 & Art. 26 TLPT',
    status: 'ACTIVE_WINDOW',
    gienPhaseAlignment: 'Phase VI-δ Active Audit',
    controlDomains: ['CD-03', 'CD-04', 'CD-09'],
    summary: 'Supervisory cycle validating NIST FIPS 204 (ML-DSA-65) / FIPS 203 (ML-KEM-1024) cryptographic agility and cross-border TLPT resilience under GIEN SGR-028.',
    deliverableGate: 'RTEE Enclave Attestation (PCR_MATCH) & Zero-Divergence TLPT Replay',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2022/2554/oj',
  },
  {
    id: 'AIACT-2027-ANNEX1',
    framework: 'EU_AI_ACT',
    regulationRef: 'Regulation (EU) 2024/1689',
    title: 'Embedded High-Risk AI (Annex I) Full Transition',
    effectiveDateIso: '2027-08-02',
    quarterLabel: 'Q3 2027',
    articles: 'Art. 6(1) & Annex I Product Safety Regs',
    status: 'UPCOMING',
    gienPhaseAlignment: 'Phase VII-α → Ω-GAR Prep',
    controlDomains: ['CD-02', 'CD-03', 'CD-08', 'CD-10'],
    summary: '36-month milestone: obligations for high-risk AI systems embedded as safety components in EU product legislation (Annex I) enter full statutory enforcement.',
    deliverableGate: 'zkML / TEE Hardware-Enforced Invariant Gate & CE Conformity Bundle',
    eurLexUrl: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
  },
];

export type HorizonFilter = 'ALL' | '2023_2025' | '2026_2027';

export function filterRoadmapMilestones(
  milestones: RegulatoryRoadmapMilestone[],
  options: {
    frameworkFilter: 'ALL' | RoadmapFrameworkId;
    statusFilter: 'ALL' | MilestoneStatus;
    horizonFilter: HorizonFilter;
  }
): RegulatoryRoadmapMilestone[] {
  return milestones
    .filter(m => {
      if (options.frameworkFilter !== 'ALL' && m.framework !== options.frameworkFilter) return false;
      if (options.statusFilter !== 'ALL' && m.status !== options.statusFilter) return false;
      const year = Number(m.effectiveDateIso.slice(0, 4));
      if (options.horizonFilter === '2023_2025' && year > 2025) return false;
      if (options.horizonFilter === '2026_2027' && year < 2026) return false;
      return true;
    })
    .sort((a, b) => a.effectiveDateIso.localeCompare(b.effectiveDateIso));
}

export function computeRoadmapStats(milestones: RegulatoryRoadmapMilestone[]): {
  total: number;
  enforced: number;
  activeWindow: number;
  upcoming: number;
  euAiActCount: number;
  doraCount: number;
} {
  return {
    total: milestones.length,
    enforced: milestones.filter(m => m.status === 'ENFORCED').length,
    activeWindow: milestones.filter(m => m.status === 'ACTIVE_WINDOW').length,
    upcoming: milestones.filter(m => m.status === 'UPCOMING').length,
    euAiActCount: milestones.filter(m => m.framework === 'EU_AI_ACT').length,
    doraCount: milestones.filter(m => m.framework === 'DORA').length,
  };
}

export function mergeGroundingUpdatesIntoMilestones(
  milestones: RegulatoryRoadmapMilestone[],
  updates: GroundedRegulatoryUpdate[]
): RegulatoryRoadmapMilestone[] {
  if (!updates || updates.length === 0) return milestones;
  return milestones.map(m => {
    const matching = updates.find(u => {
      const tag = u.frameworkTag.toLowerCase();
      if (m.framework === 'EU_AI_ACT') return tag.includes('ai act');
      if (m.framework === 'DORA') return tag.includes('dora');
      return false;
    });
    if (!matching) return m;
    return {
      ...m,
      liveGroundingNote: `${matching.title} (${matching.source}, ${matching.timestamp})`,
    };
  });
}
