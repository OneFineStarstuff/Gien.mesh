export interface ZkmlProofItem {
  id: string;
  modelName: string;
  architecture: string;
  role: string;
  enclaveLocation: string;
  proofSystem: 'Halo2-KZG' | 'STARK-FRI' | 'Groth16-BN254' | 'Plonky2' | 'RISC0-zkVM';
  circuitSize: string; // e.g. "4,194,304 R1CS" or "2^22 PLONK Gates"
  verificationKeyHash: string;
  weightCommitment: string; // KZG commitment or Merkle leaf root
  publicInputs: {
    inputDigest: string;
    outputDigest: string;
    quantizationScale: string;
    layerDepth: number;
    driftEpsilon: number;
  };
  privacyGuarantee: string;
  verificationGasCost: string;
  verificationLatencyMs: number;
  status: 'VALIDATED' | 'VERIFYING' | 'PENDING';
  lastProofTimestamp: string;
  proverIdentity: string;
  onChainVerifierContract: string;
  cryptographicNotes: string;
}

export const ZKML_MODELS: ZkmlProofItem[] = [
  {
    id: 'ZKML-01',
    modelName: 'Omni-Sentinel-MoE-v4',
    architecture: '70B Mixture-of-Experts (8x8B Sparsely Activated)',
    role: 'Autonomous Supervisory College Dispatcher & Consensus Gate',
    enclaveLocation: 'RTEE-EU-01 (Intel TDX Confidential Enclave)',
    proofSystem: 'Halo2-KZG',
    circuitSize: '4,194,304 PLONKish Gates',
    verificationKeyHash: '0x7a3f91bc82d014ef6201b9aa3c4e5f67890123456789abcdef0123456789abcd',
    weightCommitment: 'KZG::0x3e8a49c2018fa09debc41908ef912384a5b6c7d8e9f0123456789abcdef01234',
    publicInputs: {
      inputDigest: '0x9923bb10ef88fa88021c3b4a56789012a4c891ef012bc4',
      outputDigest: '0x44fa129009988e00112233445566778899aabbccddeeff00',
      quantizationScale: 'INT8-Symmetric (scale = 0.00390625)',
      layerDepth: 80,
      driftEpsilon: 0.000003
    },
    privacyGuarantee: '100% Zero-Knowledge: Proprietary model weights and G-SIFI order flow remain hidden inside enclave. KZG commitment proves model weights match the regulator-ratified reference parameters.',
    verificationGasCost: '284,000 gas (~$0.12 equivalent)',
    verificationLatencyMs: 18,
    status: 'VALIDATED',
    lastProofTimestamp: '2026-10-20 08:59:12 UTC',
    proverIdentity: 'OmniSentinel-Halo2-Prover-Cluster-EU',
    onChainVerifierContract: '0x71C...Halo2Verifier_v4',
    cryptographicNotes: 'Polynomial commitments verified over BN254 elliptic curve. Bilinear pairing e(A, B) = e(α, β) · e(C, γ) confirms weight preservation and execution trace integrity.'
  },
  {
    id: 'ZKML-02',
    modelName: 'RiskOracle-STARK-Net',
    architecture: 'Graph Attention Network (GAT) for Systemic Contagion',
    role: 'Planetary Liquidity Propagation & S_sys Index Engine',
    enclaveLocation: 'RTEE-US-01 (AMD SEV-SNP Enclave)',
    proofSystem: 'STARK-FRI',
    circuitSize: '8,388,608 Arithmetic Constraints',
    verificationKeyHash: '0x8b3271e044c209d171e08b3271e044c209d171e08b3271e044c209d171e08b32',
    weightCommitment: 'PoseidonRoot::0x5d99110a8b3271e044c209d171e08b3271e044c209d171e08b3271e044c209d1',
    publicInputs: {
      inputDigest: '0x10ae99c3304ef2890123456789abcdef0123456789abcdef0123456789abcdef',
      outputDigest: '0xbc1142e098a7654321fedcba0987654321abcdef0123456789abcdef01234567',
      quantizationScale: 'FP16-Truncated (epsilon = 1e-5)',
      layerDepth: 36,
      driftEpsilon: 0.000001
    },
    privacyGuarantee: 'Quantum-Resilient FRI: Hash-based proof relies only on cryptographic hash functions (Poseidon). No elliptic curves; secure against Shor’s quantum algorithm. Bank counterparty balance sheets remain confidential.',
    verificationGasCost: '1,420,000 gas (aggregated via SnarkPack)',
    verificationLatencyMs: 34,
    status: 'VALIDATED',
    lastProofTimestamp: '2026-10-20 08:57:40 UTC',
    proverIdentity: 'STARK-Contagion-Prover-Grid-US',
    onChainVerifierContract: '0x44B...StarkFriVerifier_v2',
    cryptographicNotes: 'Fast Reed-Solomon Interactive Oracle Proof (FRI) low-degree testing ensures polynomial degree bound d < 2^23 with zero knowledge of private graph edge weights.'
  },
  {
    id: 'ZKML-03',
    modelName: 'FairnessGuard-Groth16',
    architecture: 'Tabular Dense Residual Network (Credit & Underwriting)',
    role: 'Automated Demographic Parity & Anti-Discrimination Evaluator',
    enclaveLocation: 'Frankfurt-K8s-ZTAI (Node ASA-11)',
    proofSystem: 'Groth16-BN254',
    circuitSize: '1,048,576 R1CS Constraints',
    verificationKeyHash: '0x3a2288fe5d99110a3a2288fe5d99110a3a2288fe5d99110a3a2288fe5d99110a',
    weightCommitment: 'Pedersen::0x2e1199bc3a2288fe5d99110a3a2288fe5d99110a3a2288fe5d99110a3a2288fe',
    publicInputs: {
      inputDigest: '0x8f2e9a71b4c3e80d21a9f0e4b8d7c6b5a4938271605e4d3c2b1a0f9e8d7c6b5a',
      outputDigest: '0x0a1b2c3456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef0',
      quantizationScale: 'INT16-FixedPoint (scale = 0.0001)',
      layerDepth: 24,
      driftEpsilon: 0.000002
    },
    privacyGuarantee: 'Constant-Size Snark (128 bytes): Verifies that underwriting score divergence between protected demographics is <0.8% without revealing loan applicant income, race, gender, or credit history.',
    verificationGasCost: '190,000 gas (3 pairings on Ethereum/L2)',
    verificationLatencyMs: 6,
    status: 'VALIDATED',
    lastProofTimestamp: '2026-10-20 08:55:00 UTC',
    proverIdentity: 'Fairness-Groth16-Worker-DE',
    onChainVerifierContract: '0x99A...Groth16Fairness_v1',
    cryptographicNotes: 'Zero-Knowledge R1CS satisfies QAP (Quadratic Arithmetic Program). Verifier computes 3 bilinear pairings on BN254. Constant verification time regardless of dataset size.'
  },
  {
    id: 'ZKML-04',
    modelName: 'ComplianceAudit-Plonky2',
    architecture: 'Transformer Decoder for Regulatory Invariant Parsing',
    role: 'Real-time OPA-Rego & OSCAL 1.1.2 Policy Gate Validator',
    enclaveLocation: 'RTEE-AP-01 (NVIDIA H100 Confidential GPU)',
    proofSystem: 'Plonky2',
    circuitSize: '2^20 Goldilocks Field Gates',
    verificationKeyHash: '0x7c4509d17c4509d17c4509d17c4509d17c4509d17c4509d17c4509d17c4509d1',
    weightCommitment: 'MerkleGoldilocks::0x44fa129009988e00112233445566778899aabbccddeeff00',
    publicInputs: {
      inputDigest: '0xef0123456789abcdef0123456789abcdef0123456789abcdef0123456789abc0',
      outputDigest: '0x9876543210fedcba9876543210fedcba9876543210fedcba9876543210fedcba',
      quantizationScale: 'FP32-Simulation via Goldilocks Arithmetic',
      layerDepth: 48,
      driftEpsilon: 0.000004
    },
    privacyGuarantee: 'Recursive Proof Aggregation: Recursively verifies 1,024 statutory rule evaluations into a single 45KB succinct proof. Private internal policy configurations remain unexposed.',
    verificationGasCost: '340,000 gas',
    verificationLatencyMs: 12,
    status: 'VALIDATED',
    lastProofTimestamp: '2026-10-20 08:58:30 UTC',
    proverIdentity: 'Plonky2-Recursive-Prover-AP',
    onChainVerifierContract: '0x33C...Plonky2Aggregator_v3',
    cryptographicNotes: 'Fast recursive SNARK using the 64-bit Goldilocks field (p = 2^64 - 2^32 + 1) with Poseidon hashing, allowing sub-second recursive proof generation and rapid verification.'
  },
  {
    id: 'ZKML-05',
    modelName: 'Lunar-DeepSpace-Quantized',
    architecture: '4-bit AWQ Compact Vision-Language Supervisory Probe',
    role: 'Edge Satellite Telemetry & Planetary Mesh Synchronizer (ASA-09)',
    enclaveLocation: 'RTEE-LUNAR-01 (Radiation-Hardened RISC-V TEE)',
    proofSystem: 'RISC0-zkVM',
    circuitSize: '2^21 zkVM Instruction Cycles',
    verificationKeyHash: '0x2e1199bc2e1199bc2e1199bc2e1199bc2e1199bc2e1199bc2e1199bc2e1199bc',
    weightCommitment: 'ImageID::0x9f1a44c29f1a44c29f1a44c29f1a44c29f1a44c29f1a44c29f1a44c29f1a44c2',
    publicInputs: {
      inputDigest: '0x3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef01234567',
      outputDigest: '0x2c3b4a567890123456789abcdef0123456789abcdef0123456789abcdef01234567',
      quantizationScale: 'INT4-AWQ (Activation-aware Weight Quantization)',
      layerDepth: 32,
      driftEpsilon: 0.000008
    },
    privacyGuarantee: 'zkVM Execution Receipt: Verifies execution trace of satellite microcode and 4-bit weights without revealing satellite positioning metadata or proprietary compression lookup tables.',
    verificationGasCost: '410,000 gas',
    verificationLatencyMs: 28,
    status: 'VALIDATED',
    lastProofTimestamp: '2026-10-20 08:40:15 UTC',
    proverIdentity: 'RISC0-Orbital-Relay-Prover',
    onChainVerifierContract: '0x12F...RiscZeroVerifier_v1',
    cryptographicNotes: 'STARK receipt with Seal verifying the RISC-V ELF execution hash. Incorporates orbital radiation error-correction invariants before committing to the planetary WORM Merkle root.'
  }
];
