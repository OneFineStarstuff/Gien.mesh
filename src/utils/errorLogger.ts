export const ERROR_LOG_STORAGE_KEY = 'gien_error_boundary_logs';
export const MAX_ERROR_LOG_ENTRIES = 25;

export interface CapturedErrorLogEntry {
  id: string;
  timestampUtc: string;
  message: string;
  name: string;
  componentStack: string;
  route: string;
  source: 'ErrorBoundary' | 'Runtime';
}

type ErrorLogListener = (entries: CapturedErrorLogEntry[]) => void;

const listeners = new Set<ErrorLogListener>();
let sequenceCounter = 0;

function notifyListeners(entries: CapturedErrorLogEntry[]): void {
  listeners.forEach(listener => {
    try {
      listener(entries);
    } catch {
      // Ignore subscriber failure so logging stays resilient
    }
  });
}

export function getCapturedErrors(): CapturedErrorLogEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(ERROR_LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CapturedErrorLogEntry =>
        Boolean(item && typeof item === 'object' && typeof item.id === 'string' && typeof item.message === 'string')
    );
  } catch {
    return [];
  }
}

export function logCapturedError(params: {
  error: Error;
  componentStack?: string;
  route?: string;
  source?: 'ErrorBoundary' | 'Runtime';
}): CapturedErrorLogEntry {
  sequenceCounter += 1;
  const nowIso = new Date().toISOString();
  const route =
    params.route ||
    (typeof window !== 'undefined' ? window.location.hash || window.location.pathname || '#/dashboard' : '#/dashboard');

  const entry: CapturedErrorLogEntry = {
    id: `ERR-${nowIso.replace(/[^0-9]/g, '').slice(0, 14)}-${String(sequenceCounter).padStart(3, '0')}`,
    timestampUtc: `${nowIso.slice(0, 19).replace('T', ' ')} UTC`,
    name: params.error?.name || 'Error',
    message: params.error?.message || 'Unknown supervisory module fault',
    componentStack: (params.componentStack || '').trim(),
    route,
    source: params.source || 'ErrorBoundary',
  };

  const existing = getCapturedErrors();
  const next = [entry, ...existing].slice(0, MAX_ERROR_LOG_ENTRIES);

  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(ERROR_LOG_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage quota exceeded or unavailable; still notify active listeners
    }
  }

  notifyListeners(next);
  return entry;
}

export function clearCapturedErrors(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.removeItem(ERROR_LOG_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors
    }
  }
  notifyListeners([]);
}

export function subscribeErrorLogs(listener: ErrorLogListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
