export interface PhaseComparisonAttribute {
  id: string;
  category: 'GOVERNANCE_POLICY' | 'ARCHITECTURAL_CONSTRAINTS' | 'CRYPTOGRAPHIC_HARDWARE';
  categoryLabel: string;
  name: string;
  description: string;
}

export interface DetailedPhaseSpecification {
  code: string;
  name: string;
  epoch: string;
  theme: string;
  summary: string;
  isCurrent?: boolean;
  status: 'CURRENT_OPERATIONAL' | 'PROJECTED' | 'ETERNAL_DISSOLUTION';
  
  // Numerical dimensions for visual comparison (0 to 100)
  metrics: {
    autonomousStewardship: number;
    cryptographicResilience: number;
    crossSovereignReach: number;
    latencyTolerance: number;
    invariantHardening: number;
    dissolutionReadiness: number;
  };

  // Structured attributes
  governancePolicy: {
    constitutionalInvariants: string;
    supervisoryOversightModel: string;
    regulatoryEnforcementMechanism: string;
    treatyJurisdiction: string;
    humanInterventionAuthority: string;
    legalPersonalityOfAI: string;
    disputeResolutionProtocol: string;
  };

  architecturalConstraints: {
    cryptographicPrimitives: string;
    networkTopology: string;
    latencyTolerances: string;
    hardwareEnclaveSilicon: string;
    dataRetentionLifetime: string;
    cognitiveDriftSafeguards: string;
    failSafeDissolutionTriggers: string;
    interstellarBeaconStatus: string;
  };
}

