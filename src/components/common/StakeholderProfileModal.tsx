import React, { useState, useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { Role, ReportingFrequency } from '../../types/index.ts';
import { 
  X, 
  UserCheck, 
  Shield, 
  Clock, 
  Layers, 
  Check, 
  RotateCcw, 
  Key, 
  Lock, 
  Building2,
  Sliders,
  CheckCircle2
} from 'lucide-react';

import { StakeholderActivityLog } from './StakeholderActivityLog.tsx';

export interface StakeholderProfileModalProps {
  isOpen?: boolean;
  onClose?: () => void;
}

export const StakeholderProfileModal: React.FC<StakeholderProfileModalProps> = ({ 
  isOpen: propIsOpen, 
  onClose: propOnClose 
}) => {
  const { 
    state, 
    preferences, 
    updatePreferences, 
    personaMetadata, 
    updatePersonaMetadata, 
    profileModalOpen, 
    setProfileModalOpen,
    logStakeholderActivity
  } = useGovernance();

  const [activeTab, setActiveTab] = useState<'PROFILE' | 'AUDIT_LOG'>('PROFILE');

  const isModalOpen = propIsOpen !== undefined ? propIsOpen : profileModalOpen;
  const handleClose = propOnClose !== undefined ? propOnClose : () => setProfileModalOpen(false);

  // Clearance Levels 1 to 5 mapping
  const CLEARANCE_LEVELS = [
    { value: 'PUBLIC_SCRUTINY' as const, label: 'Level 1: Public Scrutiny / Observer', desc: 'Read-only access to published macroscopic metrics and open reports.' },
    { value: 'TIER1_GSIFI_OFFICER' as const, label: 'Level 2: Risk Officer & G-SIFI Internal', desc: 'Internal model risk management and collateral headroom oversight.' },
    { value: 'UNRESTRICTED_SUPERVISORY' as const, label: 'Level 3: Sectoral Authority / Regulator', desc: 'Statutory supervisory powers, breach inquiry, and compliance enforcement.' },
    { value: 'TS_COSMIC_CLEARANCE' as const, label: 'Level 4: Cosmic DevSecOps & Enclave Lead', desc: 'Hardware quote verification, TEE memory introspection, and zero-trust gates.' },
    { value: 'UNRESTRICTED_SUPERVISORY' as const, label: 'Level 5: Omni-Sentinel High Council', desc: 'Treaty-level invariant overrides and planetary optical kill-switch control.' }
  ];

  const SECTORAL_AUTHORITIES = [
    'Governance, Treaties & Statutory Compliance',
    'DevSecOps, Zero-Trust AI & Hardware Enclaves',
    'Macro Systemic Risk, Solvency & Liquidity',
    'Model Risk Governance (SR 11-7 / SR 26-2)',
    'Algorithmic Trading & High-Frequency Clearing',
    'Existential AI Safety & Constitutional Invariants'
  ];

  const currentMetadata = personaMetadata[state.role];

  // Local draft states
  const [clearanceIndex, setClearanceIndex] = useState<number>(() => {
    if (state.role === 'RESEARCHER') return 0;
    if (state.role === 'FINANCIAL_INSTITUTION') return 1;
    if (state.role === 'REGULATOR') return 2;
    if (state.role === 'ENGINEER') return 3;
    return 4;
  });

  const [selectedAuthority, setSelectedAuthority] = useState<string>(() => {
    return currentMetadata?.sectoralAuthority || SECTORAL_AUTHORITIES[0];
  });

  const [reportFrequency, setReportFrequency] = useState<ReportingFrequency>(() => {
    return preferences.reportingFrequency || 'REAL_TIME_STREAM';
  });

  const [delegateName, setDelegateName] = useState<string>(() => {
    return currentMetadata?.delegateName || 'Supervisory Delegate';
  });

  const [institutionCode, setInstitutionCode] = useState<string>(() => {
    return currentMetadata?.institutionCode || 'GIEN-MEMBER-NODE';
  });

  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isModalOpen && currentMetadata) {
      setDelegateName(currentMetadata.delegateName);
      setInstitutionCode(currentMetadata.institutionCode);
      setSelectedAuthority(currentMetadata.sectoralAuthority);
    }
  }, [isModalOpen, currentMetadata]);

  if (!isModalOpen) return null;

  const handleSave = () => {
    const selectedClearance = CLEARANCE_LEVELS[clearanceIndex].value;

    const prevClearance = currentMetadata?.clearanceLevel || 'PUBLIC_SCRUTINY';
    const prevAuthority = currentMetadata?.sectoralAuthority || '';
    const prevCadence = preferences.reportingFrequency;

    // Persist preferences (report frequency)
    updatePreferences({
      reportingFrequency: reportFrequency
    });

    // Persist persona metadata (clearance level, sectoral authority, delegate metadata)
    updatePersonaMetadata(state.role, {
      delegateName,
      institutionCode,
      sectoralAuthority: selectedAuthority,
      clearanceLevel: selectedClearance
    });

    // Log modification into StakeholderActivityLog for audit traceability
    if (prevClearance !== selectedClearance) {
      logStakeholderActivity({
        role: state.role,
        delegateName,
        institutionCode,
        action: 'CLEARANCE_CHANGED',
        details: `Security clearance shifted from ${prevClearance} to ${selectedClearance}.`,
        previousValue: prevClearance,
        newValue: selectedClearance
      });
    } else if (prevAuthority !== selectedAuthority) {
      logStakeholderActivity({
        role: state.role,
        delegateName,
        institutionCode,
        action: 'AUTHORITY_UPDATED',
        details: `Sectoral supervisory authority updated to "${selectedAuthority}".`,
        previousValue: prevAuthority,
        newValue: selectedAuthority
      });
    } else if (prevCadence !== reportFrequency) {
      logStakeholderActivity({
        role: state.role,
        delegateName,
        institutionCode,
        action: 'FREQUENCY_MODIFIED',
        details: `Telemetry reporting cadence changed to ${reportFrequency}.`,
        previousValue: prevCadence,
        newValue: reportFrequency
      });
    } else {
      logStakeholderActivity({
        role: state.role,
        delegateName,
        institutionCode,
        action: 'PROFILE_SAVED',
        details: `Stakeholder persona metadata verified and re-attested under WORM audit rules.`,
        previousValue: prevAuthority,
        newValue: selectedAuthority
      });
    }

    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      handleClose();
    }, 700);
  };

  const handleReset = () => {
    setClearanceIndex(2);
    setSelectedAuthority(SECTORAL_AUTHORITIES[0]);
    setReportFrequency('REAL_TIME_STREAM');

    logStakeholderActivity({
      role: state.role,
      delegateName,
      institutionCode,
      action: 'PREFERENCES_RESET',
      details: 'Stakeholder profile preferences reset to standard supervisory defaults.',
      previousValue: 'Custom Preferences',
      newValue: 'Default Supervisory Settings'
    });
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="bg-gray-950 border border-indigo-500/30 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl shadow-indigo-950/60 font-sans text-xs flex flex-col max-h-[92vh]"
        role="dialog"
        aria-labelledby="stakeholder-profile-modal-title"
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gradient-to-r from-gray-900 via-gray-950 to-indigo-950/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <UserCheck size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="stakeholder-profile-modal-title" className="text-base font-bold text-white tracking-tight">
                  Stakeholder Profile & Clearance Settings
                </h2>
                <span className="font-mono text-[10px] text-cyan-400">
                  Role: {state.role}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Customize security clearance level, sectoral supervisory authority, and telemetry cadence.
              </p>
            </div>
          </div>

          <button
            onClick={handleClose}
            className="p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center px-5 py-2.5 bg-gray-950 border-b border-gray-800 gap-2 font-mono text-xs shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('PROFILE')}
            className={`px-3 py-1.5 rounded-lg border font-semibold transition-all ${
              activeTab === 'PROFILE'
                ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold'
                : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-900'
            }`}
          >
            Profile & Clearance Configuration
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('AUDIT_LOG')}
            className={`px-3 py-1.5 rounded-lg border font-semibold transition-all flex items-center gap-1.5 ${
              activeTab === 'AUDIT_LOG'
                ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold'
                : 'border-transparent text-gray-400 hover:text-gray-200 hover:bg-gray-900'
            }`}
          >
            <span>Activity Traceability Timeline</span>
            <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300">
              Audit
            </span>
          </button>
        </div>

        {/* Content Body */}
        {activeTab === 'AUDIT_LOG' ? (
          <div className="p-5 overflow-y-auto max-h-[65vh]">
            <StakeholderActivityLog roleFilter={state.role} showExportControls={true} />
          </div>
        ) : (
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Delegate Information */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono text-gray-400">Delegate Name:</label>
              <input
                type="text"
                value={delegateName}
                onChange={(e) => setDelegateName(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-sans"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[11px] font-mono text-gray-400">Institution Code:</label>
              <input
                type="text"
                value={institutionCode}
                onChange={(e) => setInstitutionCode(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
              />
            </div>
          </div>

          {/* Clearance Level (Level 1 - 5) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-mono text-gray-300 font-bold flex items-center gap-1.5">
                <Shield size={13} className="text-indigo-400" />
                <span>Security Clearance Level (Level 1–5):</span>
              </label>
              <span className="text-[10px] font-mono text-indigo-400 font-semibold">
                Selected: {CLEARANCE_LEVELS[clearanceIndex].label.split(':')[0]}
              </span>
            </div>

            <div className="space-y-2">
              {CLEARANCE_LEVELS.map((level, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setClearanceIndex(idx)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${
                    clearanceIndex === idx
                      ? 'bg-indigo-950/40 border-indigo-500/50 text-white'
                      : 'bg-gray-900/60 border-gray-850 hover:border-gray-700 text-gray-400'
                  }`}
                >
                  <div className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                    clearanceIndex === idx ? 'border-indigo-400 bg-indigo-500/20' : 'border-gray-700'
                  }`}>
                    {clearanceIndex === idx && <div className="w-2 h-2 rounded-full bg-indigo-400" />}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-gray-200">{level.label}</div>
                    <div className="text-[11px] text-gray-400 mt-0.5">{level.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Sectoral Authority */}
          <div className="space-y-2">
            <label className="text-[11px] font-mono text-gray-300 font-bold flex items-center gap-1.5">
              <Building2 size={13} className="text-cyan-400" />
              <span>Sectoral Supervisory Authority:</span>
            </label>
            <select
              value={selectedAuthority}
              onChange={(e) => setSelectedAuthority(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500"
            >
              {SECTORAL_AUTHORITIES.map((auth, idx) => (
                <option key={idx} value={auth}>
                  {auth}
                </option>
              ))}
            </select>
          </div>

          {/* Preferred Report Frequency */}
          <div className="space-y-2">
            <label className="text-[11px] font-mono text-gray-300 font-bold flex items-center gap-1.5">
              <Clock size={13} className="text-emerald-400" />
              <span>Preferred Telemetry & Report Cadence:</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {[
                { id: 'REAL_TIME_STREAM' as ReportingFrequency, title: 'Real-Time Stream', desc: 'Sub-second updates on agent drift & contagion' },
                { id: 'HOURLY_ROLLUP' as ReportingFrequency, title: 'Hourly Rollup', desc: 'Aggregated 60-minute volatility snapshots' },
                { id: 'DAILY_SUMMARY' as ReportingFrequency, title: 'Daily Brief (09:00 UTC)', desc: 'Official sealed regulatory supervisory briefing' }
              ].map(cadence => (
                <button
                  key={cadence.id}
                  type="button"
                  onClick={() => setReportFrequency(cadence.id)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    reportFrequency === cadence.id
                      ? 'bg-emerald-950/30 border-emerald-500/50 text-white'
                      : 'bg-gray-900/60 border-gray-850 hover:border-gray-700 text-gray-400'
                  }`}
                >
                  <div className="font-bold text-xs text-gray-200">{cadence.title}</div>
                  <div className="text-[10px] text-gray-400 mt-0.5">{cadence.desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
        )}

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-gray-950 flex items-center justify-between shrink-0 font-mono text-xs">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white border border-gray-800 transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-2">
            {savedNotice && (
              <span className="text-emerald-400 font-bold flex items-center gap-1 animate-pulse">
                <CheckCircle2 size={14} /> Profile Saved to Mesh
              </span>
            )}

            <button
              type="button"
              onClick={handleClose}
              className="px-3.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-300 border border-gray-800 transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-md shadow-indigo-600/30 flex items-center gap-1.5"
            >
              <Check size={14} />
              <span>Persist Profile</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
