import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { seededHex } from '../../utils/prng.ts';
import { 
  UserCheck, 
  X, 
  Shield, 
  Building2, 
  BadgeCheck, 
  Check, 
  Key, 
  Lock, 
  RotateCcw,
  Sparkles,
  Server
} from 'lucide-react';

export type ClearanceLevel = 
  | 'UNRESTRICTED_SUPERVISORY'
  | 'TS_COSMIC_CLEARANCE'
  | 'TIER1_GSIFI_OFFICER'
  | 'PUBLIC_SCRUTINY';

export interface PersonaMetadata {
  delegateName: string;
  institutionCode: string;
  sectoralAuthority: string;
  clearanceLevel: ClearanceLevel;
  pqcCredentialHash: string;
  lastCredentialRotation: string;
}

const DEFAULT_METADATA: Record<string, PersonaMetadata> = {
  REGULATOR: {
    delegateName: 'Dr. Helena Vance-Holt',
    institutionCode: 'ECB-PRA-FINMA-COLLEGE-01',
    sectoralAuthority: 'Global Cross-Border Prudential & Systemic AI Directorate',
    clearanceLevel: 'UNRESTRICTED_SUPERVISORY',
    pqcCredentialHash: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271',
    lastCredentialRotation: '2026-10-15 00:00 UTC'
  },
  FINANCIAL_INSTITUTION: {
    delegateName: 'Marcus Sterling, CFA',
    institutionCode: 'GSIFI-AMRO-CITI-CLEARING',
    sectoralAuthority: 'Global Model Risk Governance & Algorithmic Hedging Oversight',
    clearanceLevel: 'TIER1_GSIFI_OFFICER',
    pqcCredentialHash: '0x33ca44ee987102030405060708090a0b0c0d0e0f',
    lastCredentialRotation: '2026-10-18 12:00 UTC'
  },
  ENGINEER: {
    delegateName: 'Aria Chen, Lead Security Architect',
    institutionCode: 'GIEN-CORE-DEVSECOPS-LABS',
    sectoralAuthority: 'Zero-Trust AI Interface & RTEE Hardware Enclave Attestation',
    clearanceLevel: 'TS_COSMIC_CLEARANCE',
    pqcCredentialHash: '0x77de8899aabbccddeeff00112233445566778899',
    lastCredentialRotation: '2026-10-19 08:30 UTC'
  },
  EXECUTIVE: {
    delegateName: 'Elena Rostova, Group Chief Risk Officer',
    institutionCode: 'GIEN-GOV-BOARD-DIRECTORS',
    sectoralAuthority: 'Fiduciary AI Solvency & Macro Capital Allocation Committee',
    clearanceLevel: 'TIER1_GSIFI_OFFICER',
    pqcCredentialHash: '0x11fa22bb33cc44dd55ee66ff77aa889900112233',
    lastCredentialRotation: '2026-10-01 00:00 UTC'
  },
  RESEARCHER: {
    delegateName: 'Prof. Julian Thorne',
    institutionCode: 'CENTRE-FOR-EXISTENTIAL-AI-SAFETY',
    sectoralAuthority: 'Constitutional Invariant Verification & Mathematical Alignment',
    clearanceLevel: 'PUBLIC_SCRUTINY',
    pqcCredentialHash: '0x992b1133557799bbddff0022446688aaccee0011',
    lastCredentialRotation: '2026-09-20 00:00 UTC'
  }
};

interface PersonaModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PersonaModal: React.FC<PersonaModalProps> = ({ isOpen, onClose }) => {
  const { state, personaMetadata, updatePersonaMetadata } = useGovernance();

  // Initialize draft from context state or defaults
  const [formData, setFormData] = useState<PersonaMetadata>(() => {
    return personaMetadata[state.role] || DEFAULT_METADATA[state.role] || DEFAULT_METADATA.REGULATOR;
  });

  const [savedSuccess, setSavedSuccess] = useState(false);
  const [isRotating, setIsRotating] = useState(false);

  // Sync formData when modal opens or role changes
  React.useEffect(() => {
    if (isOpen) {
      setFormData(personaMetadata[state.role] || DEFAULT_METADATA[state.role] || DEFAULT_METADATA.REGULATOR);
    }
  }, [isOpen, state.role, personaMetadata]);

  if (!isOpen) return null;

  const handleSave = () => {
    updatePersonaMetadata(state.role, formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 700);
  };

  const handleRotateCredential = () => {
    setIsRotating(true);
    setTimeout(() => {
      const newHash = '0x' + seededHex(40, `${state.role}-${formData.delegateName}-${Date.now()}`);
      setFormData(prev => ({
        ...prev,
        pqcCredentialHash: newHash,
        lastCredentialRotation: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC'
      }));
      setIsRotating(false);
    }, 800);
  };

