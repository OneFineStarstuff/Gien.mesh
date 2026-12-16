import { deterministicHex } from './cryptoSigner.ts';

export type DigitalTwinScenarioPreset =
  | 'NOMINAL_REPLAY'
  | 'SEVERE_SHOCK'
  | 'BYPASS_MITIGATION'
  | 'COMPOUND_CASCADE';

export interface DigitalTwinSimulationInput {
  panelId: string;
  preset: DigitalTwinScenarioPreset;
  shockIntensity: number; // 0.5 to 2.0
  circuitBreakerEnabled: boolean;
}

export interface DigitalTwinSimulationResult {
  panelId: string;
  panelNumber: 13 | 14 | 15;
  preset: DigitalTwinScenarioPreset;
  presetLabel: string;
  timeLabels: string[];
  sSysTrajectory: number[];
  gSriTrajectory: number[];
  secondaryLabel: 'C-SRI' | 'A-SRI' | 'P-SRI';
  secondaryTrajectory: number[];
  peakS_sys: number;
  peakG_SRI: number;
  peakSecondary: number;
  recoveryStepIndex: number | null;
  recoveryTimeLabel: string;
  containmentStatus: 'CONTAINED' | 'ELEVATED_RECOVERY' | 'BREACH_ESCALATED';
  expectedSummary: string;
  actualSummary: string;
  contractLogs: string[];
  replayHash: string;
}

export const DIGITAL_TWIN_SCENARIO_PRESETS: Array<{
  id: DigitalTwinScenarioPreset;
  label: string;
  description: string;
}> = [
  {
    id: 'NOMINAL_REPLAY',
    label: 'Canonical Stress Replay',
    description: 'Baseline verified counterfactual shock with standard automated firebreaks.',
  },
  {
    id: 'SEVERE_SHOCK',
    label: 'Severe Tail Shock (1.45x)',
    description: 'Amplified multi-cluster shock testing peak circuit-breaker absorption.',
  },
  {
    id: 'BYPASS_MITIGATION',
    label: 'Delayed Circuit Breaker',
    description: 'Simulates 2-step governance throttling delay before enclave lock engages.',
  },
  {
    id: 'COMPOUND_CASCADE',
    label: 'Compound Multi-Vector Failure',
    description: 'Simultaneous liquidity correlation spike, agent drift, and ingress probe.',
  },
];

function clampRisk(val: number): number {
  return Number(Math.max(0.05, Math.min(0.95, val)).toFixed(3));
}

