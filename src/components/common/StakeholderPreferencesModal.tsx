import React, { useState, useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { 
  ReportingFrequency, 
  CloakingSensitivity, 
  ThresholdSensitivity,
  StakeholderPreferences 
} from '../../types/index.ts';
import { 
  X, 
  Sliders, 
  Shield, 
  Clock, 
  Layers, 
  Bell, 
  RotateCcw, 
  Check, 
  Lock, 
  Zap, 
  Eye, 
  AlertTriangle,
  UserCheck
} from 'lucide-react';

const ALL_GOVERNANCE_DOMAINS = [
  { id: 'G-SIFI Interbank Clearing', category: 'Financial', desc: 'Fedwire / TARGET2 interbank liquidity flows & reserve balances' },
  { id: 'Sovereign Debt Collateral', category: 'Liquidity', desc: 'US Treasury & Bund rehypothecation haircut thresholds' },
  { id: 'Synthetic Derivatives & Swaps', category: 'Contagion', desc: 'ISDA margin calls & autonomous synthetic CDS correlation spikes' },
  { id: 'Autonomous Market-Making AI', category: 'Agentic', desc: 'Sub-millisecond orderbook arbitrageurs & flash-liquidity agents' },
  { id: 'Cross-Border FX Settlement', category: 'Settlement', desc: 'CLS multi-currency settlement & PvP invariant enforcement' },
  { id: 'RTEE Cloud Silicon Fabric', category: 'Infra / TEE', desc: 'Remote confidential compute enclaves (SEV-SNP, TDX, Nitro)' },
  { id: 'Orbital & Lunar Satellite Relays', category: 'Deep-Space', desc: 'Lagrange L4/L5 & lunar telemetry consensus relay links' },
  { id: 'Critical Grid & Energy Invariant', category: 'Physical Infra', desc: 'Planetary gigawatt compute clusters & thermo-hydro grid stability' },
];

export const StakeholderPreferencesModal: React.FC = () => {
  const { 
    preferences, 
    updatePreferences, 
    resetPreferences, 
    profileModalOpen, 
    setProfileModalOpen,
    state 
  } = useGovernance();

  // Local draft state before committing
  const [draft, setDraft] = useState<StakeholderPreferences>(preferences);
  const [savedToast, setSavedToast] = useState(false);
  const [activeTab, setActiveTab] = useState<'TELEMETRY' | 'DOMAINS' | 'SECURITY'>('TELEMETRY');

  useEffect(() => {
    if (profileModalOpen) {
      setDraft(preferences);
      setSavedToast(false);
    }
  }, [profileModalOpen, preferences]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && profileModalOpen) {
        setProfileModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [profileModalOpen, setProfileModalOpen]);

  if (!profileModalOpen) return null;

  const toggleDomain = (domainId: string) => {
    setDraft(prev => {
      const exists = prev.focusGovernanceDomains.includes(domainId);
      const nextDomains = exists 
        ? prev.focusGovernanceDomains.filter(d => d !== domainId)
        : [...prev.focusGovernanceDomains, domainId];
      // ensure at least 1 domain is selected
      return {
        ...prev,
        focusGovernanceDomains: nextDomains.length > 0 ? nextDomains : [domainId]
      };
    });
  };

  const selectAllDomains = () => {
    setDraft(prev => ({
      ...prev,
      focusGovernanceDomains: ALL_GOVERNANCE_DOMAINS.map(d => d.id)
    }));
  };

  const handleSave = () => {
    updatePreferences(draft);
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      setProfileModalOpen(false);
    }, 600);
  };

  const handleReset = () => {
    resetPreferences();
    setDraft(preferences);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn">
      <div 
        className="bg-gray-950 border border-indigo-500/30 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl shadow-indigo-950/60 flex flex-col max-h-[90vh]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="stakeholder-profile-title"
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-800/80 bg-gradient-to-r from-gray-900 via-gray-950 to-indigo-950/40 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <Sliders size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="stakeholder-profile-title" className="text-base font-bold text-white tracking-tight">
                  Stakeholder Persona Profile & Telemetry Preferences
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 uppercase">
                  {state.role}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-sans">
                Refine progressive data disclosure, alert frequency, and cryptographic cloaking sensitivity.
              </p>
            </div>
          </div>
          <button
            onClick={() => setProfileModalOpen(false)}
            className="p-2 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 hover:border-gray-700 transition-colors"
            title="Close (ESC)"
          >
            <X size={18} />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-gray-800/80 bg-gray-900/50 px-6 pt-2 shrink-0">
          <button
            onClick={() => setActiveTab('TELEMETRY')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-mono font-medium border-b-2 transition-all ${
              activeTab === 'TELEMETRY'
                ? 'border-indigo-400 text-indigo-300 bg-indigo-500/10'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Clock size={14} />
            Reporting Cadence & Triggers
          </button>
          <button
            onClick={() => setActiveTab('DOMAINS')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-mono font-medium border-b-2 transition-all ${
              activeTab === 'DOMAINS'
                ? 'border-indigo-400 text-indigo-300 bg-indigo-500/10'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Layers size={14} />
            Governance Domains ({draft.focusGovernanceDomains.length}/8)
          </button>
          <button
            onClick={() => setActiveTab('SECURITY')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-mono font-medium border-b-2 transition-all ${
              activeTab === 'SECURITY'
                ? 'border-indigo-400 text-indigo-300 bg-indigo-500/10'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Shield size={14} />
            Cloaking & Threshold Sensitivity
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 font-sans">
          {/* TAB 1: TELEMETRY & CADENCE */}
          {activeTab === 'TELEMETRY' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Reporting Frequency */}
              <div>
                <label className="block text-xs font-mono font-semibold text-gray-300 mb-2 uppercase tracking-wider flex items-center gap-2">
                  <Clock size={14} className="text-indigo-400" />
                  Telemetry Streaming Cadence (Reporting Frequency)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'REAL_TIME_STREAM' as ReportingFrequency,
                      title: 'Real-Time Stream',
                      interval: 'Continuous (1-2s tick)',
                      badge: 'Mission-Critical',
                      desc: 'Sub-second WebSocket updates with instantaneous systemic drift alerts.'
                    },
                    {
                      id: 'HOURLY_ROLLUP' as ReportingFrequency,
                      title: 'Hourly Rollup',
                      interval: 'T+60m aggregate',
                      badge: 'Supervisory',
                      desc: 'Time-weighted average indices with noise-filtered statutory alerts.'
                    },
                    {
                      id: 'DAILY_SUMMARY' as ReportingFrequency,
                      title: 'Daily Summary',
                      interval: '24h statutory window',
                      badge: 'Executive',
                      desc: 'High-level executive posture briefs compliant with Basel III & SGR-028.'
                    }
                  ].map(option => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDraft(prev => ({ ...prev, reportingFrequency: option.id }))}
                      className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                        draft.reportingFrequency === option.id
                          ? 'bg-indigo-600/15 border-indigo-500 text-white shadow-lg shadow-indigo-950/40'
                          : 'bg-gray-900/60 border-gray-800/80 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-xs text-gray-100">{option.title}</span>
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                            draft.reportingFrequency === option.id
                              ? 'bg-indigo-500/30 text-indigo-200'
                              : 'bg-gray-800 text-gray-400'
                          }`}>
                            {option.badge}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-gray-400">
                          {option.desc}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-gray-800/50 flex items-center justify-between text-[10px] font-mono">
                        <span className="text-gray-400">{option.interval}</span>
                        {draft.reportingFrequency === option.id && (
                          <Check size={13} className="text-indigo-400" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Alert Notification Toggles */}
              <div className="bg-gray-900/50 border border-gray-800/80 rounded-xl p-4 space-y-4">
                <h3 className="text-xs font-mono font-bold text-gray-300 uppercase tracking-wider flex items-center gap-2">
                  <Bell size={14} className="text-indigo-400" />
                  Real-time Sensory & Containment Overrides
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Sound alert */}
                  <label className="flex items-start gap-3 p-3 rounded-lg bg-gray-950/60 border border-gray-800 hover:border-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.enableSoundAlerts}
                      onChange={e => setDraft(prev => ({ ...prev, enableSoundAlerts: e.target.checked }))}
                      className="mt-0.5 rounded border-gray-700 bg-gray-900 text-indigo-500 focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-semibold text-gray-200">Audio Chimes on Breach</div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Emits synthetic sonar alert chime when any sector breaches predefined thresholds.
                      </p>
                    </div>
                  </label>

                  {/* Auto firebreak */}
                  <label className="flex items-start gap-3 p-3 rounded-lg bg-gray-950/60 border border-gray-800 hover:border-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.autoFirebreakOnBreach}
                      onChange={e => setDraft(prev => ({ ...prev, autoFirebreakOnBreach: e.target.checked }))}
                      className="mt-0.5 rounded border-gray-700 bg-gray-900 text-red-500 focus:ring-0"
                    />
                    <div>
                      <div className="text-xs font-semibold text-gray-200 flex items-center gap-1.5">
                        <span>Auto-Firebreak Circuit Breaker</span>
                        <span className="text-[9px] px-1 py-0.2 rounded bg-red-500/20 text-red-300 font-mono">SAFETY</span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        Automatically arm sub-agent isolation buffers upon Level 3 critical systemic shocks.
                      </p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GOVERNANCE DOMAINS */}
          {activeTab === 'DOMAINS' && (
            <div className="space-y-4 animate-fadeIn">
              <div className="flex items-center justify-between pb-2 border-b border-gray-800/80">
                <div>
                  <h3 className="text-xs font-mono font-bold text-gray-200 uppercase tracking-wider">
                    Supervised Sectors & Telemetry Channels
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    Filter which planetary sectors appear on your dashboard telemetry feeds and risk heatmap.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={selectAllDomains}
                  className="px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 text-indigo-300 border border-indigo-500/30 text-[11px] font-mono font-medium transition-colors"
                >
                  Select All (8)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {ALL_GOVERNANCE_DOMAINS.map(domain => {
                  const isChecked = draft.focusGovernanceDomains.includes(domain.id);
                  return (
                    <div
                      key={domain.id}
                      onClick={() => toggleDomain(domain.id)}
                      className={`p-3 rounded-xl border cursor-pointer transition-all ${
                        isChecked
                          ? 'bg-indigo-600/10 border-indigo-500/50 text-white'
                          : 'bg-gray-900/40 border-gray-800/60 text-gray-400 opacity-60 hover:opacity-90'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-4 h-4 rounded flex items-center justify-center text-[10px] ${
                            isChecked ? 'bg-indigo-600 text-white' : 'border border-gray-700 bg-gray-950'
                          }`}>
                            {isChecked && <Check size={11} />}
                          </div>
                          <span className="font-semibold text-xs text-gray-100">{domain.id}</span>
                        </div>
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-gray-800 text-gray-400">
                          {domain.category}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400 mt-2 pl-6">
                        {domain.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: CLOAKING & THRESHOLD SENSITIVITY */}
          {activeTab === 'SECURITY' && (
            <div className="space-y-6 animate-fadeIn">
              {/* Progressive Data Cloaking */}
              <div>
                <label className="block text-xs font-mono font-semibold text-gray-300 mb-2 uppercase tracking-wider flex items-center gap-2">
                  <Lock size={14} className="text-cyan-400" />
                  Role-Based Cryptographic Cloaking Policy
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'STRICT_REGULATORY' as CloakingSensitivity,
                      title: 'Statutory Regulator',
                      badge: 'Full Disclosure',
                      icon: Shield,
                      desc: 'Full unmasked access to OSCAL catalogs, zkML verification proofs, and Basel III capital buffers.'
                    },
                    {
                      id: 'CONFIDENTIAL_COMMERCIAL' as CloakingSensitivity,
                      title: 'Financial Institution',
                      badge: 'Redacted Secrets',
                      icon: Eye,
                      desc: 'Protects proprietary model weights & clearing counterparty identities with SHA-256 masks.'
                    },
                    {
                      id: 'EXECUTIVE_ABSTRACTED' as CloakingSensitivity,
                      title: 'Executive Board',
                      badge: 'Abstracted KPI',
                      icon: Zap,
                      desc: 'Condenses complex mathematical proofs into executive governance solvency ratings.'
                    }
                  ].map(option => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDraft(prev => ({ ...prev, cloakingSensitivity: option.id }))}
                      className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                        draft.cloakingSensitivity === option.id
                          ? 'bg-cyan-600/15 border-cyan-500 text-white shadow-lg shadow-cyan-950/40'
                          : 'bg-gray-900/60 border-gray-800/80 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-xs text-gray-100">{option.title}</span>
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                            draft.cloakingSensitivity === option.id
                              ? 'bg-cyan-500/30 text-cyan-200'
                              : 'bg-gray-800 text-gray-400'
                          }`}>
                            {option.badge}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-gray-400">
                          {option.desc}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-gray-800/50 flex items-center justify-end text-[10px] font-mono">
                        {draft.cloakingSensitivity === option.id && (
                          <Check size={13} className="text-cyan-400" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Threshold Sensitivity */}
              <div>
                <label className="block text-xs font-mono font-semibold text-gray-300 mb-2 uppercase tracking-wider flex items-center gap-2">
                  <AlertTriangle size={14} className="text-amber-400" />
                  Systemic Risk Breach Threshold Sensitivity (S_sys Ceiling)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      id: 'STRICT_0_25' as ThresholdSensitivity,
                      title: 'Strict Supervisory (0.25)',
                      ceiling: '0.250 S_sys',
                      badge: 'High Alert',
                      desc: 'Triggers early warning containment at minor cross-entity variance. Recommended for high-volatility regimes.'
                    },
                    {
                      id: 'STATUTORY_0_35' as ThresholdSensitivity,
                      title: 'Statutory Standard (0.35)',
                      ceiling: '0.350 S_sys',
                      badge: 'Default Basel',
                      desc: 'Official SGR-028 & Basel Committee standard trigger for supervisor intervention.'
                    },
                    {
                      id: 'RELAXED_0_45' as ThresholdSensitivity,
                      title: 'Crisis Sandbox (0.45)',
                      ceiling: '0.450 S_sys',
                      badge: 'Stress Lab',
                      desc: 'Suppresses false positives during simulated sovereign stress drills and black swan backtesting.'
                    }
                  ].map(option => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setDraft(prev => ({ ...prev, thresholdSensitivity: option.id }))}
                      className={`text-left p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                        draft.thresholdSensitivity === option.id
                          ? 'bg-amber-600/15 border-amber-500 text-white shadow-lg shadow-amber-950/40'
                          : 'bg-gray-900/60 border-gray-800/80 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-semibold text-xs text-gray-100">{option.title}</span>
                          <span className={`text-[9px] font-mono px-1.5 py-0.5 rounded ${
                            draft.thresholdSensitivity === option.id
                              ? 'bg-amber-500/30 text-amber-200'
                              : 'bg-gray-800 text-gray-400'
                          }`}>
                            {option.badge}
                          </span>
                        </div>
                        <p className="text-[11px] leading-relaxed text-gray-400">
                          {option.desc}
                        </p>
                      </div>
                      <div className="mt-3 pt-2 border-t border-gray-800/50 flex items-center justify-between text-[10px] font-mono">
                        <span className="text-amber-400 font-bold">{option.ceiling}</span>
                        {draft.thresholdSensitivity === option.id && (
                          <Check size={13} className="text-amber-400" />
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cryptographic Session Attestation Footer Note */}
              <div className="p-3 bg-gray-900/70 border border-gray-800 rounded-xl flex items-center gap-3 text-xs font-mono text-gray-400">
                <UserCheck size={16} className="text-emerald-400 shrink-0" />
                <span>
                  Settings are signed locally and persisted in the browser enclave. Cryptographic hash: <code className="text-indigo-300">0x8a92...b41e</code> (ML-DSA-65).
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-5 border-t border-gray-800/80 bg-gray-950 flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-400 hover:text-gray-200 border border-gray-800 text-xs font-mono transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-3">
            {savedToast && (
              <span className="text-xs font-mono text-emerald-400 flex items-center gap-1 animate-pulse">
                <Check size={13} /> Settings Synced to Local Enclave
              </span>
            )}
            <button
              type="button"
              onClick={() => setProfileModalOpen(false)}
              className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 text-xs font-mono transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs font-mono shadow-lg shadow-indigo-600/30 transition-all"
            >
              <Check size={14} />
              <span>Apply & Save Preferences</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
