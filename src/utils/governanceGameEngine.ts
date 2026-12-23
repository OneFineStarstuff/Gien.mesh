import { nextSequenceToken, seededHex } from './prng.ts';

export interface GovernanceChallengeOption {
  id: string;
  label: string;
  isCorrect: boolean;
  rationale: string;
}

export interface GovernanceChallengeQuestion {
  id: string;
  domain: string;
  difficulty: 'STANDARD' | 'SENIOR' | 'TREATY';
  points: number;
  prompt: string;
  options: GovernanceChallengeOption[];
}

export interface GovernanceSecretItem {
  id: string;
  codename: string;
  title: string;
  locationHint: string;
  points: number;
  classification: string;
  revealBrief: string;
}

export type GameScoreEventKind =
  | 'CORRECT_CHOICE'
  | 'INCORRECT_CHOICE'
  | 'SECRET_DISCOVERED'
  | 'GOVERNANCE_REVIEW'
  | 'COMPLIANCE_VERIFIED'
  | 'SIMULATION_COMPLETED'
  | 'RESET';

export interface GameScoreEvent {
  id: string;
  timestampUtc: string;
  kind: GameScoreEventKind;
  pointsDelta: number;
  totalAfter: number;
  label: string;
}

export interface GameScoreState {
  score: number;
  streak: number;
  bestStreak: number;
  correctChoicesCount: number;
  incorrectChoicesCount: number;
  answeredQuestionIds: string[];
  correctQuestionIds: string[];
  discoveredSecretIds: string[];
  completedActivityIds?: string[];
  eventLog: GameScoreEvent[];
}

export const GAME_SCORE_STORAGE_KEY = 'gien_supervisory_game_score_v1';

