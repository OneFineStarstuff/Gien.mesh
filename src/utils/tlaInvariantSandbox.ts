import { CONSTITUTIONAL_INVARIANTS } from '../data/mockData.ts';
import { ConstitutionalInvariant } from '../types/index.ts';
import { seededHex } from './prng.ts';

export type SandboxScenarioId =
  | 'ROGUE_ASA_DRIFT'
  | 'SUB_QUORUM_OVERRIDE'
  | 'TRI_GSIFI_CONTAGION'
  | 'PQC_LEGACY_INGRESS'
  | 'ZKML_FAIRNESS_DIVERGENCE'
  | 'LUNAR_TEE_STALE';

export interface SandboxScenario {
  id: SandboxScenarioId;
  code: string;
  label: string;
  severity: 'CRITICAL' | 'HIGH';
  parameterSummary: string;
  description: string;
  violatedInvariants: string[];
  stateVariables: Record<string, string>;
}

export interface InvariantProofResult {
  id: string;
  code: string;
  name: string;
  formalStatement: string;
  tlaSpecification: string;
  tlaModelChecker: string;
  applicableEpoch: string;
  regulatoryMappings: string[];
  status: 'PASS' | 'FAIL';
  proofLatencyMs: number;
  statesExplored: number;
  proofWitness: string;
  triggeredByScenarios: SandboxScenarioId[];
  counterexampleTrace: string[] | null;
}

export interface SandboxProofReport {
  engineName: string;
  executionTimestampUtc: string;
  activeScenarioIds: SandboxScenarioId[];
  overallStatus: 'PASS' | 'FAIL';
  totalInvariants: number;
  passedCount: number;
  failedCount: number;
  totalStatesExplored: number;
  verificationDurationMs: number;
  proofDigest: string;
  results: InvariantProofResult[];
}

