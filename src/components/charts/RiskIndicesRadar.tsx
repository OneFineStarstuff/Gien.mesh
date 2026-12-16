import React, { useState } from 'react';
import { RiskIndexItem } from '../../types/index.ts';
import {
  evaluateRadarStatusRings,
  getIndexBreachSeverity,
  getSeverityColor,
  normalizeRiskValue,
} from '../../utils/riskRadarStatus.ts';

export interface RiskIndicesRadarProps {
  indices: RiskIndexItem[];
  size?: number;
  onSelectIndex?: (index: RiskIndexItem) => void;
}

function wrapSvgLines(text: string, maxChars = 34, maxLines = 2): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxChars) {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word.slice(0, maxChars - 1) + '…');
        current = '';
      }
      if (lines.length >= maxLines) break;
    } else {
      current = candidate;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    const last = lines[maxLines - 1];
    lines[maxLines - 1] =
      last.length >= maxChars - 1 ? `${last.slice(0, maxChars - 2)}…` : `${last}…`;
  }

  return lines.length > 0 ? lines : ['Systemic telemetry metric'];
}

/**
 * Dedicated raw-SVG Risk Indices Radar visualization for RiskIndicesPage.
 * Plots all 12 normalized systemic risk indices (S_sys, G-SRI, C-SRI, etc.) on a 0-1 scale
 * with dynamic node position updates, color-coded status rings tied to threshold breaches,
 * and SVG-based hover tooltips displaying exact values, thresholds, and descriptions.
 */
