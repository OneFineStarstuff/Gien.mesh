import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { Role } from '../../types/index.ts';
import { 
  Search, 
  LayoutDashboard, 
  Activity, 
  ShieldCheck, 
  Cpu, 
  Lock, 
  Binary, 
  GitBranch, 
  Scale, 
  FileText, 
  Infinity as InfinityIcon, 
  Zap, 
  ShieldAlert, 
  Volume2, 
  UserCheck, 
  Download, 
  X, 
  CornerDownLeft,
  Sparkles
} from 'lucide-react';

interface CommandItem {
  id: string;
  category: 'NAVIGATION' | 'ACTIONS' | 'ROLES';
  title: string;
  subtitle: string;
  shortcut?: string;
  icon: React.ComponentType<{ size: number; className?: string }>;
  action: () => void;
}

export const CommandPalette: React.FC = () => {
  const { 
    commandPaletteOpen, 
    setCommandPaletteOpen, 
    setRole, 
    toggleComputeMode, 
    toggleKillSwitch, 
    startVoiceBriefing,
    dismissAlert,
    state 
  } = useGovernance();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [commandPaletteOpen]);

  const close = () => setCommandPaletteOpen(false);

  const commands: CommandItem[] = [
    // Navigation
    {
      id: 'nav-dashboard',
      category: 'NAVIGATION',
      title: 'Daily Supervisory Brief',
      subtitle: 'Executive posture, 24h evaluation window, and college transmission',
      shortcut: 'G D',
      icon: LayoutDashboard,
      action: () => { navigate('/dashboard'); close(); },
    },
    {
      id: 'nav-risk',
      category: 'NAVIGATION',
      title: 'Systemic Risk Telemetry & Indices',
      subtitle: 'S_sys, G-SRI, C-SRI, radar charts, and agent correlation graph',
      shortcut: 'G R',
      icon: Activity,
      action: () => { navigate('/risk-indices'); close(); },
    },
    {
      id: 'nav-compliance',
      category: 'NAVIGATION',
      title: 'Cross-Jurisdictional Compliance Matrix',
      subtitle: 'OSCAL 1.1.2 mapping, OPA-Rego policies, and vertical framework progress',
      shortcut: 'G C',
      icon: ShieldCheck,
      action: () => { navigate('/compliance'); close(); },
    },
    {
      id: 'nav-citations',
      category: 'NAVIGATION',
      title: 'Automated Citations Engine (EU AI Act, GDPR, Basel III)',
      subtitle: 'Real-time telemetry mapped to statutory articles, OPA-Rego gates, and WORM evidence links',
      shortcut: 'G A',
      icon: Scale,
      action: () => { navigate('/compliance'); close(); },
    },
    {
      id: 'nav-zkml',
      category: 'NAVIGATION',
      title: 'zkML Model Weight Verification Dashboard',
      subtitle: 'Validate AI model weights without exposing proprietary weights or customer PII',
      shortcut: 'G Z',
      icon: Binary,
      action: () => { navigate('/cryptographic-integrity'); close(); },
    },
    {
      id: 'nav-stacks',
      category: 'NAVIGATION',
      title: 'Operational Governance Stacks',
      subtitle: 'Sentinel v2.4, Omni-Sentinel v4.0, SCP v3.0, and Control Domains 01–10',
      shortcut: 'G S',
      icon: Cpu,
      action: () => { navigate('/governance-stacks'); close(); },
    },
    {
      id: 'nav-crypto',
      category: 'NAVIGATION',
      title: 'Cryptographic Integrity & PQC Ledger',
      subtitle: 'NIST FIPS 203/204/205 suite, zkML proofs, and hardware RTEE attestation',
      shortcut: 'G P',
      icon: Lock,
      action: () => { navigate('/cryptographic-integrity'); close(); },
    },
    {
      id: 'nav-twin',
      category: 'NAVIGATION',
      title: 'Supervisory Digital Twin & Replay',
      subtitle: 'Deterministic stress-test replay bundles for Panels 13–15',
      shortcut: 'G T',
      icon: Binary,
      action: () => { navigate('/digital-twin'); close(); },
    },
    {
      id: 'nav-scenario',
      category: 'NAVIGATION',
      title: 'Governance Transition & Scenario Simulator',
      subtitle: 'Multi-decade phase transitions (VI-δ → VII) and Ω-GAR dissolution arc',
      shortcut: 'G X',
      icon: GitBranch,
      action: () => { navigate('/scenario-planner'); close(); },
    },
    {
      id: 'nav-constitutional',
      category: 'NAVIGATION',
      title: 'Constitutional Invariants & CFE-1.0',
      subtitle: 'TLA+ specifications CI-001–024, treaty accords, and Infinity Pillars',
      shortcut: 'G I',
      icon: Scale,
      action: () => { navigate('/constitutional'); close(); },
    },
    {
      id: 'nav-packages',
      category: 'NAVIGATION',
      title: 'Submission Package Builder',
      subtitle: 'Regulator-ready XML/PDF export and 6-stage college dispatch protocol',
      shortcut: 'G B',
      icon: FileText,
      action: () => { navigate('/submission-packages'); close(); },
    },
    {
      id: 'nav-horizon',
      category: 'NAVIGATION',
      title: 'Long-Horizon Architecture & Ω-GAR',
      subtitle: 'Eternal Corpus transmission beacons, Epitaph & Invocation Codices',
      shortcut: 'G L',
      icon: InfinityIcon,
      action: () => { navigate('/long-horizon'); close(); },
    },

    // Actions
    {
      id: 'act-compute',
      category: 'ACTIONS',
      title: `Toggle Compute Allocation (${state.computeMode === 'BASELINE' ? 'Switch to ELEVATED' : 'Switch to BASELINE'})`,
      subtitle: 'Allocate dynamic cryptographic proof generation and TEE telemetry cycles',
      shortcut: 'ALT C',
      icon: Zap,
      action: () => { toggleComputeMode(); close(); },
    },
    {
      id: 'act-killswitch',
      category: 'ACTIONS',
      title: state.killSwitchArmed ? 'Disarm Kill-Switch Tripwire' : 'Arm Kill-Switch Tripwire',
      subtitle: 'Hardware enclave emergency containment circuit-breaker',
      shortcut: 'ALT K',
      icon: ShieldAlert,
      action: () => { toggleKillSwitch(); close(); },
    },
    {
      id: 'act-audio',
      category: 'ACTIONS',
      title: 'Play 24h Audio Supervisory Briefing',
      subtitle: 'Web Speech API synthesis of daily executive governance posture',
      shortcut: 'ALT A',
      icon: Volume2,
      action: () => { startVoiceBriefing(); close(); },
    },
    {
      id: 'act-alert',
      category: 'ACTIONS',
      title: 'Acknowledge Active Supervisory Alert',
      subtitle: 'Dismiss top priority elevated agent drift alert',
      icon: X,
      action: () => { dismissAlert(); close(); },
    },

    // Roles
    {
      id: 'role-regulator',
      category: 'ROLES',
      title: 'Switch Role: Supervisory Authority / Regulator',
      subtitle: 'Focus on compliance matrices, submission packages, and treaty audit filing',
      icon: UserCheck,
      action: () => { setRole('REGULATOR'); close(); },
    },
    {
      id: 'role-engineer',
      category: 'ROLES',
      title: 'Switch Role: Governance Engineer',
      subtitle: 'Focus on TEE quotes, OSCAL diffs, zkML pipelines, and ZTAI remediation',
      icon: UserCheck,
      action: () => { setRole('ENGINEER'); close(); },
    },
    {
      id: 'role-executive',
      category: 'ROLES',
      title: 'Switch Role: Executive Leadership',
      subtitle: 'Focus on systemic risk scores, capital adequacy, and strategic posture',
      icon: UserCheck,
      action: () => { setRole('EXECUTIVE'); close(); },
    },
    {
      id: 'role-researcher',
      category: 'ROLES',
      title: 'Switch Role: Educational / Research Stakeholder',
      subtitle: 'Focus on TLA+ formal proofs, constitutional invariants, and scenario simulations',
      icon: UserCheck,
      action: () => { setRole('RESEARCHER'); close(); },
    },
  ];

  const filtered = commands.filter(cmd => 
    cmd.title.toLowerCase().includes(query.toLowerCase()) ||
    cmd.subtitle.toLowerCase().includes(query.toLowerCase()) ||
    cmd.category.toLowerCase().includes(query.toLowerCase())
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev + 1) % (filtered.length || 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev - 1 + (filtered.length || 1)) % (filtered.length || 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filtered[selectedIndex]) {
        filtered[selectedIndex].action();
      }
    } else if (e.key === 'Escape') {
      close();
    }
  };

  if (!commandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-6 md:p-20 flex items-start justify-center">
      {/* Backdrop */}
      <div 
        onClick={close}
        className="fixed inset-0 bg-black/80 backdrop-blur-sm transition-opacity" 
      />

      {/* Palette Modal */}
      <div 
        className="relative w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden font-mono text-xs z-10"
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-gray-800 bg-gray-900/80">
          <Search size={18} className="text-indigo-400 mr-3 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search supervisory corpus... (Esc to close)"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            className="w-full bg-transparent text-white placeholder-gray-500 focus:outline-none text-sm font-mono"
          />
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[10px] text-gray-400 bg-gray-800 border border-gray-700 rounded">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-gray-800/40">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No matching commands or supervisory entities found for "{query}".
            </div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id}
                  onClick={item.action}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors ${
                    isSelected 
                      ? 'bg-indigo-600/20 border border-indigo-500/50 text-white' 
                      : 'text-gray-300 hover:bg-gray-900'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isSelected ? 'bg-indigo-600 text-white' : 'bg-gray-900 text-gray-400 border border-gray-800'}`}>
                      <Icon size={16} />
                    </div>
                    <div>
                      <div className="font-bold text-white text-xs font-sans flex items-center gap-2">
                        <span>{item.title}</span>
                        <span className="text-[9px] font-mono px-1.5 py-0.2 rounded bg-gray-900 text-gray-500 uppercase border border-gray-800">
                          {item.category}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-400 font-sans mt-0.5 line-clamp-1">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.shortcut && (
                      <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-900 text-gray-400 border border-gray-800">
                        {item.shortcut}
                      </kbd>
                    )}
                    {isSelected && (
                      <CornerDownLeft size={14} className="text-indigo-400" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-gray-900/60 border-t border-gray-800 flex justify-between items-center text-[10px] text-gray-500">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <span className="text-indigo-400 font-semibold">GIEN Supervisory Core v3.0</span>
        </div>
      </div>
    </div>
  );
};
