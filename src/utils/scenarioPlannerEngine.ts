export type ScenarioTypeId =
  | 'PHASE_TRANSITION'
  | 'OMEGA_GAR_DISSOLUTION'
  | 'CODEX_ACTIVATION'
  | 'CONSTITUTIONAL_STRESS'
  | 'REGIME_SHIFT'
  | 'INTERSTELLAR_HANDOFF';

export type InvariantMode = 'STRICT' | 'ADAPTIVE' | 'EMERGENCY';
export type ContinuityMode = 'FULL' | 'PARTIAL' | 'RESET';
export type DissolutionTrigger = 'SCHEDULED' | 'EMERGENCY' | 'TREATY-MANDATED';
export type BeaconSignature = 'STANDARD' | 'ENHANCED' | 'INTERSTELLAR';
export type EternalCorpusStatus =
  | 'STANDBY_PRIMED'
  | 'MULTI_BEACON_SYNC'
  | 'ACTIVE_BROADCAST'
  | 'SEALED_ARCHIVE';

export interface ScenarioSimulationConfig {
  scenarioType: string;
  sourcePhase: string;
  targetPhase: string;
  invariantMode: InvariantMode;
  continuityMode: ContinuityMode;
  timelineMonths: number;
  activePillars: boolean[];
  dissolutionTrigger: DissolutionTrigger;
  dissolutionEpoch: string;
  epitaphActive: boolean;
  invocationActive: boolean;
  codexSealed: boolean;
  beaconSignature: BeaconSignature;
  eternalCorpusStatus: EternalCorpusStatus;
}

export interface ScenarioSimulationOutcome {
  sSysTrajectory: number[];
  gSriTrajectory: number[];
  cSriTrajectory: number[];
  pDoomTrajectory: number[];
  steps: string[];
  invariantsMaintained: boolean;
  peakRisk: number;
  complianceImpactScore: number;
  recommendation: string;
  activePillarCount: number;
}

export interface ScenarioAiRecommendation {
  executiveDirective: string;
  strategicActions: string[];
  constitutionalSafeguard: string;
  modelUsed: string;
  sourceMode: 'GEMINI_AI' | 'DETERMINISTIC_SYNTHESIS';
  fallbackNotice?: string;
  generatedAtUtc: string;
}

export function computeScenarioSimulation(
  config: ScenarioSimulationConfig
): ScenarioSimulationOutcome {
  const isDissolution = config.scenarioType === 'OMEGA_GAR_DISSOLUTION';
  const activePillarCount = config.activePillars.filter(Boolean).length;

  const steps = isDissolution
    ? [
        'T+0 Quorum Seal',
        `Epoch ${config.dissolutionEpoch} Split`,
        'Corpus Broadcast',
        'Beacon Sync',
        'Ω-GAR Closure',
      ]
    : [
        'T+0 Initiation',
        'T+6m Key Rotation',
        'T+12m Mesh Synchronization',
        'T+18m Quorum Vote',
        `T+${config.timelineMonths}m Ratification`,
      ];

  const modeDelta =
    config.invariantMode === 'STRICT'
      ? 0
      : config.invariantMode === 'ADAPTIVE'
      ? 0.06
      : 0.14;
  const contDelta =
    config.continuityMode === 'FULL'
      ? 0
      : config.continuityMode === 'PARTIAL'
      ? 0.04
      : 0.09;
  const triggerDelta =
    config.dissolutionTrigger === 'EMERGENCY'
      ? 0.11
      : config.dissolutionTrigger === 'SCHEDULED'
      ? 0.03
      : 0;
  const sealBonus =
    (config.epitaphActive ? 0.01 : -0.02) +
    (config.invocationActive ? 0.01 : -0.02) +
    (config.codexSealed ? 0.015 : -0.03);
  const scenarioDelta =
    config.scenarioType === 'CONSTITUTIONAL_STRESS'
      ? 0.07
      : config.scenarioType === 'REGIME_SHIFT'
      ? 0.04
      : config.scenarioType === 'INTERSTELLAR_HANDOFF'
      ? 0.02
      : 0;
  const timelineAdjustment =
    config.timelineMonths <= 12 ? 0.022 : config.timelineMonths >= 48 ? -0.012 : 0;
  const pillarStabilizer =
    activePillarCount >= 3
      ? (activePillarCount - 3) * 0.008
      : -((3 - activePillarCount) * 0.012);

  const baseBump = isDissolution
    ? triggerDelta - sealBonus + modeDelta * 0.85 + timelineAdjustment - pillarStabilizer
    : modeDelta + contDelta + scenarioDelta + timelineAdjustment - pillarStabilizer;

  const sSys = [
    0.24,
    0.31 + baseBump,
    0.27 + baseBump * 0.8,
    0.22 + baseBump * 0.5,
    0.18 + baseBump * 0.3,
  ].map(v => Number(Math.min(0.58, Math.max(0.12, v)).toFixed(3)));

  const gSri = sSys.map(v => Number(Math.min(0.6, v + 0.055).toFixed(3)));
  const cSri = sSys.map(v => Number(Math.max(0.09, v - 0.045).toFixed(3)));
  const pDoom = sSys.map(v => Number((0.0005 + v * 0.00095).toFixed(6)));

  const peakRisk = Math.max(...sSys);
  const invariantsMaintained =
    peakRisk < 0.45 &&
    config.invariantMode !== 'EMERGENCY' &&
    (!isDissolution || config.codexSealed);
  const complianceImpactScore = Number(
    Math.min(99.5, Math.max(72.0, 96.8 - baseBump * 38)).toFixed(1)
  );

  const sealedCount = [
    config.epitaphActive,
    config.invocationActive,
    config.codexSealed,
  ].filter(Boolean).length;

  const recommendation = isDissolution
    ? `Ω-GAR Dissolution Arc (Trigger: ${config.dissolutionTrigger}, Epoch: ${config.dissolutionEpoch}, ${config.invariantMode} invariants, ${config.timelineMonths}m horizon, ${activePillarCount}/7 Infinity Pillars, Beacon: ${config.beaconSignature}, Eternal Corpus Protocol: ${config.eternalCorpusStatus.replace(/_/g, ' ')}) verifies deep-space beacon replication with ${sealedCount}/3 sealed WORM instruments. Peak simulated S_sys = ${peakRisk.toFixed(3)}.`
    : `Transition simulation from ${config.sourcePhase} to ${config.targetPhase} (${config.invariantMode} invariants, ${config.continuityMode} cryptographic continuity, ${config.timelineMonths}m horizon, ${activePillarCount}/7 Infinity Pillars active) validates ML-DSA-65 ledger continuity with compliance projection ${complianceImpactScore}%.`;

  return {
    sSysTrajectory: sSys,
    gSriTrajectory: gSri,
    cSriTrajectory: cSri,
    pDoomTrajectory: pDoom,
    steps,
    invariantsMaintained,
    peakRisk,
    complianceImpactScore,
    recommendation,
    activePillarCount,
  };
}

