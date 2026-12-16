import React, { useState } from 'react';
import {
  BookOpen,
  ShieldAlert,
  KeyRound,
  Layers,
  Download,
  CheckCircle2,
  AlertTriangle,
  Terminal,
  FileCode2,
  Activity,
  Scale,
  GitBranch,
  FileText,
} from 'lucide-react';
import { TaggedDocument } from '../common/TaggedDocument.tsx';
import {
  REPORT_HEADER_METADATA,
  OMNI_SENTINEL_RUNBOOK_TASKS,
  PQC_SPECIFICATION_DATA,
  ARCHITECTURE_ROADMAP_2026_2035,
  CROSS_FRAMEWORK_ALIGNMENT_MATRIX,
  SYSTEMIC_TELEMETRY_12_INDICES,
  CONTROL_SUBSYSTEM_24H_POSTURE,
  CONSTITUTIONAL_CFE_SGR_VERIFICATION,
  PRECEDING_24H_OPS_SUMMARY,
  EU_CI_BACKBONE_PLAN,
  DAILY_DOSSIER_TEMPLATE_AND_EXAMPLE,
} from '../../data/sentinelGovernanceReportData.ts';
import {
  ACCESSIBILITY_AND_UX_GUIDELINES,
  DASHBOARD_WIDGET_UX_SPECS,
  EAIP_PROTOCOL_SPECIFICATION,
  GLOBAL_AI_GOVERNANCE_PILLAR,
  PROMPT_ARCHITECT_PLAN,
  PYTHON_MONITORING_REFERENCE_SNIPPETS,
  QUARTERLY_ROADMAP_2026_2035,
  SENTINEL_V24_ARCHITECTURE,
} from '../../data/sentinelMasterBlueprintData.ts';
import { buildMasterBlueprintMarkdown } from '../../utils/masterBlueprintMarkdown.ts';
import { useGovernance } from '../../context/GovernanceContext.tsx';

export type DossierSectionTab =
  | 'LAYERS'
  | 'TELEMETRY_24H'
  | 'RUNBOOK'
  | 'PQC_CBOM'
  | 'CONSTITUTIONAL_EPOCHS'
  | 'ROADMAP'
  | 'CI_BACKBONE_EU'
  | 'TEMPLATE_0900UTC'
  | 'MASTER_BLUEPRINT_2035';

