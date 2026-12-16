import React, { useState, useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { HotkeyActionId } from '../../types/index.ts';
import { Keyboard, X, RotateCcw, Check } from 'lucide-react';

export function formatKeyboardEventCombo(e: KeyboardEvent | React.KeyboardEvent): string | null {
  const key = e.key;
  if (!key || ['Control', 'Meta', 'Shift', 'Alt'].includes(key)) {
    return null;
  }
  const parts: string[] = [];
  if (e.ctrlKey || e.metaKey) parts.push('Ctrl');
  if (e.altKey) parts.push('Alt');
  if (e.shiftKey) parts.push('Shift');

  const normalizedKey =
    key.length === 1 ? key.toUpperCase() : key === ' ' ? 'Space' : key;
  parts.push(normalizedKey);
  return parts.join('+');
}

export function eventMatchesCombo(e: KeyboardEvent, combo: string): boolean {
  const expected = combo
    .split('+')
    .map(p => p.trim().toLowerCase())
    .filter(Boolean);
  if (expected.length === 0) return false;

  const needCtrl = expected.includes('ctrl') || expected.includes('cmd');
  const needShift = expected.includes('shift');
  const needAlt = expected.includes('alt');
  const keyToken = expected.find(
    p => p !== 'ctrl' && p !== 'cmd' && p !== 'shift' && p !== 'alt'
  );
  if (!keyToken) return false;

  const actualCtrl = e.ctrlKey || e.metaKey;
  if (actualCtrl !== needCtrl) return false;
  if (e.shiftKey !== needShift) return false;
  if (e.altKey !== needAlt) return false;

  return e.key.toLowerCase() === keyToken;
}

export const HotkeyConfigModal: React.FC = () => {
  const {
    hotkeyConfig,
    updateHotkeyConfig,
    resetHotkeyConfig,
    hotkeyModalOpen,
    setHotkeyModalOpen,
  } = useGovernance();

  const [capturingId, setCapturingId] = useState<HotkeyActionId | null>(null);
  const [savedId, setSavedId] = useState<HotkeyActionId | null>(null);

  useEffect(() => {
    if (!hotkeyModalOpen) {
      setCapturingId(null);
      return;
    }
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !capturingId) {
        setHotkeyModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [hotkeyModalOpen, capturingId, setHotkeyModalOpen]);

  if (!hotkeyModalOpen) return null;

  const bindings = Object.values(hotkeyConfig);

  const handleCaptureKeyDown = (actionId: HotkeyActionId, e: React.KeyboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.key === 'Escape') {
      setCapturingId(null);
      return;
    }
    const combo = formatKeyboardEventCombo(e);
    if (!combo) return;
    updateHotkeyConfig(actionId, combo);
    setCapturingId(null);
    setSavedId(actionId);
    setTimeout(() => setSavedId(null), 1500);
  };

  return (
    <div
      className="fixed inset-0 z-[92] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hotkey-config-title"
      data-testid="hotkey-config-modal"
    >
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        <div className="p-5 border-b border-gray-800 bg-gray-900/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <Keyboard size={20} />
            </div>
            <div>
              <h2 id="hotkey-config-title" className="text-base font-bold text-white tracking-tight">
                Global Supervisory Hotkeys Configuration
              </h2>
              <p className="text-xs font-mono text-gray-400 mt-0.5">
                Configure keyboard shortcuts for rapid command palette, dashboard, and compliance navigation.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setHotkeyModalOpen(false)}
            aria-label="Close Hotkeys Configuration"
            className="p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-2.5 overflow-y-auto">
          {bindings.map(binding => {
            const isCapturing = capturingId === binding.id;
            const isSaved = savedId === binding.id;

            return (
              <div
                key={binding.id}
                className="p-3.5 rounded-xl bg-gray-900/70 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-bold text-white">{binding.label}</span>
                    {binding.route && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-950 border border-gray-800 text-cyan-400">
                        {binding.route}
                      </span>
                    )}
                    {isSaved && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-mono text-emerald-400">
                        <Check size={11} /> Saved
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">{binding.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <kbd className="px-2.5 py-1 rounded bg-gray-950 border border-gray-700 text-xs font-mono font-bold text-indigo-300">
                    {binding.combo}
                  </kbd>
                  {isCapturing ? (
                    <input
                      type="text"
                      readOnly
                      autoFocus
                      aria-label={`Press new shortcut for ${binding.label}`}
                      value="Press keys..."
                      onKeyDown={e => handleCaptureKeyDown(binding.id, e)}
                      onBlur={() => setCapturingId(null)}
                      className="w-28 px-2.5 py-1 rounded bg-indigo-600/20 border border-indigo-400 text-xs font-mono text-indigo-200 text-center focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setCapturingId(binding.id)}
                      className="px-3 py-1 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-mono transition-colors"
                    >
                      Rebind
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 border-t border-gray-800 bg-gray-900/70 flex items-center justify-between text-xs font-mono">
          <button
            type="button"
            onClick={resetHotkeyConfig}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-800 transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <button
            type="button"
            onClick={() => setHotkeyModalOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