export const RiskIndicesRadar: React.FC<RiskIndicesRadarProps> = ({
  indices,
  size = 410,
  onSelectIndex,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (indices.length < 3) return null;

  const total = indices.length;
  const center = size / 2;
  const radius = center - 64;
  const angleStep = (Math.PI * 2) / total;
  const ringEvaluation = evaluateRadarStatusRings(indices, [0.25, 0.5, 0.75, 1.0]);

  const plottedNodes = indices.map((item, i) => {
    const normalized = normalizeRiskValue(item.value, item.threshold);
    const thresholdNorm = normalizeRiskValue(item.threshold, item.threshold);
    const angle = i * angleStep - Math.PI / 2;
    const r = normalized * radius;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    const labelDist = radius + 24;
    const lx = center + labelDist * Math.cos(angle);
    const ly = center + labelDist * Math.sin(angle);
    const spokeX = center + radius * Math.cos(angle);
    const spokeY = center + radius * Math.sin(angle);
    const breachSeverity = getIndexBreachSeverity(item);

    return {
      item,
      normalized,
      thresholdNorm,
      breachSeverity,
      x,
      y,
      lx,
      ly,
      spokeX,
      spokeY,
    };
  });

  const valuePolygonPoints = plottedNodes
    .map(n => `${n.x.toFixed(1)},${n.y.toFixed(1)}`)
    .join(' ');

  const thresholdPolygonPoints = plottedNodes
    .map((n, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const r = n.thresholdNorm * radius;
      return `${(center + r * Math.cos(angle)).toFixed(1)},${(center + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

  const activeNode = hoveredId ? plottedNodes.find(n => n.item.id === hoveredId) : null;
  const overlayStroke =
    ringEvaluation.overallSeverity === 'CRITICAL'
      ? '#f43f5e'
      : ringEvaluation.overallSeverity === 'ELEVATED'
      ? '#f59e0b'
      : '#38bdf8';

  const getNodeAccent = (item: RiskIndexItem) => {
    const sev = getIndexBreachSeverity(item);
    const palette = getSeverityColor(sev);
    return {
      severity: sev,
      color: palette.stroke,
      pillBg: palette.pillBg,
      pillText: palette.pillText,
    };
  };

  return (
    <div
      data-testid="risk-indices-radar"
      data-overall-severity={ringEvaluation.overallSeverity}
      className="w-full flex flex-col items-center justify-center relative"
    >
      <div
        data-testid="systemic-risk-radar-chart"
        className="relative w-full flex items-center justify-center"
      >
        <svg
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={`Risk Constellation normalized ${total}-index radar chart (RiskIndicesRadar)`}
          style={{ maxWidth: `${size}px` }}
          className="w-full h-auto overflow-visible"
        >
          <title>{`RiskIndicesRadar — ${total} Systemic Risk Indices (0.0–1.0 Scale) — Status: ${ringEvaluation.overallSeverity}`}</title>
          <defs>
            <radialGradient id="riskIndicesRadarFill" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={overlayStroke} stopOpacity="0.38" />
              <stop offset="100%" stopColor={overlayStroke} stopOpacity="0.06" />
            </radialGradient>
          </defs>

          {/* Concentric 0.25–1.00 color-coded status rings */}
          {ringEvaluation.concentricRings.map((ring) => {
            const pts = indices
              .map((_, i) => {
                const angle = i * angleStep - Math.PI / 2;
                const r = ring.level * radius;
                return `${(center + r * Math.cos(angle)).toFixed(1)},${(center + r * Math.sin(angle)).toFixed(1)}`;
              })
              .join(' ');

            return (
              <g
                key={`ring-${ring.level}`}
                data-testid={`radar-concentric-ring-${ring.level.toFixed(2)}`}
                data-ring-severity={ring.severity}
              >
                <polygon
                  points={pts}
                  fill="none"
                  stroke={ring.stroke}
                  strokeOpacity={ring.strokeOpacity}
                  strokeWidth={ring.strokeWidth}
                  strokeDasharray={ring.dashArray}
                  style={{ transition: 'stroke 300ms ease-out, stroke-opacity 300ms ease-out' }}
                />
                <text
                  x={center + 4}
                  y={center - ring.level * radius + 10}
                  fill={ring.severity === 'CRITICAL' ? '#fca5a5' : ring.severity === 'ELEVATED' ? '#fcd34d' : '#6b7280'}
                  fontSize="9"
                  fontFamily="JetBrains Mono"
                >
                  {ring.level.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Axis spokes & labels */}
          {plottedNodes.map(({ item, breachSeverity, spokeX, spokeY, lx, ly }) => {
            const isHovered = hoveredId === item.id;
            const labelColor = isHovered
              ? '#ffffff'
              : breachSeverity === 'CRITICAL'
              ? '#fca5a5'
              : breachSeverity === 'ELEVATED'
              ? '#fcd34d'
              : '#9ca3af';
            return (
              <g key={`axis-${item.id}`} data-radar-axis={item.symbol}>
                <line
                  x1={center}
                  y1={center}
                  x2={spokeX}
                  y2={spokeY}
                  stroke={
                    isHovered
                      ? '#818cf8'
                      : breachSeverity === 'CRITICAL'
                      ? '#7f1d1d'
                      : breachSeverity === 'ELEVATED'
                      ? '#78350f'
                      : '#374151'
                  }
                  strokeWidth={isHovered ? '1.6' : '1'}
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fill={labelColor}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="JetBrains Mono"
                  data-risk-index={item.symbol}
                  tabIndex={0}
                  className="select-none cursor-pointer focus:outline-none"
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(item.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => onSelectIndex?.(item)}
                >
                  {item.symbol}
                </text>
              </g>
            );
          })}

          {/* Regulatory Threshold Boundary */}
          <polygon
            points={thresholdPolygonPoints}
            fill="none"
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Normalized Telemetry Polygon */}
          <polygon
            data-testid="radar-telemetry-polygon"
            points={valuePolygonPoints}
            fill="url(#riskIndicesRadarFill)"
            stroke={overlayStroke}
            strokeWidth="2.5"
            style={{ transition: 'all 280ms ease-out' }}
          />

          {/* Interactive SVG Data Nodes with Color-Coded Per-Node Status Rings */}
          {plottedNodes.map(({ item, normalized, breachSeverity, x, y }) => {
            const isHovered = hoveredId === item.id;
            const { color: nodeColor } = getNodeAccent(item);
            const statusRingRadius = breachSeverity === 'CRITICAL' ? 9.5 : breachSeverity === 'ELEVATED' ? 8 : 6.5;

            return (
              <g key={`node-${item.id}`}>
                <circle
                  data-testid={`radar-status-ring-${item.symbol}`}
                  data-status-ring={breachSeverity}
                  cx={x}
                  cy={y}
                  r={isHovered ? statusRingRadius + 2.5 : statusRingRadius}
                  fill="none"
                  stroke={nodeColor}
                  strokeWidth={breachSeverity === 'CRITICAL' ? '1.75' : '1.25'}
                  strokeOpacity={breachSeverity === 'NOMINAL' ? '0.45' : '0.85'}
                  strokeDasharray={breachSeverity === 'CRITICAL' ? '3 2' : undefined}
                  style={{ transition: 'all 280ms ease-out' }}
                />
                <circle
                  cx={x}
                  cy={y}
                  r="12"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onClick={() => onSelectIndex?.(item)}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? '6' : '4.2'}
                  fill={nodeColor}
                  stroke="#030712"
                  strokeWidth="1.8"
                  data-testid={`radar-node-${item.symbol}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.symbol} (${item.name}): exact value ${item.value}, normalized ${normalized.toFixed(2)}, threshold ${item.threshold}, status ${item.status}`}
                  className="cursor-pointer focus:outline-none"
                  style={{ transition: 'all 280ms ease-out' }}
                  onMouseEnter={() => setHoveredId(item.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  onFocus={() => setHoveredId(item.id)}
                  onBlur={() => setHoveredId(null)}
                  onClick={() => onSelectIndex?.(item)}
                >
                  <title>{`${item.symbol}: ${item.value} | Normalized: ${normalized.toFixed(2)} | Ceiling: ${item.threshold} | Status: ${item.status}`}</title>
                </circle>
              </g>
            );
          })}

          <circle cx={center} cy={center} r="3" fill={overlayStroke} />

          {/* Pure SVG-based Hover Tooltip */}
          {activeNode && (() => {
            const accent = getNodeAccent(activeNode.item);
            const descLines = wrapSvgLines(
              activeNode.item.description || activeNode.item.name,
              34,
              2
            );
            const tipW = 236;
            const tipH = 74 + descLines.length * 13;
            const tx = Math.max(8, Math.min(size - tipW - 8, activeNode.x - tipW / 2));
            const preferBelow = activeNode.y < center;
            const rawTy = preferBelow ? activeNode.y + 15 : activeNode.y - tipH - 15;
            const ty = Math.max(8, Math.min(size - tipH - 8, rawTy));
            const exactLabel = `${activeNode.item.value}${activeNode.item.unit ? ` ${activeNode.item.unit}` : ''}`;

            return (
              <g
                data-testid="radar-node-tooltip"
                role="status"
                transform={`translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`}
                style={{ pointerEvents: 'none' }}
              >
                <rect
                  x={0}
                  y={0}
                  width={tipW}
                  height={tipH}
                  rx={10}
                  ry={10}
                  fill="#030712"
                  fillOpacity="0.96"
                  stroke={accent.color}
                  strokeOpacity="0.85"
                  strokeWidth="1.5"
                />
                <text
                  x={10}
                  y={18}
                  fill="#a5b4fc"
                  fontSize="11.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {activeNode.item.symbol}
                </text>
                <rect
                  x={tipW - 78}
                  y={7}
                  width={68}
                  height={16}
                  rx={4}
                  fill={accent.pillBg}
                  stroke={accent.color}
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
                <text
                  x={tipW - 44}
                  y={18}
                  textAnchor="middle"
                  fill={accent.pillText}
                  fontSize="8.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {activeNode.item.status}
                </text>
                <line x1={10} y1={27} x2={tipW - 10} y2={27} stroke="#1f2937" strokeWidth="1" />
                <text x={10} y={40} fill="#9ca3af" fontSize="10" fontFamily="JetBrains Mono">
                  Exact Value:
                </text>
                <text
                  x={tipW - 10}
                  y={40}
                  textAnchor="end"
                  fill="#ffffff"
                  fontSize="10.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {exactLabel}
                </text>
                <text x={10} y={54} fill="#9ca3af" fontSize="9.5" fontFamily="JetBrains Mono">
                  {`Norm (0-1): ${activeNode.normalized.toFixed(3)}`}
                </text>
                <text
                  x={tipW - 10}
                  y={54}
                  textAnchor="end"
                  fill="#67e8f9"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono"
                >
                  {`Ceiling: ${activeNode.item.threshold}`}
                </text>
                <line x1={10} y1={61} x2={tipW - 10} y2={61} stroke="#1f2937" strokeWidth="1" />
                {descLines.map((line, lIdx) => (
                  <text
                    key={`tip-desc-${lIdx}`}
                    x={10}
                    y={74 + lIdx * 13}
                    fill="#d1d5db"
                    fontSize="9.5"
                    fontFamily="Inter, sans-serif"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })()}
        </svg>
      </div>

      {activeNode ? (
        <div
          data-testid="radar-hover-summary"
          className="mt-2 px-3 py-1.5 rounded-lg bg-gray-950 border border-indigo-500/40 text-[11px] font-mono text-gray-200 flex flex-wrap items-center justify-center gap-3 tabular-nums"
        >
          <span className="font-bold text-indigo-300">{activeNode.item.symbol}</span>
          <span>Exact: {activeNode.item.value}</span>
          <span className="text-cyan-300">Norm (0–1): {activeNode.normalized.toFixed(3)}</span>
          <span>Ceiling: {activeNode.item.threshold}</span>
          <span className="text-gray-300">Status: {activeNode.item.status}</span>
        </div>
      ) : (
        <div className="mt-2 px-3 py-1.5 text-[11px] font-mono text-gray-400">
          Hover any SVG node to inspect exact risk index value &amp; 0–1 normalization
        </div>
      )}

      <div
        data-testid="radar-breach-summary"
        className="mt-2 w-full px-3 py-2 rounded-lg bg-gray-900/70 border border-gray-800 text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 tabular-nums"
      >
        <div className="flex items-center gap-2">
          <span
            className="w-2.5 h-2.5 rounded-full border-2"
            style={{
              borderColor:
                ringEvaluation.overallSeverity === 'CRITICAL'
                  ? '#ef4444'
                  : ringEvaluation.overallSeverity === 'ELEVATED'
                  ? '#f59e0b'
                  : '#10b981',
            }}
          />
          <span className="text-gray-300">
            Status Rings:{' '}
            <strong
              className={
                ringEvaluation.overallSeverity === 'CRITICAL'
                  ? 'text-red-400'
                  : ringEvaluation.overallSeverity === 'ELEVATED'
                  ? 'text-amber-300'
                  : 'text-emerald-400'
              }
            >
              {ringEvaluation.overallSeverity}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px]">
          <span className="text-red-400">Breached: {ringEvaluation.breachedCount}</span>
          <span className="text-amber-300">Watch: {ringEvaluation.elevatedCount}</span>
          <span className="text-emerald-400">Nominal: {ringEvaluation.nominalCount}</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4 mt-2 text-[11px] font-mono text-gray-400">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 rounded" style={{ backgroundColor: overlayStroke }} />
          <span>Normalized State ({total} Indices)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-red-500" />
          <span>Statutory Threshold Boundary</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-emerald-500" />
          <span>Nominal</span>
          <span className="w-2.5 h-2.5 rounded-full border border-amber-500 ml-1" />
          <span>Watch</span>
          <span className="w-2.5 h-2.5 rounded-full border border-red-500 ml-1" />
          <span>Breach Ring</span>
        </div>
      </div>
    </div>
  );
};

