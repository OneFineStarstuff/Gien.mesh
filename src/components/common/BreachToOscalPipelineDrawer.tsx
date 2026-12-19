import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  Download,
  FileCheck2,
  Lock,
  Play,
  ScrollText,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { useRealTimeNotification } from './RealTimeNotificationService.tsx';
import { CONTROL_DOMAINS, RISK_INDICES_DATA } from '../../data/mockData.ts';
import {
  assessActiveBreachesForPipeline,
  BreachWorkflowAuditDraft,
  BreachWorkflowStage,
  buildBreachRemediationAuditDraft,
  buildBreachToOscalArtifact,
} from '../../utils/breachToOscalPipeline.ts';
import { downloadOscal123Dossier } from '../../utils/oscal123DossierExporter.ts';
import { deterministicHex, PqcSigningAlgorithm } from '../../utils/cryptoSigner.ts';

export const BreachToOscalPipelineDrawer: React.FC = () => {
  const {
    state,
    personaMetadata,
    liveRiskIndices,
    liveAgents,
    oscal123Report,
    safeguardMode,
    engageSafeguardMode,
    wormLogEntries,
    appendWormLogEntry,
    logRegulatoryInteraction,
    persistAuditEventToCloud,
    triggerExportToast,
    breachPipelineOpen,
    setBreachPipelineOpen,
    cloudUserUid,
  } = useGovernance();
  const { pushNotification } = useRealTimeNotification();
  const navigate = useNavigate();

  const [stage, setStage] = useState<BreachWorkflowStage>('DETECTED');
  const [pqcAlgorithm, setPqcAlgorithm] = useState<PqcSigningAlgorithm>('ML-DSA-65');
  const [sealedAudit, setSealedAudit] = useState<BreachWorkflowAuditDraft | null>(null);
  const [exportedFilename, setExportedFilename] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const assessment = useMemo(
    () =>
      assessActiveBreachesForPipeline(
        liveRiskIndices.length > 0 ? liveRiskIndices : RISK_INDICES_DATA,
        liveAgents
      ),
    [liveRiskIndices, liveAgents]
  );

  const wasOpenRef = useRef(false);

  // Reset transient completion state only when drawer transitions closed -> open
  useEffect(() => {
    if (breachPipelineOpen && !wasOpenRef.current) {
      setStage(safeguardMode ? 'CONTAINED' : 'DETECTED');
      setSealedAudit(null);
      setExportedFilename(null);
      setStatusMessage(null);
    }
    wasOpenRef.current = breachPipelineOpen;
  }, [breachPipelineOpen, safeguardMode]);

  useEffect(() => {
    if (!breachPipelineOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBreachPipelineOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [breachPipelineOpen, setBreachPipelineOpen]);

  if (!breachPipelineOpen) return null;

  const activeMeta = personaMetadata[state.role];
  const signerName = activeMeta?.delegateName || 'Supervisory Authority Operator';

  const runStageContain = (): void => {
    engageSafeguardMode(
      `Pipeline Containment [${assessment.workflowId}]: ${assessment.headline}`,
      'AUTOMATED'
    );
    logRegulatoryInteraction({
      source: 'SYSTEMIC_RISK',
      action: 'POLICY_CHANGE',
      target: assessment.controlDomainId,
      outcome: 'PASSED',
      summary: `Safeguard containment lock engaged for ${assessment.workflowId} (${assessment.opaGatePackage}).`,
    });
    setStage('CONTAINED');
    setStatusMessage(
      `Stage 2 complete: Safeguard Mode engaged across Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0.`
    );
  };

  const runStageSealAudit = (): BreachWorkflowAuditDraft => {
    if (!safeguardMode) {
      runStageContain();
    }
    const draft = buildBreachRemediationAuditDraft(assessment, state.role);
    const parentRoot =
      wormLogEntries[0]?.merkleLeafHash ||
      '0x0000000000000000000000000000000000000000000000000000000000000000';
    const nextHeight = (wormLogEntries[0]?.blockHeight ?? 14890) + 1;
    const leafHash =
      '0x' + deterministicHex(`${draft.auditEventId}:${parentRoot}:${nextHeight}`, 64);

    appendWormLogEntry({
      id: `WORM-${draft.auditEventId}`,
      blockHeight: nextHeight,
      timestampUtc: draft.timestampUtc,
      eventId: draft.auditEventId,
      actionCategory: 'WORM_SEAL',
      actionTitle: `Breach Containment & OSCAL Gate [${assessment.workflowId}]`,
      actorName: signerName,
      actorRole: state.role,
      pqcAlgorithm,
      pqcSignature: draft.merkleDigest,
      merkleLeafHash: leafHash,
      parentRootHash: parentRoot,
      wormLocked: true,
      retentionClass: 'SEC_17A_4_IMMUTABLE',
      signatureStatus: 'VERIFIED',
    });

    logRegulatoryInteraction({
      source: 'COMPLIANCE_MATRIX',
      action: 'REGO_EVALUATION',
      target: assessment.controlDomainId,
      outcome: 'PASSED',
      summary: draft.rationale,
    });

    void persistAuditEventToCloud({
      id: draft.auditEventId,
      eventType: 'REGO_GATE_PASS',
      controlDomainId: draft.controlDomainId,
      frameworkShortCode: draft.frameworkShortCode,
      status: 'SEALED',
      rationale: draft.rationale,
      pqcDigest: draft.merkleDigest,
    });

    setSealedAudit(draft);
    setStage('AUDIT_SEALED');
    setStatusMessage(
      `Stage 3 complete: Immutable WORM block #${nextHeight} sealed (${draft.auditEventId})${cloudUserUid ? ' & queued for Firestore' : ''}.`
    );
    return draft;
  };

  const runStageExportOscal = (auditOverride?: BreachWorkflowAuditDraft): void => {
    const activeAudit = auditOverride || sealedAudit || runStageSealAudit();
    const artifact = buildBreachToOscalArtifact({
      assessment,
      auditDraft: activeAudit,
      evaluationWindow: state.evaluationWindow,
      phase: state.phase,
      role: state.role,
      signerName,
      institutionCode: activeMeta?.institutionCode,
      pqcAlgorithm,
      riskIndices: liveRiskIndices.length > 0 ? liveRiskIndices : RISK_INDICES_DATA,
      controlDomains: CONTROL_DOMAINS,
      oscal123Report,
    });

    const filename = downloadOscal123Dossier(artifact.dossier);
    setExportedFilename(filename);
    setStage('OSCAL_EXPORTED');
    setStatusMessage(
      `Stage 4 complete: Exported signed OSCAL 1.2.3 dossier (${filename}) sealed with ${pqcAlgorithm}.`
    );

    triggerExportToast('Breach Remediation OSCAL 1.2.3 Dossier', 'OSCAL', filename);
    pushNotification({
      title: 'Breach-to-OSCAL Remediation Complete',
      message: `${assessment.workflowId} contained, WORM-sealed (${activeAudit.auditEventId}), and exported as ${filename}.`,
      severity: 'SUCCESS',
      source: 'SUBMISSION_PACKAGE',
      citation: assessment.primaryCitation,
    });
  };

  const handleRunEntirePipeline = () => {
    runStageContain();
    const draft = runStageSealAudit();
    runStageExportOscal(draft);
  };

  const stageIndex =
    stage === 'DETECTED' ? 1 : stage === 'CONTAINED' ? 2 : stage === 'AUDIT_SEALED' ? 3 : 4;

  const steps = [
    { num: 1, title: 'Detect Breach', sub: assessment.isSyntheticDrill ? 'Preventive Drill' : `${assessment.breaches.length} Thresholds` },
    { num: 2, title: 'Safeguard Lock', sub: '3 Stacks + OPA' },
    { num: 3, title: 'Seal WORM Audit', sub: cloudUserUid ? 'WORM + Firestore' : 'WORM + Local' },
    { num: 4, title: 'Signed OSCAL 1.2.3', sub: pqcAlgorithm },
  ];

  return (
    <div
      className="fixed inset-0 z-[100] flex justify-end bg-black/70 backdrop-blur-sm no-print"
      role="dialog"
      aria-modal="true"
      aria-label="End-to-End Breach Remediation to Signed OSCAL 1.2.3 Pipeline"
      data-testid="breach-to-oscal-drawer"
      onClick={(e) => {
        if (e.target === e.currentTarget) setBreachPipelineOpen(false);
      }}
    >
      <div className="w-full max-w-2xl bg-gray-950 border-l border-gray-800 h-full overflow-y-auto p-6 space-y-6 shadow-2xl font-sans text-gray-100">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-gray-800 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/40 text-[10px] font-mono font-bold uppercase">
                <Sparkles size={11} /> Unified Remediation Workflow
              </span>
              <span className="text-[11px] font-mono text-gray-400">{assessment.workflowId}</span>
            </div>
            <h2 className="text-xl font-bold text-white">
              Breach Detection → Containment → WORM Audit → Signed OSCAL 1.2.3
            </h2>
            <p className="text-xs text-gray-400">
              Executes automated containment, appends an immutable post-quantum audit record, and exports a signed OSCAL 1.2.3 regulator filing in one verifiable chain.
            </p>
          </div>
          <button
            type="button"
            data-testid="close-breach-pipeline-btn"
            onClick={() => setBreachPipelineOpen(false)}
            className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-400 hover:text-white border border-gray-800"
            aria-label="Close Breach Remediation Pipeline"
          >
            <X size={16} />
          </button>
        </div>

        {/* 4-Stage Stepper */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {steps.map(s => {
            const done = stageIndex > s.num || (stage === 'OSCAL_EXPORTED' && s.num === 4);
            const active = stageIndex === s.num && !done;
            return (
              <div
                key={s.num}
                data-testid={`pipeline-stage-${s.num}`}
                className={`p-3 rounded-xl border text-xs font-mono transition-colors ${
                  done
                    ? 'bg-emerald-950/35 border-emerald-500/50 text-emerald-200'
                    : active
                    ? 'bg-indigo-950/40 border-indigo-500/60 text-indigo-100'
                    : 'bg-gray-900/60 border-gray-800 text-gray-500'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold">0{s.num}</span>
                  {done ? (
                    <CheckCircle2 size={14} className="text-emerald-400" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-current opacity-60" />
                  )}
                </div>
                <div className="font-sans font-semibold text-white text-xs">{s.title}</div>
                <div className="text-[10px] opacity-80 truncate">{s.sub}</div>
              </div>
            );
          })}
        </div>

        {/* 1-Click Automated Run Bar */}
        <div className="p-4 rounded-xl bg-gradient-to-r from-indigo-950/70 via-gray-900 to-emerald-950/40 border border-indigo-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-white flex items-center gap-1.5">
              <Play size={13} className="text-emerald-400" />
              One-Click Automated Remediation &amp; OSCAL Export
            </div>
            <div className="text-[11px] text-gray-300 font-mono">
              Locks Safeguard Mode + seals WORM ledger + downloads signed OSCAL 1.2.3 dossier
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <select
              aria-label="Pipeline PQC Signing Algorithm"
              value={pqcAlgorithm}
              onChange={(e) => setPqcAlgorithm(e.target.value as PqcSigningAlgorithm)}
              className="bg-black border border-gray-700 rounded-lg px-2 py-1.5 text-[11px] font-mono text-gray-200"
            >
              <option value="ML-DSA-65">ML-DSA-65</option>
              <option value="ML-DSA-87">ML-DSA-87</option>
              <option value="SLH-DSA-SHA2-128s">SLH-DSA-128s</option>
            </select>
            <button
              type="button"
              data-testid="pipeline-execute-all-btn"
              onClick={handleRunEntirePipeline}
              className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold shadow-lg shadow-emerald-600/20 flex items-center gap-1.5"
            >
              <ShieldCheck size={14} />
              <span>Run Full Chain</span>
            </button>
          </div>
        </div>

        {/* Stage 1: Breach Telemetry Evidence */}
        <section className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <ShieldAlert size={15} className={assessment.isSyntheticDrill ? 'text-amber-400' : 'text-red-400'} />
              1. Telemetry Breach &amp; Agent Scope
            </h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-gray-950 border border-gray-800 text-cyan-300">
              {assessment.controlDomainId} · {assessment.frameworkShortCode}
            </span>
          </div>
          <p className="text-xs text-gray-300 font-medium">{assessment.headline}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
            {assessment.breaches.slice(0, 4).map(b => (
              <div
                key={b.indexId}
                className="p-2.5 rounded-lg bg-black/50 border border-gray-800 flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-white">{b.riskId}</div>
                  <div className="text-[10px] text-gray-400 truncate max-w-[160px]">{b.name}</div>
                </div>
                <div className="text-right">
                  <div className={b.severity === 'CRITICAL' ? 'text-red-400 font-bold' : 'text-amber-300 font-bold'}>
                    {b.value.toFixed(b.decimals)} / {b.threshold.toFixed(b.decimals)}
                  </div>
                  <div className="text-[10px] text-gray-500">{b.severity}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="text-[11px] font-mono text-gray-400">
            Quarantine Scope: <span className="text-gray-200">{assessment.affectedAgents.map(a => a.id).join(', ')}</span> · Rego Gate: <span className="text-indigo-300">{assessment.opaGatePackage}</span>
          </div>
        </section>

        {/* Stage 2 & 3 & 4 Individual Step Controls */}
        <section className="space-y-3">
          {/* Stage 2 */}
          <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <AlertOctagon size={14} className="text-red-400" />
                2. Engage Cross-Stack Safeguard Containment
              </h4>
              <p className="text-[11px] text-gray-400 mt-0.5">
                Locks Sentinel v2.4, Omni-Sentinel v4.0, and SCP v3.0 containment sandboxes.
              </p>
            </div>
            <button
              type="button"
              data-testid="pipeline-contain-btn"
              onClick={runStageContain}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border shrink-0 ${
                stageIndex >= 2
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-red-600 hover:bg-red-500 text-white border-red-400'
              }`}
            >
              {stageIndex >= 2 ? 'Safeguard Locked ✓' : 'Engage Containment'}
            </button>
          </div>

          {/* Stage 3 */}
          <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <Lock size={14} className="text-cyan-400" />
                3. Append WORM Audit Seal &amp; Cloud Ledger
              </h4>
              <p className="text-[11px] text-gray-400 mt-0.5">
                {sealedAudit
                  ? `Sealed ${sealedAudit.auditEventId} (${sealedAudit.merkleDigest.slice(0, 28)}...)`
                  : 'Generates ML-DSA-65 Merkle leaf entry and writes to immutable WORM audit trail.'}
              </p>
            </div>
            <button
              type="button"
              data-testid="pipeline-seal-audit-btn"
              onClick={() => runStageSealAudit()}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border shrink-0 ${
                stageIndex >= 3
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400'
              }`}
            >
              {stageIndex >= 3 ? 'WORM Sealed ✓' : 'Seal Audit Event'}
            </button>
          </div>

          {/* Stage 4 */}
          <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                <FileCheck2 size={14} className="text-emerald-400" />
                4. Export Signed OSCAL 1.2.3 Dossier
              </h4>
              <p className="text-[11px] text-gray-400 mt-0.5 truncate">
                {exportedFilename
                  ? `Exported ${exportedFilename}`
                  : 'Downloads NIST OSCAL 1.2.3 JSON dossier with attached WORM digest & SSP attestation.'}
              </p>
            </div>
            <button
              type="button"
              data-testid="pipeline-export-oscal-btn"
              onClick={() => runStageExportOscal()}
              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 text-xs font-mono font-bold shrink-0 inline-flex items-center gap-1.5"
            >
              <Download size={13} />
              <span>{exportedFilename ? 'Download Again' : 'Export OSCAL 1.2.3'}</span>
            </button>
          </div>
        </section>

        {/* Live Status & Verification Receipt */}
        {statusMessage && (
          <div
            data-testid="pipeline-status-banner"
            className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-500/40 text-xs font-mono text-emerald-200 space-y-2"
          >
            <div className="flex items-center gap-2 font-bold text-emerald-300">
              <CheckCircle2 size={14} />
              <span>Pipeline Receipt</span>
            </div>
            <p className="text-[11px] leading-relaxed">{statusMessage}</p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setBreachPipelineOpen(false);
                  navigate('/audit-logs');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-[11px]"
              >
                <ScrollText size={12} className="text-cyan-400" />
                <span>Inspect Audit Logs</span>
                <ArrowRight size={11} />
              </button>
              <button
                type="button"
                onClick={() => {
                  setBreachPipelineOpen(false);
                  navigate('/submission-packages');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-[11px]"
              >
                <FileCheck2 size={12} className="text-indigo-400" />
                <span>Open Submission Builder</span>
                <ArrowRight size={11} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
