import React, { useEffect, useState, useCallback } from 'react';
import { Scale, ShieldAlert, Info } from 'lucide-react';
import {
  getRiskIndexRegulatoryMeta,
  RiskIndexRegulatoryMeta,
} from '../../data/riskIndexRegulatoryMeta.ts';

interface TooltipState {
  meta: RiskIndexRegulatoryMeta;
  rect: { left: number; top: number; right: number; bottom: number; width: number };
}

export const GlobalRiskIndexTooltipOverlay: React.FC = () => {
  const [active, setActive] = useState<TooltipState | null>(null);

  const showForElement = useCallback((el: Element | null) => {
    if (!el) return;
    const target = el.closest('[data-risk-index]');
    if (!target) return;
    const key = target.getAttribute('data-risk-index');
    const meta = getRiskIndexRegulatoryMeta(key);
    if (!meta) return;
    const rect = target.getBoundingClientRect();
    setActive({
      meta,
      rect: {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        width: rect.width,
      },
    });
  }, []);

  useEffect(() => {
    const handleMouseOver = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const riskEl = target?.closest?.('[data-risk-index]');
      if (riskEl) {
        showForElement(riskEl);
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      const target = e.target as Element | null;
      const currentRiskEl = target?.closest?.('[data-risk-index]');
      if (!currentRiskEl) return;
      const related = e.relatedTarget as Element | null;
      const nextRiskEl = related?.closest?.('[data-risk-index]');
      if (nextRiskEl !== currentRiskEl) {
        setActive(null);
      }
    };

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as Element | null;
      const riskEl = target?.closest?.('[data-risk-index]');
      if (riskEl) {
        showForElement(riskEl);
      }
    };

    const handleFocusOut = (e: FocusEvent) => {
      const target = e.target as Element | null;
      if (target?.closest?.('[data-risk-index]')) {
        setActive(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActive(null);
      }
    };

    const handleScroll = () => {
      setActive(null);
    };

    document.addEventListener('mouseover', handleMouseOver);
    document.addEventListener('mouseout', handleMouseOut);
    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, true);

    return () => {
      document.removeEventListener('mouseover', handleMouseOver);
      document.removeEventListener('mouseout', handleMouseOut);
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [showForElement]);

  if (!active) return null;

  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800;
  const tooltipWidth = Math.min(380, Math.max(260, viewportWidth - 24));
  const rawLeft = active.rect.left + active.rect.width / 2 - tooltipWidth / 2;
  const clampedLeft = Math.max(12, Math.min(rawLeft, viewportWidth - tooltipWidth - 12));
  const showBelow = active.rect.top < 250;
  const topPos = showBelow
    ? Math.min(viewportHeight - 230, active.rect.bottom + 8)
    : Math.max(12, active.rect.top - 8);

  return (
    <div
      id="global-risk-index-tooltip"
      role="tooltip"
      data-testid="global-risk-index-tooltip"
      style={{
        position: 'fixed',
        left: `${clampedLeft}px`,
        top: `${topPos}px`,
        width: `${tooltipWidth}px`,
        transform: showBelow ? 'translateY(0)' : 'translateY(-100%)',
        zIndex: 9999,
      }}
      className="pointer-events-none rounded-xl bg-gray-950/98 border border-indigo-500/60 shadow-2xl shadow-black/70 p-3.5 text-left font-sans space-y-2 backdrop-blur-md no-print"
    >
      <div className="flex items-center justify-between gap-2 border-b border-gray-800 pb-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-indigo-600/25 border border-indigo-500/40 text-indigo-300 font-mono font-bold text-xs shrink-0">
            {active.meta.symbol}
          </span>
          <span className="text-xs font-bold text-white truncate">{active.meta.name}</span>
        </div>
        <span className="text-[10px] font-mono text-cyan-300 shrink-0 tabular-nums">
          Ceiling {active.meta.statutoryCeiling}
        </span>
      </div>

      <p className="text-[11px] text-gray-300 leading-relaxed">
        {active.meta.fullDefinition}
      </p>

      <div className="space-y-1.5 pt-1 border-t border-gray-800/80">
        <div className="p-2 rounded-lg bg-indigo-950/35 border border-indigo-500/30">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-indigo-300 uppercase">
            <Scale size={11} className="shrink-0" />
            <span>EU AI Act Relevance</span>
          </div>
          <p className="text-[11px] text-gray-200 leading-snug mt-0.5">
            {active.meta.euAiActRelevance}
          </p>
        </div>

        <div className="p-2 rounded-lg bg-cyan-950/30 border border-cyan-500/30">
          <div className="flex items-center gap-1.5 text-[10px] font-mono font-bold text-cyan-300 uppercase">
            <ShieldAlert size={11} className="shrink-0" />
            <span>DORA Standard Relevance</span>
          </div>
          <p className="text-[11px] text-gray-200 leading-snug mt-0.5">
            {active.meta.doraRelevance}
          </p>
        </div>
      </div>
    </div>
  );
};

interface RiskIndexLabelProps {
  indexKey: string;
  children?: React.ReactNode;
  className?: string;
  showIcon?: boolean;
}

export const RiskIndexLabel: React.FC<RiskIndexLabelProps> = ({
  indexKey,
  children,
  className = '',
  showIcon = true,
}) => {
  const meta = getRiskIndexRegulatoryMeta(indexKey);
  if (!meta) {
    return <span className={className}>{children ?? indexKey}</span>;
  }

  return (
    <span
      data-risk-index={meta.symbol}
      tabIndex={0}
      aria-label={`${meta.symbol} (${meta.name}) — hover or focus for EU AI Act & DORA definition`}
      className={`inline-flex items-center gap-1 cursor-help border-b border-dotted border-indigo-400/60 hover:border-cyan-400 focus:outline-none focus:ring-1 focus:ring-cyan-400 rounded-sm transition-colors ${className}`}
    >
      <span>{children ?? meta.symbol}</span>
      {showIcon && (
        <Info size={10} className="text-indigo-400/80 shrink-0 no-print" aria-hidden="true" />
      )}
    </span>
  );
};
