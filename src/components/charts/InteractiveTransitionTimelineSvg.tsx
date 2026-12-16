import React from 'react';
import { ScenarioSimulationOutcome } from '../../utils/scenarioPlannerEngine.ts';

export interface InteractiveTransitionTimelineSvgProps {
  scenarioType: string;
  sourcePhase: string;
  targetPhase: string;
  timelineMonths: number;
  outcome: ScenarioSimulationOutcome;
  selectedStepIndex: number | null;
  onSelectStep: (idx: number | null) => void;
  onApplyPreset: (preset: 'VI_DELTA_TO_VII' | 'OMEGA_GAR_DISSOLUTION') => void;
}

const SVG_W = 680;
const SVG_H = 128;
const TRACK_LEFT = 56;
const TRACK_RIGHT = 624;
const TRACK_Y = 58;

export const InteractiveTransitionTimelineSvg: React.FC<InteractiveTransitionTimelineSvgProps> = ({
  scenarioType,
  sourcePhase,
  targetPhase,
  timelineMonths,
  outcome,
  selectedStepIndex,
  onSelectStep,
  onApplyPreset,
}) => {
  const count = outcome.steps.length;
  const isDissolution = scenarioType === 'OMEGA_GAR_DISSOLUTION';

  return (
    <div
      data-testid="interactive-svg-timeline"
      className="bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-xs font-mono font-bold text-white block">
            Interactive SVG Governance Transition Timeline
          </span>
          <span className="text-[11px] font-mono text-gray-400">
            {isDissolution
              ? `Ω-GAR Dissolution Sequence · Horizon ${timelineMonths} Months`
              : `Phase ${sourcePhase} → Phase ${targetPhase} · Horizon ${timelineMonths} Months`}
          </span>
        </div>

        {/* One-click governance transition presets */}
        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
          <button
            type="button"
            data-testid="preset-phase-vi-to-vii"
            onClick={() => onApplyPreset('VI_DELTA_TO_VII')}
            className={`px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap ${
              !isDissolution && sourcePhase === 'VI-δ' && targetPhase === 'VII'
                ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                : 'bg-gray-900 text-gray-300 border-gray-700 hover:border-indigo-500/50'
            }`}
          >
            Phase VI-δ to VII
          </button>
          <button
            type="button"
            data-testid="preset-omega-gar-dissolution"
            onClick={() => onApplyPreset('OMEGA_GAR_DISSOLUTION')}
            className={`px-2.5 py-1 rounded-lg border transition-colors whitespace-nowrap ${
              isDissolution
                ? 'bg-purple-600 text-white border-purple-400 font-bold'
                : 'bg-gray-900 text-gray-300 border-gray-700 hover:border-purple-500/50'
            }`}
          >
            Ω-GAR Dissolution
          </button>
        </div>
      </div>

      <div className="w-full bg-black/70 border border-gray-800/90 rounded-lg p-2">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label="Interactive governance transition milestone timeline"
        >
          <title>Governance Transition Interactive SVG Timeline</title>

          {/* Base track */}
          <line
            x1={TRACK_LEFT}
            y1={TRACK_Y}
            x2={TRACK_RIGHT}
            y2={TRACK_Y}
            stroke="#334155"
            strokeWidth="3"
            strokeLinecap="round"
          />

          {/* Progress highlight up to selected step */}
          {(() => {
            const activeIdx =
              selectedStepIndex !== null && selectedStepIndex < count
                ? selectedStepIndex
                : count - 1;
            const endX =
              count <= 1
                ? TRACK_LEFT
                : TRACK_LEFT + (activeIdx / (count - 1)) * (TRACK_RIGHT - TRACK_LEFT);
            return (
              <line
                x1={TRACK_LEFT}
                y1={TRACK_Y}
                x2={endX}
                y2={TRACK_Y}
                stroke={isDissolution ? '#a855f7' : '#6366f1'}
                strokeWidth="3.5"
                strokeLinecap="round"
              />
            );
          })()}

          {/* Clickable Milestone Nodes */}
          {outcome.steps.map((label, idx) => {
            const x =
              count <= 1
                ? (TRACK_LEFT + TRACK_RIGHT) / 2
                : TRACK_LEFT + (idx / (count - 1)) * (TRACK_RIGHT - TRACK_LEFT);
            const sSysVal = outcome.sSysTrajectory[idx] ?? 0.24;
            const pDoomVal = outcome.pDoomTrajectory[idx] ?? 0.0005;
            const isSelected = selectedStepIndex === idx;
            const breached = sSysVal >= 0.35 || pDoomVal >= 0.001;

            return (
              <g
                key={`timeline-node-${idx}`}
                role="button"
                tabIndex={0}
                data-testid={`timeline-milestone-${idx}`}
                aria-label={`Inspect milestone ${label}: S_sys ${sSysVal.toFixed(3)}, p(doom) ${pDoomVal.toFixed(6)}`}
                className="cursor-pointer focus:outline-none"
                onClick={() => onSelectStep(isSelected ? null : idx)}
                onMouseEnter={() => onSelectStep(idx)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectStep(isSelected ? null : idx);
                  }
                }}
              >
                {isSelected && (
                  <circle
                    cx={x}
                    cy={TRACK_Y}
                    r={14}
                    fill={isDissolution ? '#a855f7' : '#6366f1'}
                    fillOpacity="0.22"
                  />
                )}
                <circle
                  cx={x}
                  cy={TRACK_Y}
                  r={isSelected ? 8.5 : 6.5}
                  fill={breached ? '#f59e0b' : isDissolution ? '#c084fc' : '#818cf8'}
                  stroke="#030712"
                  strokeWidth="2"
                />
                <text
                  x={x}
                  y={24}
                  textAnchor="middle"
                  fill={isSelected ? '#ffffff' : '#d1d5db'}
                  fontSize="10"
                  fontWeight={isSelected ? '700' : '500'}
                  fontFamily="JetBrains Mono, monospace"
                >
                  {label}
                </text>
                <text
                  x={x}
                  y={88}
                  textAnchor="middle"
                  fill="#a5b4fc"
                  fontSize="9"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`S:${sSysVal.toFixed(3)}`}
                </text>
                <text
                  x={x}
                  y={104}
                  textAnchor="middle"
                  fill="#f472b6"
                  fontSize="8.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {`p:${pDoomVal.toFixed(5)}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};