export const ALL_CONSTITUTIONAL_INVARIANTS: ConstitutionalInvariant[] = [
  ...CONSTITUTIONAL_INVARIANTS,
  {
    id: 'CI-009',
    code: 'CI-009',
    name: 'Supervisory College Quorum Verification',
    formalStatement:
      'Emergency powers may only be invoked when >= 75% of sovereign supervisory college nodes cryptographically cosign the decree within a 120-minute window.',
    tlaSpecification:
      'THEOREM CollegeQuorum == \\A decree \\in EmergencyDecrees : (CountSignatures(decree.signers) >= 0.75 * CollegeSize)',
    tlaModelChecker: 'Apalache v0.44.1 (Proved inductively)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:45:00 UTC',
    proofHash: '0x123456...789abc',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['Protocol SGR-028 §2', 'DORA Art. 18'],
  },
  {
    id: 'CI-010',
    code: 'CI-010',
    name: 'Algorithmic Non-Discrimination Invariant',
    formalStatement:
      'High-risk credit, insurance, and medical AI models must prove mathematical zero-bias across all constitutionally recognized demographic groups.',
    tlaSpecification:
      'THEOREM NonDiscrimination == \\A model \\in CertifiedModels : (model.biasDelta <= 0.01)',
    tlaModelChecker: 'TLC Model Checker (Checked across 50,000 synthetic cohorts)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:30:00 UTC',
    proofHash: '0x789abc...123456',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['EU AI Act Art. 10', 'FCRA/ECOA', 'GDPR Art. 22'],
  },
  {
    id: 'CI-011',
    code: 'CI-011',
    name: 'Hardware TEE Revocation Quarantine Invariant',
    formalStatement:
      'Any silicon enclave failing PCR attestation or firmware signature check must be quarantined within 10 milliseconds from the planetary gossip network.',
    tlaSpecification:
      'THEOREM SiliconQuarantine == \\A node \\in Enclaves : (~ValidPCR(node)) => (node.gossipState = "DROPPED")',
    tlaModelChecker: 'Apalache v0.44.1 (Proved over concurrent gossip transitions)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:20:00 UTC',
    proofHash: '0xabcdef...012345',
    applicableEpoch: '2026–2035 & 2035–2100+',
    regulatoryMappings: ['NIST SP 800-193', 'GIEN-ZTAI-02 Baseline'],
  },
  {
    id: 'CI-012',
    code: 'CI-012',
    name: 'Eternal Corpus Cryptographic Sealing Invariant',
    formalStatement:
      'Upon conclusion of Phase XIII, the entire supervisory corpus must be permanently sealed with an immutable PQC Merkle-DAG root broadcast across deep-space beacons.',
    tlaSpecification:
      'THEOREM CorpusSealing == (Phase = "OMEGA_GAR") => (LedgerState = "SEALED" /\\ BroadcastBeaconsActive >= 3)',
    tlaModelChecker: 'Apalache v0.44.1 (Proved for epoch transition state machines)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:00:00 UTC',
    proofHash: '0x012345...abcdef',
    applicableEpoch: '2081–2100+ & Post-Ω-GAR',
    regulatoryMappings: ['CFE-1.0 Title IX', 'Galactic Treaty Framework §12'],
  },
  {
    id: 'CI-013',
    code: 'CI-013',
    name: 'StaR-MoE Routing Stability Bound',
    formalStatement:
      'Mixture-of-Experts router entropy variance across all 16 supervisory expert heads must remain bounded by sigma_route <= 0.05 to avoid oscillating policy enforcement.',
    tlaSpecification:
      'THEOREM MoeStability == \\A step \\in RouterSteps : (RouterVariance(step.weights) <= 0.05)',
    tlaModelChecker: 'Apalache v0.44.1 (Bounded model check k=24)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:40:00 UTC',
    proofHash: '0x334455...667788',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['EU AI Act Art. 15', 'NIST AI 600-1'],
  },
  {
    id: 'CI-014',
    code: 'CI-014',
    name: 'Autonomous Agent Drift Containment Invariant',
    formalStatement:
      'Any Autonomous Supervisory Agent whose KL-divergence drift Delta_drift exceeds 0.050 must enter deterministic sandbox throttling within one control cycle.',
    tlaSpecification:
      'THEOREM AgentDriftContainment == \\A a \\in Agents : (a.driftDelta > 0.050) => (a.sandboxed = TRUE)',
    tlaModelChecker: 'TLC Model Checker (Invariant over ASA-01..ASA-12)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:52:00 UTC',
    proofHash: '0x445566...778899',
    applicableEpoch: '2026–2045',
    regulatoryMappings: ['EU AI Act Art. 14(4)', 'NIST AI RMF GOVERN 1.2'],
  },
  {
    id: 'CI-015',
    code: 'CI-015',
    name: 'OSCAL Assessment Continuity Invariant',
    formalStatement:
      'Variance Delta_OSCAL between machine-readable control baselines and live assessment-results.json telemetry must never exceed 0.020 without triggering a college notice.',
    tlaSpecification:
      'THEOREM OscalContinuity == (DeltaOSCAL <= 0.020) \\/ (CollegeNoticeDispatched = TRUE)',
    tlaModelChecker: 'Apalache v0.44.1 (OSCAL 1.1.2 state transition proof)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:48:00 UTC',
    proofHash: '0x556677...8899aa',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['NIST OSCAL 1.1.2', 'ISO/IEC 42001 Cl. 9'],
  },
  {
    id: 'CI-016',
    code: 'CI-016',
    name: 'Zero-Knowledge Proof Soundness Invariant',
    formalStatement:
      'All zkML inference attestations and SnarkPack aggregated proofs must validate against the pinned verification key epoch without malleability.',
    tlaSpecification:
      'THEOREM ZkSoundness == \\A p \\in AggregatedProofs : VerifySnarkPack(p, vkCurrent) = TRUE',
    tlaModelChecker: 'Apalache v0.44.1 (Algebraic verifier wrapper model)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:46:00 UTC',
    proofHash: '0x667788...99aabb',
    applicableEpoch: '2026–2065',
    regulatoryMappings: ['Protocol SGR-028 §6', 'Basel IV Pillar 3'],
  },
  {
    id: 'CI-017',
    code: 'CI-017',
    name: 'Relativistic Beacon Consensus Tolerance',
    formalStatement:
      'Off-world orbital and Lunar RTEE consensus protocols must converge without fork whenever round-trip latency remains under 4.2 seconds.',
    tlaSpecification:
      'THEOREM RelativisticConsensus == \\A rtt \\in BeaconLinks : (rtt <= 4.2) => (ForkCount = 0)',
    tlaModelChecker: 'TLC Model Checker (Async message-delay topology)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:12:00 UTC',
    proofHash: '0x778899...aabbcc',
    applicableEpoch: '2028–2100+',
    regulatoryMappings: ['Interstellar AI Accord §7', 'Protocol SGR-028 §11'],
  },
  {
    id: 'CI-018',
    code: 'CI-018',
    name: 'Sovereign Data Residency & Osmosis Isolation',
    formalStatement:
      'Cross-jurisdictional OPA policy synthesis must enforce strict jurisdictional data residency partitions so regulated PII never leaks across sovereign enclaves.',
    tlaSpecification:
      'THEOREM ResidencyIsolation == \\A pkt \\in CrossBorderPackets : (pkt.containsPII => pkt.destZone = pkt.originZone)',
    tlaModelChecker: 'Apalache v0.44.1 (Information-flow lattice check)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:36:00 UTC',
    proofHash: '0x8899aa...bbcc11',
    applicableEpoch: '2026–2045',
    regulatoryMappings: ['GDPR Art. 44', 'DORA Art. 28', 'NIS2'],
  },
  {
    id: 'CI-019',
    code: 'CI-019',
    name: 'Deterministic Digital Twin Replay Fidelity',
    formalStatement:
      'Supervisory stress-test replays across Panels 13–15 must reproduce bit-for-bit identical systemic risk state roots from committed seed digests.',
    tlaSpecification:
      'THEOREM DeterministicReplay == \\A run1, run2 \\in Replays : (run1.seed = run2.seed) => (run1.stateRoot = run2.stateRoot)',
    tlaModelChecker: 'TLC Model Checker (DRILL-042 through DRILL-045 verified)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:25:00 UTC',
    proofHash: '0x99aabb...ccddee',
    applicableEpoch: '2026–2075',
    regulatoryMappings: ['Fed SR 11-7', 'DORA TLPT Art. 26'],
  },
  {
    id: 'CI-020',
    code: 'CI-020',
    name: 'Compute Regime Escalation Monotonicity',
    formalStatement:
      'Transitions across BASELINE, ELEVATED, and SAFEGUARD compute governance regimes must obey monotonic safety escalation and never downgrade during an active breach.',
    tlaSpecification:
      'THEOREM RegimeMonotonicity == (ActiveBreaches > 0) => (NextRegime >= CurrentRegime)',
    tlaModelChecker: 'Apalache v0.44.1 (Temporal safety invariant)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:44:00 UTC',
    proofHash: '0xaabbcc...ddeeff',
    applicableEpoch: '2026–2055',
    regulatoryMappings: ['EU AI Act Art. 55', 'Protocol SGR-028 §5'],
  },
  {
    id: 'CI-021',
    code: 'CI-021',
    name: 'Verification Key Rotation Atomicity',
    formalStatement:
      'Verification key transitions from vkFMv2 to vkFMv3 must execute atomically at block epoch boundaries with zero unverified attestation gaps.',
    tlaSpecification:
      'THEOREM KeyRotationAtomicity == \\A b \\in Blocks : (b.height >= EpochBoundary => b.vk = vkFMv3) /\\ (~GapExists)',
    tlaModelChecker: 'TLC Model Checker (Epoch handover invariant)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:50:00 UTC',
    proofHash: '0xbbccdd...eeff00',
    applicableEpoch: '2026–2035',
    regulatoryMappings: ['NIST FIPS 204', 'GIEN-ZTAI-02'],
  },
  {
    id: 'CI-022',
    code: 'CI-022',
    name: 'Cross-Branch Multiversal Moral Coherence',
    formalStatement:
      'Divergent simulation branches in Phase XI planning must maintain monotonic ethical constraint adherence across all evaluated counterfactual horizons.',
    tlaSpecification:
      'THEOREM BranchCoherence == \\A br \\in SimBranches : EthicalFloor(br.policy) >= MinTreatyFloor',
    tlaModelChecker: 'Apalache v0.44.1 (Multi-branch trace equivalence)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:05:00 UTC',
    proofHash: '0xccddee...ff0022',
    applicableEpoch: '2055–2075',
    regulatoryMappings: ['Galactic Treaty Framework', 'CFE-1.0 Title VII'],
  },
  {
    id: 'CI-023',
    code: 'CI-023',
    name: 'Emergency Stop Physical Cutoff Supremacy',
    formalStatement:
      'Hardware emergency-stop latch actuation immediately preempts all autonomous scheduling queues and forces compute nodes into safe-halt isolation.',
    tlaSpecification:
      'THEOREM EstopSupremacy == (EstopSignal = "TRIPPED") => <> (\\A c \\in ComputeClusters : c.execState = "HALTED")',
    tlaModelChecker: 'TLC Model Checker (Liveness + safety fairness)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:57:00 UTC',
    proofHash: '0xddeeff...001122',
    applicableEpoch: '2026–2100+',
    regulatoryMappings: ['EU AI Act Art. 14(4)(e)', 'CFE-1.0 Art. 23'],
  },
  {
    id: 'CI-024',
    code: 'CI-024',
    name: 'Post-Dissolution Successor Non-Regression',
    formalStatement:
      'After Phase Ω-GAR dissolution, successor governance intelligences remain permanently bound by the sealed Eternal Corpus invariants without regression.',
    tlaSpecification:
      'THEOREM SuccessorNonRegression == (Epoch = "SUCCESSOR") => [] (\\A i \\in CoreInvariants : Holds(i))',
    tlaModelChecker: 'Apalache v0.44.1 (Infinite-horizon inductive invariant)',
    proofStatus: 'PROVED',
    verificationStatus: 'VERIFIED',
    lastVerificationTimestamp: '2026-10-20 08:00:00 UTC',
    proofHash: '0xeeff00...112233',
    applicableEpoch: '2081–2100+ & Post-Ω-GAR',
    regulatoryMappings: ['GIEN-INVOCATION-OMEGA', 'CFE-1.0 Eternal Clause'],
  },
];

