import React, { useState } from 'react';
import { ScenarioSimulationOutcome } from '../../utils/scenarioPlannerEngine.ts';

export interface TransitionRiskSvgChartProps {
  outcome: ScenarioSimulationOutcome;
  activeStepOverride?: number | null;
  onActiveStepChange?: (idx: number | null) => void;
}

const SVG_WIDTH = 640;
const SVG_HEIGHT = 270;
const PAD_LEFT = 52;
const PAD_RIGHT = 62;
const PAD_TOP = 22;
const PAD_BOTTOM = 44;
const PLOT_WIDTH = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
const MAX_Y = 0.6;
const MAX_PDOOM = 0.0012;

function yForValue(val: number): number {
  const clamped = Math.max(0, Math.min(MAX_Y, val));
  return PAD_TOP + PLOT_HEIGHT - (clamped / MAX_Y) * PLOT_HEIGHT;
}

function yForPDoom(val: number): number {
  const clamped = Math.max(0, Math.min(MAX_PDOOM, val));
  return PAD_TOP + PLOT_HEIGHT - (clamped / MAX_PDOOM) * PLOT_HEIGHT;
}

function xForStep(index: number, total: number): number {
  if (total <= 1) return PAD_LEFT + PLOT_WIDTH / 2;
  return PAD_LEFT + (index / (total - 1)) * PLOT_WIDTH;
}

