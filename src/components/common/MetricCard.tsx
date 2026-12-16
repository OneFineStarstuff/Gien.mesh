import React from 'react';
import { Status } from '../../types/index.ts';
import { StatusBadge } from './StatusBadge.tsx';
import { SparklineChart } from './SparklineChart.tsx';
import { RiskIndexLabel } from './GlobalRiskIndexTooltip.tsx';
import { getRiskIndexRegulatoryMeta } from '../../data/riskIndexRegulatoryMeta.ts';
import { TrendingDown, TrendingUp, ChevronRight } from 'lucide-react';

interface MetricCardProps {
  label: string;
  symbol?: string;
  value: string | number;
  threshold?: number | string;
  status: Status;
  trend?: number[];
  unit?: string;
  subtext?: string;
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  symbol,
  value,
  threshold,
  status,
  trend,
  unit,
  subtext,
  onClick,
}) => {
  const isUp = trend && trend.length >= 2 ? trend[trend.length - 1] >= trend[trend.length - 2] : null;
  const regulatoryMeta = getRiskIndexRegulatoryMeta(symbol) ?? getRiskIndexRegulatoryMeta(label);

  const statusColors: Record<string, string> = {
    NOMINAL: '#10b981',
    COMPLIANT: '#10b981',
    VERIFIED: '#06b6d4',
    ELEVATED: '#f59e0b',
    PARTIAL: '#f59e0b',
    CRITICAL: '#ef4444',
    NON_COMPLIANT: '#ef4444',
    SAFEGUARD: '#a855f7',
    SEALED: '#8b5cf6',
  };

  const chartColor = statusColors[status.toUpperCase()] || '#6366f1';

  return (
    <div
      onClick={onClick}
      className={`group relative bg-gray-900/90 border border-gray-800 hover:border-indigo-500/50 rounded-xl p-4 transition-all duration-200 flex flex-col justify-between ${
        onClick ? 'cursor-pointer hover:shadow-lg hover:shadow-indigo-500/5 hover:-translate-y-0.5' : ''
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <div className="flex flex-col">
            <span className="text-[11px] font-mono text-gray-400 uppercase tracking-wider flex items-center gap-1.5">
              {regulatoryMeta ? (
                <RiskIndexLabel indexKey={regulatoryMeta.symbol}>
                  {symbol && <span className="text-indigo-400 font-semibold">{symbol}</span>}
                  <span>{label}</span>
                </RiskIndexLabel>
              ) : (
                <>
                  {symbol && <span className="text-indigo-400 font-semibold">{symbol}</span>}
                  {label}
                </>
              )}
            </span>
            {threshold !== undefined && (
              <span className="text-[10px] font-mono text-gray-500 mt-0.5 tabular-nums">
                Limit: {typeof threshold === 'number' ? `< ${threshold}` : threshold}
              </span>
            )}
          </div>
          <StatusBadge status={status} />
        </div>

        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-2xl lg:text-3xl font-mono font-bold text-white tracking-tight tabular-nums">
            {value}
          </span>
          {unit && <span className="text-xs font-mono text-gray-400">{unit}</span>}
          {isUp !== null && (
            <span
              className={`flex items-center text-[11px] font-mono font-medium ml-auto ${
                status === 'CRITICAL' || status === 'ELEVATED'
                  ? isUp ? 'text-red-400' : 'text-emerald-400'
                  : isUp ? 'text-indigo-400' : 'text-gray-400'
              }`}
            >
              {isUp ? <TrendingUp size={12} className="mr-0.5" /> : <TrendingDown size={12} className="mr-0.5" />}
              24h
            </span>
          )}
        </div>
      </div>

      <div className="mt-3">
        {trend && trend.length > 0 ? (
          <SparklineChart data={trend} color={chartColor} height={32} ariaLabel={`${label} 24h trend`} />
        ) : (
          <div className="h-8 border-b border-gray-800/60" />
        )}
      </div>

      {(subtext || onClick) && (
        <div className="mt-2.5 pt-2 border-t border-gray-800/60 flex items-center justify-between text-[11px] text-gray-500">
          <span className="truncate">{subtext || 'Telemetry feed verified'}</span>
          {onClick && (
            <span className="text-indigo-400 group-hover:text-indigo-300 flex items-center gap-0.5 font-medium ml-1">
              Inspect <ChevronRight size={12} />
            </span>
          )}
        </div>
      )}
    </div>
  );
};