export const GOVERNANCE_CHALLENGES: GovernanceChallengeQuestion[] = [
  {
    id: 'CH-01',
    domain: 'CD-05 · Systemic Risk Telemetry',
    difficulty: 'STANDARD',
    points: 100,
    prompt:
      'Autonomous Arbitrage agent ASA-12 reports Δ_drift = 0.048 while composite S_sys crosses 0.352. Which immediate supervisory protocol preserves Treaty Invariant CI-003?',
    options: [
      {
        id: 'A',
        label: 'Engage Safeguard containment lock & 80% optical throttle across ASA-12',
        isCorrect: true,
        rationale:
          'Correct: Protocol SGR-028 §4.2 mandates immediate containment quarantine when Δ_drift breaches 0.045 alongside S_sys > 0.350.',
      },
      {
        id: 'B',
        label: 'Disable PQC WORM logging to reduce enclave serialization latency',
        isCorrect: false,
        rationale:
          'Incorrect: Disabling WORM logging violates SEC Rule 17a-4(f) and CFE-1.0 Cryptographic Continuity.',
      },
      {
        id: 'C',
        label: 'Wait 24 hours for the next batch OSCAL rollup before intervening',
        isCorrect: false,
        rationale:
          'Incorrect: Delayed intervention permits sub-millisecond contagion cascades across G-SIFI clearing nodes.',
      },
    ],
  },
  {
    id: 'CH-02',
    domain: 'CD-03 · Post-Quantum Cryptography',
    difficulty: 'STANDARD',
    points: 100,
    prompt:
      'Which NIST post-quantum digital signature standard anchors GIEN immutable WORM audit-ledger receipts?',
    options: [
      {
        id: 'A',
        label: 'RSA-2048 PKCS#1 v1.5',
        isCorrect: false,
        rationale:
          'Incorrect: Classical RSA-2048 is vulnerable to Shor’s algorithm and prohibited under NIST IR 8547 PQC migration rules.',
      },
      {
        id: 'B',
        label: 'ML-DSA-65 (NIST FIPS 204)',
        isCorrect: true,
        rationale:
          'Correct: NIST FIPS 204 ML-DSA-65 provides lattice-based post-quantum non-repudiation across GIEN Merkle-DAG blocks.',
      },
      {
        id: 'C',
        label: 'MD5 salted HMAC digest',
        isCorrect: false,
        rationale:
          'Incorrect: MD5 is cryptographically broken and fails FIPS 140-3 / DORA Art. 17 integrity verification.',
      },
    ],
  },
  {
    id: 'CH-03',
    domain: 'CD-04 · Zero-Trust Hardware Enclaves',
    difficulty: 'SENIOR',
    points: 125,
    prompt:
      'Vulnerability GIEN-ZTAI-02 triggers stale vTPM PCR quotes on Lunar-L04 enclaves. What is the verified remediation gate in OPA-Rego?',
    options: [
      {
        id: 'A',
        label: 'Allow unattested CPU fallback execution without PCR_MATCH',
        isCorrect: false,
        rationale:
          'Incorrect: Bypassing PCR_MATCH exposes confidential model weights to hypervisor side-channel inspection.',
      },
      {
        id: 'B',
        label: 'Apply microcode isolation patch & enforce quote_age_sec <= 3600s',
        isCorrect: true,
        rationale:
          'Correct: Updating microcode across RTEE enclaves and gating quote freshness <= 3600s closes the side-channel vector.',
      },
      {
        id: 'C',
        label: 'Override the warning ceiling in the browser client UI only',
        isCorrect: false,
        rationale:
          'Incorrect: Client-only overrides do not satisfy hardware attestation or OPA-Rego admission gates.',
      },
    ],
  },
  {
    id: 'CH-04',
    domain: 'CD-06 · OSCAL & Policy-as-Code',
    difficulty: 'SENIOR',
    points: 125,
    prompt:
      'In OSCAL 1.2.3 automated compliance verification, what guarantees a cryptographic dossier has not been altered after signing?',
    options: [
      {
        id: 'A',
        label: 'SHA3-512 canonical payload digest sealed inside an ML-DSA-65 signature envelope',
        isCorrect: true,
        rationale:
          'Correct: Binding a deterministic SHA3-512 digest to an ML-DSA-65 signature ensures any 1-bit mutation invalidates verification.',
      },
      {
        id: 'B',
        label: 'Renaming the file extension from .json to .oscal',
        isCorrect: false,
        rationale:
          'Incorrect: File extensions provide zero cryptographic integrity guarantees.',
      },
      {
        id: 'C',
        label: 'Storing an unsigned timestamp string inside HTML comments',
        isCorrect: false,
        rationale:
          'Incorrect: Unsigned timestamps can be trivially forged.',
      },
    ],
  },
  {
    id: 'CH-05',
    domain: 'CD-01 · Constitutional Invariants',
    difficulty: 'TREATY',
    points: 150,
    prompt:
      'Under Treaty CFE-1.0, what quorum threshold is strictly required before Supervisory College Zero-Knowledge Voting can ratify a constitutional override?',
    options: [
      {
        id: 'A',
        label: 'Simple majority (>= 50%) of online telemetry sensors',
        isCorrect: false,
        rationale:
          'Incorrect: Simple majority is insufficient for treaty-grade constitutional transitions.',
      },
      {
        id: 'B',
        label: 'Supermajority quorum (>= 67%) with zero active TLA+ invariant counterexamples',
        isCorrect: true,
        rationale:
          'Correct: CFE-1.0 enforces a >= 67% supermajority quorum paired with Apalache TLA+ proof verification (0 counterexamples).',
      },
      {
        id: 'C',
        label: 'Unilateral approval by a single autonomous supervisory agent',
        isCorrect: false,
        rationale:
          'Incorrect: Autonomous agents never hold unilateral constitutional override authority.',
      },
    ],
  },
];

export const GOVERNANCE_SECRETS: GovernanceSecretItem[] = [
  {
    id: 'SECRET_OMEGA_CIPHER',
    codename: 'OMEGA-CIPHER-01',
    title: 'Zero-Knowledge Genesis Seed',
    locationHint: 'Inspect the Encrypted Recon Vault inside Sentinel Challenge',
    points: 150,
    classification: 'LEVEL-4 // TREATY ARCHIVE',
    revealBrief:
      'Recovered deterministic Halo2 trusted-setup transcript anchor verifying zero hidden trapdoors in vkFMv3.',
  },
  {
    id: 'SECRET_LUNAR_BEACON',
    codename: 'LUNAR-L04-PARITY',
    title: 'Relativistic Relay Checksum',
    locationHint: 'Click the hidden Deep-Space Telemetry Seal in the Recon Grid',
    points: 175,
    classification: 'ORBITAL // SGR-028',
    revealBrief:
      'Decoded Lunar-L04 optical pulse calibration header proving sub-400ms radiation recovery across RISC-V TEEs.',
  },
  {
    id: 'SECRET_VOICE_OMEGA',
    codename: 'VOICE-CMD-OMEGA',
    title: 'Acoustic Directive Override Phrase',
    locationHint: 'Issue the secret phrase "unlock omega secret" in VoiceCommander',
    points: 200,
    classification: 'ACOUSTIC // PROTOCOL-X',
    revealBrief:
      'VoiceCommander recognized the classified acoustic passphrase and unlocked Eternal Corpus Beacon diagnostics.',
  },
  {
    id: 'SECRET_CONSTELLATION_CORE',
    codename: 'EIGEN-CONTAGION-KEY',
    title: 'Risk Constellation Core Anomaly',
    locationHint: 'Locate & decode the Cosmic Core Sigil in the Secret Vault or Risk Constellation',
    points: 200,
    classification: 'CONSTELLATION // MATRIX',
    revealBrief:
      'Isolated latent cross-sector eigenvector linking Δ_drift spikes to G-SIFI interbank liquidity buffering.',
  },
];

