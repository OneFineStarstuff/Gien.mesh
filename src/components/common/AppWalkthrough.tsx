import React, { useState } from 'react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { Role } from '../../types/index.ts';
import { 
  ShieldCheck, 
  UserCheck, 
  Activity, 
  Lock, 
  ChevronRight, 
  ChevronLeft, 
  X, 
  Check, 
  Sparkles, 
  Layers, 
  Cpu, 
  AlertOctagon, 
  ExternalLink,
  Eye,
  Info
} from 'lucide-react';

export const AppWalkthrough: React.FC = () => {
  const { 
    walkthroughOpen, 
    setWalkthroughOpen, 
    state, 
    setRole 
  } = useGovernance();

  const [currentStep, setCurrentStep] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  if (!walkthroughOpen) return null;

  const handleFinish = () => {
    if (dontShowAgain) {
      try {
        localStorage.setItem('gien_walkthrough_completed', 'true');
      } catch {
        // ignore
      }
    }
    setWalkthroughOpen(false);
  };

  const steps = [
    {
      title: 'Welcome to the GIEN Planetary Governance Mesh',
      subtitle: 'Supervisory intelligence for frontier AGI/ASI containment & systemic risk (2026–2035+)',
      icon: ShieldCheck,
      badge: 'PROTOCOL SGR-028',
      content: (
        <div className="space-y-4 text-xs font-sans text-gray-300">
          <p className="leading-relaxed">
            The <strong>Global Invariant Enforcement Network (GIEN)</strong> is a high-assurance supervisory and governance platform 
            engineered for financial regulators, systemic risk colleges, and Global Systemically Important Financial Institutions (G-SIFIs).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 font-mono text-[11px]">
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-indigo-400 font-bold flex items-center gap-1.5">
                <Activity size={13} /> Multi-Sector Risk Telemetry
              </span>
              <p className="text-gray-400 font-sans text-[11px]">
                Tracks 12 live systemic risk indices including S_sys, G-SRI, C-SRI, cognitive agent drift, and existential containment metrics.
              </p>
            </div>
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                <Lock size={13} /> Post-Quantum WORM Audit
              </span>
              <p className="text-gray-400 font-sans text-[11px]">
                Every telemetry sample and policy evaluation is anchored to an append-only ledger via NIST FIPS 204 (ML-DSA-65) signatures.
              </p>
            </div>
          </div>
          <div className="p-3 bg-indigo-950/30 border border-indigo-500/30 rounded-xl text-indigo-300 font-mono text-[11px] flex items-start gap-2">
            <Info size={14} className="text-indigo-400 shrink-0 mt-0.5" />
            <span>
              <strong>Simulation Mode Active:</strong> You are currently viewing synthetic deterministic PRNG research telemetry for stress modeling. Use the header toggle to switch to Production View.
            </span>
          </div>
        </div>
      )
    },
    {
      title: 'Stakeholder Persona Switcher & Progressive Disclosure',
      subtitle: 'Dynamic role-based filtering of sensitive supervisory intelligence & regulatory guidance',
      icon: UserCheck,
      badge: 'ROLE-BASED REDACTION',
      content: (
        <div className="space-y-4 text-xs font-sans text-gray-300">
          <p className="leading-relaxed">
            A core capability of the GIEN platform is <strong>Progressive Data Disclosure</strong>. Depending on your active 
            stakeholder persona, sensitive regulatory deliberations, proprietary model weights, and technical microcode are 
            dynamically filtered across all pages:
          </p>
          
          {/* Interactive Persona Selector within Walkthrough */}
          <div className="p-3.5 bg-gray-900 border border-gray-800 rounded-xl space-y-2">
            <span className="text-[10px] font-mono text-gray-400 uppercase tracking-wider block font-semibold">
              Test the Persona Switcher (Click to toggle):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 font-mono text-xs">
              {[
                { role: 'REGULATOR', label: 'Regulator / Authority', desc: 'Unmasks statutory sanctions & full dossiers' },
                { role: 'FINANCIAL_INSTITUTION', label: 'Financial Inst. (G-SIFI)', desc: 'Model risk (SR 11-7) & TEE enclaves' },
                { role: 'EXECUTIVE', label: 'Executive Leadership', desc: 'Systemic risk & capital solvency' },
              ].map(item => (
                <button
                  key={item.role}
                  onClick={() => setRole(item.role as Role)}
                  className={`p-2.5 rounded-lg border text-left transition-all ${
                    state.role === item.role
                      ? 'bg-indigo-600/25 border-indigo-500 text-white shadow-sm'
                      : 'bg-black/40 border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <div className="font-bold text-[11px] text-indigo-300">{item.label}</div>
                  <div className="text-[10px] text-gray-500 font-sans mt-0.5">{item.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="p-3 bg-gray-950 border border-gray-800 rounded-xl space-y-1.5 font-mono text-[11px]">
            <div className="flex items-center justify-between text-gray-400">
              <span>Preview of Sensitive Intelligence for: <strong>{state.role}</strong></span>
              <span className="text-emerald-400">Live Dynamic Mask</span>
            </div>
            {state.role === 'REGULATOR' ? (
              <div className="p-2 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-sans text-xs">
                ✓ <strong>DIRECTIVE SGR-028-D4:</strong> G-SIFI Node #042 issued formal inquiry for liquidity threshold drift. College hearing scheduled.
              </div>
            ) : state.role === 'FINANCIAL_INSTITUTION' ? (
              <div className="p-2 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 font-sans text-xs">
                ✓ <strong>SR 11-7 COMPLIANCE:</strong> AMD SEV-SNP remote attestation validated. zkML model weight integrity proofs verified (99.8%).
              </div>
            ) : (
              <div className="p-2 rounded bg-purple-500/10 border border-purple-500/30 text-purple-300 font-sans text-xs">
                ✓ <strong>EXECUTIVE SOLVENCY:</strong> Systemic Risk Index S_sys is nominal (0.242). $2.84T clearing volume with zero buffer add-on penalties.
              </div>
            )}
          </div>
        </div>
      )
    },
    {
      title: 'Sector Influence & Shock Propagation Graph',
      subtitle: 'Visualizing cross-sector systemic interdependencies and contagion cascades',
      icon: Activity,
      badge: 'SPECTRAL CONTAGION',
      content: (
        <div className="space-y-4 text-xs font-sans text-gray-300">
          <p className="leading-relaxed">
            The platform visualizes the planetary mesh across 8 interlinked governance sectors (Interbank Clearing, Sovereign Debt, Synthetic Derivatives, Autonomous AI Market Makers, Cross-Border FX, RTEE Silicon, Orbital Relays, and Power Grids).
          </p>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-2 font-mono text-[11px]">
            <div className="text-indigo-400 font-bold">Key Capabilities:</div>
            <ul className="space-y-1 text-gray-400 list-disc list-inside font-sans text-xs">
              <li><strong>Interactive Directed Graph:</strong> Inspect edge propagation weights and financial contagion velocity ($/bln/s).</li>
              <li><strong>Simulated Sector Shocks:</strong> Trigger simulated stress shocks on any sector to observe contagion propagation cascades in real time.</li>
              <li><strong>Dynamic Firebreak Trips:</strong> Automated containment circuit breakers isolate high-drift agents before contagion spreads.</li>
            </ul>
          </div>
          <div className="p-3 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-emerald-300 font-mono text-[11px]">
            Tip: Access the new <strong>Sector Influence Graph</strong> directly from the Daily Brief dashboard or the Risk Telemetry matrix.
          </div>
        </div>
      )
    },
    {
      title: 'Hands-Free Voice Controls & Emergency Containment',
      subtitle: 'Web Speech API navigation, voice briefing, and simulated tripwire safeguards',
      icon: AlertOctagon,
      badge: 'SAFEGUARD TRIPWIRE',
      content: (
        <div className="space-y-4 text-xs font-sans text-gray-300">
          <p className="leading-relaxed">
            The platform offers hands-free operation and accessibility compliance (WCAG 2.1 AA) alongside critical containment tripwires:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono text-[11px]">
            <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl space-y-1">
              <span className="text-indigo-400 font-bold">Voice Commands Guide</span>
              <p className="text-gray-400 font-sans text-[11px]">
                Click the microphone icon or press <kbd className="px-1 py-0.5 bg-black border border-gray-800 rounded">Ctrl+K</kbd> to view commands for navigation and persona switching.
              </p>
            </div>
            <div className="p-3 bg-red-950/30 border border-red-500/30 rounded-xl space-y-1">
              <span className="text-red-400 font-bold">Emergency Stop Tripwire</span>
              <p className="text-gray-400 font-sans text-[11px]">
                The red "EMERGENCY STOP" button provides an immediate simulated autonomous containment safeguard with permanent WORM audit logging.
              </p>
            </div>
          </div>
          <p className="text-gray-400 font-sans text-xs leading-relaxed">
            You are ready to begin supervisory oversight. You can reopen this walkthrough anytime from the header profile menu.
          </p>
        </div>
      )
    }
  ];

  const current = steps[currentStep];
  const StepIcon = current.icon;

  return (
    <div 
      className="fixed inset-0 z-[75] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md font-sans animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="walkthrough-title"
    >
      <div className="relative w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Modal Top Header */}
        <div className="p-5 border-b border-gray-800 bg-gray-900/60 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 shadow-inner">
              <StepIcon size={20} className="animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="walkthrough-title" className="text-base sm:text-lg font-bold text-white tracking-tight">
                  {current.title}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  {current.badge}
                </span>
              </div>
              <p className="text-xs text-gray-400 font-mono mt-0.5">
                {current.subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={handleFinish}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 border border-transparent hover:border-gray-700 transition-colors"
            aria-label="Close walkthrough"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto max-h-[60vh]">
          {current.content}
        </div>

        {/* Footer Navigation Bar */}
        <div className="p-4 border-t border-gray-800 bg-gray-900/60 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <label className="flex items-center gap-2 text-xs font-mono text-gray-400 cursor-pointer self-start sm:self-center">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded bg-black border-gray-700 text-indigo-600 focus:ring-0 cursor-pointer"
            />
            <span>Don't show this tour automatically on startup</span>
          </label>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            {/* Step Dots */}
            <div className="flex items-center gap-1.5 mr-2">
              {steps.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setCurrentStep(i)}
                  className={`h-2 rounded-full transition-all ${
                    currentStep === i ? 'w-6 bg-indigo-500' : 'w-2 bg-gray-700 hover:bg-gray-500'
                  }`}
                  aria-label={`Jump to step ${i + 1}`}
                />
              ))}
            </div>

            {currentStep > 0 && (
              <button
                onClick={() => setCurrentStep(prev => prev - 1)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300 font-mono text-xs border border-gray-800 transition-colors"
              >
                <ChevronLeft size={14} />
                <span>Prev</span>
              </button>
            )}

            {currentStep < steps.length - 1 ? (
              <button
                onClick={() => setCurrentStep(prev => prev + 1)}
                className="flex items-center gap-1 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-mono text-xs font-bold transition-all shadow-sm"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-mono text-xs font-bold transition-all shadow-sm"
              >
                <Check size={14} />
                <span>Enter Mesh</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
