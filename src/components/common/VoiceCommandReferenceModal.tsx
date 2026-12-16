import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { VoiceCommander } from '../../utils/voiceCommander.ts';
import {
  Mic,
  X,
  Search,
  Compass,
  UserCheck,
  Zap,
  Copy,
  Check,
  Lock,
  Headphones,
  Play,
  Send,
} from 'lucide-react';

export const VoiceCommandReferenceModal: React.FC = () => {
  const {
    voiceRefModalOpen,
    setVoiceRefModalOpen,
    setRole,
    toggleComputeMode,
    setCommandPaletteOpen,
    startVoiceBriefing,
    stopVoiceBriefing,
    engageSafeguardMode,
    disarmSafeguardMode,
    triggerSystemShock,
    exportOscalBundle,
  } = useGovernance();
  const navigate = useNavigate();
  const [filterQuery, setFilterQuery] = useState('');
  const [copied, setCopied] = useState(false);
  const [testPhrase, setTestPhrase] = useState('');
  const [lastExecutionFeedback, setLastExecutionFeedback] = useState<string | null>(null);

  if (!voiceRefModalOpen) return null;

  const runPhrase = (phrase: string) => {
    const commander = new VoiceCommander({
      engageSafeguardMode,
      disarmSafeguardMode,
      runSimulation: triggerSystemShock,
      exportOscal: exportOscalBundle,
      navigate,
      setRole,
      setCommandPaletteOpen,
      toggleComputeMode,
      startVoiceBriefing,
      stopVoiceBriefing,
      setVoiceRefModalOpen,
    });
    const res = commander.executeTranscript(phrase);
    setLastExecutionFeedback(res.feedback);
  };

  const commandCategories = [
    {
      id: 'actions',
      title: 'Supervisory Safeguards, Simulations & OSCAL Exports',
      icon: Zap,
      description: 'Trigger core platform safeguards, systemic shock simulations, and OSCAL exports hands-free:',
      commands: [
        { phrase: '"Trigger Safeguard Mode"', exec: 'Trigger Safeguard Mode', target: 'Global Safeguard Lock (All Stacks)', description: 'Instantly engages Safeguard Mode across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0' },
        { phrase: '"Disarm Safeguard Mode"', exec: 'Disarm Safeguard Mode', target: 'Baseline Supervision Regime', description: 'Releases global Safeguard containment lock and restores baseline compute mode' },
        { phrase: '"Run Simulation"', exec: 'Run Simulation', target: 'Systemic Shock Stress Simulation', description: 'Executes a deterministic systemic risk shock across S_sys, p(doom), and cross-sector risk' },
        { phrase: '"Export OSCAL"', exec: 'Export OSCAL', target: 'OSCAL 1.2.3 JSON Bundle', description: 'Generates and downloads a signed OSCAL 1.2.3 assessment results bundle' },
        { phrase: '"Open Search" / "Find"', exec: 'Open Search', target: 'GlobalGovSearch (Fuse.js)', description: 'Triggers the global regulatory search dialog across all statutory articles' },
        { phrase: '"Toggle Compute Mode"', exec: 'Toggle Compute Mode', target: 'Compute Governance Regime', description: 'Switches between BASELINE (100% capacity) and ELEVATED governance modes' },
        { phrase: '"Play Audio Briefing"', exec: 'Play Audio Briefing', target: 'Speech Synthesis Engine', description: 'Initiates hands-free audio narration of the current 24h supervisory briefing' },
        { phrase: '"Stop Audio" / "Mute"', exec: 'Stop Audio', target: 'Audio Synthesizer Stop', description: 'Immediately halts ongoing speech synthesis narration' },
      ],
    },
    {
      id: 'navigation',
      title: 'Voice Navigation (All Application Pages)',
      icon: Compass,
      description: 'Say any of the following phrases to jump straight to the corresponding supervisory viewport:',
      commands: [
        { phrase: '"Go to Dashboard" / "Daily Brief"', exec: 'Go to Dashboard', target: 'Daily Supervisory Brief (/dashboard)', description: 'Opens the 24h supervisory briefing dossier & key telemetry widgets' },
        { phrase: '"Open Risk Constellation" / "Risk Indices"', exec: 'Open Risk Constellation', target: 'Systemic Risk Telemetry (/risk-indices)', description: 'View 12 live indices (S_sys, G-SRI, C-SRI, p(doom)) & D3 Risk Constellation' },
        { phrase: '"Go to Compliance Matrix"', exec: 'Go to Compliance Matrix', target: 'Compliance Matrix (/compliance)', description: 'Inspect cross-jurisdictional matrix across 20 international frameworks' },
        { phrase: '"Go to Compliance Scanner"', exec: 'Go to Compliance Scanner', target: 'OSCAL 1.1.2 Scanner (/compliance-scanner)', description: 'Runs continuous compliance-as-code audits & deviation checks' },
        { phrase: '"Go to Governance Stacks" / "Omni-Sentinel"', exec: 'Go to Governance Stacks', target: 'Governance Stacks (/governance-stacks)', description: 'Inspects real-time Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0 stacks' },
        { phrase: '"Go to Audit Logs"', exec: 'Go to Audit Logs', target: 'Forensic Audit Logs (/audit-logs)', description: 'Inspects PQC-signed chronological intervention and compliance audit trail' },
        { phrase: '"Go to Cryptographic Integrity" / "zkML"', exec: 'Go to Cryptographic Integrity', target: 'Crypto Integrity (/cryptographic-integrity)', description: 'Validates post-quantum ML-DSA-65 signatures and zero-knowledge proofs' },
        { phrase: '"Go to Digital Twin"', exec: 'Go to Digital Twin', target: 'Digital Twin (/digital-twin)', description: 'Explore planetary supervisory simulation panels 13 through 15' },
        { phrase: '"Go to Scenario Simulator"', exec: 'Go to Scenario Simulator', target: 'Scenario Planner (/scenario-planner)', description: 'Simulate governance phase transitions and constitutional stress tests' },
        { phrase: '"Go to Constitutional Invariants"', exec: 'Go to Constitutional Invariants', target: 'Constitutional Invariants (/constitutional)', description: 'Audit mathematical invariants CI-001 through CI-024 with TLA+ proofs' },
        { phrase: '"Go to Submission Packages"', exec: 'Go to Submission Packages', target: 'Submission Builder (/submission-packages)', description: 'Assemble, seal, and export SGR-028 filing packages and audit logs' },
        { phrase: '"Go to Long Horizon" / "Omega GAR"', exec: 'Go to Long Horizon', target: 'Long Horizon (/long-horizon)', description: 'Review evolutionary arcs and Phase Ω-GAR dissolution protocols' },
      ],
    },
    {
      id: 'persona',
      title: 'Stakeholder Persona Toggling (Dynamic Data Masking)',
      icon: UserCheck,
      description: 'Switch user persona to filter sensitive data visibility, regulatory guidance, and cloaking levels:',
      commands: [
        { phrase: '"Switch to Regulator" / "Authority"', exec: 'Switch to Regulator', target: 'Regulator / Supervisory Authority', description: 'Unmasks statutory enforcement actions, SGR-028 compliance, and full audit dossiers' },
        { phrase: '"Switch to Financial Institution" / "Bank"', exec: 'Switch to Financial Institution', target: 'Financial Institution (G-SIFI / LFI)', description: 'Emphasizes SR 11-7 model risk management, capital adequacy, and TEE enclaves' },
        { phrase: '"Switch to Executive" / "Board"', exec: 'Switch to Executive', target: 'Executive Leadership & Board', description: 'Provides high-level solvency, strategic risk exposure, and systemic heatmaps' },
        { phrase: '"Switch to Engineer" / "SecOps"', exec: 'Switch to Engineer', target: 'Governance Engineer / SecOps', description: 'Exposes raw TEE attestation quotes, microcode patches, and OPA/Rego rule code' },
        { phrase: '"Switch to Researcher"', exec: 'Switch to Researcher', target: 'Research Stakeholder', description: 'Accesses formal mathematical specifications, TLA+ proofs, and scenario seeds' },
      ],
    },
  ];

  const filteredCategories = commandCategories
    .map(cat => ({
      ...cat,
      commands: cat.commands.filter(
        cmd =>
          cmd.phrase.toLowerCase().includes(filterQuery.toLowerCase()) ||
          cmd.target.toLowerCase().includes(filterQuery.toLowerCase()) ||
          cmd.description.toLowerCase().includes(filterQuery.toLowerCase())
      ),
    }))
    .filter(cat => cat.commands.length > 0);

  const handleCopyAll = () => {
    const text = commandCategories
      .map(
        cat =>
          `${cat.title}\n` +
          cat.commands
            .map(c => `  • ${c.phrase} -> ${c.target} (${c.description})`)
            .join('\n')
      )
      .join('\n\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/85 font-sans animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-ref-title"
    >
      <div className="relative w-full max-w-3xl max-h-[90vh] bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-900/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shadow-inner">
              <Mic size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="voice-ref-title" className="text-lg font-bold text-white tracking-tight">
                  VoiceCommander Reference &amp; Command Console
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  WEB SPEECH API
                </span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  WCAG 2.1 AA
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                Hands-free speech commands and interactive phrase execution for regulators and engineers.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setVoiceRefModalOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 border border-transparent hover:border-gray-700 transition-colors"
            aria-label="Close voice reference dialog"
          >
            <X size={18} />
          </button>
        </div>

        {/* Toolbar: Filter + Interactive Test Runner + Copy */}
        <div className="p-4 border-b border-gray-800/80 bg-gray-950 space-y-2.5 shrink-0">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-72">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={filterQuery}
                onChange={e => setFilterQuery(e.target.value)}
                placeholder="Filter commands (e.g., 'safeguard', 'oscal')..."
                className="w-full bg-gray-900 border border-gray-800 focus:border-indigo-500 rounded-lg pl-9 pr-3 py-1.5 text-xs text-white font-mono placeholder:text-gray-500 focus:outline-none transition-colors"
              />
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                if (testPhrase.trim()) {
                  runPhrase(testPhrase);
                  setTestPhrase('');
                }
              }}
              className="flex items-center gap-1.5 w-full sm:w-auto flex-1 max-w-sm"
            >
              <input
                type="text"
                value={testPhrase}
                onChange={e => setTestPhrase(e.target.value)}
                placeholder="Type phrase (e.g. Run Simulation)..."
                aria-label="Test VoiceCommander phrase"
                className="flex-1 bg-black border border-gray-800 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono placeholder:text-gray-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 text-xs font-mono font-bold whitespace-nowrap"
              >
                <Send size={12} />
                <span>Run</span>
              </button>
            </form>

            <button
              type="button"
              onClick={handleCopyAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-850 text-gray-300 hover:text-white border border-gray-800 text-xs font-mono transition-colors shrink-0"
              title="Copy complete list of voice commands to clipboard"
            >
              {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              <span>{copied ? 'Copied' : 'Copy Sheet'}</span>
            </button>
          </div>

          {lastExecutionFeedback && (
            <div
              data-testid="voice-ref-execution-feedback"
              className="px-3 py-1.5 rounded-lg bg-cyan-950/30 border border-cyan-500/40 text-cyan-200 text-xs font-mono"
            >
              {lastExecutionFeedback}
            </div>
          )}
        </div>

        {/* Main Command Lists (Scrollable) */}
        <div className="p-5 overflow-y-auto space-y-6 flex-1">
          {filteredCategories.length === 0 ? (
            <div className="text-center py-12 text-gray-500 font-mono text-xs">
              No voice commands found matching &ldquo;{filterQuery}&rdquo;.
            </div>
          ) : (
            filteredCategories.map(category => {
              const Icon = category.icon;
              return (
                <div key={category.id} className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Icon size={16} className="text-indigo-400" />
                    <h3 className="text-sm font-bold text-white tracking-tight">
                      {category.title}
                    </h3>
                    <span className="text-[11px] font-mono text-gray-500">
                      ({category.commands.length} commands)
                    </span>
                  </div>
                  <p className="text-xs text-gray-400">{category.description}</p>

                  <div className="grid grid-cols-1 gap-2">
                    {category.commands.map((cmd, i) => (
                      <div
                        key={i}
                        className="bg-gray-900/80 hover:bg-gray-900 border border-gray-800/80 hover:border-indigo-500/40 rounded-xl p-3 flex flex-col md:flex-row md:items-center justify-between gap-2 transition-all group"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-bold text-indigo-300 bg-indigo-950/40 border border-indigo-500/30 px-2 py-0.5 rounded">
                              {cmd.phrase}
                            </span>
                            <span className="text-xs font-semibold text-gray-200">
                              → {cmd.target}
                            </span>
                          </div>
                          <p className="text-[11px] text-gray-400 font-sans">
                            {cmd.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => runPhrase(cmd.exec)}
                          className="self-start md:self-center shrink-0 flex items-center gap-1 px-2.5 py-1 rounded text-[10px] font-mono font-bold bg-indigo-500/15 hover:bg-indigo-600 text-indigo-300 hover:text-white border border-indigo-500/30 transition-colors"
                        >
                          <Play size={10} />
                          <span>Issue</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}

          {/* Privacy & Technical Assurances */}
          <div className="p-4 bg-gray-900/40 border border-gray-800 rounded-xl space-y-2 font-mono text-xs text-gray-400">
            <div className="flex items-center gap-2 text-indigo-400 font-bold">
              <Lock size={14} />
              <span>Cryptographic Privacy &amp; Browser Security Assurances</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              • <strong>Zero External Streaming</strong>: Voice audio is parsed strictly through the client browser&apos;s local SpeechRecognition engine. No voice biometric data is transmitted to third-party cloud services.
              <br />
              • <strong>Instant Safeguard Engagement</strong>: Uttering <em>&ldquo;Trigger Safeguard Mode&rdquo;</em> or <em>&ldquo;Emergency Stop&rdquo;</em> immediately locks Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0 into Safeguard Containment.
              <br />
              • <strong>Accessibility Compliance</strong>: Employs standard WAI-ARIA live regions (<code className="text-indigo-300">aria-live=&quot;polite&quot;</code>) for screen reader parity across all supervisory actions.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-800 bg-gray-900/60 flex items-center justify-between shrink-0 font-mono text-xs text-gray-400">
          <div className="flex items-center gap-2">
            <Headphones size={14} className="text-indigo-400" />
            <span>Say &ldquo;Help&rdquo; or &ldquo;Trigger Safeguard Mode&rdquo; anytime</span>
          </div>
          <button
            type="button"
            onClick={() => setVoiceRefModalOpen(false)}
            className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-sm"
          >
            Close Reference
          </button>
        </div>
      </div>
    </div>
  );
};
