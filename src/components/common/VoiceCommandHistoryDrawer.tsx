import React, { useEffect, useState } from 'react';
import {
  X,
  History,
  Mic,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Download,
  Trash2,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  filterVoiceHistoryEntries,
  VoiceHistoryStatus,
} from '../../utils/voiceCommandHistory.ts';
import { VoiceCommandExecutionResult } from '../../utils/voiceCommander.ts';

interface VoiceCommandHistoryDrawerProps {
  onReplayCommand?: (phrase: string) => VoiceCommandExecutionResult;
}

export const VoiceCommandHistoryDrawer: React.FC<VoiceCommandHistoryDrawerProps> = ({
  onReplayCommand,
}) => {
  const {
    voiceCommandHistory,
    voiceHistoryDrawerOpen,
    setVoiceHistoryDrawerOpen,
    clearVoiceCommandHistory,
  } = useGovernance();

  const [statusFilter, setStatusFilter] = useState<'ALL' | VoiceHistoryStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && voiceHistoryDrawerOpen) {
        setVoiceHistoryDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [voiceHistoryDrawerOpen, setVoiceHistoryDrawerOpen]);

  if (!voiceHistoryDrawerOpen) return null;

  const filteredEntries = filterVoiceHistoryEntries(
    voiceCommandHistory,
    statusFilter,
    searchQuery
  );

  const confirmedCount = voiceCommandHistory.filter(e => e.status === 'CONFIRMED').length;
  const rejectedCount = voiceCommandHistory.filter(e => e.status === 'REJECTED').length;

  const handleExportHistoryJson = () => {
    const payload = JSON.stringify(filteredEntries, null, 2);
    const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GIEN-VoiceCommand-History-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      data-testid="voice-command-history-drawer"
      className="fixed inset-0 z-50 overflow-hidden bg-black/75 backdrop-blur-sm animate-fadeIn"
    >
      <div
        className="absolute inset-0"
        onClick={() => setVoiceHistoryDrawerOpen(false)}
        aria-hidden="true"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside
          className="w-screen max-w-xl bg-gray-950 border-l border-gray-800 shadow-2xl flex flex-col font-sans"
          role="dialog"
          aria-modal="true"
          aria-labelledby="voice-history-drawer-title"
        >
          {/* Header */}
          <div className="p-5 border-b border-gray-800 bg-gradient-to-r from-gray-900 via-gray-950 to-indigo-950/25 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/35 flex items-center justify-center text-indigo-400">
                <History size={20} />
              </div>
              <div>
                <h2
                  id="voice-history-drawer-title"
                  className="text-base font-bold text-white tracking-tight"
                >
                  VoiceCommander Directive History
                </h2>
                <p className="text-xs text-gray-400 font-mono">
                  Audio directives, UTC confirmation timestamps &amp; PQC execution logs
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="close-voice-history-drawer-btn"
              onClick={() => setVoiceHistoryDrawerOpen(false)}
              className="p-2 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 transition-colors"
              aria-label="Close voice command history drawer"
            >
              <X size={18} />
            </button>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-3 border-b border-gray-800 bg-gray-900/50 py-2.5 px-6 text-center text-xs font-mono shrink-0">
            <div>
              <span className="text-gray-400 block text-[10px]">TOTAL DIRECTIVES</span>
              <span className="text-white font-bold tabular-nums">{voiceCommandHistory.length}</span>
            </div>
            <div>
              <span className="text-emerald-400 block text-[10px]">CONFIRMED</span>
              <span className="text-emerald-400 font-bold tabular-nums">{confirmedCount}</span>
            </div>
            <div>
              <span className="text-amber-400 block text-[10px]">REJECTED</span>
              <span className="text-amber-400 font-bold tabular-nums">{rejectedCount}</span>
            </div>
          </div>

          {/* Search & Filters */}
          <div className="p-4 border-b border-gray-800 bg-gray-950 space-y-2.5 shrink-0 font-mono text-xs">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search size={13} className="absolute left-3 top-2.5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search transcript, action, or log..."
                  aria-label="Search voice command history"
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-gray-200 placeholder:text-gray-400 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as 'ALL' | VoiceHistoryStatus)}
                aria-label="Filter voice directives by status"
                className="bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">Status: All</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-gray-400">
                Showing {filteredEntries.length} of {voiceCommandHistory.length} directives
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportHistoryJson}
                  disabled={filteredEntries.length === 0}
                  className="flex items-center gap-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 disabled:opacity-40 text-gray-300 border border-gray-800 transition-colors"
                >
                  <Download size={12} className="text-cyan-400" />
                  <span>Export JSON</span>
                </button>
                {voiceCommandHistory.length > 0 && (
                  <button
                    type="button"
                    data-testid="clear-voice-history-btn"
                    onClick={clearVoiceCommandHistory}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-950/30 hover:bg-red-950/50 text-red-400 border border-red-500/30 transition-colors"
                    title="Clear voice command history"
                  >
                    <Trash2 size={12} />
                    <span>Clear</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Chronological Directive Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {filteredEntries.length === 0 ? (
              <div className="py-16 text-center space-y-2 text-gray-400">
                <Mic size={32} className="mx-auto text-indigo-400/60" />
                <p className="text-sm font-medium text-gray-300">
                  No voice directives logged yet
                </p>
                <p className="text-xs font-mono text-gray-400 max-w-xs mx-auto">
                  Speak or run a VoiceCommander phrase such as &ldquo;Trigger Safeguard Mode&rdquo; or &ldquo;Export OSCAL&rdquo; to inspect execution records here.
                </p>
              </div>
            ) : (
              filteredEntries.map(entry => (
                <div
                  key={entry.id}
                  data-testid="voice-history-entry"
                  className="rounded-xl border border-gray-800 bg-gray-900/50 p-3.5 space-y-2 font-mono text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {entry.status === 'CONFIRMED' ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 text-[10px] font-bold">
                          <CheckCircle2 size={11} /> CONFIRMED
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-500/15 text-red-300 border border-red-500/35 text-[10px] font-bold">
                          <XCircle size={11} /> REJECTED
                        </span>
                      )}
                      <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold">
                        {entry.actionKind}
                      </span>
                    </div>

                    <span className="text-[10px] text-gray-400 flex items-center gap-1">
                      <Clock size={11} /> {entry.confirmationTimestampUtc}
                    </span>
                  </div>

                  <div className="text-sm font-sans font-semibold text-white">
                    &ldquo;{entry.transcript}&rdquo;
                  </div>

                  <div className="p-2.5 rounded-lg bg-gray-950 border border-gray-800 text-[11px] text-cyan-300">
                    {entry.executionLog}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-gray-400 pt-0.5">
                    <span className="flex items-center gap-1 truncate max-w-[300px]">
                      <ShieldCheck size={11} className="text-emerald-400 shrink-0" />
                      {entry.pqcAuditDigest} · {entry.executionTimeMs}ms
                    </span>

                    {onReplayCommand && entry.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        onClick={() => onReplayCommand(entry.transcript)}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 font-bold transition-colors"
                      >
                        <Play size={10} />
                        <span>Replay</span>
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
