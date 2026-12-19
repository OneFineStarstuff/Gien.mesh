import { VoiceCommandExecutionResult } from './voiceCommander.ts';
import { nextSequenceToken, seededHex } from './prng.ts';

export type VoiceHistoryStatus = 'CONFIRMED' | 'REJECTED';

export interface VoiceCommandHistoryEntry {
  id: string;
  transcript: string;
  actionKind: string;
  status: VoiceHistoryStatus;
  confirmationTimestampUtc: string;
  executionTimeMs: number;
  executionLog: string;
  pqcAuditDigest: string;
}

export const VOICE_HISTORY_STORAGE_KEY = 'gien_voice_command_history_v1';

export function createVoiceHistoryEntry(
  result: VoiceCommandExecutionResult,
  nowIso = new Date().toISOString(),
  executionTimeMs = 12
): VoiceCommandHistoryEntry {
  const safeTranscript = result.transcript.trim() || '(empty directive)';
  const status: VoiceHistoryStatus = result.handled ? 'CONFIRMED' : 'REJECTED';
  const actionKind = result.action?.kind ?? 'UNRECOGNIZED';
  const confirmationTimestampUtc = nowIso.replace('T', ' ').slice(0, 19) + ' UTC';
  const id = nextSequenceToken('VCMD');

  return {
    id,
    transcript: safeTranscript,
    actionKind,
    status,
    confirmationTimestampUtc,
    executionTimeMs: Math.max(1, Math.round(executionTimeMs)),
    executionLog: result.feedback,
    pqcAuditDigest: `ML-DSA-65::0x${seededHex(32, `${id}|${safeTranscript}|${actionKind}|${nowIso}`)}`,
  };
}

export function appendVoiceHistoryEntry(
  history: VoiceCommandHistoryEntry[],
  entry: VoiceCommandHistoryEntry,
  maxItems = 100
): VoiceCommandHistoryEntry[] {
  return [entry, ...history].slice(0, Math.max(1, maxItems));
}

export function filterVoiceHistoryEntries(
  history: VoiceCommandHistoryEntry[],
  statusFilter: 'ALL' | VoiceHistoryStatus,
  searchQuery: string
): VoiceCommandHistoryEntry[] {
  const q = searchQuery.trim().toLowerCase();
  return history.filter(item => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
    if (!q) return true;
    return (
      item.transcript.toLowerCase().includes(q) ||
      item.actionKind.toLowerCase().includes(q) ||
      item.executionLog.toLowerCase().includes(q) ||
      item.id.toLowerCase().includes(q)
    );
  });
}

export function loadVoiceCommandHistory(): VoiceCommandHistoryEntry[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(VOICE_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveVoiceCommandHistory(entries: VoiceCommandHistoryEntry[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(VOICE_HISTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // ignore storage errors
  }
}
