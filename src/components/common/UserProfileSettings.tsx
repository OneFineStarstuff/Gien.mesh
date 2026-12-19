import React, { useState, useEffect } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { ClearanceLevel } from '../../types/index.ts';
import {
  CLEARANCE_LABELS,
  ROLES_CONFIG,
  validateCrossModuleAccess,
} from '../../utils/rbac.ts';
import {
  X,
  UserCog,
  Building2,
  Shield,
  Check,
  CheckCircle2,
  Lock,
  AlertTriangle,
  Cloud,
  LogIn,
} from 'lucide-react';

export interface UserProfileSettingsProps {
  isOpen?: boolean;
  onClose?: () => void;
}

const VALIDATED_ROUTES = [
  { path: '/dashboard', label: 'Daily Brief' },
  { path: '/compliance', label: 'Compliance Matrix' },
  { path: '/compliance-scanner', label: 'Compliance Scanner' },
  { path: '/cryptographic-integrity', label: 'Crypto Integrity' },
  { path: '/digital-twin', label: 'Digital Twin' },
  { path: '/submission-packages', label: 'Submission Builder' },
  { path: '/constitutional', label: 'Constitutional' },
  { path: '/scenario-planner', label: 'Scenario Simulator' },
];

const CLEARANCE_OPTIONS: { value: ClearanceLevel; title: string; summary: string }[] = [
  {
    value: 'PUBLIC_SCRUTINY',
    title: 'Level 1 — Public Scrutiny',
    summary: 'Dashboard, systemic risk trends, compliance matrix & constitutional proofs.',
  },
  {
    value: 'TIER1_GSIFI_OFFICER',
    title: 'Level 2 — Tier-1 Risk Officer',
    summary: 'Unlocks Compliance Scanner, Governance Stacks, Digital Twin & Submissions.',
  },
  {
    value: 'TS_COSMIC_CLEARANCE',
    title: 'Level 3 — Cosmic Enclave Lead',
    summary: 'Unlocks Cryptographic Integrity, hardware TEE quotes & zkML circuits.',
  },
  {
    value: 'UNRESTRICTED_SUPERVISORY',
    title: 'Level 4 — Unrestricted Supervisory',
    summary: 'Full statutory authority across all modules allowed for the active role.',
  },
];