export function simulateDigitalTwinScenario(
  input: DigitalTwinSimulationInput
): DigitalTwinSimulationResult {
  const panelNumber: 13 | 14 | 15 =
    input.panelId === 'panel-14' ? 14 : input.panelId === 'panel-15' ? 15 : 13;

  const secondaryLabel: 'C-SRI' | 'A-SRI' | 'P-SRI' =
    panelNumber === 13 ? 'C-SRI' : panelNumber === 14 ? 'A-SRI' : 'P-SRI';

  const presetMeta =
    DIGITAL_TWIN_SCENARIO_PRESETS.find((p) => p.id === input.preset) ??
    DIGITAL_TWIN_SCENARIO_PRESETS[0];

  const intensity = Math.max(0.5, Math.min(2.0, input.shockIntensity));

  const timeLabels =
    panelNumber === 13
      ? ['T+0m', 'T+1m', 'T+3m', 'T+6m', 'T+10m', 'T+15m', 'T+22m', 'T+30m', 'T+42m']
      : panelNumber === 14
      ? ['T+0s', 'T+0.2s', 'T+0.8s', 'T+2s', 'T+5s', 'T+10s', 'T+14.8s', 'T+22s', 'T+30s']
      : ['T+0ms', 'T+2ms', 'T+5ms', 'T+20ms', 'T+100ms', 'T+250ms', 'T+500ms', 'T+800ms', 'T+1000ms'];

  // Base curve profiles per panel
  const baseSSysByPanel: Record<13 | 14 | 15, number[]> = {
    13: [0.242, 0.348, 0.455, 0.512, 0.468, 0.392, 0.336, 0.289, 0.251],
    14: [0.238, 0.312, 0.415, 0.492, 0.440, 0.375, 0.318, 0.272, 0.244],
    15: [0.235, 0.298, 0.310, 0.295, 0.278, 0.264, 0.252, 0.245, 0.240],
  };

  const presetMultiplier =
    input.preset === 'NOMINAL_REPLAY'
      ? 1.0
      : input.preset === 'SEVERE_SHOCK'
      ? 1.24
      : input.preset === 'BYPASS_MITIGATION'
      ? 1.18
      : 1.34;

  const baseCurve = baseSSysByPanel[panelNumber];
  const sSysTrajectory: number[] = [];
  const gSriTrajectory: number[] = [];
  const secondaryTrajectory: number[] = [];

  for (let i = 0; i < baseCurve.length; i++) {
    const baseline = 0.24;
    const shockOffset = baseCurve[i] - baseline;
    let adjustedOffset = shockOffset * intensity * presetMultiplier;

    if (!input.circuitBreakerEnabled && i >= 2) {
      // Without automated circuit breaker, tail risk remains elevated rather than decaying
      const peakSeen = Math.max(...baseCurve.slice(0, i + 1)) - baseline;
      adjustedOffset = Math.max(adjustedOffset, peakSeen * intensity * presetMultiplier * (0.88 + i * 0.015));
    } else if (input.preset === 'BYPASS_MITIGATION' && i >= 3 && i <= 5) {
      adjustedOffset *= 1.18;
    }

    const sSys = clampRisk(baseline + adjustedOffset);
    const gSri = clampRisk(sSys + (panelNumber === 13 ? 0.036 : panelNumber === 14 ? 0.028 : 0.012));
    const secVal = clampRisk(
      sSys +
        (panelNumber === 13
          ? 0.052 * (i >= 1 && i <= 5 ? 1.15 : 0.7)
          : panelNumber === 14
          ? 0.044 * (i >= 1 && i <= 4 ? 1.2 : 0.6)
          : -0.025)
    );

    sSysTrajectory.push(sSys);
    gSriTrajectory.push(gSri);
    secondaryTrajectory.push(secVal);
  }

  const peakS_sys = Number(Math.max(...sSysTrajectory).toFixed(3));
  const peakG_SRI = Number(Math.max(...gSriTrajectory).toFixed(3));
  const peakSecondary = Number(Math.max(...secondaryTrajectory).toFixed(3));

  // Find recovery step where S_sys returns below 0.350 after peaking >= 0.350 (or stays below 0.350)
  let peakIdx = 0;
  for (let i = 1; i < sSysTrajectory.length; i++) {
    if (sSysTrajectory[i] > sSysTrajectory[peakIdx]) peakIdx = i;
  }

  let recoveryStepIndex: number | null = null;
  if (peakS_sys < 0.35) {
    recoveryStepIndex = 0;
  } else {
    for (let i = peakIdx + 1; i < sSysTrajectory.length; i++) {
      if (sSysTrajectory[i] < 0.35) {
        recoveryStepIndex = i;
        break;
      }
    }
  }

  const recoveryTimeLabel =
    peakS_sys < 0.35
      ? '0.00s (Below 0.350 Ceiling)'
      : recoveryStepIndex !== null
      ? `${timeLabels[recoveryStepIndex]} (Restored < 0.350)`
      : 'Unrecovered — Safeguard Escalation Required';

  const containmentStatus: DigitalTwinSimulationResult['containmentStatus'] =
    recoveryStepIndex === null || peakS_sys >= 0.72
      ? 'BREACH_ESCALATED'
      : peakS_sys >= 0.5
      ? 'ELEVATED_RECOVERY'
      : 'CONTAINED';

  const expectedSummary =
    panelNumber === 13
      ? `Tri-G-SIFI liquidity shock scaled by ${intensity.toFixed(2)}x (${presetMeta.label}); automated margin firebreaks target restoration under 0.350.`
      : panelNumber === 14
      ? `Multi-agent prompt perturbation (${intensity.toFixed(2)}x) triggers Transcript Registry consensus freeze within 15s.`
      : `Post-quantum cryptanalysis ingress surge (${intensity.toFixed(2)}x) filtered by ML-DSA-65 / FIPS 204 firewall.`;

  const actualSummary =
    containmentStatus === 'BREACH_ESCALATED'
      ? `Circuit breaker bypassed or saturated at peak S_sys=${peakS_sys.toFixed(3)}; Safeguard Mode governance escalation triggered.`
      : `Peak S_sys=${peakS_sys.toFixed(3)} (${secondaryLabel}=${peakSecondary.toFixed(3)}); containment verified at ${recoveryTimeLabel}.`;

  const contractLogs = [
    `[${timeLabels[0]}] SCENARIO_INIT: Panel ${panelNumber} (${presetMeta.label}) @ ${intensity.toFixed(2)}x | CircuitBreaker=${input.circuitBreakerEnabled ? 'ARMED' : 'BYPASSED'}`,
    `[${timeLabels[peakIdx]}] PEAK_STRESS: S_sys=${peakS_sys.toFixed(3)} | G-SRI=${peakG_SRI.toFixed(3)} | ${secondaryLabel}=${peakSecondary.toFixed(3)}`,
    input.circuitBreakerEnabled
      ? `[${timeLabels[Math.min(peakIdx + 1, timeLabels.length - 1)]}] FIREBREAK_ACTIVE: Intervention Proof Verifier executed deterministic throttle`
      : `[${timeLabels[Math.min(peakIdx + 1, timeLabels.length - 1)]}] FIREBREAK_BYPASSED: Manual Supervisory College quorum override alerted`,
    recoveryStepIndex !== null
      ? `[${timeLabels[recoveryStepIndex]}] RECOVERY_CONFIRMED: Trajectory stabilized below 0.350 statutory threshold`
      : `[${timeLabels[timeLabels.length - 1]}] ESCALATION_OPEN: Peak remains above 0.350 — CI-004 Safeguard freeze active`,
  ];

  const replayHash =
    '0x' +
    deterministicHex(
      `${panelNumber}|${input.preset}|${intensity.toFixed(2)}|${String(input.circuitBreakerEnabled)}|${peakS_sys}`,
      24
    );

  return {
    panelId: `panel-${panelNumber}`,
    panelNumber,
    preset: input.preset,
    presetLabel: presetMeta.label,
    timeLabels,
    sSysTrajectory,
    gSriTrajectory,
    secondaryLabel,
    secondaryTrajectory,
    peakS_sys,
    peakG_SRI,
    peakSecondary,
    recoveryStepIndex,
    recoveryTimeLabel,
    containmentStatus,
    expectedSummary,
    actualSummary,
    contractLogs,
    replayHash,
  };
}