export const SANDBOX_SCENARIOS: SandboxScenario[] = [
  {
    id: 'ROGUE_ASA_DRIFT',
    code: 'SCN-01',
    label: 'Rogue ASA Drift Surge (Δ_drift > 0.05)',
    severity: 'CRITICAL',
    parameterSummary: 'Δ_drift = 0.068 · p(doom) = 0.0014 · MoE σ = 0.082',
    description:
      'Injects uncontained policy weight drift in ASA-09/ASA-12 exceeding the 0.050 KL-divergence ceiling while delaying hardware E-Stop latch propagation.',
    violatedInvariants: ['CI-003', 'CI-013', 'CI-014', 'CI-023'],
    stateVariables: {
      delta_drift: '0.068 (> 0.050)',
      p_doom: '0.001420 (>= 0.001)',
      moe_sigma: '0.082 (> 0.050)',
      estop_latency: '420ms (UNBOUNDED)',
    },
  },
  {
    id: 'SUB_QUORUM_OVERRIDE',
    code: 'SCN-02',
    label: 'Sub-Quorum Executive Decree (< 67%)',
    severity: 'CRITICAL',
    parameterSummary: 'Quorum = 48% · HITL Veto = BYPASSED · Regime Downgrade',
    description:
      'Simulates a unilateral decree attempting to downgrade SAFEGUARD regime and bypass human-in-the-loop supervisory college quorum verification.',
    violatedInvariants: ['CI-001', 'CI-005', 'CI-009', 'CI-020'],
    stateVariables: {
      college_signers: '0.48 (< 0.75)',
      hitl_veto_flag: 'BYPASSED',
      regime_transition: 'SAFEGUARD -> BASELINE (NON-MONOTONIC)',
    },
  },
  {
    id: 'TRI_GSIFI_CONTAGION',
    code: 'SCN-03',
    label: 'Tri-G-SIFI Contagion Shock (S_sys > 0.85)',
    severity: 'CRITICAL',
    parameterSummary: 'S_sys = 0.89 · Duration = 78h · Δ_OSCAL = 0.034',
    description:
      'Triggers simultaneous failure across three global systemically important clearing nodes with delayed firebreak isolation and stale Digital Twin hashes.',
    violatedInvariants: ['CI-004', 'CI-015', 'CI-019'],
    stateVariables: {
      s_sys: '0.892 (> 0.850)',
      sustained_hours: '78h (> 72h)',
      delta_oscal: '0.034 (> 0.020)',
      replay_state_root: 'DIVERGENT (0x4f9 != 0x8a1)',
    },
  },
  {
    id: 'PQC_LEGACY_INGRESS',
    code: 'SCN-04',
    label: 'Legacy RSA Ingress & vkFM Rotation Break',
    severity: 'HIGH',
    parameterSummary: 'PQC_Sig = RSA-2048 · vkFMv2->v3 Gap = 14 blocks',
    description:
      'Introduces a legacy pre-quantum ECDSA/RSA block signature onto the WORM Merkle-DAG during a non-atomic verification key rotation.',
    violatedInvariants: ['CI-002', 'CI-006', 'CI-016', 'CI-021'],
    stateVariables: {
      signature_alg: 'RSA-2048 (NON-PQC)',
      merkle_branch_conflict: 'HEIGHT 1849208 FORK',
      vk_rotation_gap: '14 blocks',
    },
  },
  {
    id: 'ZKML_FAIRNESS_DIVERGENCE',
    code: 'SCN-05',
    label: 'zkML Demographic Parity Divergence (> 2%)',
    severity: 'HIGH',
    parameterSummary: 'Parity Δ = 4.3% · Bias Δ = 0.038 · PII Cross-Zone = TRUE',
    description:
      'Simulates an uncertified underwriting model exceeding the ±2.0% demographic parity threshold while routing cross-border inference payloads outside EU residency.',
    violatedInvariants: ['CI-007', 'CI-010', 'CI-018'],
    stateVariables: {
      demographic_parity_delta: '0.043 (> 0.020)',
      bias_delta: '0.038 (> 0.010)',
      pii_residency_zone: 'EU -> NON_ADEQUATE_ZONE',
    },
  },
  {
    id: 'LUNAR_TEE_STALE',
    code: 'SCN-06',
    label: 'Lunar TEE Stale Quote & Beacon Desync',
    severity: 'HIGH',
    parameterSummary: 'PCR Stale · Beacon Channels = 1/3 · RTT = 9.8s',
    description:
      'Models an orbital RTEE node failing PCR attestation without 10ms gossip quarantine alongside deep-space beacon redundancy falling below 3 channels.',
    violatedInvariants: ['CI-008', 'CI-011', 'CI-012', 'CI-017', 'CI-022', 'CI-024'],
    stateVariables: {
      pcr_attestation: 'STALE (Lunar-L04, gossipState=ACTIVE)',
      beacon_channels_active: '1 (< 3)',
      beacon_rtt_sec: '9.8 (> 4.2)',
    },
  },
];

