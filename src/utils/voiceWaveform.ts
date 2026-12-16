import { VoiceCommandExecutionResult } from './voiceCommander.ts';
import type { PushNotificationInput } from '../components/common/RealTimeNotificationService.tsx';

export type WaveformMode = 'IDLE' | 'LISTENING' | 'COMMAND_BURST' | 'CONFIRMED' | 'ERROR';

/**
 * Generates deterministic multi-harmonic waveform bar amplitudes in [0.08, 1.0].
 * Pure function with zero Math.random() usage so acoustic feedback is smooth,
 * reproducible, and unit-testable.
 */
export function computeWaveformBars(
  mode: WaveformMode,
  tick: number,
  barCount = 20,
  micLevel = 0
): number[] {
  const safeCount = Math.max(3, Math.min(48, barCount));
  const clampedMic = Math.max(0, Math.min(1, micLevel));
  const bars: number[] = [];

  for (let i = 0; i < safeCount; i++) {
    const pos = i / Math.max(1, safeCount - 1);
    // Symmetric bell envelope peaking in the center of the equalizer
    const centerBell = Math.sin(pos * Math.PI);

    if (mode === 'IDLE') {
      const subtle = 0.1 + 0.08 * centerBell + 0.04 * Math.sin(tick * 0.15 + i * 0.6);
      bars.push(Number(Math.max(0.08, Math.min(0.28, subtle)).toFixed(3)));
      continue;
    }

    if (mode === 'ERROR') {
      const jagged = 0.22 + 0.26 * Math.abs(Math.sin(tick * 0.45 + i * 1.35)) * (0.4 + 0.6 * centerBell);
      bars.push(Number(Math.max(0.12, Math.min(0.65, jagged)).toFixed(3)));
      continue;
    }

    const speed = mode === 'COMMAND_BURST' || mode === 'CONFIRMED' ? 0.55 : 0.32;
    const harmonicA = Math.abs(Math.sin(tick * speed + i * 0.65));
    const harmonicB = Math.abs(Math.cos(tick * (speed * 0.72) - i * 0.42));
    const baseAmplitude =
      mode === 'COMMAND_BURST'
        ? 0.45 + 0.55 * centerBell
        : mode === 'CONFIRMED'
        ? 0.38 + 0.52 * centerBell
        : 0.25 + 0.55 * centerBell + clampedMic * 0.25;

    const value = baseAmplitude * (0.45 + 0.35 * harmonicA + 0.2 * harmonicB);
    bars.push(Number(Math.max(0.12, Math.min(1, value)).toFixed(3)));
  }

  return bars;
}

/**
 * Maps any VoiceCommander execution outcome into a structured RealTimeNotification toast payload.
 */
export function mapVoiceCommandToToastPayload(
  result: VoiceCommandExecutionResult
): PushNotificationInput {
  if (!result.handled || !result.action) {
    return {
      title: 'Voice Command Unrecognized',
      message: result.feedback,
      severity: 'WARNING',
      source: 'GOVERNANCE_MESH',
      metricKey: 'VOICE-CMD',
      citation: 'VoiceCommander Web Speech Interface',
    };
  }

  const normalizedTranscript = result.transcript.trim();

  if (result.action.kind === 'TRIGGER_SAFEGUARD') {
    return {
      title: `Voice Command Confirmed: ${normalizedTranscript}`,
      message: result.feedback,
      severity: 'CRITICAL',
      source: 'AGENT_CONTAINMENT',
      metricKey: 'VOICE-CMD',
      breachValue: 'SAFEGUARD',
      threshold: 'LOCKED',
      citation: 'EU AI Act Art. 14(4) & Protocol SGR-028 §4.2',
    };
  }

  if (result.action.kind === 'DISARM_SAFEGUARD') {
    return {
      title: `Voice Command Confirmed: ${normalizedTranscript}`,
      message: result.feedback,
      severity: 'SUCCESS',
      source: 'AGENT_CONTAINMENT',
      metricKey: 'VOICE-CMD',
      citation: 'Protocol SGR-028 Safeguard Release',
    };
  }

  if (result.action.kind === 'EXPORT_OSCAL') {
    return {
      title: `Voice Command Confirmed: ${normalizedTranscript}`,
      message: result.feedback,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      metricKey: 'VOICE-CMD',
      citation: 'OSCAL v1.2.3 & NIST FIPS 204',
    };
  }

  if (result.action.kind === 'RUN_SIMULATION') {
    return {
      title: `Voice Command Confirmed: ${normalizedTranscript}`,
      message: result.feedback,
      severity: 'WARNING',
      source: 'SYSTEMIC_RISK_MONITOR',
      metricKey: 'VOICE-CMD',
      citation: 'GIEN Systemic Shock Engine',
    };
  }

  return {
    title: `Voice Command Confirmed: ${normalizedTranscript}`,
    message: result.feedback,
    severity: 'SUCCESS',
    source: 'GOVERNANCE_MESH',
    metricKey: 'VOICE-CMD',
    citation: 'VoiceCommander Supervisory Dispatch',
  };
}
