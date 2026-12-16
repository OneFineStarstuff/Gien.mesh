import React, { useId } from 'react';

interface SparklineChartProps {
  data: number[];
  color?: string;
  height?: number;
  width?: string | number;
  showPoints?: boolean;
  strokeWidth?: number;
  ariaLabel?: string;
}

export const SparklineChart: React.FC<SparklineChartProps> = ({
  data,
  color = '#6366f1',
  height = 36,
  strokeWidth = 2,
  ariaLabel = '24-hour metric trend sparkline',
}) => {
  const rawId = useId();
  const gradientId = `spark-grad-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (!data || data.length === 0) return null;

  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min === 0 ? 1 : max - min;
  const paddingY = 4;
  const graphHeight = 100 - paddingY * 2;

  const points = data.map((val, i) => {
    const x = (i / (data.length - 1 || 1)) * 100;
    const y = 100 - paddingY - ((val - min) / range) * graphHeight;
    return { x, y };
  });

  const polylinePoints = points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPath = `M ${points[0].x},100 L ${points.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' L ')} L ${points[points.length - 1].x},100 Z`;

  return (
    <div className="w-full flex items-center" style={{ height }}>
      <svg
        role="img"
        aria-label={ariaLabel}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="w-full h-full overflow-visible"
      >
        <title>{ariaLabel}</title>
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.25" />
            <stop offset="100%" stopColor={color} stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Gradient fill underneath curve */}
        <path d={areaPath} fill={`url(#${gradientId})`} />

        {/* Line stroke */}
        <polyline
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polylinePoints}
        />

        {/* Highlight latest point */}
        {points.length > 0 && (
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="3"
            fill={color}
            stroke="#030712"
            strokeWidth="1.5"
          />
        )}
      </svg>
    </div>
  );
};