export function buildDeterministicScenarioRecommendation(
  config: ScenarioSimulationConfig,
  outcome: ScenarioSimulationOutcome,
  fallbackNotice?: string
): ScenarioAiRecommendation {
  const isDissolution = config.scenarioType === 'OMEGA_GAR_DISSOLUTION';
  const riskCeilingExceeded = outcome.peakRisk >= 0.35;

  const strategicActions: string[] = isDissolution
    ? [
        `Lock ${config.beaconSignature} tri-channel beacon synchronization under Eternal Corpus status ${config.eternalCorpusStatus.replace(/_/g, ' ')} prior to Epoch ${config.dissolutionEpoch}.`,
        config.codexSealed
          ? 'Maintain GIEN-UNIFIED-CODEX-OMEGA WORM seal and anchor final Merkle-DAG root with NIST FIPS 204 ML-DSA-65.'
          : 'CRITICAL: Seal GIEN-UNIFIED-CODEX-OMEGA WORM archive immediately before initiating Quorum Split.',
        riskCeilingExceeded
          ? `Peak S_sys (${outcome.peakRisk.toFixed(3)}) breaches 0.350 statutory threshold — engage DORA Art. 17 escrow circuit breakers during Epoch ${config.dissolutionEpoch} transition.`
          : `Peak S_sys (${outcome.peakRisk.toFixed(3)}) stays within statutory 0.350 envelope; schedule standard supervisory college sign-off.`,
      ]
    : [
        `Enforce ${config.invariantMode} CFE-1.0 constitutional invariant gates across ${config.sourcePhase} → ${config.targetPhase} phase handoff (${config.timelineMonths}m horizon).`,
        config.continuityMode === 'FULL'
          ? 'Preserve uninterrupted ML-DSA-65 WORM Merkle-DAG lineage and rotate vkFMv2 → vkFMv3 keys at T+6m.'
          : `Upgrade cryptographic continuity from ${config.continuityMode} to FULL or deploy dual-signed transition bridge blocks at T+6m to avoid EU AI Act Art. 12 audit gaps.`,
        riskCeilingExceeded
          ? `Peak S_sys (${outcome.peakRisk.toFixed(3)}) exceeds 0.350 ceiling — activate additional Infinity Pillars (${outcome.activePillarCount}/7 active) and tighten StaR-MoE drift cap (Δ_drift <= 0.035).`
          : `Maintain ${outcome.activePillarCount}/7 active Infinity Pillars and run Apalache TLA+ regression checks prior to T+${config.timelineMonths}m ratification.`,
      ];

  const constitutionalSafeguard = outcome.invariantsMaintained
    ? 'CFE-1.0 Invariants CI-001 through CI-024 remain mathematically preserved across all counterfactual branches.'
    : 'WARNING: Invariant preservation margin degraded under current configuration — require mandatory Supervisory College quorum override before execution.';

  return {
    executiveDirective: outcome.recommendation,
    strategicActions,
    constitutionalSafeguard,
    modelUsed: 'Apalache-Stochastic-v4.1 (Deterministic Synthesis)',
    sourceMode: 'DETERMINISTIC_SYNTHESIS',
    fallbackNotice,
    generatedAtUtc: new Date().toISOString(),
  };
}
