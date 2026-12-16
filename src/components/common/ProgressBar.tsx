import React from 'react';

interface ProgressBarProps {
  label: string;
  value: number; // 0 to 100
  threshold?: number;
  showPercent?: boolean;
  color?: string;
  height?: string;
  subtext?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  label,
  value,
  threshold,
  showPercent = true,
  color,
  height = 'h-2',
  subtext,
}) => {
  const clampedValue = Math.min(100, Math.max(0, value));

  const defaultColor = clampedValue >= 90 
    ? 'bg-emerald-500' 
    : clampedValue >= 70 
    ? 'bg-indigo-500' 
    : clampedValue >= 40 
    ? 'bg-amber-500' 
    : 'bg-red-500';

  const barColor = color || defaultColor;

  return (
    <div className="w-full space-y-1.5 font-mono text-xs">
      <div className="flex justify-between items-center text-gray-300">
        <span className="font-medium text-gray-300 truncate">{label}</span>
        {showPercent && (
          <span className="font-bold text-white ml-2">{clampedValue}%</span>
        )}
      </div>

      <div className={`w-full bg-gray-800 rounded-full overflow-hidden relative ${height}`}>
        <div
          className={`${height} rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${clampedValue}%` }}
        />
        {threshold !== undefined && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-red-400 z-10"
            style={{ left: `${threshold}%` }}
            title={`Threshold: ${threshold}%`}
          />
        )}
      </div>

      {subtext && (
        <div className="text-[10px] text-gray-500 flex justify-between">
          <span>{subtext}</span>
          {threshold !== undefined && <span>Threshold: {threshold}%</span>}
        </div>
      )}
    </div>
  );
};
