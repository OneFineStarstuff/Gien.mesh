import { GovernanceState, RiskIndexItem, AutonomousAgent } from '../types/index.ts';
import { CrossSectorRisk } from '../context/GovernanceContext.tsx';
import { SUPERVISORY_FILING_REF } from '../data/mockData.ts';

export interface SectorSnapshotData {
  $schema: string;
  metadata: {
    snapshot_id: string;
    filing_reference: string;
    timestamp_utc: string;
    governance_phase: string;
    evaluation_window: string;
    stakeholder_persona: string;
    clearance_level: string;
    mesh_coherence_rate: number;
    active_super_nodes_count: number;
  };
  cryptographic_attestation: {
    merkle_tree_root: string;
    pqc_algorithm: string;
    pqc_signature_fips_204: string;
    worm_ledger_block: number;
    consensus_quorum: string;
  };
  systemic_risk_summary: {
    s_sys: number;
    g_sri: number;
    p_doom_kernel: number;
    active_threshold_ceiling: number;
    systemic_posture: string;
    active_breaches_count: number;
  };
  governance_sectors: Array<{
    sector: string;
    category: string;
    riskScore: number;
    contagionVelocity: number;
    exposureBln: number;
    status: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
    correlatedAgents: string[];
    regulatory_regime_jurisdiction: string;
    last_supervised_utc: string;
  }>;
  autonomous_agents_summary: Array<{
    id: string;
    role: string;
    driftDelta: number;
    containmentStatus: string;
    cluster: string;
  }>;
}

export function generateSectorSnapshotPayload(params: {
  state: GovernanceState;
  crossSectorRisks: CrossSectorRisk[];
  riskIndices?: RiskIndexItem[];
  agents?: AutonomousAgent[];
}): SectorSnapshotData {
  const { state, crossSectorRisks, riskIndices = [], agents = [] } = params;
  const now = new Date();
  const timestampUtc = now.toISOString();
  const timestampId = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);

  const sSysItem = riskIndices.find(r => r.id === 's_sys');
  const gSriItem = riskIndices.find(r => r.id === 'g_sri');
  const pDoomItem = riskIndices.find(r => r.id === 'p_doom');

  const elevatedSectorsCount = crossSectorRisks.filter(s => s.status !== 'NOMINAL').length;

  return {
    $schema: 'https://gien.mesh/schemas/sector-governance-snapshot-v2.json',
    metadata: {
      snapshot_id: `SNAP-${timestampId}-${state.phase.replace(/\s+/g, '-')}`,
      filing_reference: SUPERVISORY_FILING_REF,
      timestamp_utc: timestampUtc,
      governance_phase: state.phase,
      evaluation_window: state.evaluationWindow,
      stakeholder_persona: state.role,
      clearance_level: state.role === 'REGULATOR' ? 'SUPERVISORY_TOP_SECRET' : state.role === 'FINANCIAL_INSTITUTION' ? 'COMMERCIAL_CONFIDENTIAL' : 'EXECUTIVE_STRATEGIC',
      mesh_coherence_rate: 99.82,
      active_super_nodes_count: 9
    },
    cryptographic_attestation: {
      merkle_tree_root: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
      pqc_algorithm: 'ML-DSA-65 (NIST FIPS 204)',
      pqc_signature_fips_204: '0x9923bb10ef88fa88021c3b4a56789012a4c891ef012bc47890123456789abcdef0123456789a',
      worm_ledger_block: 1849204,
      consensus_quorum: '100% Validated (194 Jurisdictions)'
    },
    systemic_risk_summary: {
      s_sys: sSysItem ? sSysItem.value : 0.242,
      g_sri: gSriItem ? gSriItem.value : 0.311,
      p_doom_kernel: pDoomItem ? pDoomItem.value : 0.000041,
      active_threshold_ceiling: 0.350,
      systemic_posture: elevatedSectorsCount > 2 ? 'ELEVATED' : 'NOMINAL',
      active_breaches_count: elevatedSectorsCount
    },
    governance_sectors: crossSectorRisks.map(s => ({
      sector: s.sector,
      category: s.category,
      riskScore: s.riskScore,
      contagionVelocity: s.contagionVelocity,
      exposureBln: s.exposureBln,
      status: s.status,
      correlatedAgents: s.correlatedAgents,
      regulatory_regime_jurisdiction: s.category === 'Financial' ? 'Basel Committee / FRTB' : s.category === 'Agentic' ? 'EU AI Act Art. 14' : 'NIST AI RMF 1.0',
      last_supervised_utc: timestampUtc
    })),
    autonomous_agents_summary: agents.map(a => ({
      id: a.id,
      role: a.role,
      driftDelta: a.driftDelta,
      containmentStatus: a.containmentStatus,
      cluster: a.cluster
    }))
  };
}

export function downloadSectorSnapshot(params: {
  state: GovernanceState;
  crossSectorRisks: CrossSectorRisk[];
  riskIndices?: RiskIndexItem[];
  agents?: AutonomousAgent[];
}): string {
  const payload = generateSectorSnapshotPayload(params);
  const jsonStr = JSON.stringify(payload, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const now = new Date();
  const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
  const timeStr = now.toISOString().slice(11, 16).replace(/:/g, '');
  const filename = `GIEN-Sector-State-Snapshot-${dateStr}-${timeStr}UTC.json`;

  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return filename;
}
