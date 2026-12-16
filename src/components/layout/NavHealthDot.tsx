import React from 'react';
import { NavHealthIndicator } from '../../utils/navHealthStatus.ts';

export interface NavHealthDotProps {
  indicator?: NavHealthIndicator;
  routePath: string;
  routeLabel: string;
}

export const NavHealthDot: React.FC<NavHealthDotProps> = ({
  indicator,
  routePath,
  routeLabel,
}) => {
  if (!indicator) return null;

  const slug = routePath.replace(/^\//, '').replace(/[^a-zA-Z0-9_-]/g, '-');
  const dotColor =
    indicator.level === 'RED'
      ? 'bg-red-500'
      : indicator.level === 'AMBER'
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  const ringColor =
    indicator.level === 'RED'
      ? 'bg-red-400'
      : indicator.level === 'AMBER'
      ? 'bg-amber-400'
      : 'bg-emerald-400';

  return (
    <span
      role="status"
      data-testid={`nav-health-dot-${slug}`}
      data-health-level={indicator.level}
      aria-label={`${routeLabel} health status: ${indicator.statusLabel} — ${indicator.reason}`}
      title={`${routeLabel} (${indicator.statusLabel}): ${indicator.reason}`}
      className="relative inline-flex h-2 w-2 shrink-0"
    >
      {indicator.pulse && (
        <span
          aria-hidden="true"
          className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${ringColor}`}
        />
      )}
      <span
        aria-hidden="true"
        className={`relative inline-flex rounded-full h-2 w-2 ${dotColor}`}
      />
    </span>
  );
};