  const handleReset = () => {
    const defaultMeta = DEFAULT_METADATA[state.role] || DEFAULT_METADATA.REGULATOR;
    setFormData(defaultMeta);
    updatePersonaMetadata(state.role, defaultMeta);
  };

  return (
    <div 
      className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md font-sans animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
    >
      <div className="bg-gray-950 border border-indigo-500/40 rounded-2xl max-w-xl w-full shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gradient-to-r from-gray-900 to-indigo-950/40 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
              <UserCheck size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white tracking-tight">
                  Stakeholder Persona Metadata & Clearance
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 uppercase font-bold">
                  {state.role}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Edit supervisory delegate identity, sectoral jurisdiction, and cryptographic credentials.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body Form */}
        <div className="p-6 space-y-4 font-mono text-xs overflow-y-auto max-h-[75vh]">
          {/* Delegate Name */}
          <div>
            <label className="text-gray-300 block mb-1 font-semibold flex items-center gap-1.5">
              <span>Supervisory Delegate Full Name:</span>
            </label>
            <input
              type="text"
              value={formData.delegateName}
              onChange={(e) => setFormData({ ...formData, delegateName: e.target.value })}
              className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg p-2.5 text-white font-sans text-xs focus:outline-none"
              placeholder="e.g. Dr. Helena Vance-Holt"
            />
          </div>

          {/* Institution Code */}
          <div>
            <label className="text-gray-300 block mb-1 font-semibold">
              Authoritative Institution / Node Code:
            </label>
            <input
              type="text"
              value={formData.institutionCode}
              onChange={(e) => setFormData({ ...formData, institutionCode: e.target.value })}
              className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg p-2.5 text-white font-mono text-xs focus:outline-none"
              placeholder="e.g. ECB-PRA-FINMA-COLLEGE-01"
            />
          </div>

          {/* Clearance Level */}
          <div>
            <label className="text-gray-300 block mb-1 font-semibold flex items-center gap-1.5">
              <Shield size={14} className="text-amber-400" />
              <span>Supervisory Clearance Level (RBAC):</span>
            </label>
            <select
              value={formData.clearanceLevel}
              onChange={(e) => setFormData({ ...formData, clearanceLevel: e.target.value as ClearanceLevel })}
              className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg p-2.5 text-white font-mono text-xs focus:outline-none cursor-pointer"
            >
              <option value="UNRESTRICTED_SUPERVISORY">UNRESTRICTED_SUPERVISORY (Statutory Full Disclosure)</option>
              <option value="TS_COSMIC_CLEARANCE">TS_COSMIC_CLEARANCE (Deep Space & Cryptographic Keys)</option>
              <option value="TIER1_GSIFI_OFFICER">TIER1_GSIFI_OFFICER (Model Risk & TEE Enclaves)</option>
              <option value="PUBLIC_SCRUTINY">PUBLIC_SCRUTINY (Redacted Stakeholder Public Version)</option>
            </select>
          </div>

          {/* Sectoral Authority */}
          <div>
            <label className="text-gray-300 block mb-1 font-semibold flex items-center gap-1.5">
              <Building2 size={14} className="text-indigo-400" />
              <span>Assigned Sectoral Authority & Jurisdiction:</span>
            </label>
            <textarea
              rows={2}
              value={formData.sectoralAuthority}
              onChange={(e) => setFormData({ ...formData, sectoralAuthority: e.target.value })}
              className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg p-2.5 text-white font-sans text-xs focus:outline-none"
              placeholder="e.g. Global Cross-Border Prudential & Systemic AI Directorate"
            />
          </div>

          {/* Cryptographic Credential Anchor (ML-DSA-65) */}
          <div className="p-3 bg-gray-900/60 border border-gray-800 rounded-xl space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-gray-400 flex items-center gap-1.5">
                <Key size={13} className="text-emerald-400" />
                <span>PQC Lattice Credential Anchor (ML-DSA-65):</span>
              </span>
              <button
                type="button"
                onClick={handleRotateCredential}
                disabled={isRotating}
                className="text-xs text-indigo-400 hover:text-indigo-300 underline disabled:opacity-50"
              >
                {isRotating ? 'Rotating...' : 'Rotate Key'}
              </button>
            </div>
            <div className="bg-black p-2 rounded border border-gray-800 text-[11px] text-emerald-400 truncate">
              {formData.pqcCredentialHash}
            </div>
            <div className="text-[10px] text-gray-500 flex justify-between">
              <span>Last Rotated: {formData.lastCredentialRotation}</span>
              <span className="text-cyan-400">NIST FIPS 204 Valid</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-gray-900/80 flex items-center justify-between font-mono text-xs">
          <button
            type="button"
            onClick={handleReset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white border border-gray-800 transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Defaults</span>
          </button>

          <div className="flex items-center gap-2">
            {savedSuccess && (
              <span className="text-emerald-400 font-bold flex items-center gap-1 animate-pulse">
                <Check size={14} /> Persona Saved!
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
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
              <span>Save & Apply Persona</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
