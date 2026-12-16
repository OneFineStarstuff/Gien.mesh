import React, { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Legend,
} from 'recharts';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  signInWithGooglePopup,
  handleFirestoreError,
  OperationType,
  ensureFirestoreOnline,
} from '../../firebase.ts';
import {
  generateDeterministicRiskHistory,
  sanitizeRiskHistoryPoint,
  SystemicRiskHistoryRecord,
} from '../../utils/riskHistoryEngine.ts';
import { RiskIndexLabel } from '../common/GlobalRiskIndexTooltip.tsx';
import { AnimatedChartTooltip } from './AnimatedChartTooltip.tsx';
import {
  Database,
  TrendingUp,
  LogIn,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

export interface SystemicRiskHistoryProps {
  className?: string;
}

export const SystemicRiskHistory: React.FC<SystemicRiskHistoryProps> = ({ className = '' }) => {
  const prefersReducedMotion = useReducedMotion();
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30>(30);
  const [firestorePoints, setFirestorePoints] = useState<SystemicRiskHistoryRecord[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const baselineSeries = useMemo(
    () => generateDeterministicRiskHistory(30, '2026-11-25', 'GIEN-30D-RISK-HISTORY'),
    []
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, currentUser => {
      setUser(currentUser);
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setFirestorePoints([]);
      return;
    }

    let cancelled = false;
    let unsubscribe: (() => void) | null = null;
    const colPath = 'systemic_risk_history';
    const q = query(collection(db, colPath), where('ownerUid', '==', user.uid));

    void ensureFirestoreOnline()
      .catch(() => {})
      .finally(() => {
        if (cancelled) return;
        unsubscribe = onSnapshot(
          q,
          snapshot => {
            const loaded: SystemicRiskHistoryRecord[] = snapshot.docs
              .map(d => {
                const raw = d.data() as SystemicRiskHistoryRecord;
                return {
                  ...raw,
                  id: d.id,
                };
              })
              .sort((a, b) => a.dayIndex - b.dayIndex);
            setFirestorePoints(loaded);
          },
          error => {
            const rawMsg =
              error instanceof Error ? error.message : 'Unable to stream 30-day risk telemetry.';
            const lower = rawMsg.toLowerCase();
            if (
              lower.includes('offline') ||
              lower.includes('unavailable') ||
              lower.includes('could not reach')
            ) {
              setSyncError('Cloud Firestore unreachable; displaying deterministic 30-day baseline.');
            } else {
              setSyncError(rawMsg);
            }
            try {
              handleFirestoreError(error, OperationType.LIST, colPath);
            } catch {
              // Surfaced cleanly in component state
            }
          }
        );
      });

    return () => {
      cancelled = true;
      if (unsubscribe) unsubscribe();
    };
  }, [authReady, user]);

  const activeSeries = useMemo(() => {
    const source = firestorePoints.length >= 7 ? firestorePoints : baselineSeries;
    return source.slice(-rangeDays).map(pt => ({
      ...pt,
      shortDate: pt.dateLabel.slice(5),
      pDoomBps: Number((pt.pDoom * 10000).toFixed(2)),
    }));
  }, [firestorePoints, baselineSeries, rangeDays]);

  const usingFirestoreData = firestorePoints.length >= 7;

  const latestPoint = activeSeries[activeSeries.length - 1];
  const earliestPoint = activeSeries[0];
  const gSriDelta =
    latestPoint && earliestPoint ? Number((latestPoint.gSri - earliestPoint.gSri).toFixed(4)) : 0;

  const handleSignIn = async () => {
    setSyncError(null);
    const result = await signInWithGooglePopup();
    if (result.errorMessage) {
      setSyncError(result.errorMessage);
    }
  };

  const handleSyncToFirestore = async () => {
    if (!user) {
      setSyncError('Sign in with Google to persist 30-day systemic risk history to Firestore.');
      return;
    }

    setIsSyncing(true);
    setSyncError(null);
    setSyncNotice(null);

    const collectionPath = 'systemic_risk_history';
    try {
      await ensureFirestoreOnline().catch(() => {});
      const batch = writeBatch(db);
      const userPrefix = user.uid.replace(/[^a-zA-Z0-9_\-]/g, '').slice(0, 16) || 'OP';

      for (const pt of baselineSeries) {
        const sanitized = sanitizeRiskHistoryPoint({
          id: `SRH-${userPrefix}-${pt.dateLabel}`,
          ownerUid: user.uid,
          dateLabel: pt.dateLabel,
          dayIndex: pt.dayIndex,
          gSri: pt.gSri,
          pDoom: pt.pDoom,
          sSys: pt.sSys,
          sourceTag: 'TELEMETRY_SYNC',
        });
        batch.set(doc(db, collectionPath, sanitized.id), {
          ...sanitized,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
      setSyncNotice(`Synced ${baselineSeries.length} daily telemetry points to Cloud Firestore.`);
      setTimeout(() => setSyncNotice(null), 5000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to sync risk history to Firestore.';
      setSyncError(msg);
      try {
        handleFirestoreError(err, OperationType.WRITE, collectionPath);
      } catch {
        // Captured in UI alert
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      aria-label="30-Day Systemic Risk History Chart"
      data-testid="systemic-risk-history-card"
      className={`bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans ${className}`}
    >
      {/* Top Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-3.5">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 shrink-0">
            <TrendingUp size={18} />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm lg:text-base font-bold text-white tracking-tight">
                30-Day Historical Telemetry:{' '}
                <RiskIndexLabel indexKey="G-SRI" className="text-cyan-300 font-mono">
                  G-SRI
                </RiskIndexLabel>{' '}
                &amp;{' '}
                <RiskIndexLabel indexKey="p(doom)" className="text-rose-300 font-mono">
                  p(doom)
                </RiskIndexLabel>
              </h3>
              <span
                className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${
                  usingFirestoreData
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                }`}
              >
                {usingFirestoreData
                  ? `FIRESTORE SYNCED (${firestorePoints.length} PTS)`
                  : 'SIMULATED BASELINE (PLACEHOLDER)'}
              </span>
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Longitudinal Global Systemic Risk Index vs. existential hazard probability anchored to Firestore{' '}
              <span className="text-gray-300">systemic_risk_history</span>
            </p>
          </div>
        </div>

        {/* Range & Firestore Sync Controls */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
          <div
            className="flex items-center bg-gray-950 border border-gray-800 rounded-lg p-0.5"
            role="group"
            aria-label="Risk history horizon selector"
          >
            {([7, 14, 30] as const).map(days => (
              <button
                key={days}
                type="button"
                onClick={() => setRangeDays(days)}
                className={`px-2.5 py-1 rounded-md font-bold transition-colors ${
                  rangeDays === days
                    ? 'bg-indigo-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {days}D
              </button>
            ))}
          </div>

          {user ? (
            <button
              type="button"
              onClick={handleSyncToFirestore}
              disabled={isSyncing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/40 font-semibold transition-colors disabled:opacity-50"
            >
              {isSyncing ? <RefreshCw size={13} className="animate-spin" /> : <Database size={13} />}
              <span>{isSyncing ? 'Syncing...' : 'Sync 30D to Firestore'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSignIn}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold transition-colors"
            >
              <LogIn size={13} />
              <span>Sign In to Sync Firestore</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">LATEST G-SRI</span>
          <span className="text-base font-bold text-cyan-300">
            {latestPoint ? latestPoint.gSri.toFixed(4) : '0.3080'}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">LATEST p(doom)</span>
          <span className="text-base font-bold text-rose-300">
            {latestPoint ? latestPoint.pDoom.toFixed(6) : '0.000720'}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">{rangeDays}D G-SRI DELTA</span>
          <span
            className={`text-base font-bold ${
              gSriDelta <= 0 ? 'text-emerald-400' : 'text-amber-300'
            }`}
          >
            {gSriDelta >= 0 ? `+${gSriDelta.toFixed(4)}` : gSriDelta.toFixed(4)}
          </span>
        </div>
        <div className="p-2.5 rounded-xl bg-gray-950 border border-gray-800">
          <span className="text-[10px] text-gray-400 block">STATUTORY G-SRI LIMIT</span>
          <span className="text-base font-bold text-amber-400">0.3500</span>
        </div>
      </div>

      {syncNotice && (
        <div className="p-2.5 rounded-lg bg-emerald-950/35 border border-emerald-500/40 text-emerald-300 text-xs font-mono flex items-center gap-2">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      {syncError && (
        <div className="p-2.5 rounded-lg bg-red-950/35 border border-red-500/40 text-red-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle size={14} className="shrink-0" />
          <span>{syncError}</span>
        </div>
      )}

      {/* Dual-Axis Recharts Chart */}
      <div className="h-72 w-full bg-gray-950/80 border border-gray-800 rounded-xl p-3">
        <ResponsiveContainer width="100%" height="100%">
          <ComposedChart data={activeSeries} margin={{ top: 10, right: 16, left: -8, bottom: 0 }}>
            <defs>
              <linearGradient id="gSriAreaGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
            <XAxis
              dataKey="shortDate"
              stroke="#6b7280"
              tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'monospace' }}
              minTickGap={18}
            />
            <YAxis
              yAxisId="left"
              domain={[0.2, 0.42]}
              stroke="#06b6d4"
              tick={{ fill: '#67e8f9', fontSize: 10, fontFamily: 'monospace' }}
              tickFormatter={(v: number) => v.toFixed(2)}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              domain={[0.0004, 0.0012]}
              stroke="#fb7185"
              tick={{ fill: '#fda4af', fontSize: 10, fontFamily: 'monospace' }}
              tickFormatter={(v: number) => v.toFixed(4)}
            />
            <Tooltip
              content={
                <AnimatedChartTooltip
                  labelFormatter={label => `Date: ${label}`}
                  valueFormatter={(value, name) => {
                    const num = Number(value);
                    if (String(name).includes('p(doom)')) {
                      return [num.toFixed(6), 'p(doom) Hazard'];
                    }
                    return [num.toFixed(4), 'G-SRI Index'];
                  }}
                />
              }
            />
            <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace', paddingTop: '6px' }} />
            <ReferenceLine
              yAxisId="left"
              y={0.35}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              label={{
                value: 'G-SRI Ceiling (0.35)',
                fill: '#f59e0b',
                fontSize: 10,
                position: 'insideTopLeft',
              }}
            />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="gSri"
              name="G-SRI (Global Systemic Risk)"
              stroke="#06b6d4"
              strokeWidth={2}
              fillOpacity={1}
              fill="url(#gSriAreaGrad)"
              isAnimationActive={!prefersReducedMotion}
              animationDuration={420}
              animationEasing="ease-out"
            />
            <Line
              yAxisId="right"
              type="monotone"
              dataKey="pDoom"
              name="p(doom) Existential Hazard"
              stroke="#fb7185"
              strokeWidth={2}
              dot={{ r: 2, fill: '#fb7185' }}
              activeDot={{ r: 5 }}
              isAnimationActive={!prefersReducedMotion}
              animationDuration={420}
              animationEasing="ease-out"
            />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
    </motion.section>
  );
};
