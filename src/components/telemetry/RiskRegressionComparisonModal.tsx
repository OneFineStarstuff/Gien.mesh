import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download, GitCompare, Table2, TrendingUp, X } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  buildMultiIndexComparisonMatrix,
  computeLinearRegression,
} from '../../utils/riskRegressionAnalysis.ts';

export const RiskRegressionComparisonModal: React.FC = () => {
  const {
    regressionModalOpen,
    setRegressionModalOpen,
    liveRiskIndices,
    triggerExportToast,
  } = useGovernance();

  const [primaryId, setPrimaryId] = useState<string>('s_sys');
  const [secondaryId, setSecondaryId] = useState<string>('g_sri');
  const [windowSteps, setWindowSteps] = useState<8 | 12 | 16>(16);
  const [activeTab, setActiveTab] = useState<'REGRESSION' | 'MATRIX'>('REGRESSION');

  useEffect(() => {
    if (!regressionModalOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setRegressionModalOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [regressionModalOpen, setRegressionModalOpen]);

  const primaryIndex = useMemo(
    () => liveRiskIndices.find(i => i.id === primaryId) ?? liveRiskIndices[0],
    [liveRiskIndices, primaryId]
  );
  const secondaryIndex = useMemo(
    () => liveRiskIndices.find(i => i.id === secondaryId) ?? liveRiskIndices[1] ?? liveRiskIndices[0],
    [liveRiskIndices, secondaryId]
  );

  const regression = useMemo(() => {
    if (!primaryIndex || !secondaryIndex) return null;
    return computeLinearRegression(primaryIndex, secondaryIndex, windowSteps);
  }, [primaryIndex, secondaryIndex, windowSteps]);

  const comparisonMatrix = useMemo(
    () => buildMultiIndexComparisonMatrix(liveRiskIndices, primaryIndex?.id || 's_sys', windowSteps),
    [liveRiskIndices, primaryIndex, windowSteps]
  );

  if (!regressionModalOpen || !regression || !primaryIndex || !secondaryIndex) {
    return null;
  }

  const yDecimals = secondaryIndex.id.toLowerCase().includes('doom') ? 6 : 4;
  const xDecimals = primaryIndex.id.toLowerCase().includes('doom') ? 6 : 4;

  const handleExportRegression = () => {
    const payload = {
      reportType: 'GIEN_RISK_REGRESSION_ANALYSIS',
      generatedAtUtc: new Date().toISOString(),
      windowSteps,
      regression: {
        primary: { id: regression.primaryId, symbol: regression.primarySymbol },
        target: { id: regression.secondaryId, symbol: regression.secondarySymbol },
        slope: regression.slope,
        intercept: regression.intercept,
        rSquared: regression.rSquared,
        pearsonR: regression.pearsonR,
        residualStdErr: regression.residualStdErr,
        projectedStepsToCeiling: regression.projectedStepsToCeiling,
        correlationLabel: regression.correlationLabel,
      },
      series: regression.points,
      pairwiseMatrix: comparisonMatrix,
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const filename = `GIEN-Regression-${regression.primarySymbol}-vs-${regression.secondarySymbol}.json`;
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    triggerExportToast('Risk Regression Analysis', 'JSON', filename);
  };

  return (
    <div
      className="fixed inset-0 z-[105] bg-black/80 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="risk-regression-modal-title"
      data-testid="risk-regression-modal"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-5 sm:p-6 space-y-5 font-sans"
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
          <div className="flex items-start gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 shrink-0">
              <GitCompare size={20} />
            </div>
            <div>
              <h2
                id="risk-regression-modal-title"
                className="text-lg font-bold text-white tracking-tight"
              >
                Risk Metrics Comparison &amp; Historical Regression Analysis
              </h2>
              <p className="text-xs font-mono text-gray-400 mt-0.5">
                Ordinary Least Squares (OLS) cross-index sensitivity, Pearson correlation, and statutory breach horizon
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportRegression}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/40 text-xs font-mono font-semibold transition-colors whitespace-nowrap"
            >
              <Download size={13} />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              data-testid="close-regression-modal-btn"
              onClick={() => setRegressionModalOpen(false)}
              aria-label="Close risk regression modal"
              className="p-1.5 rounded-lg bg-gray-950 hover:bg-gray-800 text-gray-300 hover:text-white border border-gray-800 transition-colors"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Selector Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-gray-950 border border-gray-800 rounded-xl p-3.5 font-mono text-xs">
          <div className="space-y-1 md:col-span-3">
            <label htmlFor="reg-primary-select" className="text-[10px] text-gray-400 uppercase block">
              Primary Regressor (X)
            </label>
            <select
              id="reg-primary-select"
              data-testid="regression-primary-select"
              value={primaryIndex.id}
              onChange={e => setPrimaryId(e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
            >
              {liveRiskIndices.map(idx => (
                <option key={idx.id} value={idx.id}>
                  {idx.symbol} — {idx.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 md:col-span-3">
            <label htmlFor="reg-secondary-select" className="text-[10px] text-gray-400 uppercase block">
              Target Index (Y)
            </label>
            <select
              id="reg-secondary-select"
              data-testid="regression-secondary-select"
              value={secondaryIndex.id}
              onChange={e => setSecondaryId(e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-cyan-500"
            >
              {liveRiskIndices.map(idx => (
                <option key={idx.id} value={idx.id}>
                  {idx.symbol} — {idx.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1 md:col-span-3">
            <span className="text-[10px] text-gray-400 uppercase block">History Window</span>
            <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-lg p-0.5">
              {([8, 12, 16] as const).map(steps => (
                <button
                  key={steps}
                  type="button"
                  onClick={() => setWindowSteps(steps)}
                  className={`flex-1 py-1.5 px-1.5 rounded text-[11px] font-bold transition-colors whitespace-nowrap ${
                    windowSteps === steps
                      ? 'bg-indigo-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {steps} Steps
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1 md:col-span-3">
            <span className="text-[10px] text-gray-400 uppercase block">Analysis View</span>
            <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-lg p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('REGRESSION')}
                className={`flex-1 py-1.5 px-2 rounded text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  activeTab === 'REGRESSION'
                    ? 'bg-cyan-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <TrendingUp size={12} />
                <span>OLS Fit</span>
              </button>
              <button
                type="button"
                data-testid="regression-matrix-tab-btn"
                onClick={() => setActiveTab('MATRIX')}
                className={`flex-1 py-1.5 px-2 rounded text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors whitespace-nowrap ${
                  activeTab === 'MATRIX'
                    ? 'bg-cyan-600 text-white'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <Table2 size={12} />
                <span>12-Idx Matrix</span>
              </button>
            </div>
          </div>
        </div>

        {/* OLS Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 block">OLS EQUATION (ŷ = mx + b)</span>
            <span
              data-testid="regression-equation-readout"
              className="text-sm font-bold text-indigo-300 block mt-0.5"
            >
              ŷ = {regression.slope.toFixed(3)}x {regression.intercept >= 0 ? '+' : '−'}{' '}
              {Math.abs(regression.intercept).toFixed(yDecimals)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 block">GOODNESS OF FIT (R²)</span>
            <span
              data-testid="regression-rsquared-readout"
              className="text-sm font-bold text-cyan-300 block mt-0.5"
            >
              R² = {(regression.rSquared * 100).toFixed(1)}% ({regression.rSquared.toFixed(4)})
            </span>
          </div>

          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 block">PEARSON CORRELATION (r)</span>
            <span className="text-sm font-bold text-white block mt-0.5">
              r = {regression.pearsonR >= 0 ? '+' : ''}
              {regression.pearsonR.toFixed(3)} · {regression.correlationLabel.replace(/_/g, ' ')}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 block">PROJECTED CEILING HORIZON</span>
            <span
              className={`text-sm font-bold block mt-0.5 ${
                regression.projectedStepsToCeiling === 0
                  ? 'text-red-400'
                  : regression.projectedStepsToCeiling !== null && regression.projectedStepsToCeiling <= 10
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }`}
            >
              {regression.projectedStepsToCeiling === 0
                ? 'BREACHED NOW'
                : regression.projectedStepsToCeiling !== null
                ? `~${regression.projectedStepsToCeiling} ticks to ceiling`
                : 'Flat / Declining Trend'}
            </span>
          </div>
        </div>

        {/* Main Analytical Content */}
        {activeTab === 'REGRESSION' ? (
          <div className="bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono text-gray-300">
              <span>
                Observed <strong className="text-cyan-300">{regression.secondarySymbol}</strong> vs. OLS Fitted{' '}
                <strong className="text-amber-300">ŷ({regression.primarySymbol})</strong> (Residual SE:{' '}
                {regression.residualStdErr.toFixed(yDecimals)})
              </span>
              <span className="text-[11px] text-gray-400 tabular-nums">
                Δ{regression.primarySymbol}: {regression.primaryDelta >= 0 ? '+' : ''}
                {regression.primaryDelta.toFixed(xDecimals)}
              </span>
            </div>

            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={regression.points} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
                  <XAxis
                    dataKey="label"
                    stroke="#6b7280"
                    tick={{ fill: '#9ca3af', fontSize: 10, fontFamily: 'monospace' }}
                  />
                  <YAxis
                    yAxisId="target"
                    stroke="#22d3ee"
                    tick={{ fill: '#67e8f9', fontSize: 10, fontFamily: 'monospace' }}
                    tickFormatter={(v: number) => v.toFixed(yDecimals > 4 ? 5 : 3)}
                    width={60}
                  />
                  <YAxis
                    yAxisId="primary"
                    orientation="right"
                    stroke="#818cf8"
                    tick={{ fill: '#a5b4fc', fontSize: 10, fontFamily: 'monospace' }}
                    tickFormatter={(v: number) => v.toFixed(xDecimals > 4 ? 5 : 3)}
                    width={58}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#030712',
                      borderColor: '#374151',
                      borderRadius: '0.75rem',
                      fontSize: '11px',
                      fontFamily: 'monospace',
                    }}
                    formatter={(val: unknown, name: unknown) => {
                      const num = Number(val);
                      const label = String(name);
                      const decimals = label.includes(regression.primarySymbol) && !label.includes('Fitted')
                        ? xDecimals
                        : yDecimals;
                      return [num.toFixed(decimals), label];
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
                  <Line
                    yAxisId="target"
                    type="monotone"
                    dataKey="secondaryValue"
                    name={`Observed ${regression.secondarySymbol}`}
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: '#22d3ee' }}
                    animationDuration={350}
                  />
                  <Line
                    yAxisId="target"
                    type="monotone"
                    dataKey="predictedSecondary"
                    name={`OLS Fitted ŷ (${regression.secondarySymbol})`}
                    stroke="#f59e0b"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    dot={false}
                    animationDuration={350}
                  />
                  <Line
                    yAxisId="primary"
                    type="monotone"
                    dataKey="primaryValue"
                    name={`Regressor ${regression.primarySymbol}`}
                    stroke="#818cf8"
                    strokeWidth={1.6}
                    dot={false}
                    animationDuration={350}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>
        ) : (
          <div className="bg-gray-950 border border-gray-800 rounded-xl overflow-x-auto">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead className="border-b border-gray-800 text-[10px] uppercase text-gray-400">
                <tr>
                  <th className="px-3.5 py-2.5">Index</th>
                  <th className="px-3.5 py-2.5 text-right">Live Value</th>
                  <th className="px-3.5 py-2.5 text-right">Ceiling</th>
                  <th className="px-3.5 py-2.5 text-right">Headroom</th>
                  <th className="px-3.5 py-2.5 text-right">Step Slope</th>
                  <th className="px-3.5 py-2.5 text-right">r vs {regression.primarySymbol}</th>
                  <th className="px-3.5 py-2.5 text-right">R²</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {comparisonMatrix.map(row => (
                  <tr key={row.id} className="hover:bg-gray-900/70 transition-colors">
                    <td className="px-3.5 py-2">
                      <span className="font-bold text-white block">{row.symbol}</span>
                      <span className="text-[10px] text-gray-400">{row.name}</span>
                    </td>
                    <td className="px-3.5 py-2 text-right font-semibold text-gray-200">
                      {row.currentValue.toFixed(row.decimals)}
                    </td>
                    <td className="px-3.5 py-2 text-right text-gray-400">
                      {row.threshold.toFixed(row.decimals)}
                    </td>
                    <td
                      className={`px-3.5 py-2 text-right font-bold ${
                        row.headroomPct < 0
                          ? 'text-red-400'
                          : row.headroomPct < 15
                          ? 'text-amber-300'
                          : 'text-emerald-400'
                      }`}
                    >
                      {row.headroomPct >= 0 ? `+${row.headroomPct}%` : `${row.headroomPct}%`}
                    </td>
                    <td className="px-3.5 py-2 text-right text-indigo-300">
                      {row.slopePerStep >= 0 ? '+' : ''}
                      {row.slopePerStep.toFixed(5)}
                    </td>
                    <td className="px-3.5 py-2 text-right text-cyan-300">
                      {row.pearsonWithPrimary >= 0 ? '+' : ''}
                      {row.pearsonWithPrimary.toFixed(3)}
                    </td>
                    <td className="px-3.5 py-2 text-right text-gray-200">
                      {(row.rSquaredWithPrimary * 100).toFixed(1)}%
                    </td>
                    <td className="px-3.5 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setSecondaryId(row.id);
                          setActiveTab('REGRESSION');
                        }}
                        className="px-2 py-1 rounded bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 text-[10px] font-semibold whitespace-nowrap"
                      >
                        Compare
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
};
