import React, { useState } from 'react';
import {
  Mic,
  HelpCircle,
  Sparkles,
  Terminal,
  Send,
  X,
} from 'lucide-react';

import { useGovernance } from '../../context/GovernanceContext.tsx';
import { VoiceCommandExecutionResult } from '../../utils/voiceCommander.ts';
import { WaveformMode } from '../../utils/voiceWaveform.ts';
import { VoiceWaveformVisualizer } from './VoiceWaveformVisualizer.tsx';

interface VoiceCommandIndicatorProps {
  isListening: boolean;
  isSupported: boolean;
  transcript: string;
  lastCommand?: string | null;
  feedback: string | null;
  error: string | null;
  waveformMode?: WaveformMode;
  toggleListening: () => void;
  executeCommand?: (phrase: string) => VoiceCommandExecutionResult;
}

const QUICK_PHRASES = [
  'Trigger Safeguard Mode',
  'Run Simulation',
  'Export OSCAL',
];

export const VoiceCommandIndicator: React.FC<VoiceCommandIndicatorProps> = ({
  isListening,
  isSupported,
  transcript,
  lastCommand = null,
  feedback,
  error,
  waveformMode = 'IDLE',
  toggleListening,
  executeCommand,
}) => {
  const { setVoiceRefModalOpen } = useGovernance();
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [manualPhrase, setManualPhrase] = useState('');

  const handleRunPhrase = (phrase: string) => {
    const trimmed = phrase.trim();
    if (!trimmed || !executeCommand) return;
    executeCommand(trimmed);
    setManualPhrase('');
  };

  return (
    <>
      {/* Hidden Live Region for Screen Readers */}
      <div aria-live="polite" role="status" className="sr-only">
        {feedback ||
          (isListening
            ? 'Microphone listening for voice commands.'
            : 'Voice recognition inactive.')}
      </div>

      {/* Main Header Voice Trigger Bar */}
      <div className="relative flex items-center gap-1.5 font-mono text-xs">
        <button
          type="button"
          data-testid="voice-control-toggle-btn"
          onClick={toggleListening}
          aria-label={
            isListening
              ? 'Disable voice command recognition'
              : 'Enable hands-free voice command recognition'
          }
          aria-pressed={isListening}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-all ${
            isListening
              ? 'bg-red-500/20 text-red-300 border-red-500/60 shadow-lg shadow-red-500/10'
              : waveformMode === 'CONFIRMED' || waveformMode === 'COMMAND_BURST'
              ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/50'
              : 'bg-gray-900 text-gray-400 hover:text-gray-200 border-gray-800 hover:border-gray-700'
          }`}
          title={
            isSupported
              ? 'Hands-Free Voice Navigation (Web Speech API)'
              : 'Speech Recognition unsupported in browser — use Voice Console'
          }
        >
          {isListening ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
              </span>
              <Mic size={14} className="text-red-400" />
              <VoiceWaveformVisualizer mode={waveformMode} variant="compact" isListening={isListening} />
              <span className="hidden 2xl:inline text-red-300 font-semibold">
                Listening...
              </span>
            </>
          ) : (
            <>
              <Mic size={14} className={waveformMode === 'CONFIRMED' ? 'text-emerald-400' : 'text-gray-400'} />
              {(waveformMode === 'CONFIRMED' || waveformMode === 'COMMAND_BURST') && (
                <VoiceWaveformVisualizer mode={waveformMode} variant="compact" isListening={false} />
              )}
              <span className="hidden 2xl:inline">Voice Control</span>
            </>
          )}
        </button>

        {/* Interactive VoiceCommander Console Toggle (always usable even without hardware mic) */}
        {executeCommand && (
          <button
            type="button"
            data-testid="voice-console-toggle-btn"
            onClick={() => setConsoleOpen(prev => !prev)}
            className={`hidden sm:inline-flex p-1.5 rounded-lg border transition-colors ${
              consoleOpen
                ? 'bg-indigo-600/25 text-indigo-300 border-indigo-500/50'
                : 'bg-gray-900 text-gray-400 hover:text-indigo-300 border-gray-800'
            }`}
            title="Issue VoiceCommander Phrase (Simulated Mic / Quick Commands)"
            aria-label="Open VoiceCommander quick command console"
            aria-expanded={consoleOpen}
          >
            <Terminal size={13} />
          </button>
        )}

        {/* Voice Command Reference Modal Trigger */}
        <button
          type="button"
          data-testid="voice-ref-modal-btn"
          onClick={() => setVoiceRefModalOpen(true)}
          className="hidden sm:inline-flex p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-indigo-400 border border-gray-800 transition-colors"
          title="Voice Command Reference & Controls Guide"
          aria-label="View voice commands reference guide"
        >
          <HelpCircle size={13} />
        </button>

        {/* Live Audio Feedback Balloon or Interactive Quick-Phrase Console */}
        {(consoleOpen || (isListening && (transcript || feedback || error))) && (
          <div
            data-testid="voice-commander-popover"
            className="absolute top-10 right-0 z-40 w-80 p-3 bg-gray-950 border border-indigo-500/50 rounded-xl shadow-2xl font-mono text-[11px] space-y-2.5"
          >
            <div className="flex items-center justify-between text-[10px] text-gray-400 border-b border-gray-800 pb-1.5">
              <span className="text-indigo-400 font-bold flex items-center gap-1">
                <Sparkles size={11} /> VoiceCommander ({isSupported ? 'Web Speech API' : 'Simulated'})
              </span>
              <div className="flex items-center gap-2">
                <span className={isListening ? 'text-red-400 font-bold' : 'text-emerald-400'}>
                  {isListening ? 'LIVE MIC' : 'READY'}
                </span>
                {consoleOpen && (
                  <button
                    type="button"
                    onClick={() => setConsoleOpen(false)}
                    aria-label="Close voice console"
                    className="text-gray-500 hover:text-white"
                  >
                    <X size={12} />
                  </button>
                )}
              </div>
            </div>

            {/* Live Waveform Monitor */}
            <VoiceWaveformVisualizer
              mode={waveformMode}
              variant="panel"
              isListening={isListening}
              lastCommand={lastCommand}
            />

            {transcript && (
              <div className="text-white font-medium italic break-words bg-gray-900/70 p-2 rounded border border-gray-800">
                &ldquo;{transcript}&rdquo;
              </div>
            )}

            {error && (
              <div className="text-[10px] text-amber-300 bg-amber-950/30 border border-amber-500/30 p-2 rounded">
                {error}
              </div>
            )}

            {feedback && (
              <div
                data-testid="voice-command-feedback"
                className="text-[10px] text-cyan-300 bg-cyan-950/20 border border-cyan-500/30 p-2 rounded"
              >
                {feedback}
              </div>
            )}

            {executeCommand && (
              <div className="space-y-2 pt-1">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">
                  Quick Supervisory Commands
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PHRASES.map(phrase => (
                    <button
                      key={phrase}
                      type="button"
                      onClick={() => handleRunPhrase(phrase)}
                      className={`px-2 py-1 rounded text-[10px] font-bold border transition-colors ${
                        phrase.includes('Safeguard')
                          ? 'bg-red-950/50 hover:bg-red-900/60 text-red-200 border-red-500/40'
                          : 'bg-gray-900 hover:bg-indigo-600/25 text-indigo-200 border-gray-800 hover:border-indigo-500/40'
                      }`}
                    >
                      {phrase}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={e => {
                    e.preventDefault();
                    handleRunPhrase(manualPhrase);
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={manualPhrase}
                    onChange={e => setManualPhrase(e.target.value)}
                    placeholder="Speak or type command..."
                    aria-label="Issue voice command phrase"
                    className="flex-1 bg-black border border-gray-800 focus:border-indigo-500 rounded px-2 py-1 text-[11px] text-white placeholder:text-gray-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Execute voice command"
                    className="p-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white"
                  >
                    <Send size={11} />
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
};