export const UserProfileSettings: React.FC<UserProfileSettingsProps> = ({
  isOpen: propIsOpen,
  onClose: propOnClose,
}) => {
  const {
    state,
    personaMetadata,
    updatePersonaMetadata,
    userProfileSettingsOpen,
    setUserProfileSettingsOpen,
    logStakeholderActivity,
    cloudUserEmail,
    cloudSyncStatus,
    signInToCloudSync,
  } = useGovernance();

  const isModalOpen = propIsOpen !== undefined ? propIsOpen : userProfileSettingsOpen;
  const handleClose =
    propOnClose !== undefined ? propOnClose : () => setUserProfileSettingsOpen(false);

  const currentMeta = personaMetadata[state.role];

  const [delegateName, setDelegateName] = useState(currentMeta?.delegateName || '');
  const [organization, setOrganization] = useState(
    currentMeta?.organization || currentMeta?.institutionCode || ''
  );
  const [institutionCode, setInstitutionCode] = useState(currentMeta?.institutionCode || '');
  const [sectoralAuthority, setSectoralAuthority] = useState(
    currentMeta?.sectoralAuthority || ''
  );
  const [clearanceLevel, setClearanceLevel] = useState<ClearanceLevel>(
    currentMeta?.clearanceLevel || 'UNRESTRICTED_SUPERVISORY'
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (isModalOpen && currentMeta) {
      setDelegateName(currentMeta.delegateName);
      setOrganization(currentMeta.organization || currentMeta.institutionCode);
      setInstitutionCode(currentMeta.institutionCode);
      setSectoralAuthority(currentMeta.sectoralAuthority);
      setClearanceLevel(currentMeta.clearanceLevel);
      setSavedNotice(false);
    }
  }, [isModalOpen, state.role, currentMeta]);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isModalOpen, handleClose]);

  if (!isModalOpen) return null;

  const trimmedOrg = organization.trim();

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const prevOrg = currentMeta?.organization || currentMeta?.institutionCode || '';
    const prevClearance = currentMeta?.clearanceLevel || 'PUBLIC_SCRUTINY';

    updatePersonaMetadata(state.role, {
      delegateName: delegateName.trim() || currentMeta?.delegateName || 'Supervisory Operator',
      organization: trimmedOrg || institutionCode.trim() || 'GIEN-MEMBER-ORG',
      institutionCode: institutionCode.trim() || currentMeta?.institutionCode || 'GIEN-NODE',
      sectoralAuthority: sectoralAuthority.trim() || currentMeta?.sectoralAuthority || '',
      clearanceLevel,
    });

    if (prevClearance !== clearanceLevel) {
      logStakeholderActivity({
        role: state.role,
        delegateName: delegateName.trim() || currentMeta?.delegateName || 'Operator',
        institutionCode: institutionCode.trim() || 'GIEN-NODE',
        action: 'CLEARANCE_CHANGED',
        details: `Security clearance updated in UserProfileSettings for ${trimmedOrg || institutionCode}.`,
        previousValue: CLEARANCE_LABELS[prevClearance],
        newValue: CLEARANCE_LABELS[clearanceLevel],
      });
    } else if (prevOrg !== trimmedOrg) {
      logStakeholderActivity({
        role: state.role,
        delegateName: delegateName.trim() || currentMeta?.delegateName || 'Operator',
        institutionCode: institutionCode.trim() || 'GIEN-NODE',
        action: 'ORGANIZATION_UPDATED',
        details: `Organizational affiliation updated for cross-module RBAC validation.`,
        previousValue: prevOrg,
        newValue: trimmedOrg,
      });
    } else {
      logStakeholderActivity({
        role: state.role,
        delegateName: delegateName.trim() || currentMeta?.delegateName || 'Operator',
        institutionCode: institutionCode.trim() || 'GIEN-NODE',
        action: 'PROFILE_SAVED',
        details: `User profile settings validated for ${trimmedOrg || institutionCode}.`,
        previousValue: CLEARANCE_LABELS[prevClearance],
        newValue: CLEARANCE_LABELS[clearanceLevel],
      });
    }

    setSavedNotice(true);
    setTimeout(() => {
      setSavedNotice(false);
      handleClose();
    }, 650);
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-profile-settings-title"
    >
      <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-900/70 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <UserCog size={20} />
            </div>
            <div>
              <h2
                id="user-profile-settings-title"
                className="text-base font-bold text-white tracking-tight"
              >
                User Profile Settings & Cross-Module Clearance
              </h2>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Active Role: {ROLES_CONFIG[state.role]?.name || state.role}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Close User Profile Settings"
            className="p-1.5 rounded-lg bg-gray-900 text-gray-400 hover:text-white border border-gray-800 transition-colors"
          >
            <X size={16} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="p-6 space-y-5 overflow-y-auto text-xs">
          {/* Cloud Firestore Sync Strip */}
          <div
            data-testid="profile-cloud-sync-bar"
            className="p-3 rounded-xl bg-gray-900/70 border border-gray-800 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]"
          >
            <div className="flex items-center gap-2 text-gray-300">
              <Cloud size={14} className={cloudUserEmail ? 'text-emerald-400' : 'text-indigo-400'} />
              <span>
                {cloudUserEmail
                  ? `Cloud Sync: ${cloudSyncStatus === 'OFFLINE_CACHE' ? 'Offline Cache' : 'Synced'} (${cloudUserEmail})`
                  : 'Local Cache Mode — Sign in with Google to sync profile & clearance to Cloud Firestore'}
              </span>
            </div>
            {!cloudUserEmail && (
              <button
                type="button"
                onClick={() => void signInToCloudSync()}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] transition-colors"
              >
                <LogIn size={12} />
                <span>Sign In to Sync</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="ups-delegate-name" className="text-[11px] font-mono text-gray-300 block">
                Operator / Delegate Name
              </label>
              <input
                id="ups-delegate-name"
                type="text"
                value={delegateName}
                onChange={(e) => setDelegateName(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
                placeholder="Dr. Helena Vance-Holt"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="ups-institution-code" className="text-[11px] font-mono text-gray-300 block">
                Institution Node Code
              </label>
              <input
                id="ups-institution-code"
                type="text"
                value={institutionCode}
                onChange={(e) => setInstitutionCode(e.target.value)}
                className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-white font-mono focus:outline-none"
                placeholder="ECB-PRA-FINMA-COLLEGE-01"
              />
            </div>
          </div>

          {/* Organizational Affiliation */}
          <div className="space-y-1.5">
            <label
              htmlFor="ups-organization"
              className="text-[11px] font-mono text-gray-300 font-semibold flex items-center gap-1.5"
            >
              <Building2 size={13} className="text-cyan-400" />
              <span>Organizational Affiliation (Required for Restricted Modules)</span>
            </label>
            <input
              id="ups-organization"
              type="text"
              value={organization}
              onChange={(e) => setOrganization(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
              placeholder="e.g., European Supervisory College / G-SIFI Risk Committee"
            />
            {trimmedOrg.length < 2 && (
              <p className="text-[11px] text-amber-400 font-mono flex items-center gap-1 pt-0.5">
                <AlertTriangle size={12} />
                <span>Affiliation must be at least 2 characters to unlock Tier-2+ modules.</span>
              </p>
            )}
          </div>

          {/* Sectoral Authority */}
          <div className="space-y-1.5">
            <label htmlFor="ups-authority" className="text-[11px] font-mono text-gray-300 block">
              Sectoral Supervisory Authority
            </label>
            <input
              id="ups-authority"
              type="text"
              value={sectoralAuthority}
              onChange={(e) => setSectoralAuthority(e.target.value)}
              className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          {/* Security Clearance Level Selector */}
          <div className="space-y-2">
            <label
              htmlFor="ups-clearance"
              className="text-[11px] font-mono text-gray-300 font-semibold flex items-center gap-1.5"
            >
              <Shield size={13} className="text-indigo-400" />
              <span>Security Clearance Level</span>
            </label>
            <select
              id="ups-clearance"
              value={clearanceLevel}
              onChange={(e) => setClearanceLevel(e.target.value as ClearanceLevel)}
              className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg px-3 py-2.5 text-xs text-white font-mono focus:outline-none cursor-pointer"
            >
              {CLEARANCE_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>
                  {opt.title} — {opt.summary}
                </option>
              ))}
            </select>
          </div>

          {/* Cross-Module Role & Clearance Validation Preview */}
          <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-mono font-bold text-gray-200 flex items-center gap-1.5">
                <Lock size={13} className="text-indigo-400" />
                <span>Cross-Module Validation Preview ({ROLES_CONFIG[state.role]?.shortLabel})</span>
              </span>
              <span className="text-[10px] font-mono text-cyan-400 tabular-nums">
                {VALIDATED_ROUTES.filter(r =>
                  validateCrossModuleAccess(state.role, r.path, clearanceLevel, trimmedOrg).allowed
                ).length}{' '}
                / {VALIDATED_ROUTES.length} Modules Accessible
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-[10px]">
              {VALIDATED_ROUTES.map(route => {
                const check = validateCrossModuleAccess(
                  state.role,
                  route.path,
                  clearanceLevel,
                  trimmedOrg
                );
                return (
                  <div
                    key={route.path}
                    title={check.message}
                    className={`p-2 rounded-lg border flex items-center justify-between gap-1 ${
                      check.allowed
                        ? 'bg-emerald-950/20 border-emerald-500/30 text-emerald-300'
                        : 'bg-gray-950 border-gray-800 text-gray-500'
                    }`}
                  >
                    <span className="truncate">{route.label}</span>
                    <span>{check.allowed ? 'ALLOW' : 'GATE'}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-gray-800 flex items-center justify-between font-mono text-xs">
            <div className="text-emerald-400 font-semibold flex items-center gap-1.5 min-h-[20px]">
              {savedNotice && (
                <>
                  <CheckCircle2 size={14} />
                  <span>Persisted to GovernanceContext</span>
                </>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 border border-gray-800 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5 transition-colors"
              >
                <Check size={14} />
                <span>Save Profile &amp; Validate</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
