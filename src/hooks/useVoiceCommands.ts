import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { useRealTimeNotification } from '../components/common/RealTimeNotificationService.tsx';
import {
  VoiceCommander,
  VoiceCommandExecutionResult,
} from '../utils/voiceCommander.ts';
import {
  WaveformMode,
  mapVoiceCommandToToastPayload,
} from '../utils/voiceWaveform.ts';

export interface VoiceCommandState {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  lastCommand: string | null;
  feedback: string | null;
  error: string | null;
  waveformMode: WaveformMode;
}

export const useVoiceCommands = (onTriggerEmergencyStop?: () => void) => {
  const {
    setRole,
    toggleComputeMode,
    setCommandPaletteOpen,
    startVoiceBriefing,
    stopVoiceBriefing,
    setVoiceRefModalOpen,
    engageSafeguardMode,
    disarmSafeguardMode,
    triggerSystemShock,
    exportOscalBundle,
    discoverGameSecret,
    recordVoiceCommandHistory,
  } = useGovernance();
  const { pushNotification } = useRealTimeNotification();
  const navigate = useNavigate();

  const [state, setState] = useState<VoiceCommandState>({
    isListening: false,
    isSupported: VoiceCommander.isSpeechApiSupported(),
    transcript: '',
    lastCommand: null,
    feedback: null,
    error: null,
    waveformMode: 'IDLE',
  });

  const pushNotificationRef = useRef(pushNotification);
  pushNotificationRef.current = pushNotification;
  const recordVoiceHistoryRef = useRef(recordVoiceCommandHistory);
  recordVoiceHistoryRef.current = recordVoiceCommandHistory;
  const burstTimerRef = useRef<number | null>(null);
  const lastDispatchStartedAtRef = useRef<number | null>(null);
  const isListeningRef = useRef<boolean>(false);

  const scheduleWaveformReturn = useCallback((delayMs: number) => {
    if (burstTimerRef.current !== null) {
      window.clearTimeout(burstTimerRef.current);
    }
    burstTimerRef.current = window.setTimeout(() => {
      burstTimerRef.current = null;
      setState(prev => ({
        ...prev,
        waveformMode: prev.isListening ? 'LISTENING' : 'IDLE',
      }));
    }, delayMs);
  }, []);

  const buildCallbacks = useCallback(
    () => ({
      engageSafeguardMode,
      disarmSafeguardMode,
      runSimulation: triggerSystemShock,
      exportOscal: exportOscalBundle,
      navigate,
      setRole,
      setCommandPaletteOpen,
      toggleComputeMode,
      startVoiceBriefing,
      stopVoiceBriefing,
      setVoiceRefModalOpen,
      onTriggerEmergencyStopModal: onTriggerEmergencyStop,
      onUnlockSecret: (secretId: string) => {
        discoverGameSecret(secretId);
      },
    }),
    [
      engageSafeguardMode,
      disarmSafeguardMode,
      triggerSystemShock,
      exportOscalBundle,
      navigate,
      setRole,
      setCommandPaletteOpen,
      toggleComputeMode,
      startVoiceBriefing,
      stopVoiceBriefing,
      setVoiceRefModalOpen,
      onTriggerEmergencyStop,
      discoverGameSecret,
    ]
  );

  const commanderRef = useRef<VoiceCommander | null>(null);

  if (!commanderRef.current) {
    commanderRef.current = new VoiceCommander(buildCallbacks(), {
      onListeningChange: (listening) => {
        isListeningRef.current = listening;
        setState(prev => ({
          ...prev,
          isListening: listening,
          error: listening ? null : prev.error,
          waveformMode: listening
            ? prev.waveformMode === 'COMMAND_BURST' || prev.waveformMode === 'CONFIRMED'
              ? prev.waveformMode
              : 'LISTENING'
            : prev.waveformMode === 'CONFIRMED' || prev.waveformMode === 'COMMAND_BURST'
            ? prev.waveformMode
            : 'IDLE',
          feedback: listening ? 'Listening for voice commands...' : prev.feedback || 'Voice listener paused.',
        }));
      },
      onTranscript: (transcriptText, isFinal) => {
        setState(prev => ({
          ...prev,
          transcript: transcriptText,
          waveformMode: isFinal ? 'COMMAND_BURST' : 'LISTENING',
        }));
      },
      onResult: (result) => {
        const started = lastDispatchStartedAtRef.current;
        const durationMs = started !== null ? Math.max(4, Math.round(performance.now() - started)) : 12;
        lastDispatchStartedAtRef.current = null;
        recordVoiceHistoryRef.current(result, durationMs);

        // Trigger immediate confirmation toast via RealTimeNotificationService
        pushNotificationRef.current(mapVoiceCommandToToastPayload(result));

        setState(prev => ({
          ...prev,
          transcript: result.transcript,
          lastCommand: result.handled ? result.transcript : prev.lastCommand,
          feedback: result.feedback,
          waveformMode: result.handled ? 'CONFIRMED' : 'ERROR',
        }));

        scheduleWaveformReturn(2200);
      },
      onError: (errMsg) => {
        isListeningRef.current = false;
        setState(prev => ({
          ...prev,
          isListening: false,
          error: errMsg,
          waveformMode: 'ERROR',
        }));
        scheduleWaveformReturn(2000);
      },
    });
  }

  useEffect(() => {
    commanderRef.current?.updateCallbacks(buildCallbacks());
  }, [buildCallbacks]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current !== null) {
        window.clearTimeout(burstTimerRef.current);
      }
      commanderRef.current?.stop();
    };
  }, []);

  const executeCommand = useCallback(
    (rawTranscript: string): VoiceCommandExecutionResult => {
      if (!commanderRef.current) {
        return {
          handled: false,
          transcript: rawTranscript,
          action: null,
          feedback: 'VoiceCommander unavailable.',
        };
      }
      setState(prev => ({ ...prev, waveformMode: 'COMMAND_BURST' }));
      lastDispatchStartedAtRef.current = typeof performance !== 'undefined' ? performance.now() : null;
      return commanderRef.current.executeTranscript(rawTranscript);
    },
    []
  );

  const startListening = useCallback(() => {
    commanderRef.current?.start();
  }, []);

  const stopListening = useCallback(() => {
    commanderRef.current?.stop();
    setState(prev => ({
      ...prev,
      isListening: false,
      waveformMode: 'IDLE',
      feedback: 'Voice listener paused.',
    }));
  }, []);

  const toggleListening = useCallback(() => {
    if (state.isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [state.isListening, startListening, stopListening]);

  return {
    ...state,
    startListening,
    stopListening,
    toggleListening,
    executeCommand,
  };
};
