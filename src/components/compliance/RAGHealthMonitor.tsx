import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  ZAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
} from 'recharts';
import {
  INITIAL_RAG_SAMPLES,
  RagDocumentSample,
  computeRagHealthMetrics,
  simulateHighLoadRagStress,
  stepRagRetrievalSamples,
} from '../../utils/ragTelemetry.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { StatusBadge } from '../common/StatusBadge.tsx';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Gauge,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';

interface RAGHealthMonitorProps {
  onSamplesChange?: (samples: RagDocumentSample[]) => void;
}

export const RAGHealthMonitor: React.FC<RAGHealthMonitorProps> = ({ onSamplesChange }) => {
  const { liveRiskIndices, lastTickTimestamp, triggerSystemShock } = useGovernance();
  const [samples, setSamples] = useState<RagDocumentSample[]>(INITIAL_RAG_SAMPLES);
  const [tickCount, setTickCount] = useState(0);
  const tickCounterRef = useRef(0);

  // Embedded RAGStressTest high-load simulation state
  const [stressTestOpen, setStressTestOpen] = useState(true);
  const [targetRps, setTargetRps] = useState<number>(1500);
  const [stressActive, setStressActive] = useState<boolean>(false);

  // Sync softly with global telemetry timestamp ticks when not under manual high-load override
  useEffect(() => {
    if (stressActive) return;
    tickCounterRef.current += 1;
    const next = tickCounterRef.current;
    setTickCount(next);
    setSamples(curr => stepRagRetrievalSamples(curr, next, lastTickTimestamp));
  }, [lastTickTimestamp, stressActive]);

  const baseSSys = liveRiskIndices.find(i => i.id === 's_sys')?.value ?? 0.242;
  const baseASri = liveRiskIndices.find(i => i.id === 'a_sri')?.value ?? 0.342;

  const stressResult = useMemo(
    () => simulateHighLoadRagStress(samples, targetRps, baseSSys, baseASri),
    [samples, targetRps, baseSSys, baseASri]
  );

  const displayedSamples = stressActive ? stressResult.stressedSamples : samples;

  useEffect(() => {
    if (onSamplesChange) {
      onSamplesChange(displayedSamples);
    }
  }, [displayedSamples, onSamplesChange]);

  const metrics = useMemo(() => computeRagHealthMetrics(displayedSamples), [displayedSamples]);

  const verifiedPoints = useMemo(
    () => displayedSamples.filter(s => s.provenanceStatus === 'VERIFIED'),
    [displayedSamples]
  );
  const stalePoints = useMemo(
    () => displayedSamples.filter(s => s.provenanceStatus === 'STALE'),
    [displayedSamples]
  );
  const unverifiedPoints = useMemo(
    () => displayedSamples.filter(s => s.provenanceStatus === 'UNVERIFIED'),
    [displayedSamples]
  );

  const handleManualRefresh = () => {
    tickCounterRef.current += 1;
    const next = tickCounterRef.current;
    const nowUtc = new Date().toISOString().slice(11, 19) + ' UTC';
    setTickCount(next);
    setSamples(curr => stepRagRetrievalSamples(curr, next, nowUtc));
  };

  const handleRunStressBurst = () => {
    setStressActive(true);
    if (stressResult.riskLevel === 'CRITICAL') {
      triggerSystemShock();
    }
  };

  const handleResetStress = () => {
    setStressActive(false);
    setTargetRps(500);
  };

  return (
    <section
      aria-label="RAGHealthMonitor Real-Time Observability Widget"
      className="bg-gray-900/95 border border-gray-800 rounded-xl p-5 space-y-5 shadow-xl"
    >
      {/* Widget Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-gray-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
            <Activity size={20} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base lg:text-lg font-bold text-white tracking-tight">
                RAGHealthMonitor — Knowledge Retrieval &amp; Provenance Observability
              </h2>
              <StatusBadge
                status={
                  metrics.auditState === 'OPTIMAL'
                    ? 'COMPLIANT'
                    : metrics.auditState === 'MONITOR'
                    ? 'ELEVATED'
                    : 'CRITICAL'
                }
                size="xs"
              />
            </div>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Real-time document confidence vs. retrieval latency, SHA3-256 provenance verification, and hallucination risk bounds.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleManualRefresh}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-200 border border-gray-700 text-xs font-mono font-semibold transition-colors"
          >
            <RefreshCw size={13} className="text-indigo-400" />
            <span>Sample Telemetry</span>
          </button>
          <button
            type="button"
            onClick={() => setStressTestOpen(prev => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors ${
              stressTestOpen
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                : 'bg-gray-950 text-gray-300 border-gray-700 hover:text-white'
            }`}
          >
            <FlaskConical size={13} />
            <span>{stressTestOpen ? 'Hide RAGStressTest' : 'Open RAGStressTest'}</span>
          </button>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 font-mono">
        <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1">
          <span className="text-[11px] text-gray-400 uppercase flex items-center justify-between">
            <span>Document Provenance</span>
            <ShieldCheck size={14} className="text-emerald-400" />
          </span>
          <div className="text-2xl font-bold text-emerald-400">
            {metrics.provenanceRatePct}%
          </div>
          <span className="text-[10px] text-gray-400">
            {metrics.verifiedCount} / {metrics.totalSamples} shards Merkle-verified
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1">
          <span className="text-[11px] text-gray-400 uppercase flex items-center justify-between">
            <span>Retrieval Precision</span>
            <Gauge size={14} className="text-cyan-400" />
          </span>
          <div className="text-2xl font-bold text-cyan-400">
            {metrics.meanPrecisionPct}%
          </div>
          <span className="text-[10px] text-gray-400">
            Mean Confidence: {metrics.meanConfidencePct}%
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1">
          <span className="text-[11px] text-gray-400 uppercase flex items-center justify-between">
            <span>Hallucination Risk</span>
            <AlertTriangle size={14} className={metrics.hallucinationRiskPct >= 5 ? 'text-red-400' : 'text-amber-400'} />
          </span>
          <div className={`text-2xl font-bold ${metrics.hallucinationRiskPct >= 5 ? 'text-red-400' : 'text-amber-300'}`}>
            {metrics.hallucinationRiskPct}%
          </div>
          <span className="text-[10px] text-gray-400">
            {metrics.flaggedCount} flagged chunk{metrics.flaggedCount === 1 ? '' : 's'} quarantined
          </span>
        </div>

        <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1">
          <span className="text-[11px] text-gray-400 uppercase flex items-center justify-between">
            <span>Mean Retrieval Latency</span>
            <Cpu size={14} className="text-indigo-400" />
          </span>
          <div className="text-2xl font-bold text-white">
            {metrics.meanLatencyMs} <span className="text-xs text-gray-400">ms</span>
          </div>
          <span className="text-[10px] text-gray-400">
            {stressActive ? `HIGH-LOAD ACTIVE (${stressResult.targetRps} RPS)` : 'SLA Ceiling: < 100 ms'}
          </span>
        </div>
      </div>

      {/* Recharts Scatter Chart: Document Confidence Score (%) vs Retrieval Latency (ms) */}
      <div className="bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-2">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-xs lg:text-sm font-bold text-white font-mono">
              Document Confidence Score (%) vs. Retrieval Latency (ms)
            </h3>
            <p className="text-[11px] text-gray-400 font-mono">
              High-confidence verified citations cluster top-left (&lt;50ms, &gt;92%); unverified/stale chunks shift toward risk thresholds.
            </p>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 border border-indigo-500/30 self-start sm:self-auto">
            {stressActive ? 'STRESS TELEMETRY MODE' : 'LIVE STREAMING TELEMETRY'}
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 14, right: 20, bottom: 16, left: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
              <XAxis
                type="number"
                dataKey="retrievalLatencyMs"
                name="Latency"
                unit=" ms"
                domain={[0, 260]}
                stroke="#9ca3af"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
              />
              <YAxis
                type="number"
                dataKey="confidenceScore"
                name="Confidence"
                unit="%"
                domain={[50, 100]}
                stroke="#9ca3af"
                tick={{ fontSize: 11, fill: '#9ca3af' }}
              />
              <ZAxis type="number" dataKey="chunkTokens" range={[60, 200]} name="Tokens" />
              <ReferenceLine
                y={85}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: 'Min Confidence 85%', position: 'insideTopRight', fill: '#f59e0b', fontSize: 10 }}
              />
              <ReferenceLine
                x={100}
                stroke="#ef4444"
                strokeDasharray="4 4"
                label={{ value: '100ms SLA', position: 'insideTopLeft', fill: '#ef4444', fontSize: 10 }}
              />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                contentStyle={{
                  backgroundColor: '#030712',
                  borderColor: '#374151',
                  borderRadius: '0.5rem',
                  fontSize: '11px',
                  color: '#f3f4f6',
                }}
                formatter={(value: any, name: any) => {
                  if (name === 'Latency') return [`${value} ms`, 'Retrieval Latency'];
                  if (name === 'Confidence') return [`${value}%`, 'Confidence Score'];
                  return [value, String(name)];
                }}
                labelFormatter={(_label: any, payload: any) => {
                  const pt = payload?.[0]?.payload as RagDocumentSample | undefined;
                  return pt ? `${pt.id}: ${pt.docTitle}` : '';
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }} />
              <Scatter name="Verified Provenance" data={verifiedPoints} fill="#10b981" />
              <Scatter name="Stale Cache" data={stalePoints} fill="#f59e0b" />
              <Scatter name="Unverified / Flagged" data={unverifiedPoints} fill="#ef4444" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Embedded RAGStressTest Panel */}
      {stressTestOpen && (
        <div
          aria-label="Embedded RAGStressTest Panel"
          className="bg-gray-950 border border-amber-500/30 rounded-xl p-4 space-y-4 font-mono"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-amber-400" />
              <div>
                <h3 className="text-sm font-bold text-white">
                  RAGStressTest — High-Load Retrieval &amp; Systemic Risk Impact Simulator
                </h3>
                <p className="text-[11px] text-gray-400 font-sans">
                  Simulate high-concurrency corpus bursts to project retrieval latency, precision degradation, and systemic risk index escalation (S_sys, A-SRI, Δ_drift).
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRunStressBurst}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition-colors"
              >
                Simulate {targetRps} RPS Load
              </button>
              {stressActive && (
                <button
                  type="button"
                  onClick={handleResetStress}
                  className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-semibold transition-colors"
                >
                  Reset Baseline
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-5 space-y-2">
              <div className="flex justify-between text-xs">
                <label htmlFor="rag-stress-rps" className="text-gray-300 font-semibold">
                  Retrieval Concurrency Load:
                </label>
                <span className="text-amber-300 font-bold">
                  {targetRps} RPS ({stressResult.loadMultiplier}x baseline)
                </span>
              </div>
              <input
                id="rag-stress-rps"
                type="range"
                min={250}
                max={2500}
                step={250}
                value={targetRps}
                onChange={(e) => setTargetRps(Number(e.target.value))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-gray-500">
                <span>250 RPS (Baseline)</span>
                <span>1,250 RPS (Peak)</span>
                <span>2,500 RPS (Saturation)</span>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                <span className="text-[10px] text-gray-400 block">Projected Latency</span>
                <span className="text-sm font-bold text-white">{stressResult.projectedMeanLatencyMs} ms</span>
              </div>
              <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                <span className="text-[10px] text-gray-400 block">Precision Impact</span>
                <span className="text-sm font-bold text-cyan-300">{stressResult.projectedPrecisionPct}%</span>
              </div>
              <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                <span className="text-[10px] text-gray-400 block">S_sys Impact</span>
                <span className={`text-sm font-bold ${stressResult.projectedSSysTotal >= 0.35 ? 'text-red-400' : 'text-amber-300'}`}>
                  +{stressResult.projectedSSysDelta.toFixed(3)} ({stressResult.projectedSSysTotal.toFixed(3)})
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-gray-900 border border-gray-800">
                <span className="text-[10px] text-gray-400 block">A-SRI / Δ_drift</span>
                <span className="text-sm font-bold text-indigo-300">
                  +{stressResult.projectedASriDelta.toFixed(3)} / {stressResult.projectedDeltaDrift.toFixed(3)}
                </span>
              </div>
            </div>
          </div>

          <div className="p-2.5 rounded-lg bg-gray-900/90 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-2 text-gray-300">
              {stressResult.riskLevel === 'NOMINAL' ? (
                <CheckCircle2 size={14} className="text-emerald-400 shrink-0" />
              ) : (
                <AlertTriangle size={14} className="text-amber-400 shrink-0" />
              )}
              <span>{stressResult.containmentAction}</span>
            </div>
            <StatusBadge status={stressResult.riskLevel} size="xs" />
          </div>
        </div>
      )}
    </section>
  );
};
