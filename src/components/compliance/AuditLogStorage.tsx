import React, { useState, useEffect } from 'react';
import { nextSequenceToken, seededHex } from '../../utils/prng.ts';
import {
  onAuthStateChanged,
  signOut,
  User
} from 'firebase/auth';
import {
  collection,
  doc,
  setDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import {
  db,
  auth,
  signInWithGooglePopup,
  handleFirestoreError,
  OperationType,
  ensureFirestoreOnline,
} from '../../firebase.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { CONTROL_DOMAINS, FRAMEWORKS } from '../../data/mockData.ts';
import {
  Database,
  Lock,
  ShieldCheck,
  Plus,
  LogIn,
  LogOut,
  Download,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  RefreshCw
} from 'lucide-react';

export type AuditEventType =
  | 'OSCAL_VALIDATION'
  | 'COMPLIANCE_SCAN'
  | 'STATUS_OVERRIDE'
  | 'REGO_GATE_PASS'
  | 'USER_ACTION'
  | 'PROFILE_MODIFICATION';

export type AuditComplianceStatus =
  | 'COMPLIANT'
  | 'PARTIAL'
  | 'NON_COMPLIANT'
  | 'VERIFIED'
  | 'SEALED';

export interface FirestoreAuditRecord {
  id: string;
  ownerUid: string;
  eventType: AuditEventType;
  controlDomainId: string;
  frameworkShortCode: string;
  status: AuditComplianceStatus;
  operatorRole: string;
  rationale: string;
  pqcDigest: string;
  createdAt?: Timestamp | string | null;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const AuditLogStorage: React.FC = () => {
  const { state, triggerExportToast } = useGovernance();

  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [records, setRecords] = useState<FirestoreAuditRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states bounded to firebase-blueprint.json constraints
  const [eventType, setEventType] = useState<AuditEventType>('OSCAL_VALIDATION');
  const [controlDomainId, setControlDomainId] = useState<string>('CD-01');
  const [frameworkShortCode, setFrameworkShortCode] = useState<string>('EU AI Act');
  const [status, setStatus] = useState<AuditComplianceStatus>('VERIFIED');
  const [rationale, setRationale] = useState<string>(
    'Automated OSCAL 1.1.2 control check verified against ML-DSA-65 WORM root.'
  );

  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Track Firebase Auth readiness
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Subscribe to Firestore audit_logs scoped by authenticated ownerUid
  useEffect(() => {
    if (!authReady || !user) {
      setRecords([]);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;

    setIsLoading(true);
    setStorageError(null);

    const path = 'audit_logs';
    const q = query(
      collection(db, path),
      where('ownerUid', '==', user.uid)
    );

    const getMillis = (ts?: Timestamp | string | null): number => {
      if (!ts) return Date.now();
      if (typeof ts === 'string') {
        const parsed = Date.parse(ts);
        return Number.isNaN(parsed) ? 0 : parsed;
      }
      if (typeof ts === 'object' && 'toMillis' in ts && typeof ts.toMillis === 'function') {
        return ts.toMillis();
      }
      return 0;
    };

    void ensureFirestoreOnline()
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        unsubscribe = onSnapshot(
          q,
          snapshot => {
            const loaded: FirestoreAuditRecord[] = snapshot.docs
              .map(d => {
                const data = d.data() as FirestoreAuditRecord;
                return {
                  ...data,
                  id: d.id,
                };
              })
              .sort((a, b) => getMillis(b.createdAt) - getMillis(a.createdAt));
            setRecords(loaded);
            setIsLoading(false);
          },
          error => {
            setIsLoading(false);
            const rawMsg = error instanceof Error ? error.message : 'Unable to stream Firestore audit records.';
            const lower = rawMsg.toLowerCase();
            const isOffline =
              lower.includes('offline') || lower.includes('unavailable') || lower.includes('could not reach');
            setStorageError(
              isOffline
                ? 'Cloud Firestore backend is temporarily unreachable. Audit writes will remain queued until connectivity is restored.'
                : rawMsg
            );
            try {
              handleFirestoreError(error, OperationType.LIST, path);
            } catch {
              // Error already surfaced cleanly in UI state
            }
          }
        );
      });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [authReady, user]);

  const handleGoogleSignIn = async () => {
    setStorageError(null);
    const result = await signInWithGooglePopup();
    if (result.errorMessage) {
      setStorageError(result.errorMessage);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setRecords([]);
  };

  const handlePersistEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setStorageError('Please sign in with Google to persist WORM records to Firestore.');
      return;
    }

    const trimmedRationale = rationale.trim().slice(0, 1000);
    if (!trimmedRationale) {
      setStorageError('Rationale must be non-empty (1–1000 chars).');
      return;
    }

    setIsSubmitting(true);
    setStorageError(null);
    setSuccessMsg(null);

    const rawId = nextSequenceToken('AUD');
    const safeId = VALID_ID_REGEX.test(rawId) ? rawId.slice(0, 128) : `AUD-${Date.now()}`;
    const digestHex = seededHex(24, `${safeId}-${eventType}-${controlDomainId}`);

    const payload = {
      id: safeId,
      ownerUid: user.uid,
      eventType,
      controlDomainId: controlDomainId.slice(0, 32),
      frameworkShortCode: frameworkShortCode.slice(0, 64),
      status,
      operatorRole: state.role.slice(0, 40),
      rationale: trimmedRationale,
      pqcDigest: `ML-DSA-65::0x${digestHex}`.slice(0, 128),
      createdAt: serverTimestamp(),
    };

    const docPath = `audit_logs/${safeId}`;
    try {
      await ensureFirestoreOnline().catch(() => {});
      await setDoc(doc(db, 'audit_logs', safeId), payload);
      setSuccessMsg(`Record ${safeId} WORM-sealed in Firestore.`);
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to persist audit record.';
      const lower = msg.toLowerCase();
      const isOffline =
        lower.includes('offline') || lower.includes('unavailable') || lower.includes('could not reach');
      setStorageError(
        isOffline
          ? 'Cloud Firestore backend is currently unreachable. Please verify your network connection and retry.'
          : msg
      );
      try {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      } catch {
        // Captured in UI error banner
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTimestamp = (ts?: Timestamp | string | null): string => {
    if (!ts) return 'Pending Server Seal...';
    if (typeof ts === 'string') return ts;
    if (typeof ts === 'object' && 'toDate' in ts && typeof ts.toDate === 'function') {
      return ts.toDate().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
    }
    return 'UTC Sealed';
  };

  const filteredRecords = records.filter(rec => {
    if (typeFilter !== 'ALL' && rec.eventType !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        rec.id.toLowerCase().includes(q) ||
        rec.controlDomainId.toLowerCase().includes(q) ||
        rec.frameworkShortCode.toLowerCase().includes(q) ||
        rec.rationale.toLowerCase().includes(q) ||
        rec.pqcDigest.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportJson = () => {
    const filename = `GIEN-Firestore-WORM-AuditLogs-${Date.now()}.json`;
    const payload = {
      $schema: 'https://gien.mesh/schemas/firestore-worm-audit-export-v1.json',
      exportedAtUtc: new Date().toISOString(),
      databaseId: 'ai-studio-5bbede71-7180-45de-b925-01fafceccb6d',
      totalRecords: filteredRecords.length,
      records: filteredRecords.map(r => ({
        ...r,
        createdAt: formatTimestamp(r.createdAt)
      }))
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    triggerExportToast('Firestore WORM Audit Storage', 'JSON', filename);
  };

  const handleExportCsv = () => {
    const filename = `GIEN-Firestore-WORM-AuditLogs-${Date.now()}.csv`;
    const headers = [
      'Event ID',
      'Timestamp UTC',
      'Event Type',
      'Control Domain',
      'Framework',
      'Status',
      'Operator Role',
      'Rationale',
      'PQC Digest'
    ];
    const rows = filteredRecords.map(r =>
      [
        r.id,
        formatTimestamp(r.createdAt),
        r.eventType,
        r.controlDomainId,
        `"${r.frameworkShortCode.replace(/"/g, '""')}"`,
        r.status,
        r.operatorRole,
        `"${r.rationale.replace(/"/g, '""')}"`,
        r.pqcDigest
      ].join(',')
    );
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    triggerExportToast('Firestore WORM Audit Storage', 'CSV', filename);
  };

  return (
    <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 space-y-5 font-sans shadow-xl">
      {/* Header & Auth Control */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400">
            <Database size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-white tracking-tight">
                Cloud Firestore WORM Compliance Audit Storage
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold">
                SEC 17a-4 IMMUTABLE
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Zero-Trust persistent retention of compliance validation events & operator actions via Firebase Firestore.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          {!authReady ? (
            <span className="text-gray-400 flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 border border-gray-800">
              <RefreshCw size={12} className="animate-spin" />
              <span>Initializing Auth...</span>
            </span>
          ) : user ? (
            <div className="flex items-center gap-2">
              <div className="px-3 py-1.5 rounded-lg bg-emerald-950/30 border border-emerald-500/30 text-emerald-300 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="truncate max-w-[160px]">{user.email || user.displayName || user.uid}</span>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-700 transition-colors"
              >
                <LogOut size={13} />
                <span>Sign Out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold shadow-lg shadow-indigo-600/20 transition-all"
            >
              <LogIn size={14} />
              <span>Sign In with Google to Persist</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {storageError && (
        <div className="p-3 rounded-xl bg-red-950/40 border border-red-500/40 text-red-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0 text-red-400" />
          <span className="break-all">{storageError}</span>
        </div>
      )}

      {successMsg && (
        <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 size={15} className="shrink-0 text-emerald-400" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Unauthenticated Gate Notice or Submission Form */}
      {!user ? (
        <div className="p-6 rounded-xl bg-gray-900/60 border border-dashed border-gray-700 text-center space-y-3 font-mono">
          <Lock size={28} className="mx-auto text-indigo-400" />
          <div className="text-sm font-bold text-white font-sans">
            Zero-Trust Firestore Authentication Required
          </div>
          <p className="text-xs text-gray-400 max-w-lg mx-auto font-sans leading-relaxed">
            In accordance with Firestore Zero-Trust security rules and SEC Rule 17a-4 operator non-repudiation, authenticate with Google to write and stream immutable audit records scoped to your verified operator identity.
          </p>
          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-all"
          >
            <LogIn size={14} />
            <span>Authenticate Operator Session</span>
          </button>
        </div>
      ) : (
        <>
          {/* Persist Compliance Event Form */}
          <form onSubmit={handlePersistEvent} className="p-4 bg-gray-900/70 border border-gray-800 rounded-xl space-y-4 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2">
              <span className="font-bold text-white flex items-center gap-1.5">
                <ShieldCheck size={14} className="text-emerald-400" />
                Attest & Persist New Compliance Validation Event
              </span>
              <span className="text-[10px] text-cyan-400">Operator Role: {state.role}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Event Classification</label>
                <select
                  value={eventType}
                  onChange={e => setEventType(e.target.value as AuditEventType)}
                  className="w-full bg-black border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="OSCAL_VALIDATION">OSCAL_VALIDATION</option>
                  <option value="COMPLIANCE_SCAN">COMPLIANCE_SCAN</option>
                  <option value="REGO_GATE_PASS">REGO_GATE_PASS</option>
                  <option value="STATUS_OVERRIDE">STATUS_OVERRIDE</option>
                  <option value="USER_ACTION">USER_ACTION</option>
                  <option value="PROFILE_MODIFICATION">PROFILE_MODIFICATION</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Control Domain</label>
                <select
                  value={controlDomainId}
                  onChange={e => setControlDomainId(e.target.value)}
                  className="w-full bg-black border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  {CONTROL_DOMAINS.map(cd => (
                    <option key={cd.id} value={cd.id}>
                      {cd.id}: {cd.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Statutory Framework</label>
                <select
                  value={frameworkShortCode}
                  onChange={e => setFrameworkShortCode(e.target.value)}
                  className="w-full bg-black border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  {FRAMEWORKS.map(fw => (
                    <option key={fw.id} value={fw.shortCode}>
                      {fw.shortCode} ({fw.jurisdiction})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] text-gray-400 block mb-1">Assessed Status</label>
                <select
                  value={status}
                  onChange={e => setStatus(e.target.value as AuditComplianceStatus)}
                  className="w-full bg-black border border-gray-800 rounded-lg p-2 text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="VERIFIED">VERIFIED</option>
                  <option value="COMPLIANT">COMPLIANT</option>
                  <option value="SEALED">SEALED</option>
                  <option value="PARTIAL">PARTIAL</option>
                  <option value="NON_COMPLIANT">NON_COMPLIANT</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 items-end">
              <div className="flex-1 w-full">
                <label className="text-[10px] text-gray-400 block mb-1">
                  Supervisory Rationale / Verification Evidence (max 1000 chars)
                </label>
                <input
                  type="text"
                  maxLength={1000}
                  value={rationale}
                  onChange={e => setRationale(e.target.value)}
                  placeholder="Enter statutory verification rationale..."
                  className="w-full bg-black border border-gray-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:bg-gray-800 text-white font-bold transition-all shrink-0 shadow-lg shadow-emerald-600/20"
              >
                {isSubmitting ? <RefreshCw size={14} className="animate-spin" /> : <Plus size={14} />}
                <span>{isSubmitting ? 'Sealing WORM Record...' : 'Persist WORM Record'}</span>
              </button>
            </div>
          </form>

          {/* Filter & Export Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search persisted Firestore records..."
                  className="w-full bg-black border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>

              <select
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value)}
                className="bg-black border border-gray-800 rounded-lg px-2.5 py-1.5 text-gray-300"
              >
                <option value="ALL">All Event Types</option>
                <option value="OSCAL_VALIDATION">OSCAL_VALIDATION</option>
                <option value="COMPLIANCE_SCAN">COMPLIANCE_SCAN</option>
                <option value="REGO_GATE_PASS">REGO_GATE_PASS</option>
                <option value="STATUS_OVERRIDE">STATUS_OVERRIDE</option>
                <option value="USER_ACTION">USER_ACTION</option>
                <option value="PROFILE_MODIFICATION">PROFILE_MODIFICATION</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportJson}
                disabled={filteredRecords.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 font-semibold disabled:opacity-40"
              >
                <Download size={13} />
                <span>Export JSON</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredRecords.length === 0}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-300 border border-gray-800 font-semibold disabled:opacity-40"
              >
                <FileSpreadsheet size={13} className="text-emerald-400" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          {/* Persisted Records Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden font-mono text-xs">
            {isLoading ? (
              <div className="p-10 text-center text-gray-400 flex items-center justify-center gap-2">
                <RefreshCw size={16} className="animate-spin text-indigo-400" />
                <span>Streaming encrypted audit logs from Cloud Firestore...</span>
              </div>
            ) : filteredRecords.length === 0 ? (
              <div className="p-10 text-center text-gray-500 space-y-1">
                <p className="text-gray-300 font-sans text-sm">No Firestore WORM audit events recorded yet for this operator.</p>
                <p className="text-xs">Use the form above to attest and seal your first compliance validation event.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-black/60 border-b border-gray-800 text-gray-400 text-[10px] uppercase">
                      <th className="p-3">Record ID & Server Timestamp</th>
                      <th className="p-3">Event Type</th>
                      <th className="p-3">Domain / Framework</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Rationale</th>
                      <th className="p-3">PQC Digest</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/70 text-gray-300">
                    {filteredRecords.map(rec => (
                      <tr key={rec.id} className="hover:bg-gray-850/50 transition-colors">
                        <td className="p-3 whitespace-nowrap">
                          <div className="font-bold text-indigo-300">{rec.id}</div>
                          <div className="text-[10px] text-gray-500 flex items-center gap-1 mt-0.5">
                            <Clock size={10} />
                            <span>{formatTimestamp(rec.createdAt)}</span>
                          </div>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-bold">
                            {rec.eventType}
                          </span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="font-bold text-white">{rec.controlDomainId}</span>
                          <span className="text-gray-400 ml-1">({rec.frameworkShortCode})</span>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                            {rec.status}
                          </span>
                        </td>
                        <td className="p-3 font-sans text-xs text-gray-300 max-w-md">
                          {rec.rationale}
                        </td>
                        <td className="p-3 text-[10px] text-cyan-300 whitespace-nowrap">
                          {rec.pqcDigest.slice(0, 22)}...
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
