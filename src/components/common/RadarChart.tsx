import React, { useState } from 'react';
import { RiskIndexItem, Status } from '../../types/index.ts';

export interface NormalizedRadarDatum {
  id?: string;
  label: string;
  name?: string;
  description?: string;
  value: number;
  threshold?: number;
  unit?: string;
  status?: Status;
  color?: string;
}

interface RadarChartProps {
  indices?: RiskIndexItem[];
  data?: NormalizedRadarDatum[];
  size?: number;
  overlayColor?: string;
  title?: string;
}

interface NormalizedPointMeta {
  id: string;
  label: string;
  name: string;
  description: string;
  value: number;
  normalized: number;
  thresholdNormalized: number;
  thresholdLabel: string;
  unit?: string;
  status: Status;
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

  return lines.length > 0 ? lines : ['Normalized systemic risk metric'];
}

export const RadarChart: React.FC<RadarChartProps> = ({
  indices,
  data,
  size = 430,
  overlayColor,
  title,
}) => {
  const [hoveredSymbol, setHoveredSymbol] = useState<string | null>(null);

  const normalizedSource: NormalizedPointMeta[] = React.useMemo(() => {
    if (data && data.length > 0) {
      return data.map((item, idx) => {
        const hasThreshold = typeof item.threshold === 'number' && item.threshold > 0;
        const ceiling = hasThreshold ? (item.threshold as number) * 1.6 : 1.0;
        const normalized = Math.max(0, Math.min(1.0, item.value / ceiling));
        const thresholdNormalized = hasThreshold
          ? Math.max(0, Math.min(1.0, (item.threshold as number) / ceiling))
          : 0.75;
        const computedStatus: Status =
          item.status ||
          (normalized >= thresholdNormalized
            ? 'CRITICAL'
            : normalized >= thresholdNormalized * 0.8
            ? 'ELEVATED'
            : 'NOMINAL');

        return {
          id: item.id || `radar-${idx}-${item.label}`,
          label: item.label,
          name: item.name || item.label,
          description:
            item.description ||
            `${item.name || item.label} normalized ratio relative to supervisory threshold`,
          value: item.value,
          normalized,
          thresholdNormalized,
          thresholdLabel: hasThreshold ? String(item.threshold) : '0.75 (Norm)',
          unit: item.unit,
          status: computedStatus,
        };
      });
    }

    return (indices || []).map((item) => {
      const ceiling = item.threshold > 0 ? item.threshold * 1.6 : 1.0;
      const normalized = Math.max(0, Math.min(1.0, item.value / ceiling));
      const thresholdNormalized = Math.max(0, Math.min(1.0, item.threshold / ceiling));
      return {
        id: item.id,
        label: item.symbol,
        name: item.name,
        description: item.description || item.name,
        value: item.value,
        normalized,
        thresholdNormalized,
        thresholdLabel: String(item.threshold),
        unit: item.unit,
        status: item.status,
      };
    });
  }, [data, indices]);

  const total = normalizedSource.length;
  if (total < 3) return null;

  const center = size / 2;
  const radius = center - 64;
  const angleStep = (Math.PI * 2) / total;
  const levels = [0.25, 0.5, 0.75, 1.0];
  const gradId = React.useId().replace(/:/g, '');

  const hasBreach = normalizedSource.some(
    (item) => item.normalized >= item.thresholdNormalized || item.status === 'CRITICAL'
  );
  const hasElevated = normalizedSource.some(
    (item) =>
      (item.thresholdNormalized > 0 && item.normalized / item.thresholdNormalized >= 0.8) ||
      item.status === 'ELEVATED'
  );
  const resolvedOverlayColor =
    overlayColor ?? (hasBreach ? '#ef4444' : hasElevated ? '#f59e0b' : '#10b981');

  const valuePoints = normalizedSource.map((item, i) => {
    const r = item.normalized * radius;
    const angle = i * angleStep - Math.PI / 2;
    const x = center + r * Math.cos(angle);
    const y = center + r * Math.sin(angle);
    return { x, y, item };
  });

  const thresholdPoints = normalizedSource
    .map((item, i) => {
      const r = item.thresholdNormalized * radius;
      const angle = i * angleStep - Math.PI / 2;
      return `${(center + r * Math.cos(angle)).toFixed(1)},${(center + r * Math.sin(angle)).toFixed(1)}`;
    })
    .join(' ');

  const currentPolyline = valuePoints.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const hoveredPoint = hoveredSymbol ? valuePoints.find(p => p.item.label === hoveredSymbol) : null;

  const getThresholdStatusInfo = (item: NormalizedPointMeta) => {
    const ratioPct = item.thresholdNormalized > 0 ? (item.normalized / item.thresholdNormalized) * 100 : 0;
    if (item.normalized >= item.thresholdNormalized || item.status === 'CRITICAL') {
      return {
        label: 'THRESHOLD BREACH (CRITICAL)',
        badgeClass: 'bg-red-500/20 text-red-300 border-red-500/40',
        strokeColor: '#ef4444',
        pillBg: '#450a0a',
        pillText: '#fca5a5',
        ratioPct,
      };
    }
    if (ratioPct >= 80 || item.status === 'ELEVATED') {
      return {
        label: 'APPROACHING LIMIT (ELEVATED)',
        badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        strokeColor: '#f59e0b',
        pillBg: '#451a03',
        pillText: '#fcd34d',
        ratioPct,
      };
    }
    return {
      label: 'WITHIN CEILING (NOMINAL)',
      badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
      strokeColor: '#10b981',
      pillBg: '#064e3b',
      pillText: '#6ee7b7',
      ratioPct,
    };
  };

  const hoveredStatus = hoveredPoint ? getThresholdStatusInfo(hoveredPoint.item) : null;

  return (
    <div
      className="w-full flex flex-col items-center justify-center relative"
      data-testid="systemic-risk-radar-chart"
    >
      <div className="relative w-full flex items-center justify-center">
        <svg
          viewBox={`0 0 ${size} ${size}`}
          role="img"
          aria-label={title || `Risk Constellation normalized ${total}-index radar chart`}
          style={{ maxWidth: `${size}px` }}
          className="w-full h-auto overflow-visible"
        >
          <title>{title || `Risk Constellation — Normalized ${total}-Index Radar (0.0–1.0 Scale)`}</title>
          <defs>
            <radialGradient id={`radarGlow-${gradId}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={resolvedOverlayColor} stopOpacity="0.36" />
              <stop offset="100%" stopColor={resolvedOverlayColor} stopOpacity="0.06" />
            </radialGradient>
          </defs>

          {/* Concentric spider-web rings (0.25 - 1.00) */}
          {levels.map((lvl, index) => {
            const ringPoints = normalizedSource
              .map((_, i) => {
                const r = lvl * radius;
                const angle = i * angleStep - Math.PI / 2;
                return `${(center + r * Math.cos(angle)).toFixed(1)},${(center + r * Math.sin(angle)).toFixed(1)}`;
              })
              .join(' ');

            return (
              <g key={`ring-${index}`}>
                <polygon
                  points={ringPoints}
                  fill="none"
                  stroke="#1f2937"
                  strokeWidth={index === levels.length - 1 ? '1.5' : '1'}
                  strokeDasharray={index < levels.length - 1 ? '3 3' : undefined}
                />
                <text
                  x={center + 4}
                  y={center - lvl * radius + 10}
                  fill="#6b7280"
                  fontSize="9"
                  fontFamily="JetBrains Mono"
                >
                  {lvl.toFixed(2)}
                </text>
              </g>
            );
          })}

          {/* Axis spokes & labels */}
          {normalizedSource.map((item, i) => {
            const angle = i * angleStep - Math.PI / 2;
            const x2 = center + radius * Math.cos(angle);
            const y2 = center + radius * Math.sin(angle);
            const labelDist = radius + 24;
            const lx = center + labelDist * Math.cos(angle);
            const ly = center + labelDist * Math.sin(angle);
            const isHovered = hoveredSymbol === item.label;
            const nodeStatus = getThresholdStatusInfo(item);

            return (
              <g key={`axis-${item.id}`} data-radar-axis={item.label}>
                <line
                  x1={center}
                  y1={center}
                  x2={x2}
                  y2={y2}
                  stroke={isHovered ? nodeStatus.strokeColor : '#374151'}
                  strokeWidth={isHovered ? '1.6' : '1'}
                />
                <text
                  x={lx}
                  y={ly + 3}
                  textAnchor="middle"
                  fill={isHovered ? nodeStatus.pillText : '#9ca3af'}
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="JetBrains Mono"
                  data-risk-index={item.label}
                  tabIndex={0}
                  className="select-none cursor-help focus:outline-none"
                  onMouseEnter={() => setHoveredSymbol(item.label)}
                  onMouseLeave={() => setHoveredSymbol(null)}
                  onFocus={() => setHoveredSymbol(item.label)}
                  onBlur={() => setHoveredSymbol(null)}
                >
                  {item.label}
                </text>
              </g>
            );
          })}

          {/* Threshold Limit Boundary */}
          <polygon
            points={thresholdPoints}
            fill="none"
            stroke="#ef4444"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />

          {/* Threshold Color-Coded Risk-State Overlay Polygon */}
          <polygon
            points={currentPolyline}
            fill={`url(#radarGlow-${gradId})`}
            stroke={resolvedOverlayColor}
            strokeWidth="2.5"
          />

          {/* Interactive Data Nodes color-coded relative to threshold */}
          {valuePoints.map(({ x, y, item }) => {
            const isHovered = hoveredSymbol === item.label;
            const statusInfo = getThresholdStatusInfo(item);
            const fillColor = statusInfo.strokeColor;
            return (
              <g key={`pt-${item.label}`}>
                {isHovered && (
                  <circle
                    cx={x}
                    cy={y}
                    r="10"
                    fill="none"
                    stroke={fillColor}
                    strokeWidth="1.5"
                    strokeOpacity="0.65"
                  />
                )}
                <circle
                  cx={x}
                  cy={y}
                  r="12"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredSymbol(item.label)}
                  onMouseLeave={() => setHoveredSymbol(null)}
                />
                <circle
                  cx={x}
                  cy={y}
                  r={isHovered ? '6.5' : '4.5'}
                  fill={fillColor}
                  stroke="#030712"
                  strokeWidth="2"
                  data-testid={`radar-node-${item.label}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${item.label} (${item.name}): value ${item.value}, threshold ${item.thresholdLabel}, status ${item.status}`}
                  className="cursor-pointer transition-all focus:outline-none"
                  onMouseEnter={() => setHoveredSymbol(item.label)}
                  onMouseLeave={() => setHoveredSymbol(null)}
                  onFocus={() => setHoveredSymbol(item.label)}
                  onBlur={() => setHoveredSymbol(null)}
                >
                  <title>{`${item.label}: ${item.value} | Status: ${item.status} (Ceiling: ${item.thresholdLabel}, Norm: ${item.normalized.toFixed(2)})`}</title>
                </circle>
              </g>
            );
          })}

          <circle cx={center} cy={center} r="3" fill={resolvedOverlayColor} />

          {/* Pure SVG-based Node Hover Tooltip with Exact Value & Brief Description */}
          {hoveredPoint && hoveredStatus && (() => {
            const descLines = wrapSvgLines(hoveredPoint.item.description, 34, 2);
            const tipW = 236;
            const tipH = 74 + descLines.length * 13;
            const tx = Math.max(8, Math.min(size - tipW - 8, hoveredPoint.x - tipW / 2));
            const preferBelow = hoveredPoint.y < center;
            const rawTy = preferBelow ? hoveredPoint.y + 15 : hoveredPoint.y - tipH - 15;
            const ty = Math.max(8, Math.min(size - tipH - 8, rawTy));
            const exactLabel = `${hoveredPoint.item.value}${hoveredPoint.item.unit ? ` ${hoveredPoint.item.unit}` : ''}`;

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
                  stroke={hoveredStatus.strokeColor}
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
                  {hoveredPoint.item.label}
                </text>
                <rect
                  x={tipW - 78}
                  y={7}
                  width={68}
                  height={16}
                  rx={4}
                  fill={hoveredStatus.pillBg}
                  stroke={hoveredStatus.strokeColor}
                  strokeOpacity="0.65"
                  strokeWidth="1"
                />
                <text
                  x={tipW - 44}
                  y={18}
                  textAnchor="middle"
                  fill={hoveredStatus.pillText}
                  fontSize="8.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono"
                >
                  {hoveredPoint.item.status}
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
                  {`Norm: ${hoveredPoint.item.normalized.toFixed(2)} / 1.00`}
                </text>
                <text
                  x={tipW - 10}
                  y={54}
                  textAnchor="end"
                  fill="#67e8f9"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono"
                >
                  {`Ceiling: ${hoveredPoint.item.thresholdLabel}`}
                </text>
                <line x1={10} y1={61} x2={tipW - 10} y2={61} stroke="#1f2937" strokeWidth="1" />
                {descLines.map((line, lIdx) => (
                  <text
                    key={`radar-tip-desc-${lIdx}`}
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

      {hoveredPoint && hoveredStatus ? (
        <div
          data-testid="radar-hover-summary"
          className="mt-2 px-3 py-1.5 rounded-lg bg-gray-950 border border-indigo-500/40 text-[11px] font-mono text-gray-200 flex flex-wrap items-center justify-center gap-3 tabular-nums"
        >
          <span className="font-bold text-indigo-300">{hoveredPoint.item.label}</span>
          <span>Value: {hoveredPoint.item.value}</span>
          <span>Ceiling: {hoveredPoint.item.thresholdLabel}</span>
          <span className="text-cyan-300">Norm: {hoveredPoint.item.normalized.toFixed(2)}</span>
          <span
            className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${hoveredStatus.badgeClass}`}
          >
            Status: {hoveredPoint.item.status} ({hoveredStatus.ratioPct.toFixed(0)}% of limit)
          </span>
        </div>
      ) : (
        <div className="mt-2 px-3 py-1.5 text-[11px] font-mono text-gray-400">
          Hover or focus any node or axis ({total} systemic indices normalized 0.0–1.0)
        </div>
      )}

      <div className="flex items-center gap-6 mt-2 text-xs font-mono text-gray-400">
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 rounded" style={{ backgroundColor: resolvedOverlayColor }} />
          <span>Current Telemetry ({total} Axes)</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3 h-0.5 border-t border-dashed border-red-500" />
          <span>Supervisory Threshold Limit</span>
        </div>
      </div>
    </div>
  );
};
