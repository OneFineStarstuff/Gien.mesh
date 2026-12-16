import React from 'react';
import { Status } from '../../types/index.ts';

interface StatusBadgeProps {
  status: Status | string;
  size?: 'xs' | 'sm' | 'md';
  pulse?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ 
  status, 
  size = 'xs', 
  pulse = false 
}) => {
  const normStatus = (status || '').toUpperCase();

  const styles: Record<string, { bg: string; text: string; border: string; dot: string }> = {
    NOMINAL: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      dot: 'bg-emerald-400',
    },
    COMPLIANT: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      dot: 'bg-emerald-400',
    },
    VERIFIED: {
      bg: 'bg-cyan-500/10',
      text: 'text-cyan-300',
      border: 'border-cyan-500/30',
      dot: 'bg-cyan-400',
    },
    PROVED: {
      bg: 'bg-cyan-500/10',
      text: 'text-cyan-300',
      border: 'border-cyan-500/30',
      dot: 'bg-cyan-400',
    },
    ELEVATED: {
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      dot: 'bg-amber-400',
    },
    PARTIAL: {
      bg: 'bg-amber-500/10',
      text: 'text-amber-400',
      border: 'border-amber-500/30',
      dot: 'bg-amber-400',
    },
    CRITICAL: {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/40',
      dot: 'bg-red-400',
    },
    NON_COMPLIANT: {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/40',
      dot: 'bg-red-400',
    },
    VIOLATED: {
      bg: 'bg-red-500/10',
      text: 'text-red-400',
      border: 'border-red-500/40',
      dot: 'bg-red-400',
    },
    SAFEGUARD: {
      bg: 'bg-purple-500/15',
      text: 'text-purple-300',
      border: 'border-purple-500/40',
      dot: 'bg-purple-400',
    },
    SEALED: {
      bg: 'bg-violet-500/15',
      text: 'text-violet-300',
      border: 'border-violet-500/40',
      dot: 'bg-violet-400',
    },
    PENDING: {
      bg: 'bg-blue-500/10',
      text: 'text-blue-400',
      border: 'border-blue-500/30',
      dot: 'bg-blue-400',
    },
    NOT_APPLICABLE: {
      bg: 'bg-gray-800/50',
      text: 'text-gray-400',
      border: 'border-gray-700',
      dot: 'bg-gray-500',
    },
    CONTAINED: {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-400',
      border: 'border-emerald-500/30',
      dot: 'bg-emerald-400',
    },
    DRIFTING: {
      bg: 'bg-amber-500/15',
      text: 'text-amber-300',
      border: 'border-amber-500/40',
      dot: 'bg-amber-400',
    },
    QUARANTINED: {
      bg: 'bg-red-500/15',
      text: 'text-red-300',
      border: 'border-red-500/40',
      dot: 'bg-red-400',
    },
  };

  const current = styles[normStatus] || {
    bg: 'bg-gray-800',
    text: 'text-gray-300',
    border: 'border-gray-700',
    dot: 'bg-gray-400',
  };

  const sizeClasses = {
    xs: 'text-[10px] px-2 py-0.5 tracking-wider',
    sm: 'text-xs px-2.5 py-1 tracking-wide',
    md: 'text-sm px-3 py-1.5 font-medium',
  };

  const label = normStatus.replace('_', ' ');

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono uppercase font-semibold rounded-full border ${current.bg} ${current.text} ${current.border} ${sizeClasses[size]}`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${current.dot} ${
          pulse || normStatus === 'CRITICAL' || normStatus === 'DRIFTING' ? 'animate-ping' : ''
        }`}
      />
      {label}
    </span>
  );
};
