import { Role } from '../types/index.ts';

export type VoiceCommandCategory = 'SAFEGUARD' | 'SIMULATION' | 'EXPORT' | 'NAVIGATION' | 'PERSONA' | 'OPERATIONS';

export interface VoiceCommandActionPayload {
  kind:
    | 'TRIGGER_SAFEGUARD'
    | 'DISARM_SAFEGUARD'
    | 'RUN_SIMULATION'
    | 'EXPORT_OSCAL'
    | 'NAVIGATE'
    | 'SWITCH_ROLE'
    | 'OPEN_SEARCH'
    | 'TOGGLE_COMPUTE'
    | 'PLAY_AUDIO'
    | 'STOP_AUDIO'
    | 'OPEN_HELP'
    | 'UNLOCK_SECRET';
  route?: string;
  role?: Role;
  secretId?: string;
  feedback: string;
}

export interface VoiceCommandDefinition {
  id: string;
  category: VoiceCommandCategory;
  phrases: string[];
  label: string;
  description: string;
}

export const VOICE_COMMAND_DEFINITIONS: VoiceCommandDefinition[] = [
  {
    id: 'trigger-safeguard',
    category: 'SAFEGUARD',
    phrases: ['Trigger Safeguard Mode', 'Emergency Stop', 'Engage Safeguard'],
    label: 'Safeguard Mode',
    description: 'Instantly engages Safeguard Mode containment across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0.',
  },
  {
    id: 'disarm-safeguard',
    category: 'SAFEGUARD',
    phrases: ['Disarm Safeguard Mode', 'Restore Baseline Safeguard'],
    label: 'Disarm Safeguard',
    description: 'Releases global Safeguard Mode containment lock back to supervised regime.',
  },
  {
    id: 'run-simulation',
    category: 'SIMULATION',
    phrases: ['Run Simulation', 'Trigger Systemic Shock', 'Simulate Shock'],
    label: 'Run Simulation',
    description: 'Executes a deterministic systemic risk shock & opens simulation telemetry.',
  },
  {
    id: 'export-oscal',
    category: 'EXPORT',
    phrases: ['Export OSCAL', 'Download OSCAL Assessment'],
    label: 'Export OSCAL',
    description: 'Generates and downloads a signed OSCAL assessment results JSON bundle.',
  },
  {
    id: 'nav-risk',
    category: 'NAVIGATION',
    phrases: ['Go to Risk Constellation', 'Open Risk Indices'],
    label: 'Risk Constellation',
    description: 'Navigates to the Systemic Risk Telemetry & D3.js Risk Constellation view.',
  },
  {
    id: 'nav-stacks',
    category: 'NAVIGATION',
    phrases: ['Go to Governance Stacks', 'Open Sentinel Stack'],
    label: 'Governance Stacks',
    description: 'Navigates to the Operational Governance Stacks view.',
  },
];

export interface VoiceCommandCallbacks {
  engageSafeguardMode: (reason?: string, source?: 'HEADER_EMERGENCY_STOP' | 'VOICE_COMMAND' | 'AUTOMATED') => void;
  disarmSafeguardMode: () => void;
  runSimulation: () => void;
  exportOscal: () => void;
  navigate: (path: string) => void;
  setRole: (role: Role) => void;
  setCommandPaletteOpen: (open: boolean) => void;
  toggleComputeMode: () => void;
  startVoiceBriefing: () => void;
  stopVoiceBriefing: () => void;
  setVoiceRefModalOpen: (open: boolean) => void;
  onTriggerEmergencyStopModal?: () => void;
  onUnlockSecret?: (secretId: string) => void;
}

export interface VoiceCommandExecutionResult {
  handled: boolean;
  transcript: string;
  action: VoiceCommandActionPayload | null;
  feedback: string;
}

/**
 * Pure deterministic parser mapping natural-language voice transcripts to GIEN supervisory commands.
 */