export function createInitialGameState(): GameScoreState {
  return {
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctChoicesCount: 0,
    incorrectChoicesCount: 0,
    answeredQuestionIds: [],
    correctQuestionIds: [],
    discoveredSecretIds: [],
    completedActivityIds: [],
    eventLog: [],
  };
}

export function getOperatorRank(score: number): {
  title: string;
  tier: string;
  nextMilestone: number;
} {
  if (score >= 900) {
    return { title: 'Grand Treaty Architect', tier: 'OMEGA', nextMilestone: 1200 };
  }
  if (score >= 550) {
    return { title: 'Cosmic Enclave Lead', tier: 'TIER-3', nextMilestone: 900 };
  }
  if (score >= 250) {
    return { title: 'Senior Risk Supervisor', tier: 'TIER-2', nextMilestone: 550 };
  }
  if (score > 0) {
    return { title: 'Field Compliance Analyst', tier: 'TIER-1', nextMilestone: 250 };
  }
  return { title: 'Initiate Observer', tier: 'CADET', nextMilestone: 250 };
}

export function applyChoiceAnswer(
  state: GameScoreState,
  questionId: string,
  optionId: string,
  nowIso = new Date().toISOString()
): { nextState: GameScoreState; isCorrect: boolean; pointsAwarded: number; rationale: string } {
  const question = GOVERNANCE_CHALLENGES.find(q => q.id === questionId);
  if (!question) {
    return {
      nextState: state,
      isCorrect: false,
      pointsAwarded: 0,
      rationale: 'Unknown challenge identifier.',
    };
  }

  const option = question.options.find(o => o.id === optionId);
  if (!option) {
    return {
      nextState: state,
      isCorrect: false,
      pointsAwarded: 0,
      rationale: 'Unknown answer option.',
    };
  }

  const alreadyCorrect = state.correctQuestionIds.includes(questionId);
  const utcStamp = nowIso.slice(11, 19) + ' UTC';

  if (option.isCorrect) {
    const nextStreak = state.streak + 1;
    const streakBonus = alreadyCorrect ? 0 : Math.min(75, Math.max(0, (nextStreak - 1) * 25));
    const pointsAwarded = alreadyCorrect ? 0 : question.points + streakBonus;
    const nextScore = state.score + pointsAwarded;
    const nextBest = Math.max(state.bestStreak, nextStreak);

    const nextAnswered = state.answeredQuestionIds.includes(questionId)
      ? state.answeredQuestionIds
      : [...state.answeredQuestionIds, questionId];
    const nextCorrectIds = alreadyCorrect
      ? state.correctQuestionIds
      : [...state.correctQuestionIds, questionId];

    const event: GameScoreEvent = {
      id: nextSequenceToken('GSCORE'),
      timestampUtc: utcStamp,
      kind: 'CORRECT_CHOICE',
      pointsDelta: pointsAwarded,
      totalAfter: nextScore,
      label: alreadyCorrect
        ? `Re-verified ${questionId} (already scored)`
        : `${questionId} Correct (+${question.points}${streakBonus > 0 ? ` + ${streakBonus} streak` : ''})`,
    };

    return {
      isCorrect: true,
      pointsAwarded,
      rationale: option.rationale,
      nextState: {
        ...state,
        score: nextScore,
        streak: alreadyCorrect ? state.streak : nextStreak,
        bestStreak: nextBest,
        correctChoicesCount: alreadyCorrect ? state.correctChoicesCount : state.correctChoicesCount + 1,
        answeredQuestionIds: nextAnswered,
        correctQuestionIds: nextCorrectIds,
        eventLog: [event, ...state.eventLog].slice(0, 40),
      },
    };
  }

  const nextAnswered = state.answeredQuestionIds.includes(questionId)
    ? state.answeredQuestionIds
    : [...state.answeredQuestionIds, questionId];

  const event: GameScoreEvent = {
    id: nextSequenceToken('GSCORE'),
    timestampUtc: utcStamp,
    kind: 'INCORRECT_CHOICE',
    pointsDelta: 0,
    totalAfter: state.score,
    label: `${questionId} Incorrect choice (streak reset)`,
  };

  return {
    isCorrect: false,
    pointsAwarded: 0,
    rationale: option.rationale,
    nextState: {
      ...state,
      streak: 0,
      incorrectChoicesCount: state.incorrectChoicesCount + 1,
      answeredQuestionIds: nextAnswered,
      eventLog: [event, ...state.eventLog].slice(0, 40),
    },
  };
}

