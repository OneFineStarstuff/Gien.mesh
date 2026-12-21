import {
  ALL_CONSTITUTIONAL_INVARIANTS,
  InvariantProofResult,
  SANDBOX_SCENARIOS,
  SANDBOX_SCENARIO_MAP,
  SandboxScenarioId,
  runTlaInvariantProofEngine,
} from './tlaInvariantSandbox.ts';

export type TlaGraphNodeKind = 'INIT' | 'TRANSITION' | 'SAFE' | 'VIOLATION' | 'RECOVER';

export interface TlaStateNode {
  id: string;
  label: string;
  sublabel: string;
  kind: TlaGraphNodeKind;
  x: number;
  y: number;
  variables: Record<string, string>;
  detail: string;
}

export interface TlaStateEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  isCounterexamplePath: boolean;
}

export interface TlaVisualizerModel {
  invariantId: string;
  proof: InvariantProofResult;
  activeScenarioId: SandboxScenarioId | null;
  compatibleScenarioIds: SandboxScenarioId[];
  nodes: TlaStateNode[];
  edges: TlaStateEdge[];
}

export function getScenariosForInvariant(invariantId: string): SandboxScenarioId[] {
  return SANDBOX_SCENARIOS.filter(s => s.violatedInvariants.includes(invariantId)).map(s => s.id);
}

/**
 * Builds an interactive SVG state-transition graph for any Constitutional Invariant (CI-001–CI-024)
 * in either nominal inductive proof mode or scenario-injected counterexample mode.
 */
export function buildTlaVisualizerModel(
  invariantId: string,
  activeScenarioId: SandboxScenarioId | null
): TlaVisualizerModel {
  const safeInv = ALL_CONSTITUTIONAL_INVARIANTS.find(i => i.id === invariantId)
    ? invariantId
    : ALL_CONSTITUTIONAL_INVARIANTS[0].id;

  const activeScenarios = activeScenarioId ? [activeScenarioId] : [];
  const report = runTlaInvariantProofEngine(activeScenarios);
  const proof =
    report.results.find(r => r.id === safeInv) || report.results[0];
  const compatibleScenarioIds = getScenariosForInvariant(safeInv);

  const isFailed = proof.status === 'FAIL' && activeScenarioId !== null;
  const scenario = activeScenarioId ? SANDBOX_SCENARIO_MAP[activeScenarioId] : null;

  const nodes: TlaStateNode[] = [
    {
      id: 'S0',
      label: 'S0: Init',
      sublabel: 'Baseline Verified',
      kind: 'INIT',
      x: 110,
      y: 120,
      variables: {
        invariant: proof.code,
        checker: 'Apalache v0.44.1',
        states_explored: proof.statesExplored.toLocaleString(),
        violation_flag: 'FALSE',
      },
      detail: `Initial reachable state where ${proof.code} holds across baseline configuration.`,
    },
    {
      id: 'S1',
      label: 'S1: Next()',
      sublabel: scenario ? `Apply ${scenario.code}` : 'Nominal Step',
      kind: 'TRANSITION',
      x: 310,
      y: 120,
      variables: scenario
        ? {
            scenario: `${scenario.code} (${scenario.label})`,
            ...scenario.stateVariables,
          }
        : {
            transition: 'RoutineSupervisoryTick',
            regime: 'BASELINE',
            pqc_verified: 'TRUE',
            hitl_quorum: '0.84 (>= 0.75)',
          },
      detail: scenario
        ? scenario.description
        : `Normal supervisory transition preserves all preconditions for ${proof.code}.`,
    },
    {
      id: 'S2_SAFE',
      label: 'S2: Invariant OK',
      sublabel: 'Inductive Step',
      kind: 'SAFE',
      x: 530,
      y: 65,
      variables: {
        invariant: `${proof.code} == TRUE`,
        counterexamples: '0',
        proof_latency_ms: `${proof.proofLatencyMs}ms`,
        witness: 'Inductive fixed point',
      },
      detail: `All reachable transitions satisfy ${proof.tlaSpecification} with zero counterexamples.`,
    },
    {
      id: 'S2_ERR',
      label: 'S2*: Violation',
      sublabel: isFailed ? 'Counterexample Lasso' : 'Unreachable',
      kind: 'VIOLATION',
      x: 530,
      y: 175,
      variables: isFailed && scenario
        ? {
            invariant: `${proof.code} == FALSE`,
            counterexample: `Lasso (${scenario.code})`,
            severity: scenario.severity,
            ...scenario.stateVariables,
          }
        : {
            invariant: `${proof.code} != FALSE`,
            status: 'PRUNED_BY_SOLVER',
            reason: 'No counterexample trace found',
          },
      detail:
        isFailed && proof.counterexampleTrace
          ? proof.counterexampleTrace[2] || `Assertion failed on ${proof.code}.`
          : `Error state is mathematically unreachable under the current invariant configuration.`,
    },
    {
      id: 'S3_REC',
      label: 'S3: Safe Halt',
      sublabel: isFailed ? 'Containment Ready' : 'Standby',
      kind: 'RECOVER',
      x: 720,
      y: 175,
      variables: {
        action: 'ENGAGE_SAFEGUARD',
        quarantine: isFailed ? 'RECOMMENDED' : 'IDLE',
        worm_log: 'ML-DSA-65 Sealed',
      },
      detail: `Deterministic fail-safe containment branch restoring constitutional safety bounds for ${proof.code}.`,
    },
  ];

  const edges: TlaStateEdge[] = [
    {
      id: 'E0',
      from: 'S0',
      to: 'S1',
      label: scenario ? `Inject ${scenario.code}` : 'Tick()',
      isCounterexamplePath: isFailed,
    },
    {
      id: 'E1_SAFE',
      from: 'S1',
      to: 'S2_SAFE',
      label: isFailed ? 'Blocked' : 'Guard Holds',
      isCounterexamplePath: false,
    },
    {
      id: 'E1_ERR',
      from: 'S1',
      to: 'S2_ERR',
      label: isFailed ? 'Assertion Fails' : 'Unsat',
      isCounterexamplePath: isFailed,
    },
    {
      id: 'E2_REC',
      from: 'S2_ERR',
      to: 'S3_REC',
      label: 'Fail-Safe Halt',
      isCounterexamplePath: isFailed,
    },
  ];

  return {
    invariantId: safeInv,
    proof,
    activeScenarioId,
    compatibleScenarioIds,
    nodes,
    edges,
  };
}