export function parseVoiceCommand(rawTranscript: string): VoiceCommandActionPayload | null {
  const text = rawTranscript.toLowerCase().trim();
  if (!text) return null;

  // Safeguard Mode & Emergency Stop (highest safety priority)
  if (
    text.includes('disarm safeguard') ||
    text.includes('release safeguard') ||
    text.includes('exit safeguard') ||
    text.includes('restore baseline')
  ) {
    return {
      kind: 'DISARM_SAFEGUARD',
      feedback: 'Disarmed global Safeguard Mode containment across governance stacks.',
    };
  }

  if (
    text.includes('trigger safeguard') ||
    text.includes('engage safeguard') ||
    text.includes('activate safeguard') ||
    text.includes('safeguard mode') ||
    text.includes('emergency stop') ||
    text.includes('kill switch') ||
    text.includes('kill-switch') ||
    text.includes('on-chain kill') ||
    text.includes('on chain kill') ||
    text.includes('engage containment')
  ) {
    return {
      kind: 'TRIGGER_SAFEGUARD',
      feedback: 'Safeguard Mode ENGAGED across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0.',
    };
  }

  // Export OSCAL (check before general 'oscal'/'compliance' navigation)
  if (
    (text.includes('export') || text.includes('download') || text.includes('generate')) &&
    text.includes('oscal')
  ) {
    return {
      kind: 'EXPORT_OSCAL',
      feedback: 'Exported signed OSCAL 1.2.3 / 1.1.2 assessment results JSON.',
    };
  }

  // Run Simulation
  if (
    text.includes('run simulation') ||
    text.includes('start simulation') ||
    text.includes('simulate shock') ||
    text.includes('trigger shock') ||
    text.includes('stress simulation')
  ) {
    return {
      kind: 'RUN_SIMULATION',
      feedback: 'Executed live systemic shock simulation across GIEN telemetry mesh.',
    };
  }

  // Secret Acoustic Override (must precede general 'omega' route match)
  if (text.includes('omega secret') || text.includes('unlock secret')) {
    return {
      kind: 'UNLOCK_SECRET',
      secretId: 'SECRET_VOICE_OMEGA',
      feedback: 'Classified Acoustic Directive Unlocked: VOICE-CMD-OMEGA (+200 Challenge Pts)',
    };
  }

  // Navigation Commands
  if (text.includes('dashboard') || text.includes('daily brief')) {
    return { kind: 'NAVIGATE', route: '/dashboard', feedback: 'Navigated to Daily Supervisory Brief' };
  }
  if (text.includes('constellation') || text.includes('risk') || text.includes('telemetry') || text.includes('indices')) {
    return { kind: 'NAVIGATE', route: '/risk-indices', feedback: 'Navigated to Systemic Risk Telemetry & Constellation' };
  }
  if (text.includes('scanner')) {
    return { kind: 'NAVIGATE', route: '/compliance-scanner', feedback: 'Navigated to OSCAL Compliance Scanner' };
  }
  if (text.includes('compliance') || text.includes('matrix') || text.includes('oscal')) {
    return { kind: 'NAVIGATE', route: '/compliance', feedback: 'Navigated to Compliance Matrix' };
  }
  if (text.includes('stack') || text.includes('governance stack') || text.includes('omni sentinel')) {
    return { kind: 'NAVIGATE', route: '/governance-stacks', feedback: 'Navigated to Operational Governance Stacks' };
  }
  if (text.includes('crypto') || text.includes('integrity') || text.includes('zkml') || text.includes('pqc')) {
    return { kind: 'NAVIGATE', route: '/cryptographic-integrity', feedback: 'Navigated to Cryptographic Integrity & zkML' };
  }
  if (text.includes('audit')) {
    return { kind: 'NAVIGATE', route: '/audit-logs', feedback: 'Navigated to Forensic Audit Logs' };
  }
  if (text.includes('twin') || text.includes('digital twin')) {
    return { kind: 'NAVIGATE', route: '/digital-twin', feedback: 'Navigated to Supervisory Digital Twin' };
  }
  if (text.includes('scenario') || text.includes('planner') || text.includes('simulator') || text.includes('transition')) {
    return { kind: 'NAVIGATE', route: '/scenario-planner', feedback: 'Navigated to Scenario Simulator' };
  }
  if (text.includes('constitutional') || text.includes('invariant') || text.includes('tla')) {
    return { kind: 'NAVIGATE', route: '/constitutional', feedback: 'Navigated to Constitutional Invariants' };
  }
  if (text.includes('package') || text.includes('submission')) {
    return { kind: 'NAVIGATE', route: '/submission-packages', feedback: 'Navigated to Submission Package Builder' };
  }
  if (text.includes('horizon') || text.includes('long horizon') || text.includes('omega') || text.includes('dissolution')) {
    return { kind: 'NAVIGATE', route: '/long-horizon', feedback: 'Navigated to Long Horizon & Ω-GAR' };
  }

  // Stakeholder Persona Switcher
  if (text.includes('regulator') || text.includes('authority')) {
    return { kind: 'SWITCH_ROLE', role: 'REGULATOR', feedback: 'Switched Persona: Supervisory Authority / Regulator' };
  }
  if (text.includes('engineer') || text.includes('developer') || text.includes('secops')) {
    return { kind: 'SWITCH_ROLE', role: 'ENGINEER', feedback: 'Switched Persona: AI Safety Governance Engineer' };
  }
  if (text.includes('executive') || text.includes('board') || text.includes('leadership')) {
    return { kind: 'SWITCH_ROLE', role: 'EXECUTIVE', feedback: 'Switched Persona: Executive Leadership & Board' };
  }
  if (text.includes('researcher') || text.includes('research') || text.includes('academic')) {
    return { kind: 'SWITCH_ROLE', role: 'RESEARCHER', feedback: 'Switched Persona: Research & Constitutional Stakeholder' };
  }
  if (text.includes('financial') || text.includes('institution') || text.includes('bank')) {
    return { kind: 'SWITCH_ROLE', role: 'FINANCIAL_INSTITUTION', feedback: 'Switched Persona: Financial Institution (G-SIFI)' };
  }

  // Operational Actions
  if (text.includes('search') || text.includes('palette') || text.includes('find')) {
    return { kind: 'OPEN_SEARCH', feedback: 'Opened Global Supervisory Search' };
  }
  if (text.includes('compute') || text.includes('elevate')) {
    return { kind: 'TOGGLE_COMPUTE', feedback: 'Toggled Compute Governance Regime' };
  }
  if (text.includes('play audio') || text.includes('audio brief') || text.includes('read brief')) {
    return { kind: 'PLAY_AUDIO', feedback: 'Starting 24h Audio Briefing' };
  }
  if (text.includes('stop audio') || text.includes('mute')) {
    return { kind: 'STOP_AUDIO', feedback: 'Stopped Audio Briefing' };
  }
  if (text.includes('help') || text.includes('command') || text.includes('reference') || text.includes('guide')) {
    return { kind: 'OPEN_HELP', feedback: 'Opened Voice Command Reference Guide' };
  }

  return null;
}

export interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((event: any) => void) | null;
  onerror: ((event: any) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export interface VoiceCommanderListenerHooks {
  onListeningChange?: (listening: boolean) => void;
  onTranscript?: (transcript: string, isFinal: boolean) => void;
  onResult?: (result: VoiceCommandExecutionResult) => void;
  onError?: (error: string) => void;
}

/**
 * VoiceCommander utility encapsulating Web Speech API (SpeechRecognition / webkitSpeechRecognition)
 * and deterministic voice command execution for regulators and governance engineers.
 */
export class VoiceCommander {
  private callbacks: VoiceCommandCallbacks;
  private hooks: VoiceCommanderListenerHooks;
  private recognition: SpeechRecognitionLike | null = null;
  private listening = false;

  constructor(callbacks: VoiceCommandCallbacks, hooks: VoiceCommanderListenerHooks = {}) {
    this.callbacks = callbacks;
    this.hooks = hooks;
  }

  public updateCallbacks(callbacks: VoiceCommandCallbacks): void {
    this.callbacks = callbacks;
  }

  public static isSpeechApiSupported(): boolean {
    if (typeof window === 'undefined') return false;
    return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  }

  public isListening(): boolean {
    return this.listening;
  }

  public executeTranscript(rawTranscript: string): VoiceCommandExecutionResult {
    const action = parseVoiceCommand(rawTranscript);
    if (!action) {
      const unresolved: VoiceCommandExecutionResult = {
        handled: false,
        transcript: rawTranscript,
        action: null,
        feedback: `Heard: "${rawTranscript}". Say "Help" for list of commands.`,
      };
      this.hooks.onResult?.(unresolved);
      return unresolved;
    }

    switch (action.kind) {
      case 'TRIGGER_SAFEGUARD':
        this.callbacks.engageSafeguardMode(`Voice Command: "${rawTranscript.trim()}"`, 'VOICE_COMMAND');
        this.callbacks.onTriggerEmergencyStopModal?.();
        break;
      case 'DISARM_SAFEGUARD':
        this.callbacks.disarmSafeguardMode();
        break;
      case 'RUN_SIMULATION':
        this.callbacks.runSimulation();
        break;
      case 'EXPORT_OSCAL':
        this.callbacks.exportOscal();
        break;
      case 'NAVIGATE':
        if (action.route) this.callbacks.navigate(action.route);
        break;
      case 'SWITCH_ROLE':
        if (action.role) this.callbacks.setRole(action.role);
        break;
      case 'OPEN_SEARCH':
        this.callbacks.setCommandPaletteOpen(true);
        break;
      case 'TOGGLE_COMPUTE':
        this.callbacks.toggleComputeMode();
        break;
      case 'PLAY_AUDIO':
        this.callbacks.startVoiceBriefing();
        break;
      case 'STOP_AUDIO':
        this.callbacks.stopVoiceBriefing();
        break;
      case 'OPEN_HELP':
        this.callbacks.setVoiceRefModalOpen(true);
        break;
      case 'UNLOCK_SECRET':
        if (action.secretId) this.callbacks.onUnlockSecret?.(action.secretId);
        break;
    }

    const result: VoiceCommandExecutionResult = {
      handled: true,
      transcript: rawTranscript,
      action,
      feedback: action.feedback,
    };
    this.hooks.onResult?.(result);
    return result;
  }

  public start(): boolean {
    if (!VoiceCommander.isSpeechApiSupported()) {
      this.hooks.onError?.('Web Speech API not supported in this browser environment.');
      return false;
    }

    try {
      const Ctor =
        (window as unknown as Record<string, new () => SpeechRecognitionLike>).SpeechRecognition ||
        (window as unknown as Record<string, new () => SpeechRecognitionLike>).webkitSpeechRecognition;
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onstart = () => {
        this.listening = true;
        this.hooks.onListeningChange?.(true);
      };

      recognition.onresult = (event: any) => {
        const current = event.resultIndex ?? 0;
        const transcriptText = event.results?.[current]?.[0]?.transcript ?? '';
        const isFinal = Boolean(event.results?.[current]?.isFinal);
        this.hooks.onTranscript?.(transcriptText, isFinal);
        if (isFinal) {
          this.executeTranscript(transcriptText);
        }
      };

      recognition.onerror = (event: any) => {
        this.listening = false;
        this.hooks.onListeningChange?.(false);
        this.hooks.onError?.(
          event?.error === 'not-allowed'
            ? 'Microphone access denied.'
            : `Speech error: ${event?.error || 'unknown'}`
        );
      };

      recognition.onend = () => {
        this.listening = false;
        this.hooks.onListeningChange?.(false);
      };

      this.recognition = recognition;
      recognition.start();
      return true;
    } catch (err: unknown) {
      this.listening = false;
      this.hooks.onListeningChange?.(false);
      this.hooks.onError?.(err instanceof Error ? err.message : 'Failed to start speech recognition');
      return false;
    }
  }

  public stop(): void {
    if (this.recognition) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore stop errors when already closed
      }
    }
    this.listening = false;
    this.hooks.onListeningChange?.(false);
  }
}