export const UnifiedGovernanceDossierViewer: React.FC = () => {
  const { triggerExportToast } = useGovernance();
  const [sectionTab, setSectionTab] = useState<DossierSectionTab>('LAYERS');
  const [audienceLayer, setAudienceLayer] = useState<'EXEC' | 'REGULATOR' | 'DEVSECOPS'>('EXEC');
  const [templateMode, setTemplateMode] = useState<'EXAMPLE' | 'TEMPLATE'>('EXAMPLE');
  const [blueprintHorizonFilter, setBlueprintHorizonFilter] = useState<'ALL' | '2026-2027' | '2028-2031' | '2032-2035'>('ALL');

  const handleDownloadStructuredReport = () => {
    const xmlPayload = [
      '<dossier>',
      `  <title>${REPORT_HEADER_METADATA.titleTag}</title>`,
      `  <abstract>${REPORT_HEADER_METADATA.abstractTag}</abstract>`,
      '  <content>',
      `    <boundary_notice>${REPORT_HEADER_METADATA.fictionalSeparationBanner}</boundary_notice>`,
      `    <simulation_notice>${REPORT_HEADER_METADATA.simulatedDataNotice}</simulation_notice>`,
      `    <systemic_indices_24h>${JSON.stringify(SYSTEMIC_TELEMETRY_12_INDICES)}</systemic_indices_24h>`,
      `    <subsystem_posture_24h>${JSON.stringify(CONTROL_SUBSYSTEM_24H_POSTURE)}</subsystem_posture_24h>`,
      `    <runbook_tasks>${JSON.stringify(OMNI_SENTINEL_RUNBOOK_TASKS)}</runbook_tasks>`,
      `    <pqc_spec>${JSON.stringify(PQC_SPECIFICATION_DATA)}</pqc_spec>`,
      `    <constitutional_cfe_sgr028>${JSON.stringify(CONSTITUTIONAL_CFE_SGR_VERIFICATION)}</constitutional_cfe_sgr028>`,
      `    <preceding_24h_ops>${JSON.stringify(PRECEDING_24H_OPS_SUMMARY)}</preceding_24h_ops>`,
      `    <eu_ci_backbone_plan>${JSON.stringify(EU_CI_BACKBONE_PLAN)}</eu_ci_backbone_plan>`,
      `    <roadmap_2026_2035>${JSON.stringify(ARCHITECTURE_ROADMAP_2026_2035)}</roadmap_2026_2035>`,
      `    <regulatory_matrix>${JSON.stringify(CROSS_FRAMEWORK_ALIGNMENT_MATRIX)}</regulatory_matrix>`,
      '  </content>',
      '</dossier>',
    ].join('\n');

    const filename = `GIEN-Sentinel-Unified-Governance-Report-${new Date().toISOString().slice(0, 10)}.xml`;
    const blob = new Blob([xmlPayload], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    triggerExportToast('Sentinel/GIEN Unified Governance Report', 'XML', filename);
  };

  const handleDownloadMasterBlueprintMarkdown = () => {
    const markdown = buildMasterBlueprintMarkdown();
    const filename = `Sentinel-GIEN-Master-Blueprint-2026-2035-${new Date().toISOString().slice(0, 10)}.md`;
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    triggerExportToast('2026-2035 Master Blueprint Specification (Markdown)', 'XML', filename);
  };

  return (
    <div data-testid="unified-governance-dossier" className="space-y-4 font-sans">
      {/* Strict Fictional vs Statutory Disclaimer */}
      <div className="p-3 rounded-xl bg-amber-950/30 border border-amber-500/40 text-xs font-mono">
        <div className="flex items-start gap-2.5 text-amber-200">
          <AlertTriangle size={15} className="text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            <p className="font-bold uppercase tracking-wide text-[11px]">
              {REPORT_HEADER_METADATA.simulatedDataNotice}
            </p>
            <p className="text-amber-200/90 font-sans text-xs leading-snug">
              {REPORT_HEADER_METADATA.fictionalSeparationBanner}
            </p>
          </div>
        </div>
      </div>

      {/* Section Navigation & Export */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 bg-gray-900 border border-gray-800 rounded-xl p-2">
        <div
          role="tablist"
          aria-label="Governance Report Sections"
          className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono"
        >
          {(
            [
              { id: 'LAYERS', label: '3-Layer Multi-Audience Report', Icon: BookOpen },
              { id: 'TELEMETRY_24H', label: '24h Telemetry, Twin & Ops Update', Icon: Activity },
              { id: 'RUNBOOK', label: 'Omni-Sentinel Runbook (OS-TASK-01..06)', Icon: Terminal },
              { id: 'PQC_CBOM', label: 'PQC Spec, CBOM & OSCAL SC-12/13/AU-9', Icon: KeyRound },
              { id: 'CONSTITUTIONAL_EPOCHS', label: 'CFE-1.0, SGR-028 & 2035–2100+', Icon: Scale },
              { id: 'ROADMAP', label: '2026–2035 Architecture & Roadmap', Icon: Layers },
              { id: 'CI_BACKBONE_EU', label: 'EU AI Act & DORA CI Backbone', Icon: GitBranch },
              { id: 'TEMPLATE_0900UTC', label: '09:00 UTC Template & Example', Icon: FileText },
              { id: 'MASTER_BLUEPRINT_2035', label: '2026–2035 Master Blueprint Spec', Icon: Scale },
            ] as const
          ).map(tab => {
            const active = sectionTab === tab.id;
            const Icon = tab.Icon;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`dossier-tab-${tab.id}`}
                onClick={() => setSectionTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                    : 'bg-gray-950 text-gray-300 border-gray-800 hover:text-white'
                }`}
              >
                <Icon size={12} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            data-testid="download-master-blueprint-md"
            onClick={handleDownloadMasterBlueprintMarkdown}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-mono font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Download size={12} />
            <span>Export Master Blueprint (.md)</span>
          </button>

          <button
            type="button"
            data-testid="download-structured-dossier-xml"
            onClick={handleDownloadStructuredReport}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-mono font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Download size={12} />
            <span>Export &lt;title&gt;/&lt;abstract&gt;/&lt;content&gt; XML</span>
          </button>
        </div>
      </div>

      {/* Tagged Report Body */}
      <TaggedDocument
        title={REPORT_HEADER_METADATA.titleTag}
        abstract={REPORT_HEADER_METADATA.abstractTag}
        content={
          <div className="space-y-6">
            {sectionTab === 'LAYERS' && (
              <div className="space-y-5">
                <div
                  className="flex flex-wrap items-center gap-2 font-mono text-xs"
                  role="group"
                  aria-label="Select Report Audience Layer"
                >
                  {(
                    [
                      { id: 'EXEC', label: 'Layer 1: Executive Summary' },
                      { id: 'REGULATOR', label: 'Layer 2: Regulator Evidence & Statutes' },
                      { id: 'DEVSECOPS', label: 'Layer 3: Engineering / DevSecOps Appendix' },
                    ] as const
                  ).map(layer => (
                    <button
                      key={layer.id}
                      type="button"
                      aria-pressed={audienceLayer === layer.id}
                      data-testid={`audience-layer-${layer.id}`}
                      onClick={() => setAudienceLayer(layer.id)}
                      className={`px-3 py-1.5 rounded-lg border transition-colors ${
                        audienceLayer === layer.id
                          ? 'bg-cyan-600/25 text-cyan-200 border-cyan-500/60 font-bold'
                          : 'bg-gray-900 text-gray-400 border-gray-800 hover:text-white'
                      }`}
                    >
                      {layer.label}
                    </button>
                  ))}
                </div>

                {audienceLayer === 'EXEC' && (
                  <div className="space-y-4 text-sm text-gray-300 leading-relaxed">
                    <h4 className="text-base font-bold text-white">
                      Layer 1 — Executive Summary (Board &amp; Supervisory College Brief)
                    </h4>
                    <p>
                      Across the simulated 24-hour supervisory evaluation window ending 09:00 UTC, the
                      fictional <strong className="text-indigo-300">Sentinel/GIEN v2.4</strong> and{' '}
                      <strong className="text-cyan-300">Omni-Sentinel</strong> supervisory architecture
                      demonstrates an integrated control posture designed to bridge enterprise AI risk
                      governance with statutory evidence obligations. Simulated aggregate compliance
                      stands at <strong className="text-emerald-400">92.4%</strong> (placeholder metric),
                      with composite systemic risk <span className="font-mono text-emerald-300">S_sys = 0.242</span>{' '}
                      below the 0.350 simulated firebreak threshold.
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
                      <div className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
                        <span className="text-indigo-400 font-bold block">CONTAINMENT POSTURE</span>
                        <span className="text-white">24/24 CFE-1.0 TLA+ invariants proved; ASA-12 drift isolated via 80% optical throttle.</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
                        <span className="text-cyan-400 font-bold block">CRYPTOGRAPHIC ASSURANCE</span>
                        <span className="text-white">NIST FIPS 203/204/205 PQC readiness anchored with ML-DSA-65 WORM audit chains.</span>
                      </div>
                      <div className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
                        <span className="text-amber-400 font-bold block">REGULATORY TRACEABILITY</span>
                        <span className="text-white">Deterministic crosswalk across EU AI Act, DORA, NIS2, GDPR, NIST, Basel III/IV &amp; SEC 17a-4.</span>
                      </div>
                    </div>
                  </div>
                )}

                {audienceLayer === 'REGULATOR' && (
                  <div className="space-y-4">
                    <h4 className="text-base font-bold text-white">
                      Layer 2 — Regulator Evidence Layer (Article-Level Traceability &amp; Retention)
                    </h4>
                    <div className="overflow-x-auto rounded-xl border border-gray-800">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-gray-900 border-b border-gray-800 font-mono text-[11px] text-gray-300">
                            <th className="p-3">Real Statutory Framework</th>
                            <th className="p-3">Article Trace IDs</th>
                            <th className="p-3">Retention Mandate</th>
                            <th className="p-3">GIEN Construct Mapping</th>
                            <th className="p-3">Fictional vs. Real Boundary</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-800/70">
                          {CROSS_FRAMEWORK_ALIGNMENT_MATRIX.map(row => (
                            <tr key={row.framework} className="hover:bg-gray-900/50">
                              <td className="p-3 font-semibold text-white">
                                {row.framework}
                                <span className="block text-[10px] font-mono text-cyan-400">
                                  {row.jurisdiction}
                                </span>
                              </td>
                              <td className="p-3 font-mono text-[11px] text-indigo-300">
                                {row.articleTraceIds.join(' • ')}
                              </td>
                              <td className="p-3 font-mono text-[11px] text-emerald-300">
                                {row.retentionMandate}
                              </td>
                              <td className="p-3 text-gray-300">{row.gienConstructMapping}</td>
                              <td className="p-3 text-[11px] text-amber-300/90 font-mono">
                                {row.fictionalSeparationNote}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {audienceLayer === 'DEVSECOPS' && (
                  <div className="space-y-4 text-xs font-mono text-gray-300">
                    <h4 className="text-base font-bold text-white font-sans">
                      Layer 3 — Engineering &amp; DevSecOps Appendix
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                        <div className="text-cyan-300 font-bold flex items-center gap-1.5">
                          <FileCode2 size={14} /> High-Assurance RAG DevSecOps Pipeline
                        </div>
                        <ul className="space-y-1.5 list-disc list-inside text-gray-300 font-sans">
                          <li>Cryptographic document ingestion: SHA3-256 + ML-DSA-65 signed corpus chunks before vector indexing.</li>
                          <li>OPA-Rego retrieval guardrails enforcing clearance-level tenant isolation and prompt-injection filtering.</li>
                          <li>Citation grounding score (simulated placeholder 98.4%) logged to immutable audit trail for SEC 17a-4 replay.</li>
                        </ul>
                      </div>
                      <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                        <div className="text-emerald-300 font-bold flex items-center gap-1.5">
                          <ShieldAlert size={14} /> Zero-Trust Enclave &amp; Containment Controls
                        </div>
                        <ul className="space-y-1.5 list-disc list-inside text-gray-300 font-sans">
                          <li>GIEN-ZTAI-02 vTPM microcode remediation: 962 / 1,024 RTEE nodes patched (94% closed, simulated).</li>
                          <li>StaR-MoE mixture-of-experts variance clamped at σ = 0.02 across 16 routing experts.</li>
                          <li>Kubernetes GitOps admission gates block unsigned OCI containers or unpinned vkFMv3 verification keys.</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {sectionTab === 'RUNBOOK' && (
              <div className="space-y-4">
                <h4 className="text-base font-bold text-white">
                  Omni-Sentinel 6-Loop Continuous Monitoring &amp; Alerting Runbook (OS-TASK-01..OS-TASK-06)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {OMNI_SENTINEL_RUNBOOK_TASKS.map(task => (
                    <div
                      key={task.taskId}
                      data-testid={`runbook-card-${task.taskId}`}
                      className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded bg-indigo-600/25 text-indigo-300 border border-indigo-500/40 font-mono font-bold">
                          {task.taskId}
                        </span>
                        <span className="font-mono text-[11px] text-cyan-300">
                          {task.frequency}
                        </span>
                      </div>
                      <h5 className="text-sm font-bold text-white">{task.loopName}</h5>
                      <p className="text-gray-300 leading-relaxed">{task.purpose}</p>
                      <div className="p-2.5 rounded-lg bg-gray-950 border border-gray-800 font-mono text-[11px] space-y-1">
                        <div>
                          <span className="text-gray-500">Config:</span>{' '}
                          <span className="text-gray-200">{task.configuration}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Sources:</span>{' '}
                          <span className="text-emerald-300">{task.telemetrySources.join(' | ')}</span>
                        </div>
                        <div>
                          <span className="text-gray-500">Alert Threshold:</span>{' '}
                          <span className="text-amber-300">{task.alertThresholds}</span>
                        </div>
                      </div>
                      <ul className="space-y-1 text-[11px] text-gray-300 list-disc list-inside">
                        {task.remediationSteps.map((step, i) => (
                          <li key={i}>{step}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sectionTab === 'PQC_CBOM' && (
              <div className="space-y-5 text-xs">
                <h4 className="text-base font-bold text-white">
                  Post-Quantum Cryptography Specification (NIST FIPS 203/204/205, NIST IR 8547, EO 14412, OMB M-26-15, SP 800-227, RFC 10024)
                </h4>

                {/* Standards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {PQC_SPECIFICATION_DATA.standardsCited.map(std => (
                    <div
                      key={std.code}
                      className="p-3 rounded-xl bg-gray-900 border border-gray-800 space-y-1"
                    >
                      <div className="font-mono font-bold text-cyan-300">{std.code}</div>
                      <div className="font-semibold text-white">{std.name}</div>
                      <p className="text-gray-400">{std.role}</p>
                    </div>
                  ))}
                </div>

                {/* Key & Signature Size Budgets */}
                <div className="overflow-x-auto rounded-xl border border-gray-800">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-900 border-b border-gray-800 font-mono text-[11px] text-gray-300">
                        <th className="p-2.5">Primitive</th>
                        <th className="p-2.5">Standard</th>
                        <th className="p-2.5">Public Key (B)</th>
                        <th className="p-2.5">CT / Sig Budget (B)</th>
                        <th className="p-2.5">Security</th>
                        <th className="p-2.5">GIEN / Sentinel Role</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800 font-mono text-[11px]">
                      {PQC_SPECIFICATION_DATA.sizeBudgets.map(row => (
                        <tr key={row.primitive} className="hover:bg-gray-900/50">
                          <td className="p-2.5 font-bold text-white">{row.primitive}</td>
                          <td className="p-2.5 text-indigo-300">{row.standard}</td>
                          <td className="p-2.5 text-cyan-300 tabular-nums">{row.publicKeyBytes.toLocaleString()} B</td>
                          <td className="p-2.5 text-amber-300 tabular-nums">{row.ciphertextOrSignatureBytes.toLocaleString()} B</td>
                          <td className="p-2.5 text-emerald-300">{row.securityLevel}</td>
                          <td className="p-2.5 font-sans text-gray-300">{row.targetUseCase}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* OSCAL SC-12 / SC-13 / AU-9 & CBOM Schema */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2.5">
                    <h5 className="font-bold text-white font-mono text-xs uppercase">
                      OSCAL Control Mappings (SC-12, SC-13, AU-9)
                    </h5>
                    {PQC_SPECIFICATION_DATA.oscalControlMappings.map(ctrl => (
                      <div
                        key={ctrl.controlId}
                        className="p-3 rounded-xl bg-gray-900 border border-gray-800 space-y-1"
                      >
                        <div className="flex items-center justify-between font-mono">
                          <span className="text-emerald-300 font-bold">
                            {ctrl.controlId} — {ctrl.title}
                          </span>
                          <CheckCircle2 size={13} className="text-emerald-400" />
                        </div>
                        <p className="text-gray-300">{ctrl.pqcRequirement}</p>
                        <div className="text-[10px] font-mono text-indigo-300">
                          Hook: {ctrl.validationHook}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <h5 className="font-bold text-white font-mono text-xs uppercase">
                      CycloneDX Cryptographic Bill of Materials (CBOM) Schema
                    </h5>
                    <pre className="p-3 rounded-xl bg-black border border-gray-800 font-mono text-[11px] text-cyan-200 overflow-x-auto max-h-72">
                      {PQC_SPECIFICATION_DATA.cbomSchemaExample}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {sectionTab === 'TELEMETRY_24H' && (
              <div data-testid="dossier-panel-telemetry-24h" className="space-y-5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-base font-bold text-white">
                    24-Hour Systemic-Risk Telemetry (12 GIEN Indices), CD-01..10, Twin Panels 13–15 &amp; Ops Update
                  </h4>
                  <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/35 font-mono text-[10px]">
                    ALL INDICES SIMULATED PLACEHOLDERS (09:00 UTC)
                  </span>
                </div>

                {/* 12 GIEN Systemic-Risk Indices Table */}
                <div className="overflow-x-auto rounded-xl border border-gray-800">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-900 border-b border-gray-800 font-mono text-[11px] text-gray-300">
                        <th className="p-2.5">Index</th>
                        <th className="p-2.5">Construct Label</th>
                        <th className="p-2.5">Simulated (09:00 UTC)</th>
                        <th className="p-2.5">Ceiling</th>
                        <th className="p-2.5">24h Δ</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Telemetry Context</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/70 font-mono text-[11px]">
                      {SYSTEMIC_TELEMETRY_12_INDICES.map(row => (
                        <tr key={row.symbol} className="hover:bg-gray-900/50">
                          <td className="p-2.5 font-bold text-cyan-300">{row.symbol}</td>
                          <td className="p-2.5 font-sans text-gray-200">{row.name}</td>
                          <td className="p-2.5 text-white font-bold tabular-nums">{row.simulatedValue}</td>
                          <td className="p-2.5 text-gray-400 tabular-nums">{row.ceiling}</td>
                          <td className="p-2.5 text-amber-300 tabular-nums">{row.delta24h}</td>
                          <td className="p-2.5">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                                row.status === 'NOMINAL'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="p-2.5 font-sans text-gray-300">{row.subsystemNote}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* CD-01..10 & zkML/Hardware/Twin Summary */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                    <h5 className="font-bold text-indigo-300 font-mono uppercase text-[11px]">
                      GIEN Control Domains (CD-01 – CD-10) Status
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-gray-300">
                      {CONTROL_SUBSYSTEM_24H_POSTURE.controlDomainsSummary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                    <h5 className="font-bold text-cyan-300 font-mono uppercase text-[11px]">
                      zkML/SnarkPack, RTEE/vTPM, K8s GitOps &amp; Digital Twin Panels 13–15
                    </h5>
                    <ul className="space-y-1.5 list-disc list-inside text-gray-300">
                      {CONTROL_SUBSYSTEM_24H_POSTURE.zkAndHardwareSummary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Preceding 24h Deployment, GitHub, Vercel & Quality Update */}
                <div className="p-4 rounded-xl bg-gray-900/90 border border-gray-800 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <h5 className="font-bold text-white text-sm">
                      Preceding 24-Hour Engineering, Deployment, GitHub &amp; Application Quality Update
                    </h5>
                    <span className="font-mono text-[10px] text-emerald-300">
                      {PRECEDING_24H_OPS_SUMMARY.windowEndedUtc}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {PRECEDING_24H_OPS_SUMMARY.streams.map(stream => (
                      <div key={stream.channel} className="p-3 rounded-lg bg-gray-950 border border-gray-800 space-y-1">
                        <div className="font-mono font-bold text-indigo-300">{stream.channel}</div>
                        <p className="text-gray-300">{stream.detail}</p>
                      </div>
                    ))}
                  </div>
                  <div className="p-3 rounded-lg bg-emerald-950/20 border border-emerald-500/30 space-y-1">
                    <div className="font-mono font-bold text-emerald-300 text-[11px]">
                      ACTIONABLE SUPERVISORY CONCLUSIONS
                    </div>
                    <ul className="space-y-1 list-disc list-inside text-gray-200">
                      {PRECEDING_24H_OPS_SUMMARY.actionableConclusions.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {sectionTab === 'CONSTITUTIONAL_EPOCHS' && (
              <div data-testid="dossier-panel-constitutional-epochs" className="space-y-5 text-xs">
                <h4 className="text-base font-bold text-white">
                  Constitutional Verification (CFE-1.0 &amp; Protocol SGR-028) &amp; Long-Horizon Recommendations (2026–2035 &amp; 2035–2100+)
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {CONSTITUTIONAL_CFE_SGR_VERIFICATION.tlaSpecsAndProofs.map(spec => (
                    <div key={spec.specId} className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between gap-2 font-mono">
                        <span className="font-bold text-cyan-300 truncate">{spec.specId}</span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 text-[10px] shrink-0">
                          {spec.status}
                        </span>
                      </div>
                      <p className="text-gray-200">{spec.claim}</p>
                      <div className="text-[11px] font-mono text-gray-400">
                        Verification Trace: {spec.statesChecked}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {CONSTITUTIONAL_CFE_SGR_VERIFICATION.epochRecommendations.map(ep => (
                    <div key={ep.epoch} className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                      <h5 className="text-sm font-bold text-indigo-300">{ep.epoch}</h5>
                      <ul className="space-y-1.5 list-disc list-inside text-gray-300">
                        {ep.recommendations.map((rec, idx) => (
                          <li key={idx}>{rec}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sectionTab === 'ROADMAP' && (
              <div className="space-y-4">
                <h4 className="text-base font-bold text-white">
                  2026–2035 Implementation Roadmap &amp; Reference Architecture (EAIP, zkML, OSCAL v1.2.3, OPA-Rego, React/Vite + Firebase)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                  {ARCHITECTURE_ROADMAP_2026_2035.map(phase => (
                    <div
                      key={phase.horizon}
                      className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2.5 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <span className="inline-block px-2 py-0.5 rounded bg-indigo-600/20 text-indigo-300 border border-indigo-500/40 font-mono font-bold">
                          {phase.horizon}
                        </span>
                        <h5 className="text-sm font-bold text-white">{phase.phaseLabel}</h5>
                        <ul className="space-y-1.5 list-disc list-inside text-gray-300">
                          {phase.keyMilestones.map((m, idx) => (
                            <li key={idx}>{m}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="pt-2.5 border-t border-gray-800 font-mono text-[11px] space-y-1">
                        <div>
                          <span className="text-amber-300">Containment/RAG:</span>{' '}
                          <span className="text-gray-300">{phase.ragAndContainmentFocus}</span>
                        </div>
                        <div>
                          <span className="text-cyan-300">PQC Track:</span>{' '}
                          <span className="text-gray-300">{phase.cryptographicTransition}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {sectionTab === 'CI_BACKBONE_EU' && (
              <div data-testid="dossier-panel-ci-backbone-eu" className="space-y-5 text-xs">
                <div className="p-3.5 rounded-xl bg-indigo-950/35 border border-indigo-500/40 space-y-1">
                  <div className="font-mono font-bold text-indigo-200 uppercase text-[11px]">
                    CI Trust Backbone &amp; Knowledge Backbone — Official EUR-Lex Alignment
                  </div>
                  <p className="text-gray-200">{EU_CI_BACKBONE_PLAN.officialSourcesNote}</p>
                  <p className="font-mono text-cyan-300 italic pt-1">{EU_CI_BACKBONE_PLAN.motto}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {EU_CI_BACKBONE_PLAN.eurLexTimelines.map(item => (
                    <div key={item.regulation} className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <h5 className="text-sm font-bold text-white">{item.regulation}</h5>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                          {item.owner}
                        </span>
                      </div>
                      <div className="font-mono text-[11px] text-indigo-300 break-all">
                        {item.officialPortalRef}
                      </div>
                      <div className="font-mono text-[11px] text-amber-300">
                        Timeline: {item.milestoneDate}
                      </div>
                      <p className="text-gray-300">{item.statutoryObligation}</p>
                      <div className="p-2 rounded bg-gray-950 border border-gray-800 font-mono text-[11px] text-emerald-300">
                        {item.ciBackboneGate}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Gap Analysis & Quarterly Owner Plan */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h5 className="font-mono font-bold text-white uppercase text-[11px]">
                      Repository Gap Analysis &amp; Concrete CI Gates
                    </h5>
                    {EU_CI_BACKBONE_PLAN.repoGapAnalysis.map(gap => (
                      <div key={gap.gapArea} className="p-3 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
                        <div className="flex items-center justify-between font-mono">
                          <span className="font-bold text-cyan-300">{gap.gapArea}</span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-200">{gap.priority}</span>
                        </div>
                        <p className="text-gray-400">Current: {gap.currentState}</p>
                        <p className="text-emerald-300">Target: {gap.targetBackboneArtifact}</p>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <h5 className="font-mono font-bold text-white uppercase text-[11px]">
                      Owner-Assigned Quarterly Rollout &amp; CI Workflow Blueprint
                    </h5>
                    <div className="space-y-2">
                      {EU_CI_BACKBONE_PLAN.quarterlyRollout.map(q => (
                        <div key={q.quarter} className="p-2.5 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-mono font-bold text-indigo-300">{q.quarter}: </span>
                            <span className="text-gray-200">{q.lever}</span>
                          </div>
                          <span className="font-mono text-[10px] text-cyan-300 shrink-0">{q.owner}</span>
                        </div>
                      ))}
                    </div>
                    <pre className="p-3 rounded-xl bg-black border border-gray-800 font-mono text-[11px] text-emerald-300 overflow-x-auto">
                      {EU_CI_BACKBONE_PLAN.ciArtifactSnippet}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            {sectionTab === 'TEMPLATE_0900UTC' && (
              <div data-testid="dossier-panel-template-0900utc" className="space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-base font-bold text-white">
                      Reusable Daily 24h Dossier Template &amp; Simulated 09:00 UTC Example
                    </h4>
                    <p className="text-gray-400">
                      Preserves mandatory &lt;title&gt;, &lt;abstract&gt;, and &lt;content&gt; tags with strict separation between fictional GIEN constructs and real statutes.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 bg-gray-900 p-1 rounded-lg border border-gray-800 font-mono">
                    <button
                      type="button"
                      data-testid="toggle-dossier-example"
                      onClick={() => setTemplateMode('EXAMPLE')}
                      className={`px-3 py-1 rounded ${
                        templateMode === 'EXAMPLE' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Simulated 09:00 UTC Example
                    </button>
                    <button
                      type="button"
                      data-testid="toggle-dossier-blank-template"
                      onClick={() => setTemplateMode('TEMPLATE')}
                      className={`px-3 py-1 rounded ${
                        templateMode === 'TEMPLATE' ? 'bg-indigo-600 text-white font-bold' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Blank Reusable Template
                    </button>
                  </div>
                </div>

                <pre
                  data-testid="dossier-template-xml-preview"
                  className="p-4 rounded-xl bg-black border border-gray-800 font-mono text-[11px] text-cyan-200 whitespace-pre-wrap overflow-x-auto leading-relaxed"
                >
                  {templateMode === 'EXAMPLE'
                    ? DAILY_DOSSIER_TEMPLATE_AND_EXAMPLE.simulated0900UtcExampleXml
                    : DAILY_DOSSIER_TEMPLATE_AND_EXAMPLE.blankTemplateXml}
                </pre>
              </div>
            )}

            {sectionTab === 'MASTER_BLUEPRINT_2035' && (
              <div data-testid="dossier-panel-master-blueprint" className="space-y-6 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
                  <div>
                    <h4 className="text-base font-bold text-white">
                      2026–2035 Master Implementation Roadmap &amp; Reference Architecture Specification
                    </h4>
                    <p className="text-gray-400">
                      Five-pillar specification spanning Global AI Safety, EAIP, Sentinel v2.4, 15 Dashboard/Simulator Specs, PromptArchitect &amp; Python Telemetry Probes.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono">
                    {(['ALL', '2026-2027', '2028-2031', '2032-2035'] as const).map(band => (
                      <button
                        key={band}
                        type="button"
                        onClick={() => setBlueprintHorizonFilter(band)}
                        className={`px-2.5 py-1 rounded border text-[11px] transition-colors ${
                          blueprintHorizonFilter === band
                            ? 'bg-indigo-600 text-white border-indigo-400 font-bold'
                            : 'bg-gray-900 text-gray-300 border-gray-800 hover:text-white'
                        }`}
                      >
                        {band === 'ALL' ? 'All Horizons' : band}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Pillar 1: Global AI Governance & Risk Assessment Matrix */}
                <div className="space-y-3">
                  <h5 className="text-sm font-bold text-cyan-300">
                    01. Global AI Governance, International Bodies &amp; Frontier Risk Matrix
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {GLOBAL_AI_GOVERNANCE_PILLAR.internationalBodies.map(item => (
                      <div key={item.body} className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 space-y-1.5">
                        <div className="font-bold text-white">{item.body}</div>
                        <p className="text-gray-300 leading-relaxed">{item.mandate}</p>
                      </div>
                    ))}
                  </div>
                  <div className="overflow-x-auto rounded-xl border border-gray-800">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-900 border-b border-gray-800 font-mono text-[11px] text-gray-300">
                          <th className="p-2.5">Threat ID</th>
                          <th className="p-2.5">Category &amp; Failure Mode</th>
                          <th className="p-2.5">Likelihood / Severity</th>
                          <th className="p-2.5">Technical Mitigation</th>
                          <th className="p-2.5">Governance Mitigation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/70">
                        {GLOBAL_AI_GOVERNANCE_PILLAR.riskAssessmentMatrix.map(row => (
                          <tr key={row.threatId} className="hover:bg-gray-900/40">
                            <td className="p-2.5 font-mono font-bold text-indigo-300">{row.threatId}</td>
                            <td className="p-2.5">
                              <div className="font-semibold text-white">{row.threatCategory}</div>
                              <div className="text-gray-400">{row.failureMode}</div>
                            </td>
                            <td className="p-2.5 font-mono text-[11px]">
                              <span className="text-amber-300">{row.likelihood}</span> /{' '}
                              <span className="text-red-300 font-bold">{row.globalSeverity}</span>
                            </td>
                            <td className="p-2.5 text-gray-300">{row.technicalMitigation}</td>
                            <td className="p-2.5 text-gray-300">{row.governanceMitigation}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Pillar 2 & 3: EAIP Protocol + Sentinel v2.4 Tiered Oversight */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2.5">
                    <h5 className="text-sm font-bold text-indigo-300">
                      02. {EAIP_PROTOCOL_SPECIFICATION.protocolName}
                    </h5>
                    <p className="text-gray-300">{EAIP_PROTOCOL_SPECIFICATION.transportAndEncoding}</p>
                    <div className="space-y-1.5">
                      {EAIP_PROTOCOL_SPECIFICATION.messageSchemas.map(s => (
                        <div key={s.schemaName} className="p-2.5 rounded-lg bg-gray-950 border border-gray-800">
                          <div className="font-mono font-bold text-cyan-300">{s.schemaName}</div>
                          <div className="font-mono text-[10px] text-gray-400">{s.fields}</div>
                          <div className="text-gray-300 mt-0.5">{s.purpose}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-gray-900 border border-gray-800 space-y-2.5">
                    <h5 className="text-sm font-bold text-emerald-300">
                      03. Sentinel v2.4 Tiered Oversight &amp; Containment
                    </h5>
                    <div className="space-y-2">
                      {SENTINEL_V24_ARCHITECTURE.tieredOversightModel.map(t => (
                        <div key={t.tier} className="p-2.5 rounded-lg bg-gray-950 border border-gray-800 space-y-1">
                          <div className="font-bold text-white">{t.tier}</div>
                          <div className="text-gray-300">{t.scope}</div>
                          <div className="font-mono text-[11px] text-amber-300">Escalation: {t.escalationPath}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pillar 4: Quarterly Roadmap + 15 Dashboard/Simulator UX Specs */}
                <div className="space-y-3">
                  <h5 className="text-sm font-bold text-cyan-300">
                    04. Quarterly AGI/ASI Governance Roadmap &amp; 15 Widget / Simulator Architecture Specs
                  </h5>
                  <div className="overflow-x-auto rounded-xl border border-gray-800">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-900 border-b border-gray-800 font-mono text-[11px] text-gray-300">
                          <th className="p-2.5">Quarter</th>
                          <th className="p-2.5">ZKP Compliance Milestone</th>
                          <th className="p-2.5">Containment Protocol Update</th>
                          <th className="p-2.5">TEE/TPM Target</th>
                          <th className="p-2.5">Owner</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800/70">
                        {QUARTERLY_ROADMAP_2026_2035.filter(
                          q => blueprintHorizonFilter === 'ALL' || q.horizonBand === blueprintHorizonFilter
                        ).map(q => (
                          <tr key={q.quarter} className="hover:bg-gray-900/40">
                            <td className="p-2.5 font-mono font-bold text-indigo-300 whitespace-nowrap">{q.quarter}</td>
                            <td className="p-2.5 text-gray-200">{q.zkpComplianceMilestone}</td>
                            <td className="p-2.5 text-gray-300">{q.containmentProtocolUpdate}</td>
                            <td className="p-2.5 font-mono text-[11px] text-emerald-300">{q.teeTpmMetricTarget}</td>
                            <td className="p-2.5 font-mono text-[11px] text-cyan-300 whitespace-nowrap">{q.ownerRole}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                    {DASHBOARD_WIDGET_UX_SPECS.map(w => (
                      <div key={w.widgetName} className="p-3 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
                        <div className="font-mono font-bold text-white">{w.widgetName}</div>
                        <div className="font-mono text-[10px] text-indigo-300">{w.libraryStack}</div>
                        <p className="text-gray-300">{w.architecturalRole}</p>
                        <p className="text-[11px] text-emerald-300/90">UX/A11y: {w.uxAccessibilitySpec}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pillar 5: PromptArchitect, Python Monitoring Scripts & Accessibility */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h5 className="text-sm font-bold text-indigo-300">
                      05. PromptArchitect Plan &amp; Accessibility Guidelines
                    </h5>
                    <div className="space-y-2">
                      {PROMPT_ARCHITECT_PLAN.map(p => (
                        <div key={p.module} className="p-3 rounded-xl bg-gray-900 border border-gray-800 space-y-1">
                          <div className="font-bold text-white">{p.module}</div>
                          <p className="text-gray-300">{p.capabilitySummary}</p>
                          <div className="font-mono text-[10px] text-cyan-300">{p.deliverableArtifact}</div>
                        </div>
                      ))}
                    </div>
                    <ul className="p-3.5 rounded-xl bg-gray-900 border border-gray-800 space-y-1.5 list-disc list-inside text-gray-300">
                      {ACCESSIBILITY_AND_UX_GUIDELINES.map((g, idx) => (
                        <li key={idx}>{g}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-3">
                    <h5 className="text-sm font-bold text-emerald-300">
                      Python G-SRI / PCR_MATCH &amp; pqc_worm_logger Reference Probes
                    </h5>
                    <pre className="p-3 rounded-xl bg-black border border-gray-800 font-mono text-[11px] text-emerald-300 overflow-x-auto max-h-60">
                      {PYTHON_MONITORING_REFERENCE_SNIPPETS.telemetryAndPcrProbePy}
                    </pre>
                    <pre className="p-3 rounded-xl bg-black border border-gray-800 font-mono text-[11px] text-cyan-300 overflow-x-auto max-h-60">
                      {PYTHON_MONITORING_REFERENCE_SNIPPETS.pqcWormVerifierPy}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        }
      />
    </div>
  );
};