export const TransitionRiskSvgChart: React.FC<TransitionRiskSvgChartProps> = ({
  outcome,
  activeStepOverride,
  onActiveStepChange,
}) => {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const [showCSri, setShowCSri] = useState<boolean>(true);
  const [showPDoom, setShowPDoom] = useState<boolean>(true);

  const count = outcome.steps.length;
  if (count === 0) return null;

  const sSysPts = outcome.sSysTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForValue(v),
    value: v,
  }));
  const gSriPts = outcome.gSriTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForValue(v),
    value: v,
  }));
  const cSriPts = outcome.cSriTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForValue(v),
    value: v,
  }));
  const pDoomPts = outcome.pDoomTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForPDoom(v),
    value: v,
  }));

  const toPolyline = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const ceilingY = yForValue(0.35);
  const crisisY = yForValue(0.5);
  const yTicks = [0, 0.15, 0.3, 0.45, 0.6];
  const pDoomTicks = [0, 0.0004, 0.0008, 0.0012];

  const resolvedHover = hoveredStep !== null ? hoveredStep : activeStepOverride ?? null;
  const activeIdx = resolvedHover !== null && resolvedHover < count ? resolvedHover : null;
  const peakGSri = Math.max(...outcome.gSriTrajectory);
  const peakPDoom = Math.max(...outcome.pDoomTrajectory);

  const setActive = (idx: number | null) => {
    setHoveredStep(idx);
    onActiveStepChange?.(idx);
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-gray-400">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-gray-200">
            SVG Systemic Risk Trajectory Projection (S_sys &amp; p(doom))
          </span>
          <button
            type="button"
            data-testid="toggle-pdoom-series"
            onClick={() => setShowPDoom((prev) => !prev)}
            aria-pressed={showPDoom}
            className={`px-2 py-0.5 rounded border text-[10px] transition-colors ${
              showPDoom
                ? 'bg-pink-500/15 text-pink-300 border-pink-500/40'
                : 'bg-gray-900 text-gray-500 border-gray-700'
            }`}
          >
            p(doom) {showPDoom ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            data-testid="toggle-csri-series"
            onClick={() => setShowCSri((prev) => !prev)}
            aria-pressed={showCSri}
            className={`px-2 py-0.5 rounded border text-[10px] transition-colors ${
              showCSri
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-gray-900 text-gray-500 border-gray-700'
            }`}
          >
            C-SRI {showCSri ? 'ON' : 'OFF'}
          </button>
        </div>
        <span
          data-testid="transition-peak-summary"
          className={`font-semibold tabular-nums ${
            outcome.peakRisk >= 0.35 ? 'text-amber-300' : 'text-emerald-400'
          }`}
        >
          Peak S_sys: {outcome.peakRisk.toFixed(3)} • Peak p(doom): {peakPDoom.toFixed(5)} • G-SRI: {peakGSri.toFixed(3)}
        </span>
      </div>

      <div className="w-full bg-black/70 rounded-xl border border-gray-800 p-3">
        <svg
          data-testid="transition-risk-svg-chart"
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label="Simulated S_sys, p(doom), G-SRI, and C-SRI risk trajectory SVG chart"
          className="w-full h-auto overflow-visible select-none"
        >
          <title>
            {`Governance Simulation Trajectory — Peak S_sys ${outcome.peakRisk.toFixed(3)}, Peak p(doom) ${peakPDoom.toFixed(6)}, Peak G-SRI ${peakGSri.toFixed(3)}`}
          </title>

          <defs>
            <linearGradient id="sSysAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Y-grid & axis ticks */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={`y-${tick}`}>
                <line
                  x1={PAD_LEFT}
                  y1={y}
                  x2={SVG_WIDTH - PAD_RIGHT}
                  y2={y}
                  stroke="#1f2937"
                  strokeWidth="1"
                  strokeDasharray={tick === 0 ? undefined : '2 3'}
                />
                <text
                  x={PAD_LEFT - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#9ca3af"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* 0.350 Statutory Threshold Line */}
          <line
            data-testid="svg-threshold-035"
            x1={PAD_LEFT}
            y1={ceilingY}
            x2={SVG_WIDTH - PAD_RIGHT}
            y2={ceilingY}
            stroke="#f59e0b"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
          <text
            x={SVG_WIDTH - PAD_RIGHT - 4}
            y={ceilingY - 5}
            textAnchor="end"
            fill="#fbbf24"
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
          >
            S_sys Ceiling (0.350)
          </text>

          {/* 0.500 Crisis Threshold Line */}
          <line
            data-testid="svg-threshold-050"
            x1={PAD_LEFT}
            y1={crisisY}
            x2={SVG_WIDTH - PAD_RIGHT}
            y2={crisisY}
            stroke="#ef4444"
            strokeWidth="1.25"
            strokeDasharray="5 4"
          />
          <text
            x={SVG_WIDTH - PAD_RIGHT - 4}
            y={crisisY - 5}
            textAnchor="end"
            fill="#f87171"
            fontSize="9.5"
            fontFamily="JetBrains Mono, monospace"
          >
            Crisis Threshold (0.500)
          </text>

          {/* Vertical step markers & X-axis labels */}
          {outcome.steps.map((stepLabel, idx) => {
            const x = xForStep(idx, count);
            const isHovered = activeIdx === idx;
            return (
              <g key={`step-${idx}`}>
                <line
                  x1={x}
                  y1={PAD_TOP}
                  x2={x}
                  y2={PAD_TOP + PLOT_HEIGHT}
                  stroke={isHovered ? '#4f46e5' : '#111827'}
                  strokeWidth={isHovered ? '1.5' : '1'}
                />
                <text
                  x={x}
                  y={SVG_HEIGHT - 14}
                  textAnchor="middle"
                  fill={isHovered ? '#e0e7ff' : '#9ca3af'}
                  fontSize="10"
                  fontWeight={isHovered ? '700' : '500'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {stepLabel}
                </text>
              </g>
            );
          })}

          {/* Right Y-axis ticks for p(doom) */}
          {showPDoom &&
            pDoomTicks.map((tick) => {
              const y = yForPDoom(tick);
              return (
                <text
                  key={`pdoom-y-${tick}`}
                  x={SVG_WIDTH - PAD_RIGHT + 6}
                  y={y + 3.5}
                  textAnchor="start"
                  fill="#f472b6"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.toFixed(4)}
                </text>
              );
            })}

          {/* Shaded Area under S_sys */}
          <polygon
            points={`${sSysPts[0].x.toFixed(1)},${(PAD_TOP + PLOT_HEIGHT).toFixed(1)} ${toPolyline(sSysPts)} ${sSysPts[sSysPts.length - 1].x.toFixed(1)},${(PAD_TOP + PLOT_HEIGHT).toFixed(1)}`}
            fill="url(#sSysAreaGrad)"
          />

          {/* C-SRI Trajectory (optional) */}
          {showCSri && (
            <polyline
              data-testid="svg-line-cSri"
              fill="none"
              stroke="#10b981"
              strokeWidth="1.8"
              points={toPolyline(cSriPts)}
            />
          )}

          {/* p(doom) Trajectory (right axis) */}
          {showPDoom && (
            <polyline
              data-testid="svg-line-pDoom"
              fill="none"
              stroke="#f472b6"
              strokeWidth="2.1"
              strokeDasharray="3 2"
              points={toPolyline(pDoomPts)}
            />
          )}

          {/* G-SRI Trajectory */}
          <polyline
            data-testid="svg-line-gSri"
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2.2"
            strokeDasharray="5 3"
            points={toPolyline(gSriPts)}
          />

          {/* S_sys Trajectory */}
          <polyline
            data-testid="svg-line-sSys"
            fill="none"
            stroke="#818cf8"
            strokeWidth="2.8"
            points={toPolyline(sSysPts)}
          />

          {/* Interactive Step Nodes */}
          {outcome.steps.map((stepLabel, idx) => {
            const sx = sSysPts[idx];
            const gx = gSriPts[idx];
            const cx = cSriPts[idx];
            const px = pDoomPts[idx];
            const isHovered = activeIdx === idx;
            const sSysBreach = sx.value >= 0.35;

            return (
              <g key={`nodes-${idx}`}>
                {/* Generous invisible hit column placed behind circles for effortless hover */}
                <rect
                  x={sx.x - 24}
                  y={PAD_TOP}
                  width={48}
                  height={PLOT_HEIGHT}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setActive(idx)}
                  onMouseLeave={() => setActive(null)}
                />
                {showCSri && (
                  <circle
                    cx={cx.x}
                    cy={cx.y}
                    r={isHovered ? 4.5 : 3.2}
                    fill="#34d399"
                    stroke="#030712"
                    strokeWidth="1.2"
                  />
                )}
                {showPDoom && (
                  <circle
                    data-testid={`svg-node-pDoom-${idx}`}
                    cx={px.x}
                    cy={px.y}
                    r={isHovered ? 4.8 : 3.4}
                    fill="#f472b6"
                    stroke="#030712"
                    strokeWidth="1.3"
                  />
                )}
                <circle
                  data-testid={`svg-node-gSri-${idx}`}
                  cx={gx.x}
                  cy={gx.y}
                  r={isHovered ? 5.2 : 3.8}
                  fill="#22d3ee"
                  stroke="#030712"
                  strokeWidth="1.4"
                />
                <circle
                  data-testid={`svg-node-sSys-${idx}`}
                  cx={sx.x}
                  cy={sx.y}
                  r={isHovered ? 6.5 : 4.8}
                  fill={sSysBreach ? '#f59e0b' : '#818cf8'}
                  stroke="#030712"
                  strokeWidth="1.8"
                  role="button"
                  tabIndex={0}
                  aria-label={`${stepLabel}: S_sys ${sx.value.toFixed(3)}, p(doom) ${px.value.toFixed(6)}, G-SRI ${gx.value.toFixed(3)}, C-SRI ${cx.value.toFixed(3)}`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setActive(idx)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(idx)}
                  onBlur={() => setActive(null)}
                  onClick={() => setActive(idx)}
                />
              </g>
            );
          })}

          {/* SVG Hover Tooltip */}
          {activeIdx !== null && (() => {
            const pt = sSysPts[activeIdx];
            const gPt = gSriPts[activeIdx];
            const cPt = cSriPts[activeIdx];
            const tipW = 198;
            const tipH = 74;
            const rawX = pt.x > SVG_WIDTH / 2 ? pt.x - tipW - 14 : pt.x + 14;
            const tx = Math.max(PAD_LEFT, Math.min(SVG_WIDTH - tipW - 8, rawX));
            const ty = Math.max(PAD_TOP, Math.min(PAD_TOP + PLOT_HEIGHT - tipH, pt.y - 34));

            return (
              <g
                data-testid="svg-trajectory-tooltip"
                transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}
                style={{ pointerEvents: 'none' }}
              >
                <rect
                  x={0}
                  y={0}
                  width={tipW}
                  height={tipH}
                  rx={8}
                  fill="#030712"
                  fillOpacity="0.96"
                  stroke="#6366f1"
                  strokeWidth="1.2"
                />
                <text
                  x={10}
                  y={17}
                  fill="#e0e7ff"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {outcome.steps[activeIdx]}
                </text>
                <text
                  x={10}
                  y={34}
                  fill="#a5b4fc"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`S_sys: ${pt.value.toFixed(3)}`}
                </text>
                <text
                  x={108}
                  y={34}
                  fill="#67e8f9"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`G-SRI: ${gPt.value.toFixed(3)}`}
                </text>
                <text
                  x={10}
                  y={50}
                  fill="#6ee7b7"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`C-SRI: ${cPt.value.toFixed(3)}`}
                </text>
                <text
                  x={10}
                  y={64}
                  fill="#f472b6"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`p(doom): ${outcome.pDoomTrajectory[activeIdx].toFixed(6)}`}
                </text>
              </g>
            );
          })()}
        </svg>

        {/* Legend & Active Readout */}
        <div className="mt-2 pt-2 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-4 text-gray-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 bg-indigo-400 rounded" />
              <span>S_sys (Systemic Risk)</span>
            </span>
            {showPDoom && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 border-t-2 border-dotted border-pink-400" />
                <span>p(doom) (Tail Risk)</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 border-t-2 border-dashed border-cyan-400" />
              <span>G-SRI (Global)</span>
            </span>
            {showCSri && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 bg-emerald-400 rounded" />
                <span>C-SRI (Contagion)</span>
              </span>
            )}
          </div>
          <span className="text-[10px] text-gray-400 tabular-nums">
            {activeIdx !== null
              ? `${outcome.steps[activeIdx]}: S_sys=${outcome.sSysTrajectory[activeIdx].toFixed(3)} • p(doom)=${outcome.pDoomTrajectory[activeIdx].toFixed(5)}`
              : 'Hover or focus any trajectory node for exact readings'}
          </span>
        </div>
      </div>
    </div>
  );
};