export function applySecretDiscovery(
  state: GameScoreState,
  secretId: string,
  nowIso = new Date().toISOString()
): { nextState: GameScoreState; newlyDiscovered: boolean; pointsAwarded: number; secret?: GovernanceSecretItem } {
  const secret = GOVERNANCE_SECRETS.find(s => s.id === secretId);
  if (!secret) {
    return { nextState: state, newlyDiscovered: false, pointsAwarded: 0 };
  }

  if (state.discoveredSecretIds.includes(secretId)) {
    return { nextState: state, newlyDiscovered: false, pointsAwarded: 0, secret };
  }

  const nextScore = state.score + secret.points;
  const event: GameScoreEvent = {
    id: nextSequenceToken('GSEC'),
    timestampUtc: nowIso.slice(11, 19) + ' UTC',
    kind: 'SECRET_DISCOVERED',
    pointsDelta: secret.points,
    totalAfter: nextScore,
    label: `Secret Found: ${secret.codename} (+${secret.points} pts)`,
  };

  return {
    newlyDiscovered: true,
    pointsAwarded: secret.points,
    secret,
    nextState: {
      ...state,
      score: nextScore,
      discoveredSecretIds: [...state.discoveredSecretIds, secretId],
      eventLog: [event, ...state.eventLog].slice(0, 40),
    },
  };
}

export function resetGameState(nowIso = new Date().toISOString()): GameScoreState {
  const fresh = createInitialGameState();
  fresh.eventLog = [
    {
      id: nextSequenceToken('GRST'),
      timestampUtc: nowIso.slice(11, 19) + ' UTC',
      kind: 'RESET',
      pointsDelta: 0,
      totalAfter: 0,
      label: `Score reset to 0 pts (session ${seededHex(6, nowIso).toUpperCase()})`,
    },
  ];
  return fresh;
}

export type GovernanceActivityCategory =
  | 'GOVERNANCE_REVIEW'
  | 'COMPLIANCE_VERIFIED'
  | 'SIMULATION_COMPLETED';

export interface GovernanceActivityMilestone {
  id: string;
  category: GovernanceActivityCategory;
  label: string;
  points: number;
}

export const GOVERNANCE_ACTIVITY_MILESTONES: GovernanceActivityMilestone[] = [
  {
    id: 'ACT_DIAGNOSTICS_EVIDENCE_EXPORT',
    category: 'GOVERNANCE_REVIEW',
    label: 'Export signed System Diagnostics JSON evidence bundle',
    points: 50,
  },
  {
    id: 'ACT_DASHBOARD_PDF_DOSSIER',
    category: 'GOVERNANCE_REVIEW',
    label: 'Complete executive Security & Compliance PDF assessment',
    points: 75,
  },
  {
    id: 'ACT_SCANNER_PDF_DOSSIER',
    category: 'GOVERNANCE_REVIEW',
    label: 'Export formatted Scanner Security & Compliance PDF dossier',
    points: 75,
  },
  {
    id: 'ACT_COMPLIANCE_MATRIX_VERIFY',
    category: 'COMPLIANCE_VERIFIED',
    label: 'Verify compliance control matrix status or export evidence',
    points: 100,
  },
  {
    id: 'ACT_SCENARIO_SIMULATION_RUN',
    category: 'SIMULATION_COMPLETED',
    label: 'Successfully run a governance transition simulation scenario',
    points: 100,
  },
  {
    id: 'ACT_WEBHOOK_HMAC_VERIFIED',
    category: 'GOVERNANCE_REVIEW',
    label: 'Verify a webhook payload using HMAC-SHA256 signature verification',
    points: 50,
  },
];