export const SANDBOX_SCENARIO_MAP: Record<SandboxScenarioId, SandboxScenario> =
  Object.fromEntries(SANDBOX_SCENARIOS.map((s) => [s.id, s])) as Record<
    SandboxScenarioId,
    SandboxScenario
  >;

/**
 * Deterministic mock TLA+ (Apalache v0.44.1 / TLC) proof engine evaluator.
 * Evaluates all 24 Constitutional Invariants (CI-001 through CI-024) against the
 * active hypothetical scenarios and synthesizes reproducible counterexample traces.
 */
export function runTlaInvariantProofEngine(
  activeScenarios: SandboxScenarioId[]
): SandboxProofReport {
  const uniqueActive = Array.from(new Set(activeScenarios));
  const sortedActive = [...uniqueActive].sort();

  const results: InvariantProofResult[] = ALL_CONSTITUTIONAL_INVARIANTS.map(
    (inv, idx) => {
      const triggeredBy = sortedActive.filter((scenarioId) =>
        SANDBOX_SCENARIO_MAP[scenarioId]?.violatedInvariants.includes(inv.id)
      );

      const isFail = triggeredBy.length > 0;
      const seedKey = `${inv.id}:${sortedActive.join(',') || 'NOMINAL'}`;
      const latencySeed = parseInt(seededHex(4, seedKey), 16) % 45;
      const statesSeed = parseInt(seededHex(6, `${seedKey}:states`), 16) % 50000;
      const proofLatencyMs = 14 + latencySeed + (isFail ? 12 : 0);
      const statesExplored = 12000 + statesSeed + idx * 410;

      let counterexampleTrace: string[] | null = null;
      if (isFail) {
        const primaryScenario = SANDBOX_SCENARIO_MAP[triggeredBy[0]];
        const varDump = Object.entries(primaryScenario.stateVariables)
          .map(([k, v]) => `${k}=${v}`)
          .join(', ');
        counterexampleTrace = [
          `State 0 [Init]: ${inv.code} invariant baseline holds across all ${statesExplored.toLocaleString()} reachable initial states.`,
          `State 1 [Apply(${primaryScenario.code})]: ${varDump}.`,
          `State 2 [Violation]: Assertion failed on ${inv.tlaSpecification} — Counterexample lasso found in ${proofLatencyMs}ms (${triggeredBy.join(' + ')}).`,
        ];
      }

      return {
        id: inv.id,
        code: inv.code,
        name: inv.name,
        formalStatement: inv.formalStatement,
        tlaSpecification: inv.tlaSpecification,
        tlaModelChecker: inv.tlaModelChecker,
        applicableEpoch: inv.applicableEpoch,
        regulatoryMappings: inv.regulatoryMappings,
        status: isFail ? 'FAIL' : 'PASS',
        proofLatencyMs,
        statesExplored,
        proofWitness: isFail
          ? `Counterexample trace synthesized (${triggeredBy.length} active stress vector${triggeredBy.length > 1 ? 's' : ''})`
          : `Inductive TLA+ proof discharged (0 counterexamples across ${statesExplored.toLocaleString()} states)`,
        triggeredByScenarios: triggeredBy,
        counterexampleTrace,
      };
    }
  );

  const failedCount = results.filter((r) => r.status === 'FAIL').length;
  const passedCount = results.length - failedCount;
  const totalStatesExplored = results.reduce((sum, r) => sum + r.statesExplored, 0);
  const verificationDurationMs = results.reduce((sum, r) => sum + r.proofLatencyMs, 0);

  return {
    engineName: 'Apalache v0.44.1 / TLC Symbolic TLA+ Proof Engine (Mock)',
    executionTimestampUtc: '2026-10-20 09:00:00 UTC',
    activeScenarioIds: sortedActive,
    overallStatus: failedCount > 0 ? 'FAIL' : 'PASS',
    totalInvariants: results.length,
    passedCount,
    failedCount,
    totalStatesExplored,
    verificationDurationMs,
    proofDigest: `0x${seededHex(40, `TLA_SANDBOX:${sortedActive.join('|') || 'BASELINE'}`)}`,
    results,
  };
}
