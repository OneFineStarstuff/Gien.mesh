import React, { useState } from 'react';
import { DigitalTwinSimulationResult } from '../../utils/digitalTwinSimulator.ts';

export interface DigitalTwinTrajectorySvgChartProps {
  simulation: DigitalTwinSimulationResult;
}

const SVG_WIDTH = 660;
const SVG_HEIGHT = 276;
const PAD_LEFT = 54;
const PAD_RIGHT = 24;
const PAD_TOP = 24;
const PAD_BOTTOM = 44;
const PLOT_WIDTH = SVG_WIDTH - PAD_LEFT - PAD_RIGHT;
const PLOT_HEIGHT = SVG_HEIGHT - PAD_TOP - PAD_BOTTOM;
const MAX_Y = 0.85;

function yForValue(val: number): number {
  const clamped = Math.max(0, Math.min(MAX_Y, val));
  return PAD_TOP + PLOT_HEIGHT - (clamped / MAX_Y) * PLOT_HEIGHT;
}

function xForStep(index: number, total: number): number {
  if (total <= 1) return PAD_LEFT + PLOT_WIDTH / 2;
  return PAD_LEFT + (index / (total - 1)) * PLOT_WIDTH;
}

export const DigitalTwinTrajectorySvgChart: React.FC<DigitalTwinTrajectorySvgChartProps> = ({
  simulation,
}) => {
  const [hoveredStep, setHoveredStep] = useState<number | null>(null);
  const [showSecondary, setShowSecondary] = useState<boolean>(true);

  const count = simulation.timeLabels.length;
  if (count === 0) return null;

  const sSysPts = simulation.sSysTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForValue(v),
    value: v,
  }));
  const gSriPts = simulation.gSriTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForValue(v),
    value: v,
  }));
  const secPts = simulation.secondaryTrajectory.map((v, i) => ({
    x: xForStep(i, count),
    y: yForValue(v),
    value: v,
  }));

  const toPolyline = (pts: Array<{ x: number; y: number }>) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  const ceilingY = yForValue(0.35);
  const crisisY = yForValue(0.5);
  const yTicks = [0, 0.2, 0.4, 0.6, 0.8];
  const activeIdx = hoveredStep !== null && hoveredStep < count ? hoveredStep : null;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-gray-400">
        <div className="flex items-center gap-2">
          <span className="font-bold text-gray-200">
            Panel {simulation.panelNumber} Systemic Risk Trajectory ({simulation.presetLabel})
          </span>
          <button
            type="button"
            data-testid="toggle-dt-secondary-series"
            onClick={() => setShowSecondary((prev) => !prev)}
            aria-pressed={showSecondary}
            className={`px-2 py-0.5 rounded border text-[10px] transition-colors ${
              showSecondary
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-gray-900 text-gray-500 border-gray-700'
            }`}
          >
            {simulation.secondaryLabel} {showSecondary ? 'ON' : 'OFF'}
          </button>
        </div>

        <span
          data-testid="dt-chart-peak-summary"
          className={`font-semibold tabular-nums ${
            simulation.containmentStatus === 'BREACH_ESCALATED'
              ? 'text-red-400'
              : simulation.containmentStatus === 'ELEVATED_RECOVERY'
              ? 'text-amber-300'
              : 'text-emerald-400'
          }`}
        >
          Peak S_sys: {simulation.peakS_sys.toFixed(3)} · Recovery: {simulation.recoveryTimeLabel}
        </span>
      </div>

      <div className="w-full bg-black/75 rounded-xl border border-gray-800 p-3">
        <svg
          data-testid="digital-twin-svg-chart"
          viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
          role="img"
          aria-label={`Panel ${simulation.panelNumber} SVG risk trajectory for S_sys, G-SRI, and ${simulation.secondaryLabel}`}
          className="w-full h-auto overflow-visible select-none"
        >
          <title>
            {`Digital Twin Panel ${simulation.panelNumber}: Peak S_sys ${simulation.peakS_sys.toFixed(3)}, Recovery ${simulation.recoveryTimeLabel}`}
          </title>

          <defs>
            <linearGradient id="dtSSysGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6366f1" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Y grid */}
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

          {/* 0.350 Statutory Ceiling */}
          <line
            data-testid="dt-threshold-035"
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

          {/* 0.500 Crisis Threshold */}
          <line
            data-testid="dt-threshold-050"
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

          {/* Recovery Milestone Vertical Marker */}
          {simulation.recoveryStepIndex !== null && simulation.recoveryStepIndex > 0 && (
            <g data-testid="dt-recovery-marker">
              <line
                x1={xForStep(simulation.recoveryStepIndex, count)}
                y1={PAD_TOP}
                x2={xForStep(simulation.recoveryStepIndex, count)}
                y2={PAD_TOP + PLOT_HEIGHT}
                stroke="#10b981"
                strokeWidth="1.5"
                strokeDasharray="3 3"
              />
              <text
                x={xForStep(simulation.recoveryStepIndex, count)}
                y={PAD_TOP - 6}
                textAnchor="middle"
                fill="#34d399"
                fontSize="9.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                Recovered
              </text>
            </g>
          )}

          {/* X-axis step lines & labels */}
          {simulation.timeLabels.map((label, idx) => {
            const x = xForStep(idx, count);
            const isHovered = activeIdx === idx;
            return (
              <g key={`x-${idx}`}>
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
                  {label}
                </text>
              </g>
            );
          })}

          {/* Shaded area under S_sys */}
          <polygon
            points={`${sSysPts[0].x.toFixed(1)},${(PAD_TOP + PLOT_HEIGHT).toFixed(1)} ${toPolyline(
              sSysPts
            )} ${sSysPts[sSysPts.length - 1].x.toFixed(1)},${(PAD_TOP + PLOT_HEIGHT).toFixed(1)}`}
            fill="url(#dtSSysGrad)"
          />

          {/* Secondary Index Line */}
          {showSecondary && (
            <polyline
              data-testid="dt-line-secondary"
              fill="none"
              stroke="#10b981"
              strokeWidth="1.8"
              points={toPolyline(secPts)}
            />
          )}

          {/* G-SRI Line */}
          <polyline
            data-testid="dt-line-gsri"
            fill="none"
            stroke="#06b6d4"
            strokeWidth="2.2"
            strokeDasharray="5 3"
            points={toPolyline(gSriPts)}
          />

          {/* S_sys Line */}
          <polyline
            data-testid="dt-line-ssys"
            fill="none"
            stroke="#818cf8"
            strokeWidth="2.8"
            points={toPolyline(sSysPts)}
          />

          {/* Hit bands behind interactive step nodes */}
          {simulation.timeLabels.map((label, idx) => {
            const sx = sSysPts[idx];
            const gx = gSriPts[idx];
            const sec = secPts[idx];
            const isHovered = activeIdx === idx;
            const breach = sx.value >= 0.35;

            return (
              <g key={`node-${idx}`}>
                <rect
                  x={sx.x - 24}
                  y={PAD_TOP}
                  width={48}
                  height={PLOT_HEIGHT}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredStep(idx)}
                  onMouseLeave={() => setHoveredStep(null)}
                />
                {showSecondary && (
                  <circle
                    cx={sec.x}
                    cy={sec.y}
                    r={isHovered ? 4.4 : 3.2}
                    fill="#34d399"
                    stroke="#030712"
                    strokeWidth="1.2"
                  />
                )}
                <circle
                  cx={gx.x}
                  cy={gx.y}
                  r={isHovered ? 5 : 3.8}
                  fill="#22d3ee"
                  stroke="#030712"
                  strokeWidth="1.4"
                />
                <circle
                  data-testid={`dt-node-ssys-${idx}`}
                  cx={sx.x}
                  cy={sx.y}
                  r={isHovered ? 6.5 : 4.8}
                  fill={breach ? '#f59e0b' : '#818cf8'}
                  stroke="#030712"
                  strokeWidth="1.8"
                  role="button"
                  tabIndex={0}
                  aria-label={`${label}: S_sys ${sx.value.toFixed(3)}, G-SRI ${gx.value.toFixed(3)}, ${simulation.secondaryLabel} ${sec.value.toFixed(3)}`}
                  className="cursor-pointer focus:outline-none"
                  onMouseEnter={() => setHoveredStep(idx)}
                  onMouseLeave={() => setHoveredStep(null)}
                  onFocus={() => setHoveredStep(idx)}
                  onBlur={() => setHoveredStep(null)}
                  onClick={() => setHoveredStep(idx)}
                />
              </g>
            );
          })}

          {/* Hover/Focus SVG Tooltip */}
          {activeIdx !== null && (() => {
            const pt = sSysPts[activeIdx];
            const gPt = gSriPts[activeIdx];
            const secPt = secPts[activeIdx];
            const tipW = 196;
            const tipH = 68;
            const rawX = pt.x > SVG_WIDTH / 2 ? pt.x - tipW - 14 : pt.x + 14;
            const tx = Math.max(PAD_LEFT, Math.min(SVG_WIDTH - tipW - 8, rawX));
            const ty = Math.max(PAD_TOP, Math.min(PAD_TOP + PLOT_HEIGHT - tipH, pt.y - 30));

            return (
              <g
                data-testid="digital-twin-svg-tooltip"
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
                  {`Step ${simulation.timeLabels[activeIdx]} (Panel ${simulation.panelNumber})`}
                </text>
                <text
                  x={10}
                  y={35}
                  fill="#a5b4fc"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`S_sys: ${pt.value.toFixed(3)}`}
                </text>
                <text
                  x={106}
                  y={35}
                  fill="#67e8f9"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`G-SRI: ${gPt.value.toFixed(3)}`}
                </text>
                <text
                  x={10}
                  y={52}
                  fill="#6ee7b7"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`${simulation.secondaryLabel}: ${secPt.value.toFixed(3)}`}
                </text>
              </g>
            );
          })()}
        </svg>

        {/* Legend */}
        <div className="mt-2 pt-2 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
          <div className="flex flex-wrap items-center gap-4 text-gray-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 bg-indigo-400 rounded" />
              <span>S_sys (Composite)</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3.5 h-0.5 border-t-2 border-dashed border-cyan-400" />
              <span>G-SRI (Global)</span>
            </span>
            {showSecondary && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-0.5 bg-emerald-400 rounded" />
                <span>{simulation.secondaryLabel}</span>
              </span>
            )}
          </div>
          <span className="text-[10px] text-gray-400 tabular-nums">
            {activeIdx !== null
              ? `${simulation.timeLabels[activeIdx]}: S_sys=${simulation.sSysTrajectory[activeIdx].toFixed(3)} · G-SRI=${simulation.gSriTrajectory[activeIdx].toFixed(3)}`
              : 'Hover or focus any step node for telemetry readings'}
          </span>
        </div>
      </div>
    </div>
  );
};