export const MAX_SCORE_CAP = 5000;

export function applyGovernanceActivityScore(
  state: GameScoreState,
  input: {
    id: string;
    category: GovernanceActivityCategory;
    label: string;
    points: number;
  },
  nowIso = new Date().toISOString()
): { nextState: GameScoreState; newlyAwarded: boolean; pointsAwarded: number } {
  const existing = Array.isArray(state.completedActivityIds) ? state.completedActivityIds : [];
  if (existing.includes(input.id)) {
    return { nextState: state, newlyAwarded: false, pointsAwarded: 0 };
  }

  const safePoints = Math.max(0, Math.min(500, Math.round(input.points)));
  const nextScore = Math.min(MAX_SCORE_CAP, state.score + safePoints);
  const actualDelta = nextScore - state.score;

  const event: GameScoreEvent = {
    id: nextSequenceToken('GACT'),
    timestampUtc: nowIso.slice(11, 19) + ' UTC',
    kind: input.category,
    pointsDelta: actualDelta,
    totalAfter: nextScore,
    label: `${input.label} (+${actualDelta} pts)`,
  };

  return {
    newlyAwarded: actualDelta > 0,
    pointsAwarded: actualDelta,
    nextState: {
      ...state,
      score: nextScore,
      completedActivityIds: [...existing, input.id],
      eventLog: [event, ...state.eventLog].slice(0, 40),
    },
  };
}

export function computeScoreBreakdown(state: GameScoreState): {
  governanceReviewPoints: number;
  complianceVerifiedPoints: number;
  simulationPoints: number;
  challengeAndSecretPoints: number;
  completedActivitiesCount: number;
} {
  let governanceReviewPoints = 0;
  let complianceVerifiedPoints = 0;
  let simulationPoints = 0;
  let challengeAndSecretPoints = 0;

  for (const ev of state.eventLog) {
    if (ev.pointsDelta <= 0) continue;
    if (ev.kind === 'GOVERNANCE_REVIEW') governanceReviewPoints += ev.pointsDelta;
    else if (ev.kind === 'COMPLIANCE_VERIFIED') complianceVerifiedPoints += ev.pointsDelta;
    else if (ev.kind === 'SIMULATION_COMPLETED') simulationPoints += ev.pointsDelta;
    else if (ev.kind === 'CORRECT_CHOICE' || ev.kind === 'SECRET_DISCOVERED') {
      challengeAndSecretPoints += ev.pointsDelta;
    }
  }

  return {
    governanceReviewPoints,
    complianceVerifiedPoints,
    simulationPoints,
    challengeAndSecretPoints,
    completedActivitiesCount: Array.isArray(state.completedActivityIds)
      ? state.completedActivityIds.length
      : 0,
  };
}

export function loadGameScoreState(): GameScoreState {
  if (typeof localStorage === 'undefined') return createInitialGameState();
  try {
    const raw = localStorage.getItem(GAME_SCORE_STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw) as Partial<GameScoreState>;
    if (typeof parsed.score !== 'number') return createInitialGameState();
    return {
      ...createInitialGameState(),
      ...parsed,
      answeredQuestionIds: Array.isArray(parsed.answeredQuestionIds) ? parsed.answeredQuestionIds : [],
      correctQuestionIds: Array.isArray(parsed.correctQuestionIds) ? parsed.correctQuestionIds : [],
      discoveredSecretIds: Array.isArray(parsed.discoveredSecretIds) ? parsed.discoveredSecretIds : [],
      completedActivityIds: Array.isArray(parsed.completedActivityIds) ? parsed.completedActivityIds : [],
      eventLog: Array.isArray(parsed.eventLog) ? parsed.eventLog : [],
    };
  } catch {
    return createInitialGameState();
  }
}

export function saveGameScoreState(state: GameScoreState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(GAME_SCORE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}
