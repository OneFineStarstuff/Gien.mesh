import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { STAKEHOLDER_PERSONAS, StakeholderPersonaType, PersonaConfig } from '../../data/personaData.ts';
import { 
  ShieldCheck, 
  Building2, 
  Briefcase, 
  Eye, 
  EyeOff, 
  Lock, 
  ChevronDown, 
  Info, 
  CheckCircle2, 
  AlertCircle,
  FileText,
  Sliders,
  ExternalLink,
  Sparkles,
  X
} from 'lucide-react';

interface StakeholderPersonaProps {
  variant?: 'compact' | 'full' | 'dropdown';
  className?: string;
  onPersonaChange?: (persona: StakeholderPersonaType) => void;
}

export const StakeholderPersona: React.FC<StakeholderPersonaProps> = ({ 
  variant = 'compact',
  className = '',
  onPersonaChange 
}) => {
  const { state, setRole, setProfileModalOpen } = useGovernance();
  const [showDetailModal, setShowDetailModal] = useState(false);

  // Normalize current role to supported persona type
  const activePersonaType: StakeholderPersonaType = 
    state.role === 'FINANCIAL_INSTITUTION' || state.role === 'ENGINEER' 
      ? 'FINANCIAL_INSTITUTION' 
      : state.role === 'EXECUTIVE' 
        ? 'EXECUTIVE' 
        : 'REGULATOR';

  const currentConfig: PersonaConfig = STAKEHOLDER_PERSONAS[activePersonaType];

  const handleSelectPersona = (type: StakeholderPersonaType) => {
    // Set appropriate role in context
    if (type === 'FINANCIAL_INSTITUTION') {
      setRole('FINANCIAL_INSTITUTION');
    } else if (type === 'EXECUTIVE') {
      setRole('EXECUTIVE');
    } else {
      setRole('REGULATOR');
    }
    if (onPersonaChange) {
      onPersonaChange(type);
    }
  };

  const personaList: StakeholderPersonaType[] = ['REGULATOR', 'FINANCIAL_INSTITUTION', 'EXECUTIVE'];

  const getIcon = (type: StakeholderPersonaType, size = 15) => {
    switch (type) {
      case 'REGULATOR':
        return <ShieldCheck size={size} className="text-amber-400" />;
      case 'FINANCIAL_INSTITUTION':
        return <Building2 size={size} className="text-cyan-400" />;
      case 'EXECUTIVE':
        return <Briefcase size={size} className="text-purple-400" />;
    }
  };

  if (variant === 'compact') {
    return (
      <div className={`flex items-center gap-1.5 p-1 bg-gray-900 border border-gray-800 rounded-xl font-mono text-xs ${className}`}>
        {personaList.map((type) => {
          const cfg = STAKEHOLDER_PERSONAS[type];
          const isSelected = activePersonaType === type;
          return (
            <button
              key={type}
              onClick={() => handleSelectPersona(type)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isSelected
                  ? 'bg-gray-800 text-white shadow-sm border border-gray-700 font-bold'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-gray-850'
              }`}
              title={`${cfg.title} - ${cfg.description}`}
            >
              {getIcon(type, 14)}
              <span className="hidden sm:inline">{cfg.shortLabel}</span>
              {isSelected && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse hidden md:inline-block" />
              )}
            </button>
          );
        })}

        <button
          onClick={() => setShowDetailModal(true)}
          className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-850 transition-colors ml-0.5"
          title="Inspect Persona Permissions & Sensitive Data Filter"
        >
          <Info size={14} />
        </button>

        <button
          onClick={() => setProfileModalOpen(true)}
          className="p-1.5 text-indigo-400 hover:text-indigo-300 rounded-lg hover:bg-gray-850 transition-colors"
          title="Customize Stakeholder Profile & Local Preferences"
        >
          <Sliders size={14} />
        </button>

        {/* Modal / Dialog */}
        {showDetailModal && (
          <PersonaDetailModal 
            activePersona={activePersonaType} 
            onClose={() => setShowDetailModal(false)}
            onSelectPersona={handleSelectPersona}
          />
        )}
      </div>
    );
  }

  // Full interactive panel variant
  return (
    <div className={`bg-gray-900 border border-gray-800 rounded-xl p-4 lg:p-5 space-y-4 ${className}`}>
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-800">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
            <Sliders size={18} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
              Stakeholder Persona & Dynamic Data Filtering
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                RBAC ACTIVE
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono">
              Toggle stakeholder viewpoint to dynamically filter sensitive supervisory records, TEE telemetry, and executive summaries.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={() => setProfileModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/15 hover:bg-indigo-600/25 border border-indigo-500/40 text-indigo-300 text-xs font-mono transition-all"
            title="Configure persona telemetry preferences and reporting frequency"
          >
            <Sliders size={13} className="text-indigo-400" />
            <span>Profile Preferences</span>
          </button>
          <button
            onClick={() => setShowDetailModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 text-xs font-mono transition-all"
          >
            <Info size={13} className="text-gray-400" />
            <span>Clearance Matrix</span>
          </button>
        </div>
      </div>

      {/* 3 Persona Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {personaList.map((type) => {
          const cfg = STAKEHOLDER_PERSONAS[type];
          const isSelected = activePersonaType === type;
          return (
            <div
              key={type}
              onClick={() => handleSelectPersona(type)}
              className={`p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                isSelected
                  ? 'bg-gray-950 border-indigo-500 ring-1 ring-indigo-500 shadow-lg shadow-indigo-500/10'
                  : 'bg-gray-950/60 border-gray-800 hover:border-gray-700 hover:bg-gray-950'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getIcon(type, 18)}
                    <span className="font-bold text-sm text-white font-mono">{cfg.shortLabel}</span>
                  </div>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded border ${cfg.badgeColor}`}>
                    {cfg.badge}
                  </span>
                </div>

                <p className="text-xs text-gray-400 line-clamp-2 mb-3">
                  {cfg.description}
                </p>

                <div className="text-[11px] font-mono text-gray-400 space-y-1 mb-3 bg-gray-900/60 p-2.5 rounded-lg border border-gray-850">
                  <div className="flex justify-between">
                    <span className="text-gray-400">Clearance:</span>
                    <span className="text-gray-300 font-semibold">{cfg.clearanceLevel.split(' ')[0]}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-400">Sensitive Data:</span>
                    <span className={isSelected ? 'text-indigo-400 font-bold' : 'text-gray-400'}>
                      {cfg.dataFilteringRules.maskClassifiedSupervisoryNotes 
                        ? (type === 'EXECUTIVE' ? 'Abstracted' : 'Redacted') 
                        : 'Unmasked'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-gray-850 flex items-center justify-between">
                <span className="text-[11px] text-gray-400 font-mono">
                  {isSelected ? '● Active Persona' : 'Click to Switch'}
                </span>
                <span className={`text-xs font-mono font-bold px-2 py-1 rounded ${
                  isSelected ? 'bg-indigo-600 text-white' : 'bg-gray-900 text-gray-400 border border-gray-800'
                }`}>
                  {isSelected ? 'ACTIVE' : 'SELECT'}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Dynamic Persona Regulatory Guidance Banner */}
      <div className="p-3.5 bg-gray-950 border border-gray-800 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-3 font-mono text-xs">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 mt-0.5 shrink-0">
            <Sparkles size={16} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-white font-bold">{currentConfig.title} Focus:</span>
              <span className={`text-[10px] px-1.5 py-0.5 rounded border ${currentConfig.badgeColor}`}>
                {currentConfig.regulatoryGuidanceFocus}
              </span>
            </div>
            <p className="text-gray-300 mt-1 font-sans text-xs">
              {currentConfig.supervisoryGuidanceText}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[10px] text-gray-400">
            {currentConfig.dataFilteringRules.showConfidentialSupervisoryNotes
              ? '🔓 Unredacted Supervisory Notes'
              : '🔒 Classified Notes Masked'}
          </span>
        </div>
      </div>

      {showDetailModal && (
        <PersonaDetailModal 
          activePersona={activePersonaType} 
          onClose={() => setShowDetailModal(false)}
          onSelectPersona={handleSelectPersona}
        />
      )}
    </div>
  );
};

interface PersonaDetailModalProps {
  activePersona: StakeholderPersonaType;
  onClose: () => void;
  onSelectPersona: (p: StakeholderPersonaType) => void;
}

export const PersonaDetailModal: React.FC<PersonaDetailModalProps> = ({ 
  activePersona, 
  onClose,
  onSelectPersona 
}) => {
  const currentConfig = STAKEHOLDER_PERSONAS[activePersona];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <Sliders size={20} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white font-mono">
                Stakeholder Persona & Role-Based Disclosure
              </h2>
              <p className="text-xs text-gray-400 font-mono">
                Cryptographic progressive disclosure & sensitive data access matrix
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Persona Selector Tabs */}
        <div className="flex bg-gray-950 p-1 rounded-xl border border-gray-800 font-mono text-xs">
          {(['REGULATOR', 'FINANCIAL_INSTITUTION', 'EXECUTIVE'] as StakeholderPersonaType[]).map((type) => {
            const isSelected = activePersona === type;
            const cfg = STAKEHOLDER_PERSONAS[type];
            return (
              <button
                key={type}
                onClick={() => onSelectPersona(type)}
                className={`flex-1 py-2 px-3 rounded-lg flex items-center justify-center gap-2 font-bold transition-all ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                <span>{cfg.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Active Persona Details */}
        <div className="space-y-4">
          <div className="p-4 bg-gray-950 border border-gray-800 rounded-xl space-y-2">
            <div className="flex justify-between items-center">
              <h3 className="font-bold text-white text-sm font-mono">{currentConfig.title}</h3>
              <span className={`text-xs font-mono px-2 py-0.5 rounded border ${currentConfig.badgeColor}`}>
                {currentConfig.clearanceLevel}
              </span>
            </div>
            <p className="text-xs text-gray-300">
              {currentConfig.description}
            </p>
            <div className="text-xs font-mono text-gray-400 pt-1">
              <span className="text-indigo-400 font-semibold">Primary Target:</span> {currentConfig.targetAudience}
            </div>
          </div>

          {/* Mandate & Guidance */}
          <div className="p-4 bg-gray-950/80 border border-gray-800 rounded-xl space-y-2 font-mono text-xs">
            <span className="text-indigo-400 font-bold block uppercase tracking-wider text-[11px]">
              Statutory & Fiduciary Mandate
            </span>
            <p className="text-gray-300 font-sans text-xs">
              {currentConfig.primaryMandate}
            </p>
          </div>

          {/* Visible vs Restricted Data Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Visible Data */}
            <div className="p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-400 font-mono font-bold text-xs">
                <CheckCircle2 size={16} />
                <span>UNRESTRICTED VISIBILITY</span>
              </div>
              <ul className="space-y-1.5 text-xs text-gray-300">
                {currentConfig.visibleDataCategories.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-emerald-500 mt-0.5 font-bold">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Restricted / Masked Data */}
            <div className="p-4 bg-amber-950/20 border border-amber-800/40 rounded-xl space-y-2.5">
              <div className="flex items-center gap-2 text-amber-400 font-mono font-bold text-xs">
                <Lock size={16} />
                <span>MASKED / REDACTED UNDER RBAC</span>
              </div>
              <ul className="space-y-1.5 text-xs text-gray-300">
                {currentConfig.restrictedDataCategories.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-amber-500 mt-0.5 font-bold">✕</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Filtering Rules Summary */}
          <div className="p-3 bg-gray-950 border border-gray-850 rounded-xl font-mono text-[11px] grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
            <div className="p-2 bg-gray-900 rounded-lg">
              <div className="text-gray-400">Article Citations</div>
              <div className="text-emerald-400 font-bold mt-0.5">
                {currentConfig.dataFilteringRules.showArticleCitations ? 'ACTIVE' : 'OFF'}
              </div>
            </div>
            <div className="p-2 bg-gray-900 rounded-lg">
              <div className="text-gray-400">Supervisory Notes</div>
              <div className={currentConfig.dataFilteringRules.showConfidentialSupervisoryNotes ? 'text-amber-400 font-bold mt-0.5' : 'text-gray-400 mt-0.5'}>
                {currentConfig.dataFilteringRules.showConfidentialSupervisoryNotes ? 'UNMASKED' : 'MASKED'}
              </div>
            </div>
            <div className="p-2 bg-gray-900 rounded-lg">
              <div className="text-gray-400">Raw zkML Proofs</div>
              <div className={currentConfig.dataFilteringRules.showEngineeringProofs ? 'text-cyan-400 font-bold mt-0.5' : 'text-purple-400 font-bold mt-0.5'}>
                {currentConfig.dataFilteringRules.showEngineeringProofs ? 'CIRCUIT DEEP' : 'ABSTRACTED'}
              </div>
            </div>
            <div className="p-2 bg-gray-900 rounded-lg">
              <div className="text-gray-400">Board Summaries</div>
              <div className={currentConfig.dataFilteringRules.showExecutiveSummary ? 'text-purple-400 font-bold mt-0.5' : 'text-gray-400 mt-0.5'}>
                {currentConfig.dataFilteringRules.showExecutiveSummary ? 'EXPANDED' : 'STANDARD'}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-2 border-t border-gray-800">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-colors"
          >
            Apply & Close
          </button>
        </div>
      </div>
    </div>
  );
};
