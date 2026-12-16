export interface DashboardSectionMeta {
  id: string;
  shortLabel: string;
  title: string;
  group: 'SUMMARY' | 'HEALTH' | 'TELEMETRY' | 'ASSURANCE' | 'STACKS';
  cardCount: number;
  availableInSimplified: boolean;
}

export const DASHBOARD_NAVIGATOR_THRESHOLD = 15;

export const DASHBOARD_SECTIONS: DashboardSectionMeta[] = [
  {
    id: 'section-system-status',
    shortLabel: 'HEALTH',
    title: 'System Status & Diagnostics',
    group: 'HEALTH',
    cardCount: 3,
    availableInSimplified: true,
  },
  {
    id: 'section-executive-summary',
    shortLabel: 'EXEC',
    title: 'Executive Brief & Compliance',
    group: 'SUMMARY',
    cardCount: 5,
    availableInSimplified: true,
  },
  {
    id: 'section-active-operations',
    shortLabel: 'OPS',
    title: 'Active Governance Operations',
    group: 'ASSURANCE',
    cardCount: 1,
    availableInSimplified: true,
  },
  {
    id: 'section-risk-trends',
    shortLabel: 'TRENDS',
    title: '24h Risk Trends & Indices',
    group: 'TELEMETRY',
    cardCount: 2,
    availableInSimplified: true,
  },
  {
    id: 'section-historical-risk',
    shortLabel: '7D/30D',
    title: '7D Velocity & 30D History',
    group: 'TELEMETRY',
    cardCount: 1,
    availableInSimplified: true,
  },
  {
    id: 'section-rag-health',
    shortLabel: 'RAG',
    title: 'RAG Health & Audit Log',
    group: 'ASSURANCE',
    cardCount: 2,
    availableInSimplified: true,
  },
  {
    id: 'section-risk-heatmaps',
    shortLabel: 'HEATMAP',
    title: 'Systemic & Sector Heatmaps',
    group: 'TELEMETRY',
    cardCount: 2,
    availableInSimplified: false,
  },
  {
    id: 'section-operational-stacks',
    shortLabel: 'STACKS',
    title: 'Tier 2 Governance Stacks',
    group: 'STACKS',
    cardCount: 5,
    availableInSimplified: false,
  },
  {
    id: 'section-deep-dive-modules',
    shortLabel: 'MODULES',
    title: 'Tier 3 Technical Modules',
    group: 'STACKS',
    cardCount: 8,
    availableInSimplified: false,
  },
];

export function getVisibleDashboardSections(
  viewMode: 'FULL' | 'SIMPLIFIED'
): DashboardSectionMeta[] {
  if (viewMode === 'FULL') return DASHBOARD_SECTIONS;
  return DASHBOARD_SECTIONS.filter(s => s.availableInSimplified);
}

export function countDashboardCards(viewMode: 'FULL' | 'SIMPLIFIED'): number {
  return getVisibleDashboardSections(viewMode).reduce((sum, s) => sum + s.cardCount, 0);
}

export function shouldShowDashboardNavigator(
  cardCount: number,
  threshold: number = DASHBOARD_NAVIGATOR_THRESHOLD
): boolean {
  return cardCount >= threshold;
}
