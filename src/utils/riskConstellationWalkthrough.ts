export type ConstellationFilterType = 'ALL' | 'INDEX' | 'DOMAIN';

export interface ConstellationWalkthroughAction {
  label: string;
  filterType?: ConstellationFilterType;
  clusterByDomain?: boolean;
  selectNodeId?: string;
  resetLayout?: boolean;
}

export interface ConstellationWalkthroughStep {
  id: string;
  stepNumber: number;
  badge: string;
  title: string;
  audienceTag: string;
  summary: string;
  highlights: string[];
  visualHint: 'TOPOLOGY' | 'CONTAGION' | 'CLUSTERING' | 'INSPECTOR';
  action: ConstellationWalkthroughAction;
}

export const CONSTELLATION_WALKTHROUGH_STEPS: ConstellationWalkthroughStep[] = [
  {
    id: 'topology-overview',
    stepNumber: 1,
    badge: 'STEP 1 · GRAPH ANATOMY',
    title: 'Systemic Risk Indices & GIEN Control Domains',
    audienceTag: 'Regulators & Governance Engineers',
    summary:
      'The Risk Constellation maps all 12 live systemic risk metrics alongside 10 GIEN control domains (CD-01 through CD-10) in a live D3.js force equilibrium.',
    highlights: [
      'Indigo, Amber, and Red nodes represent live telemetry indices (S_sys, G-SRI, p(doom), Δ_drift) colored by ceiling status.',
      'Teal and Slate nodes represent control domains anchoring statutory and cryptographic safeguards.',
      'Dashed outer halos flag any index currently in ELEVATED or CRITICAL threshold breach.',
    ],
    visualHint: 'TOPOLOGY',
    action: {
      label: 'Show Full Constellation (All 22 Nodes)',
      filterType: 'ALL',
      clusterByDomain: false,
      selectNodeId: 'S_sys',
    },
  },
  {
    id: 'contagion-correlations',
    stepNumber: 2,
    badge: 'STEP 2 · CONTAGION CORRELATIONS',
    title: 'Pearson Contagion Edges (r) & Spillover Channels',
    audienceTag: 'Macro-Prudential Supervisors',
    summary:
      'Solid cyan edges indicate contagion correlations calculated directly from 24-hour index trajectories, revealing how drift in one metric propagates tail hazard.',
    highlights: [
      'Edge thickness and inline r=0.xx labels quantify live Pearson correlation strength between coupled risk indices.',
      'Dashed gray links map which GIEN control domains directly govern each risk index.',
      'Hover any edge to open the Contagion Weight Toast showing coupling mechanics (e.g., Recursive Misalignment Tail Contagion).',
    ],
    visualHint: 'CONTAGION',
    action: {
      label: 'Isolate 12 Risk Indices & Focus p(doom)',
      filterType: 'INDEX',
      clusterByDomain: false,
      selectNodeId: 'p(doom)',
    },
  },
  {
    id: 'filtering-and-clustering',
    stepNumber: 3,
    badge: 'STEP 3 · FILTERING & CLUSTERING',
    title: 'Type Filters & Control Domain Clustering',
    audienceTag: 'DevSecOps & Oversight Architects',
    summary:
      'Switch between All (22), Indices (12), and Domains (10) views or engage Domain Clustering to group interdependent risks inside supervisory cluster halos.',
    highlights: [
      'Constitutional & Treaty (CD-01, CD-10): S_sys, G-SRI-VII, P-SRI.',
      'AI & Agent Containment (CD-02, CD-07): Δ_drift, A-SRI, p(doom).',
      'PQC & Zero-Trust Enclaves (CD-03, CD-04) and Operational & Market (CD-05, CD-06, CD-08, CD-09).',
    ],
    visualHint: 'CLUSTERING',
    action: {
      label: 'Engage Control Domain Clustering',
      filterType: 'ALL',
      clusterByDomain: true,
      selectNodeId: 'Δ_drift',
    },
  },
  {
    id: 'drag-and-factors',
    stepNumber: 4,
    badge: 'STEP 4 · INTERACTIVE INSPECTION',
    title: 'Drag Perturbation & Contributing Factors Breakdown',
    audienceTag: 'Audit & Incident Commanders',
    summary:
      'Drag any node to test local topology stability, scroll/pinch to zoom, and click any node to inspect its weighted contributing drivers and headroom percentage.',
    highlights: [
      'Live Value, Ceiling, and Headroom (%) update dynamically in the Contributing Factors Inspector.',
      'Each driver links back to its governing Control Domain reference (e.g., CD-04, CD-07) and signal state.',
      'Click any peer badge under Contagion & Control Links to traverse connected risk vectors rapidly.',
    ],
    visualHint: 'INSPECTOR',
    action: {
      label: 'Inspect S_sys Contributing Drivers',
      filterType: 'ALL',
      clusterByDomain: false,
      selectNodeId: 'S_sys',
    },
  },
];

export function clampWalkthroughStep(index: number): number {
  if (index < 0) return 0;
  if (index >= CONSTELLATION_WALKTHROUGH_STEPS.length) {
    return CONSTELLATION_WALKTHROUGH_STEPS.length - 1;
  }
  return index;
}
