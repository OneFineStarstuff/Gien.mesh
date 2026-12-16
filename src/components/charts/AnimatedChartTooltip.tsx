import React from 'react';
import { motion } from 'framer-motion';

export interface AnimatedTooltipPayloadItem {
  name?: string | number;
  value?: string | number;
  color?: string;
  dataKey?: string | number;
}

export interface AnimatedChartTooltipProps {
  active?: boolean;
  payload?: AnimatedTooltipPayloadItem[];
  label?: string | number;
  labelFormatter?: (label: string | number) => string;
  valueFormatter?: (value: unknown, name: unknown, entry: AnimatedTooltipPayloadItem) => [string, string];
}

export const AnimatedChartTooltip: React.FC<AnimatedChartTooltipProps> = ({
  active,
  payload,
  label,
  labelFormatter,
  valueFormatter,
}) => {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const formattedLabel = labelFormatter ? labelFormatter(label ?? '') : String(label ?? '');

  return (
    <motion.div
      key={String(label ?? '')}
      initial={{ opacity: 0, scale: 0.96, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-xl bg-gray-950/95 border border-gray-700/80 shadow-xl px-3 py-2 font-mono text-[11px] backdrop-blur-md space-y-1.5 min-w-[175px]"
    >
      {formattedLabel && (
        <div className="text-[10px] font-bold text-gray-300 border-b border-gray-800 pb-1">
          {formattedLabel}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const [displayVal, displayName] = valueFormatter
            ? valueFormatter(entry.value, entry.name ?? entry.dataKey, entry)
            : [String(entry.value ?? ''), String(entry.name ?? entry.dataKey ?? '')];
          return (
            <div
              key={`${String(entry.dataKey ?? idx)}-${idx}`}
              className="flex items-center justify-between gap-3 tabular-nums"
            >
              <span className="flex items-center gap-1.5 text-gray-300 truncate max-w-[155px]">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: entry.color || '#818cf8' }}
                />
                <span className="truncate">{displayName}</span>
              </span>
              <span className="font-bold text-white shrink-0">{displayVal}</span>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};
