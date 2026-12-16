import React, { useEffect, useMemo, useRef, useState } from 'react';
import { computeWaveformBars, WaveformMode } from '../../utils/voiceWaveform.ts';

interface VoiceWaveformVisualizerProps {
  mode: WaveformMode;
  variant?: 'compact' | 'panel';
  isListening?: boolean;
  lastCommand?: string | null;
}

export const VoiceWaveformVisualizer: React.FC<VoiceWaveformVisualizerProps> = ({
  mode,
  variant = 'panel',
  isListening = false,
  lastCommand = null,
}) => {
  const [tick, setTick] = useState<number>(0);
  const [micLevel, setMicLevel] = useState<number>(0);
  const audioCleanupRef = useRef<(() => void) | null>(null);

  const barCount = variant === 'compact' ? 5 : 22;

  // Optional live Web Audio API microphone envelope sampler when listening on real devices
  useEffect(() => {
    if (!isListening || typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setMicLevel(0);
      return;
    }

    let cancelled = false;
    let rafId = 0;

    const attachMic = async () => {
      try {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return;

        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }

        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const sample = () => {
          if (cancelled) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          const avg = data.length > 0 ? sum / (data.length * 255) : 0;
          setMicLevel(Math.min(1, avg * 2.2));
          rafId = window.requestAnimationFrame(sample);
        };
        rafId = window.requestAnimationFrame(sample);

        audioCleanupRef.current = () => {
          window.cancelAnimationFrame(rafId);
          stream.getTracks().forEach(t => t.stop());
          void ctx.close().catch(() => {});
        };
      } catch {
        // Fallback cleanly to deterministic harmonic waveform in headless/no-mic environments
        setMicLevel(0);
      }
    };

    void attachMic();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      audioCleanupRef.current?.();
      audioCleanupRef.current = null;
    };
  }, [isListening]);

  // Smooth interval ticker for reactive bar animation (paused when tab hidden)
  useEffect(() => {
    const intervalMs = mode === 'IDLE' ? 240 : 90;
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setTick(t => (t + 1) % 10000);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [mode]);

  const bars = useMemo(
    () => computeWaveformBars(mode, tick, barCount, micLevel),
    [mode, tick, barCount, micLevel]
  );

  const barColorClass =
    mode === 'COMMAND_BURST'
      ? 'bg-red-400'
      : mode === 'CONFIRMED'
      ? 'bg-emerald-400'
      : mode === 'ERROR'
      ? 'bg-amber-400'
      : mode === 'LISTENING'
      ? 'bg-cyan-400'
      : 'bg-indigo-400/50';

  if (variant === 'compact') {
    return (
      <span
        data-testid="voice-waveform-compact"
        data-waveform-state={mode}
        aria-hidden="true"
        className="inline-flex items-end gap-[2px] h-3.5 px-0.5"
      >
        {bars.map((val, idx) => (
          <span
            key={idx}
            className={`w-[2px] rounded-full transition-all duration-100 ${barColorClass}`}
            style={{ height: `${Math.round(val * 100)}%` }}
          />
        ))}
      </span>
    );
  }

  const statusText =
    mode === 'COMMAND_BURST'
      ? 'DISPATCHING VOICE DIRECTIVE'
      : mode === 'CONFIRMED'
      ? 'COMMAND CONFIRMED'
      : mode === 'ERROR'
      ? 'UNRECOGNIZED PHRASE'
      : mode === 'LISTENING'
      ? 'ACOUSTIC STREAM ACTIVE'
      : 'STANDBY WAVEFORM READY';

  const statusTextColor =
    mode === 'COMMAND_BURST'
      ? 'text-red-300'
      : mode === 'CONFIRMED'
      ? 'text-emerald-300'
      : mode === 'ERROR'
      ? 'text-amber-300'
      : mode === 'LISTENING'
      ? 'text-cyan-300'
      : 'text-gray-400';

  return (
    <div
      data-testid="voice-waveform-visualizer"
      data-waveform-state={mode}
      className={`rounded-lg border p-2.5 space-y-1.5 transition-colors ${
        mode === 'COMMAND_BURST'
          ? 'bg-red-950/35 border-red-500/50'
          : mode === 'CONFIRMED'
          ? 'bg-emerald-950/30 border-emerald-500/50'
          : mode === 'LISTENING'
          ? 'bg-cyan-950/25 border-cyan-500/40'
          : mode === 'ERROR'
          ? 'bg-amber-950/25 border-amber-500/40'
          : 'bg-gray-900/70 border-gray-800'
      }`}
    >
      <div className="flex items-center justify-between text-[9px] font-mono uppercase tracking-wider">
        <span className={`font-bold ${statusTextColor}`}>{statusText}</span>
        {lastCommand && (mode === 'CONFIRMED' || mode === 'COMMAND_BURST') && (
          <span className="text-gray-300 truncate max-w-[130px]" title={lastCommand}>
            &ldquo;{lastCommand}&rdquo;
          </span>
        )}
      </div>

      <div
        className="flex items-center justify-between gap-1 h-9 px-1 bg-black/50 rounded border border-gray-800/80"
        role="img"
        aria-label={`Voice command waveform monitor (${statusText})`}
      >
        {bars.map((val, idx) => (
          <div
            key={idx}
            className={`flex-1 rounded-full transition-all duration-100 ${barColorClass}`}
            style={{
              height: `${Math.max(14, Math.round(val * 92))}%`,
              opacity: mode === 'IDLE' ? 0.55 : 0.95,
            }}
          />
        ))}
      </div>
    </div>
  );
};