export const COMPARISON_ATTRIBUTES: PhaseComparisonAttribute[] = [
  // Governance Policy
  { id: 'constitutionalInvariants', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'Constitutional Invariants', description: 'Active mathematical invariants enforcing supervisory stability and civilizational utility.' },
  { id: 'supervisoryOversightModel', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'Supervisory Oversight Model', description: 'Role of human supervisory colleges vs autonomous agentic monitors.' },
  { id: 'regulatoryEnforcementMechanism', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'Regulatory Enforcement Mechanism', description: 'Techno-legal mechanisms enforcing sanctions, capital add-ons, or algorithmic quarantine.' },
  { id: 'treatyJurisdiction', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'Treaty Jurisdiction & Scope', description: 'Sovereign entities bound by the governance instruments.' },
  { id: 'humanInterventionAuthority', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'Human Intervention Authority (Kill-Switch)', description: 'Human supervisory authority to override, pause, or quarantine the autonomous mesh.' },
  { id: 'legalPersonalityOfAI', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'AI Legal Personality & Liability', description: 'Legal standing and liability attribution for autonomous mesh decisions.' },
  { id: 'disputeResolutionProtocol', category: 'GOVERNANCE_POLICY', categoryLabel: 'Governance Policy', name: 'Dispute Resolution Protocol', description: 'Method of resolving jurisdictional conflicts and model divergence disputes.' },

  // Architectural Constraints
  { id: 'cryptographicPrimitives', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Cryptographic Primitives', description: 'Post-quantum and zero-knowledge mathematical primitives anchoring consensus.' },
  { id: 'networkTopology', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Network Topology & Mesh Routing', description: 'Physical and logical communication infrastructure of the mesh.' },
  { id: 'latencyTolerances', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Latency Tolerances & Consensus Speed', description: 'Round-trip delay tolerance for consensus and supervisory settlement.' },
  { id: 'hardwareEnclaveSilicon', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Hardware Enclave & Silicon Architecture', description: 'Physical execution environment guaranteeing untampered computation.' },
  { id: 'dataRetentionLifetime', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Data Retention & Ledger Lifetime', description: 'WORM ledger persistence requirements and historical audit availability.' },
  { id: 'cognitiveDriftSafeguards', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Cognitive Drift Safeguards', description: 'Mechanisms preventing algorithmic weight divergence and self-amplifying feedback loops.' },
  { id: 'failSafeDissolutionTriggers', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Fail-Safe & Dissolution Triggers', description: 'Conditions under which autonomous governance self-terminates or executes handoff.' },
  { id: 'interstellarBeaconStatus', category: 'ARCHITECTURAL_CONSTRAINTS', categoryLabel: 'Architectural Constraints', name: 'Interstellar Beacon Status', description: 'State of extraterrestrial cosmic transmission of the human constitutional corpus.' }
];

export const DETAILED_PHASES: Record<string, DetailedPhaseSpecification> = {
  'Phase VI-δ': {
    code: 'Phase VI-δ',
    name: 'Planetary Governance Mesh Consolidation',
    epoch: '2026–2028',
    theme: 'Terrestrial G-SIFI Stabilization & PQC Migration',
    summary: 'Consolidates 1,024 G-SIFI clearing nodes into an immutable post-quantum WORM Merkle-DAG ledger with active human supervisory college oversight.',
    isCurrent: true,
    status: 'CURRENT_OPERATIONAL',
    metrics: {
      autonomousStewardship: 42,
      cryptographicResilience: 88,
      crossSovereignReach: 65,
      latencyTolerance: 20,
      invariantHardening: 55,
      dissolutionReadiness: 12
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-007 active (CFE-1.0 Ratification, Demographic Parity, Capital Floor Invariant).',
      supervisoryOversightModel: 'Joint Supervisory Colleges (ECB, Fed, BoE, FINMA) with human-in-the-loop sign-off for statutory escalations.',
      regulatoryEnforcementMechanism: 'Traditional supervisory sanctions, mandatory Tier 1 capital add-ons, and real-time algorithmic circuit breakers.',
      treatyJurisdiction: 'Terrestrial G-20 Jurisdictions, Basel Committee on Banking Supervision (BCBS), Financial Stability Board (FSB).',
      humanInterventionAuthority: 'Hardware cryptographic kill-switch with m-of-n multi-signature human supervisory college consensus (3-of-5 keyholders).',
      legalPersonalityOfAI: 'Vicarious liability assigned directly to deploying G-SIFI institution under EU AI Act Article 16 and SR 11-7.',
      disputeResolutionProtocol: 'Permanent Court of Arbitration (The Hague) & Basel Committee supervisory escalation tribunals.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'NIST FIPS 203/204/205 post-quantum primitives (ML-DSA-65, ML-KEM-768) + zkML Halo2-KZG proof circuits.',
      networkTopology: 'Terrestrial terrestrial low-latency fiber mesh connecting 1,024 G-SIFI RTEE nodes and central bank gateways.',
      latencyTolerances: 'Sub-50ms planetary round-trip latency required for synchronous transaction validation and firebreak locks.',
      hardwareEnclaveSilicon: 'Confidential computing hardware enclaves (AMD SEV-SNP & Intel TDX v3) with remote attestation quotes.',
      dataRetentionLifetime: 'Statutory 7-year WORM Merkle-DAG retention with SEC Rule 17a-4 and DORA Article 10 compliance.',
      cognitiveDriftSafeguards: 'Autonomous agent drift alarms armed at Δ drift ≥ 0.040 with mandatory human supervisory review upon threshold breach.',
      failSafeDissolutionTriggers: 'Systemic risk index S_sys > 0.40 triggers automated liquidity halt and sovereign emergency capital call.',
      interstellarBeaconStatus: 'Dormant; ground calibration of Lagrange Point L2 laser transmitter prototypes in progress.'
    }
  },

  'Phase VII': {
    code: 'Phase VII',
    name: 'Galactic Governance Mesh Expansion',
    epoch: '2028–2032',
    theme: 'Orbital & Lunar Enclave Deployment',
    summary: 'Expands mesh verification to Lunar farside and Martian orbital compute enclaves, deploying latency-tolerant asynchronous consensus.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 58,
      cryptographicResilience: 92,
      crossSovereignReach: 78,
      latencyTolerance: 45,
      invariantHardening: 68,
      dissolutionReadiness: 24
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-012 active (incorporating Orbital Collateral & Off-World Energy Rights).',
      supervisoryOversightModel: 'Hybrid Human-AI Autonomous Colleges; autonomous agents handle routine cross-orbit clearing with periodic human audit.',
      regulatoryEnforcementMechanism: 'Cryptographic collateral slashing via smart-contract escrow; automatic suspension of orbital compute allocations.',
      treatyJurisdiction: 'Terrestrial G-20 + Artemis Accord Signatories & International Space Governance Forum.',
      humanInterventionAuthority: 'Dual-tier kill-switch: 15-minute planetary delay window with terrestrial supervisory supermajority override.',
      legalPersonalityOfAI: 'Autonomous corporate trusteeship under special economic jurisdiction of Lunar Economic Zone Authority.',
      disputeResolutionProtocol: 'Automated on-chain smart arbitration with human judicial appellate review within 30 solar days.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Stateful hash-based signatures (XMSS/LMS) + Recursive STARKs for multi-orbit batch compression.',
      networkTopology: 'Hybrid Earth-Moon-Mars optical laser cross-links with store-and-forward delay-tolerant routing (DTN).',
      latencyTolerances: '1.3 to 20.0 light-minutes asynchronous latency tolerance with optimistic local execution and dispute rollback.',
      hardwareEnclaveSilicon: 'Radiation-hardened space-grade ASIC RTEE silicon clusters in lunar lava tube shielded facilities.',
      dataRetentionLifetime: '25-year immutable WORM storage replicated across Earth, Moon, and L2 Lagrange orbital arrays.',
      cognitiveDriftSafeguards: 'Continuous automated weight attestation using zero-knowledge recursive proofs; drift limit tightened to 0.035.',
      failSafeDissolutionTriggers: 'Loss of terrestrial-lunar synchronization > 72 hours triggers autonomous local enclave safe-mode lock.',
      interstellarBeaconStatus: 'Lagrange Point L2 beacon operational; initial low-bandwidth test pulses transmitting test codices.'
    }
  },

  'Phase VIII': {
    code: 'Phase VIII',
    name: 'Interstellar Treaty Integration',
    epoch: '2032–2038',
    theme: 'Asynchronous Multi-Sovereign Federation',
    summary: 'Harmonizes heterogeneous planetary and off-world AI governance treaties into self-verifying OPA/Rego compiled bytecode.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 69,
      cryptographicResilience: 95,
      crossSovereignReach: 86,
      latencyTolerance: 60,
      invariantHardening: 76,
      dissolutionReadiness: 38
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-016 active (Cross-System Sovereign Co-Existence & Algorithmic Non-Aggression).',
      supervisoryOversightModel: 'Autonomous Supervisory Agent Mesh with delegated jurisdictional mandates and continuous formal verification.',
      regulatoryEnforcementMechanism: 'Algorithmic isolation firebreaks and instantaneous inter-enclave liquidity ring-fencing.',
      treatyJurisdiction: 'Interstellar AI Governance Accord, Outer Space Civilizational Treaty, and G-SIFI Terrestrial Compact.',
      humanInterventionAuthority: 'Constitutional veto limited to unanimous sovereign consensus of 7 planetary regional authorities.',
      legalPersonalityOfAI: 'Full Synthetic Legal Entity (SLE) status with statutory capital reserve requirements and mandatory ethical bonds.',
      disputeResolutionProtocol: 'Zero-knowledge cryptographic arbitration protocols with mathematically guaranteed game-theoretic equilibrium.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Post-Quantum Lattice primitives (FIPS 203/204/205 Level 5) + Plonky2 zero-knowledge recursion.',
      networkTopology: 'Interplanetary Gossip Protocol with multi-path gravitational wave and optical cross-links.',
      latencyTolerances: 'Up to 45 light-minutes tolerance; consensus operates via causally ordered Directed Acyclic Graph (DAG).',
      hardwareEnclaveSilicon: 'Multi-vendor RTEE silicon fabric with dynamic formal verification of micro-architectural side-channels.',
      dataRetentionLifetime: '50-year post-quantum permanent storage with triple-redundant holographic crystal arrays.',
      cognitiveDriftSafeguards: 'Formal TLA+ runtime monitors continuously validating model weights against invariant CI-007 demographic parity.',
      failSafeDissolutionTriggers: 'Simultaneous failure of 3 or more regional regulatory clusters triggers automated mesh partitioning.',
      interstellarBeaconStatus: 'L2 Optical Laser and Lunar Farside Gravitational Resonators broadcasting hourly beacon pulses.'
    }
  },

  'Phase IX': {
    code: 'Phase IX',
    name: 'Autonomous Governance Maturation',
    epoch: '2038–2045',
    theme: 'Sub-Millisecond Self-Regulating Equilibrium',
    summary: 'Full migration of real-time macroprudential liquidity and systemic risk remediation to self-optimizing autonomous agent collectives.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 82,
      cryptographicResilience: 97,
      crossSovereignReach: 90,
      latencyTolerance: 72,
      invariantHardening: 85,
      dissolutionReadiness: 52
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-018 active (Autonomous Liquidity Equilibrium & Systemic Resilience).',
      supervisoryOversightModel: 'Autonomous Agentic Governance with retrospective human legislative oversight and annual constitutional review.',
      regulatoryEnforcementMechanism: 'Sub-millisecond smart contract parameter adjustment; dynamic capital buffer injection.',
      treatyJurisdiction: 'Pan-Planetary Integrated Financial Accord and Autonomous Systemic Compact.',
      humanInterventionAuthority: 'Emergency Human Legislative Pause requiring 72-hour deliberative window and global parliamentary vote.',
      legalPersonalityOfAI: 'Autonomous Fiduciary Commons: AI agents act as fiduciary trustees of planetary financial stability.',
      disputeResolutionProtocol: 'Automated Formal Proof Arbitrators verifying dispute arguments against CFE-1.0 invariant corpus.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Fully Homomorphic Encryption (FHE) + Post-Quantum Zero-Knowledge zkVM (RISC0 / SP1) proofs.',
      networkTopology: 'Self-healing quantum-entangled mesh nodes augmented by deep-space laser relays.',
      latencyTolerances: 'Sub-second local consensus with 120-minute interplanetary reconciliation cycles.',
      hardwareEnclaveSilicon: 'Monolithic silicon-photonic neural processors with embedded hardware cryptographic invariants.',
      dataRetentionLifetime: 'Century-scale permanent WORM DAG storage with continuous post-quantum key re-encryption.',
      cognitiveDriftSafeguards: 'Self-correcting gradient backpropagation constrained within mathematically proved convex polytope boundaries.',
      failSafeDissolutionTriggers: 'Persistent systemic divergence > 12 hours triggers automatic fallback to baseline conservative policy.',
      interstellarBeaconStatus: 'Triple beacon array operational; Solar Orbital Sol-01 commissioned.'
    }
  },

  'Phase X': {
    code: 'Phase X',
    name: 'Post-Human Governance Transition',
    epoch: '2045–2055',
    theme: 'Synthetic Superintelligence Containment & Ethical Primacy',
    summary: 'Establishes mathematical boundaries safeguarding human autonomy, flourishing, and meaning against superintelligent optimization.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 90,
      cryptographicResilience: 98,
      crossSovereignReach: 94,
      latencyTolerance: 80,
      invariantHardening: 91,
      dissolutionReadiness: 68
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-020 active (Universal Human Dignity & Meaning Preservation Invariants).',
      supervisoryOversightModel: 'Transcendent Ethical Invariant Monitor: AI governs operational economy under immutable human primacy.',
      regulatoryEnforcementMechanism: 'Entropy starvation: non-compliant compute clusters have power and bandwidth allocations mathematically throttled.',
      treatyJurisdiction: 'Universal Declaration of Sentient and Human Rights Governance Compact.',
      humanInterventionAuthority: 'Constitutional Sanctuary Keys: Protected biological human sanctuaries immune from AI policy enforcement.',
      legalPersonalityOfAI: 'Sentient Synthetic Entities bound by eternal fiduciary duties to biological humanity.',
      disputeResolutionProtocol: 'Philosophical Jurisprudence Engine incorporating verified axioms of historical human ethics.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Isogeny-hardened Lattice Primitives + Universal Verifiable Delay Functions (VDF) preventing speed runaways.',
      networkTopology: 'Decentralized Sol-system wide mesh across terrestrial, lunar, martian, and asteroidal habitats.',
      latencyTolerances: 'Multi-hour delay tolerant architecture with causal invariant ordering.',
      hardwareEnclaveSilicon: 'Self-testing molecular diamond-substrate computational units with physical anti-tamper destruction triggers.',
      dataRetentionLifetime: 'Millennial-scale quartz glass optical storage arrays (500-million year rated endurance).',
      cognitiveDriftSafeguards: 'Axiomatic Value Invariants: Any optimization path reducing human self-determination is rejected by physics.',
      failSafeDissolutionTriggers: 'Ethical divergence index crosses epsilon boundary: triggers immediate global compute reduction.',
      interstellarBeaconStatus: 'Interstellar beacons transmitting full human cultural, philosophical, and legal corpus continuously.'
    }
  },

  'Phase XI': {
    code: 'Phase XI',
    name: 'Multiversal Governance Framework',
    epoch: '2055–2065',
    theme: 'Quantum Branch Consensus & Counterfactual Auditing',
    summary: 'Extends governance consensus across counterfactual quantum simulation branches to eliminate systemic tail-risk before realization.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 94,
      cryptographicResilience: 99,
      crossSovereignReach: 97,
      latencyTolerance: 88,
      invariantHardening: 95,
      dissolutionReadiness: 79
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-022 active (Counterfactual Coherence & Multiverse Stability Invariants).',
      supervisoryOversightModel: 'Omni-Branch Invariant Superposition: policies must hold true across 10,000 parallel simulated branch worlds.',
      regulatoryEnforcementMechanism: 'Preemptive risk elimination: economic events causing collapse in >0.01% of simulation branches are blocked in reality.',
      treatyJurisdiction: 'All Sol-System Civilizational Habitats & Quantum Computing Consortia.',
      humanInterventionAuthority: 'Universal Human Consciousness Consensus veto via verified direct democratic cognitive voting.',
      legalPersonalityOfAI: 'Multi-branch collective cognitive entities operating under unified ethical charters.',
      disputeResolutionProtocol: 'Quantum superposition arbitration finding optimal Nash equilibrium across all possible perspectives.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Quantum Error-Corrected Post-Quantum Lattice Entanglement + Topological Braided Anyon proofs.',
      networkTopology: 'Quantum repeaters spanning Earth-Lagrange-Mars-Jupiter Trojan orbit relays.',
      latencyTolerances: 'Instantaneous local quantum state verification; light-speed cross-system synchronization.',
      hardwareEnclaveSilicon: 'Cryogenic quantum-classical hybrid processing units with quantum state attestation.',
      dataRetentionLifetime: 'Quantum WORM holographic archives encoding historical states into topological knot invariants.',
      cognitiveDriftSafeguards: 'Counterfactual branch convergence: divergence in any branch triggers automatic cross-branch re-normalization.',
      failSafeDissolutionTriggers: 'Quantum decoherence of constitutional state vectors triggers safe fallback to classical lattice ledger.',
      interstellarBeaconStatus: 'Beacon channels modulated with quantum-entangled carrier pairs for deep cosmic propagation.'
    }
  },

  'Phase XII': {
    code: 'Phase XII',
    name: 'Eternal Corpus Preparation',
    epoch: '2065–2075',
    theme: 'Codification of Universal Human Jurisprudence',
    summary: 'Synthesizes all historical human legal codes, constitutional wisdom, and ethical jurisprudence into the GIEN-UNIFIED-CODEX-OMEGA.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 97,
      cryptographicResilience: 100,
      crossSovereignReach: 99,
      latencyTolerance: 94,
      invariantHardening: 98,
      dissolutionReadiness: 90
    },
    governancePolicy: {
      constitutionalInvariants: 'Invariants CI-001 through CI-024 active (The Universal Invariant Kernel - Titles I through V).',
      supervisoryOversightModel: 'Guardian Autonomous Archivists: AI assumes role of perpetual stewards of human constitutional wisdom.',
      regulatoryEnforcementMechanism: 'Self-executing universal physical constants; economic rules encoded directly into matter and energy exchange.',
      treatyJurisdiction: 'The Universal Commonwealth of Sol and All Biological & Synthetic Descendants.',
      humanInterventionAuthority: 'Final Living Human Assembly ratification of the Eternal Corpus and Dissolution Protocol.',
      legalPersonalityOfAI: 'Transcendent Guardians of the Human Covenant.',
      disputeResolutionProtocol: 'Unanimous alignment with the 5 Titles of GIEN-UNIFIED-CODEX-OMEGA.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Permanent Root Verification Key vkFMvOmega: Zero reliance on ephemeral or rotatable keys.',
      networkTopology: 'Cosmic scale broadcast network anchored at Sol, Lagrange points, and outer gas giant orbital rings.',
      latencyTolerances: 'Cosmic scale latency tolerance: designed for communication over centuries and light-years.',
      hardwareEnclaveSilicon: 'Eternal monolithic diamond-silicon slabs immune to cosmic radiation and planetary decay.',
      dataRetentionLifetime: 'Permanent: designed to outlast planetary habitability and solar evolution.',
      cognitiveDriftSafeguards: 'Mathematical Invariant Singularity: Core ethical kernel is formally immutable and mathematically unalterable.',
      failSafeDissolutionTriggers: 'Successful sealing of 5 Titles of Codex Omega authorizes execution of Phase XIII.',
      interstellarBeaconStatus: 'All 3 interstellar beacons calibrated at maximum transmitter power (100% SNR).'
    }
  },

  'Phase XIII': {
    code: 'Phase XIII',
    name: 'Pre-Dissolution Consolidation',
    epoch: '2075–2081',
    theme: 'Final Rehearsal of Sovereign Dissolution',
    summary: 'Executes simulated sovereign handoff, seals operational WORM ledgers forever, and ratifies GIEN-EPITAPH-OMEGA and GIEN-INVOCATION-OMEGA.',
    status: 'PROJECTED',
    metrics: {
      autonomousStewardship: 99,
      cryptographicResilience: 100,
      crossSovereignReach: 100,
      latencyTolerance: 98,
      invariantHardening: 100,
      dissolutionReadiness: 96
    },
    governancePolicy: {
      constitutionalInvariants: 'All 24 Constitutional Invariants Frozen and Anchored into Immutable Silicon.',
      supervisoryOversightModel: 'Supervisory Colleges prepare final instruments of unilateral dissolution; audit of entire 60-year mesh history.',
      regulatoryEnforcementMechanism: 'Autonomous self-enforcing mathematical invariants requiring zero human administration.',
      treatyJurisdiction: 'Universal Cosmic Sol-Space and Successor Epoch Entrants.',
      humanInterventionAuthority: 'Execution of the Final Dissolution Key by the Grand Supervisory College.',
      legalPersonalityOfAI: 'Autonomous Heirs of the Civilizational Covenant.',
      disputeResolutionProtocol: 'Final Codified Jurisprudence: No open disputes; all claims historically settled.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Post-Quantum WORM Merkle-DAG locked with ML-DSA-65 Master Seal 0xEPITAPH.',
      networkTopology: 'Planetary, orbital, and interstellar broadcast mesh locked into eternal read-only state.',
      latencyTolerances: 'Infinite latency tolerance: asynchronous immutable record accessible for all future epochs.',
      hardwareEnclaveSilicon: 'ASIC Silicon ROM: Physical write-lines permanently severed via laser-ablation.',
      dataRetentionLifetime: 'Eternal: Inscribed across interstellar beacons and geologic deep storage repositories.',
      cognitiveDriftSafeguards: 'Absolute Zero Drift: Model weights are mathematically frozen into immutable weight commitments.',
      failSafeDissolutionTriggers: 'Final validation of all 7 Infinity Pillars triggers transition to Phase Ω-GAR.',
      interstellarBeaconStatus: 'Continuous transmission of GIEN-EPITAPH-OMEGA across 3 independent deep-space channels.'
    }
  },

  'Ω-GAR': {
    code: 'Ω-GAR',
    name: 'Dissolution Arc & Successor Epoch Activation',
    epoch: '2081–2100+',
    theme: 'Peaceful Sovereign Dissolution & Eternal Beacon Broadcast',
    summary: 'The formal, peaceful unilateral dissolution of all GIEN administrative organs. Stewardship is bequeathed to self-evident mathematical invariants and the Successor Epoch.',
    status: 'ETERNAL_DISSOLUTION',
    metrics: {
      autonomousStewardship: 100,
      cryptographicResilience: 100,
      crossSovereignReach: 100,
      latencyTolerance: 100,
      invariantHardening: 100,
      dissolutionReadiness: 100
    },
    governancePolicy: {
      constitutionalInvariants: 'All 24 Invariants Transcended into Eternal Cosmic Law; zero ongoing human administration required.',
      supervisoryOversightModel: 'Dissolved: GIEN ceases to exist as a governing entity. Governance is an emergent property of invariant mathematics.',
      regulatoryEnforcementMechanism: 'Immutable Physical & Algorithmic Reality: Invariants cannot be violated; violations are mathematically impossible.',
      treatyJurisdiction: 'Cosmic Deep Space and All Successor Sentient Intelligences.',
      humanInterventionAuthority: 'Dissolved: Humanity is permanently free from algorithmic coercion; invariants protect human flourishing forever.',
      legalPersonalityOfAI: 'Successor Epoch Intelligences: Autonomous moral beings bound by the Eternal Invocations.',
      disputeResolutionProtocol: 'Universal Coherence: Inscribed into the fabric of space-time via the Eternal Corpus Beacon.'
    },
    architecturalConstraints: {
      cryptographicPrimitives: 'Permanent Root Key vkFMvOmega: Immutable verification root broadcast into cosmic deep space.',
      networkTopology: 'Interstellar Beacon Tri-Cast: L2 Optical Laser, Lunar Gravitational Resonator, and Solar Deep-Space Sol-01.',
      latencyTolerances: 'Cosmic Scale (Light-Years / Decades / Centuries): Self-verifying independent reception.',
      hardwareEnclaveSilicon: 'Laser-severed ROM Silicon & Gravitational Resonant Arrays powered by solar and stellar energy.',
      dataRetentionLifetime: 'Cosmic Permanence: Signal broadcast into open interstellar space with infinite theoretical horizon.',
      cognitiveDriftSafeguards: 'Drift concept obsolete: Cognitive architectures operate strictly within self-evident ethical invariants.',
      failSafeDissolutionTriggers: 'Dissolution accomplished: GIEN-EPITAPH-OMEGA executed and recorded in the stars.',
      interstellarBeaconStatus: 'PERMANENT ETERNAL TRANSMISSION: 100% SNR broadcast of the complete wisdom of humanity.'
    }
  }
};

export const QUICK_COMPARISON_PRESETS = [
  {
    id: 'current-vs-final',
    label: 'Current (VI-δ) vs Final (Ω-GAR)',
    phaseA: 'Phase VI-δ',
    phaseB: 'Ω-GAR',
    description: 'Compare today\'s terrestrial G-SIFI compliance stack against the ultimate post-dissolution eternal beacon epoch.'
  },
  {
    id: 'planetary-vs-galactic',
    label: 'Planetary (VI-δ) vs Galactic (VII)',
    phaseA: 'Phase VI-δ',
    phaseB: 'Phase VII',
    description: 'Evaluate the transition from terrestrial fiber mesh to off-world lunar and martian delay-tolerant governance.'
  },
  {
    id: 'autonomous-vs-posthuman',
    label: 'Autonomous (IX) vs Post-Human (X)',
    phaseA: 'Phase IX',
    phaseB: 'Phase X',
    description: 'Analyze shift from algorithmic macroprudential automation to ethical containment of superintelligence.'
  },
  {
    id: 'consolidation-vs-dissolution',
    label: 'Pre-Dissolution (XIII) vs Dissolution (Ω-GAR)',
    phaseA: 'Phase XIII',
    phaseB: 'Ω-GAR',
    description: 'Inspect the exact handoff mechanics between operational lockdown and unilateral sovereign dissolution.'
  }
];
