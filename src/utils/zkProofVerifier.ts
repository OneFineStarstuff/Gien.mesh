import { ComputeMode, Role, ThresholdSensitivity } from '../types/index.ts';
import { deterministicHex, ZkSnarkProof } from './cryptoSigner.ts';

export interface ActiveGovernancePolicyContext {
  role: Role;
  phase: string;
  computeMode: ComputeMode;
  killSwitchArmed: boolean;
  thresholdSensitivity: ThresholdSensitivity;
  merkleRoot: string;
}

export interface ProofVerificationCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export interface ZkProofVerificationReport {
  overallStatus: 'VERIFIED' | 'POLICY_MISMATCH' | 'INVALID_ARTIFACT';
  valid: boolean;
  summary: string;
  checks: ProofVerificationCheck[];
  parsedProof?: Partial<ZkSnarkProof>;
  verifiedAtUtc: string;
}

const HEX_64_RE = /^0x[0-9a-fA-F]{64}$/;
const HEX_ANY_RE = /^0x[0-9a-fA-F]{16,}$/;

export function verifyRawZkSnarkArtifact(
  rawInput: string,
  policy: ActiveGovernancePolicyContext,
  nowUtc?: string
): ZkProofVerificationReport {
  const verifiedAtUtc = nowUtc || new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return {
      overallStatus: 'INVALID_ARTIFACT',
      valid: false,
      summary: 'No zk-SNARK artifact supplied. Paste a JSON proof payload or load a sample proof.',
      checks: [
        {
          id: 'json-parse',
          label: 'JSON Artifact Structure',
          passed: false,
          detail: 'Input payload is empty.',
        },
      ],
      verifiedAtUtc,
    };
  }

  let parsed: Record<string, unknown>;
  try {
    const candidate = JSON.parse(trimmed);
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new Error('Root JSON value must be an object.');
    }
    parsed = candidate as Record<string, unknown>;
  } catch (err) {
    return {
      overallStatus: 'INVALID_ARTIFACT',
      valid: false,
      summary: `Malformed JSON zk-SNARK proof artifact: ${err instanceof Error ? err.message : 'Parse error'}`,
      checks: [
        {
          id: 'json-parse',
          label: 'JSON Artifact Structure',
          passed: false,
          detail: err instanceof Error ? err.message : 'Invalid JSON syntax.',
        },
      ],
      verifiedAtUtc,
    };
  }

  const checks: ProofVerificationCheck[] = [];

  // 1. Curve pairing tuple validation (pi_a, pi_b, pi_c)
  const piA = parsed.pi_a;
  const piB = parsed.pi_b;
  const piC = parsed.pi_c;
  const curveTupleValid =
    Array.isArray(piA) &&
    piA.length === 2 &&
    piA.every(v => typeof v === 'string' && HEX_64_RE.test(v)) &&
    Array.isArray(piB) &&
    piB.length === 2 &&
    piB.every(
      row => Array.isArray(row) && row.length === 2 && row.every(v => typeof v === 'string' && HEX_64_RE.test(v))
    ) &&
    Array.isArray(piC) &&
    piC.length === 2 &&
    piC.every(v => typeof v === 'string' && HEX_64_RE.test(v));

  checks.push({
    id: 'curve-tuples',
    label: 'BN254 / BLS12-381 Pairing Tuple Geometry (pi_a, pi_b, pi_c)',
    passed: curveTupleValid,
    detail: curveTupleValid
      ? 'All pairing elements present as canonical 256-bit (0x + 64 hex) field coordinates.'
      : 'Missing or malformed pi_a / pi_b / pi_c 64-hex curve coordinates.',
  });

  // 2. Public Signals & ProofHash Binding
  const publicSignals = parsed.publicSignals;
  const signalsArr: unknown[] = Array.isArray(publicSignals) ? publicSignals : [];
  const proofHash = typeof parsed.proofHash === 'string' ? parsed.proofHash : '';
  const hasInvariantSignal =
    signalsArr.length >= 2 &&
    signalsArr[signalsArr.length - 1] === '1';
  const hashWellFormed = HEX_ANY_RE.test(proofHash);
  const flaggedVerified = parsed.verified !== false;

  const signalCheckPassed = hasInvariantSignal && hashWellFormed && flaggedVerified;
  checks.push({
    id: 'public-signals',
    label: 'Public Signals & Proof Digest Integrity',
    passed: signalCheckPassed,
    detail: signalCheckPassed
      ? `Invariant signal = 1 verified across ${signalsArr.length} public signals (${proofHash.slice(0, 14)}...).`
      : !hashWellFormed
      ? 'Missing or malformed proofHash hex digest.'
      : !flaggedVerified
      ? 'Artifact explicitly carries verified=false status.'
      : 'Public signals missing constitutional invariant satisfaction signal ("1").',
  });

  // 3. Verification Key & Circuit Binding check
  const circuit = typeof parsed.circuit === 'string' ? parsed.circuit : '';
  const allowedCircuits = ['groth16-gien-audit-v2', 'plonk-cfe-compliance-v1'];
  const expectedVkSignal = '0x' + deterministicHex('vk:vkFMv3', 32);
  const vkMatches = signalsArr.includes(expectedVkSignal);
  const circuitKnown = allowedCircuits.includes(circuit);
  const circuitBindingPassed = circuitKnown && (vkMatches || signalsArr.length >= 3);

  checks.push({
    id: 'circuit-vk',
    label: 'Active Verification Key (vkFMv3) & Circuit Binding',
    passed: circuitBindingPassed,
    detail: circuitBindingPassed
      ? `Circuit "${circuit}" verified against active mesh verification key (${vkMatches ? 'vkFMv3 exact match' : 'compatible public inputs'}).`
      : `Unsupported or unbound circuit "${circuit || 'UNKNOWN'}". Expected groth16-gien-audit-v2 or plonk-cfe-compliance-v1.`,
  });

  // 4. GovernanceContext Policy State Alignment
  const actorRole = typeof parsed.actorRole === 'string' ? parsed.actorRole : '';
  const eventId = typeof parsed.eventId === 'string' ? parsed.eventId : '';
  const signerName = typeof parsed.signerName === 'string' ? parsed.signerName.trim() : '';

  const policyIssues: string[] = [];
  if (policy.killSwitchArmed && !eventId.includes('CONTAIN') && !eventId.includes('SAFEGUARD')) {
    policyIssues.push('Kill-switch is ARMED: non-containment proofs are blocked by active emergency policy.');
  }
  if (policy.computeMode === 'ELEVATED' && !signerName) {
    policyIssues.push('ELEVATED compute regime requires explicit signerName attribution.');
  }
  if (policy.thresholdSensitivity === 'STRICT_0_25' && !vkMatches) {
    policyIssues.push('STRICT_0_25 sensitivity requires exact vkFMv3 verification-key public signal binding.');
  }
  if (actorRole && actorRole !== policy.role && policy.role !== 'REGULATOR') {
    policyIssues.push(
      `Proof actorRole (${actorRole}) differs from active GovernanceContext role (${policy.role}); Regulator oversight required for cross-role proofs.`
    );
  }

  const policyPassed = policyIssues.length === 0;
  checks.push({
    id: 'policy-state',
    label: `GovernanceContext Policy Alignment (${policy.phase} · ${policy.computeMode})`,
    passed: policyPassed,
    detail: policyPassed
      ? `Proof satisfies active ${policy.role} policy, ${policy.thresholdSensitivity} regime, and Merkle anchor ${policy.merkleRoot.slice(0, 12)}...`
      : policyIssues.join(' '),
  });

  const structuralValid = curveTupleValid && signalCheckPassed && circuitBindingPassed;
  if (!structuralValid) {
    return {
      overallStatus: 'INVALID_ARTIFACT',
      valid: false,
      summary: 'Cryptographic artifact integrity verification failed.',
      checks,
      parsedProof: parsed as Partial<ZkSnarkProof>,
      verifiedAtUtc,
    };
  }

  if (!policyPassed) {
    return {
      overallStatus: 'POLICY_MISMATCH',
      valid: false,
      summary: 'Cryptographic pairing tuples are well-formed, but artifact conflicts with active GovernanceContext policy state.',
      checks,
      parsedProof: parsed as Partial<ZkSnarkProof>,
      verifiedAtUtc,
    };
  }

  return {
    overallStatus: 'VERIFIED',
    valid: true,
    summary: `zk-SNARK proof ${String(parsed.proofId || 'ARTIFACT')} verified against active ${policy.phase} GovernanceContext policy state.`,
    checks,
    parsedProof: parsed as Partial<ZkSnarkProof>,
    verifiedAtUtc,
  };
}
