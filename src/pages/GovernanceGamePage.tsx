import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Trophy,
  Sparkles,
  ShieldCheck,
  KeyRound,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Compass,
  Flame,
  Eye,
  Lock,
  Unlock,
  History,
  Terminal,
  Cloud,
  LogIn,
} from 'lucide-react';
import { useGovernance } from '../context/GovernanceContext.tsx';
import { useRealTimeNotification } from '../components/common/RealTimeNotificationService.tsx';
import {
  GOVERNANCE_ACTIVITY_MILESTONES,
  GOVERNANCE_CHALLENGES,
  GOVERNANCE_SECRETS,
  computeScoreBreakdown,
  getOperatorRank,
} from '../utils/governanceGameEngine.ts';

interface FeedbackBanner {
  questionId: string;
  isCorrect: boolean;
  pointsAwarded: number;
  rationale: string;
}

export const GovernanceGamePage: React.FC = () => {
  const {
    gameScoreState,
    submitGameChoice,
    discoverGameSecret,
    resetGameScore,
    cloudUserEmail,
    cloudSyncStatus,
    signInToCloudSync,
  } = useGovernance();
  const { pushNotification } = useRealTimeNotification();
  const navigate = useNavigate();

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [questionFeedback, setQuestionFeedback] = useState<Record<string, FeedbackBanner>>({});
  const [vaultCipherInput, setVaultCipherInput] = useState('');
  const [secretFeedback, setSecretFeedback] = useState<string | null>(null);

  const rank = getOperatorRank(gameScoreState.score);
  const progressPct = Math.min(100, Math.round((gameScoreState.score / rank.nextMilestone) * 100));
  const breakdown = computeScoreBreakdown(gameScoreState);
  const completedIds = Array.isArray(gameScoreState.completedActivityIds)
    ? gameScoreState.completedActivityIds
    : [];

  const handleSelectOption = (questionId: string, optionId: string) => {
    setSelectedOptions(prev => ({ ...prev, [questionId]: optionId }));
    const outcome = submitGameChoice(questionId, optionId);
    setQuestionFeedback(prev => ({
      ...prev,
      [questionId]: {
        questionId,
        isCorrect: outcome.isCorrect,
        pointsAwarded: outcome.pointsAwarded,
        rationale: outcome.rationale,
      },
    }));

    if (outcome.isCorrect && outcome.pointsAwarded > 0) {
      pushNotification({
        title: `Challenge Verified (+${outcome.pointsAwarded} pts)`,
        message: `${questionId} answered correctly. Current score: ${gameScoreState.score + outcome.pointsAwarded} pts.`,
        severity: 'SUCCESS',
        source: 'SYSTEMIC_RISK_MONITOR',
      });
    } else if (!outcome.isCorrect) {
      pushNotification({
        title: `Protocol Deviation on ${questionId}`,
        message: 'Incorrect choice — streak reset to 0. Review rationale and try again.',
        severity: 'WARNING',
        source: 'SYSTEMIC_RISK_MONITOR',
      });
    }
  };

  const handleUnlockSecret = (secretId: string) => {
    const res = discoverGameSecret(secretId);
    if (res.newlyDiscovered) {
      setSecretFeedback(
        `Classified secret ${res.codename} unlocked (+${res.pointsAwarded} pts)!`
      );
      pushNotification({
        title: `Secret Discovered (+${res.pointsAwarded} pts)`,
        message: `Recovered classified intelligence artifact ${res.codename}.`,
        severity: 'SUCCESS',
        source: 'SYSTEMIC_RISK_MONITOR',
      });
    } else {
      setSecretFeedback(
        `Secret ${res.codename || secretId} has already been decrypted in this session.`
      );
    }
  };

  const handleCipherSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = vaultCipherInput.trim().toLowerCase();
    if (!normalized) return;

    if (normalized.includes('omega') || normalized.includes('vkfmv3') || normalized.includes('halo2')) {
      handleUnlockSecret('SECRET_OMEGA_CIPHER');
      setVaultCipherInput('');
    } else if (normalized.includes('lunar') || normalized.includes('l04')) {
      handleUnlockSecret('SECRET_LUNAR_BEACON');
      setVaultCipherInput('');
    } else {
      setSecretFeedback('Cipher mismatch — inspect the Recon Grid clues or cross-module signals.');
    }
  };

  const handleReset = () => {
    resetGameScore();
    setSelectedOptions({});
    setQuestionFeedback({});
    setSecretFeedback('Score reset to 0 points.');
  };

  return (
    <div data-testid="governance-game-page" className="space-y-6 animate-in fade-in duration-300">
      {/* Top Hero Score HUD */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-mono uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/40 font-bold">
                SUPERVISORY TRAINING GAME
              </span>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/40 font-bold">
                RANK: {rank.title} ({rank.tier})
              </span>
              {cloudUserEmail ? (
                <span
                  data-testid="game-cloud-sync-pill"
                  className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 font-semibold"
                >
                  <Cloud size={11} />
                  {cloudSyncStatus === 'OFFLINE_CACHE' ? 'Local Cache (Offline)' : 'Firestore Synced'}
                </span>
              ) : (
                <button
                  type="button"
                  data-testid="game-cloud-signin-btn"
                  onClick={() => void signInToCloudSync()}
                  className="inline-flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded bg-gray-950 hover:bg-gray-800 text-indigo-300 border border-indigo-500/35 transition-colors"
                >
                  <LogIn size={11} />
                  <span>Local Cache (Sign In to Sync)</span>
                </button>
              )}
            </div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight flex items-center gap-2.5">
              <Trophy size={26} className="text-amber-400" />
              <span>Sentinel Alignment Challenge &amp; Recon Vault</span>
            </h1>
            <p className="text-xs lg:text-sm text-gray-400 font-mono">
              Start at 0 points. Earn score for making treaty-compliant supervisory choices and uncovering hidden cryptographic secrets across the platform.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="px-4 py-3 rounded-xl bg-gray-950 border border-indigo-500/40 text-right min-w-[148px]">
              <span className="text-[10px] font-mono uppercase tracking-wider text-gray-400 block">
                Total Score
              </span>
              <span
                data-testid="game-score-value"
                className="text-2xl font-extrabold font-mono text-emerald-400 tabular-nums"
              >
                {gameScoreState.score} pts
              </span>
            </div>
            <button
              type="button"
              data-testid="reset-game-score-btn"
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-gray-950 hover:bg-gray-800 text-gray-300 border border-gray-700 text-xs font-mono font-bold transition-colors"
              title="Reset score and progress to 0 points"
            >
              <RotateCcw size={14} className="text-amber-400" />
              <span>Reset (0 pts)</span>
            </button>
          </div>
        </div>

        {/* Live Telemetry Scoreboard Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Active Streak</span>
            <span data-testid="game-streak-value" className="text-lg font-bold text-amber-300 flex items-center gap-1.5 mt-0.5 tabular-nums">
              <Flame size={15} className="text-amber-400" />
              {gameScoreState.streak} (Best: {gameScoreState.bestStreak})
            </span>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Challenges Solved</span>
            <span data-testid="game-solved-count" className="text-lg font-bold text-indigo-300 mt-0.5 block tabular-nums">
              {gameScoreState.correctQuestionIds.length} / {GOVERNANCE_CHALLENGES.length}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-[10px] text-gray-400 uppercase block">Secrets Found</span>
            <span data-testid="game-secrets-count" className="text-lg font-bold text-cyan-300 mt-0.5 block tabular-nums">
              {gameScoreState.discoveredSecretIds.length} / {GOVERNANCE_SECRETS.length}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <div className="flex items-center justify-between text-[10px] text-gray-400 uppercase mb-1.5">
              <span>Next Rank</span>
              <span className="tabular-nums">{rank.nextMilestone} pts</span>
            </div>
            <div className="w-full h-2 rounded-full bg-gray-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        {/* Governance Workflow Score Breakdown (Reviews, Compliance Verifications, Simulations) */}
        <div
          data-testid="game-activity-milestones"
          className="pt-3 border-t border-gray-800 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className="font-bold text-gray-200 uppercase tracking-wider">
              Governance Activity Milestones ({completedIds.length} / {GOVERNANCE_ACTIVITY_MILESTONES.length})
            </span>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-gray-400">
              <span>Reviews: <strong className="text-emerald-300 tabular-nums">{breakdown.governanceReviewPoints} pts</strong></span>
              <span>Compliance: <strong className="text-indigo-300 tabular-nums">{breakdown.complianceVerifiedPoints} pts</strong></span>
              <span>Simulations: <strong className="text-cyan-300 tabular-nums">{breakdown.simulationPoints} pts</strong></span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 font-mono text-[11px]">
            {GOVERNANCE_ACTIVITY_MILESTONES.map(ms => {
              const done = completedIds.includes(ms.id);
              return (
                <div
                  key={ms.id}
                  data-testid={`activity-milestone-${ms.id}`}
                  className={`p-2.5 rounded-lg border flex items-start justify-between gap-2 ${
                    done
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : 'bg-gray-950 border-gray-800 text-gray-300'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    <CheckCircle2
                      size={13}
                      className={`shrink-0 mt-0.5 ${done ? 'text-emerald-400' : 'text-gray-600'}`}
                    />
                    <span className="font-sans leading-snug">{ms.label}</span>
                  </div>
                  <span className={`shrink-0 font-bold tabular-nums ${done ? 'text-emerald-300' : 'text-amber-300'}`}>
                    +{ms.points}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Split: Tactical Choices + Classified Secret Recon Vault */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Decision Challenges */}
        <div className="xl:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck size={18} className="text-indigo-400" />
              <span>Supervisory Decision Challenges</span>
            </h2>
            <span className="text-[11px] font-mono text-gray-400">
              Consecutive correct choices grant up to +75 streak bonus
            </span>
          </div>

          {GOVERNANCE_CHALLENGES.map(challenge => {
            const isSolved = gameScoreState.correctQuestionIds.includes(challenge.id);
            const selectedOpt = selectedOptions[challenge.id];
            const feedback = questionFeedback[challenge.id];

            return (
              <div
                key={challenge.id}
                data-testid={`game-challenge-${challenge.id}`}
                className={`rounded-xl border p-5 space-y-3.5 transition-all ${
                  isSolved
                    ? 'bg-emerald-950/20 border-emerald-500/40'
                    : 'bg-gray-900 border-gray-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                      {challenge.id}
                    </span>
                    <span className="text-gray-400">{challenge.domain}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-gray-950 border border-gray-800 text-amber-300 font-bold">
                      +{challenge.points} pts
                    </span>
                    {isSolved && (
                      <span className="flex items-center gap-1 text-emerald-400 font-bold">
                        <CheckCircle2 size={13} /> Solved
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-sm font-semibold text-white leading-relaxed">
                  {challenge.prompt}
                </p>

                <div className="space-y-2">
                  {challenge.options.map(opt => {
                    const active = selectedOpt === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-testid={`challenge-${challenge.id}-opt-${opt.id}`}
                        onClick={() => handleSelectOption(challenge.id, opt.id)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-lg border text-xs font-sans transition-all flex items-start gap-2.5 ${
                          active
                            ? opt.isCorrect
                              ? 'bg-emerald-600/20 border-emerald-400 text-white font-semibold'
                              : 'bg-red-600/20 border-red-400 text-red-100'
                            : 'bg-gray-950 hover:bg-gray-800 border-gray-800 text-gray-200'
                        }`}
                      >
                        <span className="font-mono font-bold text-indigo-400 shrink-0">
                          [{opt.id}]
                        </span>
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                {feedback && (
                  <div
                    data-testid={`challenge-${challenge.id}-feedback`}
                    role="status"
                    className={`p-3 rounded-lg border text-xs font-mono flex items-start gap-2 ${
                      feedback.isCorrect
                        ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                        : 'bg-red-950/35 border-red-500/40 text-red-200'
                    }`}
                  >
                    {feedback.isCorrect ? (
                      <CheckCircle2 size={15} className="text-emerald-400 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle size={15} className="text-red-400 shrink-0 mt-0.5" />
                    )}
                    <div className="space-y-1">
                      <div>{feedback.rationale}</div>
                      {feedback.pointsAwarded > 0 && (
                        <div className="text-emerald-300 font-bold">
                          Awarded +{feedback.pointsAwarded} points
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Right 5 cols: Classified Secrets Vault + Score Event Log */}
        <div className="xl:col-span-5 space-y-5">
          {/* Classified Recon Secrets */}
          <div className="bg-gray-900 border border-indigo-500/30 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-gray-800 pb-3">
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <KeyRound size={17} className="text-cyan-400" />
                  <span>Classified Recon Vault (Secrets)</span>
                </h2>
                <p className="text-[11px] font-mono text-gray-400 mt-0.5">
                  Uncover hidden cryptographic artifacts here and across the mesh for bonus points.
                </p>
              </div>
              <span className="text-xs font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                {gameScoreState.discoveredSecretIds.length}/{GOVERNANCE_SECRETS.length}
              </span>
            </div>

            {/* Interactive Hidden Enclave Inspection Buttons */}
            <div className="grid grid-cols-1 gap-2.5">
              {GOVERNANCE_SECRETS.map(secret => {
                const found = gameScoreState.discoveredSecretIds.includes(secret.id);
                const isVaultSecret =
                  secret.id === 'SECRET_OMEGA_CIPHER' || secret.id === 'SECRET_LUNAR_BEACON';

                return (
                  <div
                    key={secret.id}
                    data-testid={`secret-card-${secret.id}`}
                    className={`p-3.5 rounded-xl border font-mono text-xs space-y-2 transition-all ${
                      found
                        ? 'bg-cyan-950/25 border-cyan-500/50'
                        : 'bg-gray-950 border-gray-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 font-bold text-white">
                        {found ? (
                          <Unlock size={13} className="text-emerald-400" />
                        ) : (
                          <Lock size={13} className="text-amber-400" />
                        )}
                        {found ? secret.title : `Classified Artifact [${secret.codename}]`}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                        +{secret.points} pts
                      </span>
                    </div>

                    <p className="text-[11px] text-gray-400 font-sans">
                      {found ? secret.revealBrief : `Clue: ${secret.locationHint}`}
                    </p>

                    {!found && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {isVaultSecret ? (
                          <button
                            type="button"
                            data-testid={`discover-secret-${secret.id}`}
                            onClick={() => handleUnlockSecret(secret.id)}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-200 border border-cyan-500/40 text-[11px] font-bold transition-colors"
                          >
                            <Eye size={12} />
                            <span>Inspect &amp; Decrypt Seal</span>
                          </button>
                        ) : secret.id === 'SECRET_CONSTELLATION_CORE' ? (
                          <button
                            type="button"
                            onClick={() => navigate('/risk-indices')}
                            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/40 text-[11px] font-bold transition-colors"
                          >
                            <Compass size={12} />
                            <span>Open Risk Constellation</span>
                          </button>
                        ) : (
                          <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-900 text-amber-300 border border-gray-800 text-[11px]">
                            <Terminal size={12} />
                            <span>Say/Run: &ldquo;unlock omega secret&rdquo;</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Manual Cipher Entry */}
            <form onSubmit={handleCipherSubmit} className="flex items-center gap-2 pt-1 font-mono text-xs">
              <input
                type="text"
                value={vaultCipherInput}
                onChange={e => setVaultCipherInput(e.target.value)}
                placeholder="Enter enclave cipher token (e.g. vkFMv3, L04)..."
                aria-label="Enter enclave cipher token"
                className="flex-1 bg-black border border-gray-800 focus:border-cyan-500 rounded-lg px-3 py-2 text-xs text-white placeholder:text-gray-500 focus:outline-none"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs transition-colors"
              >
                Decrypt
              </button>
            </form>

            {secretFeedback && (
              <div
                data-testid="game-secret-feedback"
                role="status"
                className="p-2.5 rounded-lg bg-indigo-950/35 border border-indigo-500/40 text-indigo-200 text-xs font-mono flex items-center gap-2"
              >
                <Sparkles size={14} className="text-cyan-400 shrink-0" />
                <span>{secretFeedback}</span>
              </div>
            )}
          </div>

          {/* Score Event Ledger */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-3 font-mono text-xs">
            <div className="flex items-center justify-between border-b border-gray-800 pb-2.5">
              <span className="font-bold text-white flex items-center gap-2 font-sans text-sm">
                <History size={16} className="text-indigo-400" />
                Score Ledger &amp; Telemetry Events
              </span>
              <span className="text-[10px] text-gray-400">
                {gameScoreState.eventLog.length} Entries
              </span>
            </div>

            {gameScoreState.eventLog.length === 0 ? (
              <div className="py-6 text-center text-gray-400 text-[11px]">
                No score events recorded yet. Answer a challenge or unlock a secret to earn points from 0.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {gameScoreState.eventLog.map(ev => (
                  <div
                    key={ev.id}
                    className="p-2.5 rounded-lg bg-gray-950 border border-gray-800 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="text-gray-200 truncate">{ev.label}</div>
                      <div className="text-[10px] text-gray-500">{ev.timestampUtc}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <span
                        className={`font-bold block ${
                          ev.pointsDelta > 0 ? 'text-emerald-400' : 'text-gray-400'
                        }`}
                      >
                        {ev.pointsDelta > 0 ? `+${ev.pointsDelta}` : '0'} pts
                      </span>
                      <span className="text-[10px] text-indigo-300 tabular-nums">
                        Total: {ev.totalAfter}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
