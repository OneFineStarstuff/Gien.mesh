import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { STAKEHOLDER_PERSONAS, StakeholderPersonaType } from '../../data/personaData.ts';
import { Lock, Eye, EyeOff, ShieldAlert } from 'lucide-react';

interface SensitiveDataMaskProps {
  children: React.ReactNode;
  fieldLabel?: string;
  allowedPersonas?: StakeholderPersonaType[];
  maskedFallback?: string;
  abstractedForExecutive?: React.ReactNode;
  className?: string;
}

export const SensitiveDataMask: React.FC<SensitiveDataMaskProps> = ({
  children,
  fieldLabel = 'Supervisory Data',
  allowedPersonas = ['REGULATOR'],
  maskedFallback,
  abstractedForExecutive,
  className = ''
}) => {
  const { state } = useGovernance();
  const [overrideReveal, setOverrideReveal] = useState(false);

  const activePersona: StakeholderPersonaType = 
    state.role === 'FINANCIAL_INSTITUTION' || state.role === 'ENGINEER' 
      ? 'FINANCIAL_INSTITUTION' 
      : state.role === 'EXECUTIVE' 
        ? 'EXECUTIVE' 
        : 'REGULATOR';

  const isAllowed = allowedPersonas.includes(activePersona);

  // If Executive mode and abstracted representation provided
  if (activePersona === 'EXECUTIVE' && abstractedForExecutive && !isAllowed && !overrideReveal) {
    return (
      <div className={`relative group ${className}`}>
        {abstractedForExecutive}
        <span className="hidden group-hover:inline-flex items-center gap-1 text-[9px] font-mono text-purple-400 mt-0.5">
          <Eye size={10} />
          Executive abstraction active
        </span>
      </div>
    );
  }

  // If allowed or override requested, show unmasked
  if (isAllowed || overrideReveal) {
    return (
      <div className={className}>
        {children}
        {overrideReveal && !isAllowed && (
          <span className="inline-flex items-center gap-1 text-[9px] font-mono text-amber-400 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 ml-2">
            <ShieldAlert size={10} />
            Temporary Override
          </span>
        )}
      </div>
    );
  }

  // Otherwise render masked fallback
  const defaultFallback = `[CONFIDENTIAL SUPERVISORY RECORD — RESTRICTED TO ${allowedPersonas.join(' / ')}]`;
  const displayText = maskedFallback || defaultFallback;

  return (
    <div className={`inline-flex items-center gap-1.5 px-2 py-1 rounded bg-gray-900 border border-amber-500/30 text-amber-300 font-mono text-xs ${className}`}>
      <Lock size={12} className="text-amber-400 shrink-0" />
      <span className="truncate max-w-xs sm:max-w-md select-none opacity-80" title={`${fieldLabel}: Restricted under RBAC`}>
        {displayText}
      </span>
      <button
        onClick={() => setOverrideReveal(true)}
        className="text-[9px] px-1 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700 ml-1 shrink-0"
        title="Simulate security override for inspection"
      >
        Reveal
      </button>
    </div>
  );
};
