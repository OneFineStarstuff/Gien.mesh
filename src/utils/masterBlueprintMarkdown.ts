import {
  ACCESSIBILITY_AND_UX_GUIDELINES,
  DASHBOARD_WIDGET_UX_SPECS,
  EAIP_PROTOCOL_SPECIFICATION,
  GLOBAL_AI_GOVERNANCE_PILLAR,
  MASTER_BLUEPRINT_METADATA,
  PROMPT_ARCHITECT_PLAN,
  PYTHON_MONITORING_REFERENCE_SNIPPETS,
  QUARTERLY_ROADMAP_2026_2035,
  SENTINEL_V24_ARCHITECTURE,
} from '../data/sentinelMasterBlueprintData.ts';
import {
  OMNI_SENTINEL_RUNBOOK_TASKS,
  PQC_SPECIFICATION_DATA,
} from '../data/sentinelGovernanceReportData.ts';

/**
 * Generates a complete, regulator-ready professional Markdown specification wrapped
 * in `<title>`, `<abstract>`, and `<content>` tags covering all 5 pillars of the
 * Sentinel/GIEN v2.4 (2026–2035) Implementation Roadmap & Reference Architecture.
 */
export function buildMasterBlueprintMarkdown(generatedAtUtc: string = new Date().toISOString()): string {
  const bodiesSection = GLOBAL_AI_GOVERNANCE_PILLAR.internationalBodies
    .map(b => `- **${b.body}**: ${b.mandate}`)
    .join('\n');

  const cooperationSection = GLOBAL_AI_GOVERNANCE_PILLAR.cooperationAndAuditing
    .map(c => `- ${c}`)
    .join('\n');

  const mitigationFrameworkSection = GLOBAL_AI_GOVERNANCE_PILLAR.riskMitigationFramework
    .map(m => `- ${m}`)
    .join('\n');

  const riskMatrixRows = GLOBAL_AI_GOVERNANCE_PILLAR.riskAssessmentMatrix
    .map(
      r =>
        `| ${r.threatId} | ${r.threatCategory} | ${r.failureMode} | ${r.likelihood} | ${r.globalSeverity} | ${r.technicalMitigation} | ${r.governanceMitigation} |`
    )
    .join('\n');

  const eaipSchemas = EAIP_PROTOCOL_SPECIFICATION.messageSchemas
    .map(s => `- **\`${s.schemaName}\`** (${s.fields}): ${s.purpose}`)
    .join('\n');

  const eaipSecurity = EAIP_PROTOCOL_SPECIFICATION.securityMechanisms
    .map(s => `- ${s}`)
    .join('\n');

  const orchestratorDuties = EAIP_PROTOCOL_SPECIFICATION.executiveCognitiveOrchestrator.responsibilities
    .map(d => `- ${d}`)
    .join('\n');

  const sentinelTiers = SENTINEL_V24_ARCHITECTURE.tieredOversightModel
    .map(t => `- **${t.tier}**\n  - *Scope*: ${t.scope}\n  - *Escalation Path*: ${t.escalationPath}`)
    .join('\n');

  const sentinelContainment = SENTINEL_V24_ARCHITECTURE.containmentAndZkpIntegration
    .map(c => `- ${c}`)
    .join('\n');

  const runbookLoopLines = OMNI_SENTINEL_RUNBOOK_TASKS.map(
    t => `- **${t.taskId} (${t.loopName})** [${t.frequency}]: ${t.purpose} Threshold: \`${t.alertThresholds}\``
  ).join('\n');

  const pqcBudgets = PQC_SPECIFICATION_DATA.sizeBudgets
    .map(
      b =>
        `| ${b.primitive} | ${b.standard} | ${b.publicKeyBytes} B | ${b.ciphertextOrSignatureBytes} B | ${b.securityLevel} | ${b.targetUseCase} |`
    )
    .join('\n');

  const quarterlyRows = QUARTERLY_ROADMAP_2026_2035.map(
    q =>
      `| ${q.quarter} | ${q.zkpComplianceMilestone} | ${q.containmentProtocolUpdate} | ${q.teeTpmMetricTarget} | ${q.ownerRole} |`
  ).join('\n');

  const widgetRows = DASHBOARD_WIDGET_UX_SPECS.map(
    (w, i) =>
      `| ${i + 1} | \`${w.widgetName}\` | ${w.libraryStack} | ${w.architecturalRole} | ${w.uxAccessibilitySpec} |`
  ).join('\n');

  const promptArchitectLines = PROMPT_ARCHITECT_PLAN.map(
    p => `- **${p.module}**: ${p.capabilitySummary} *(Artifact: ${p.deliverableArtifact})*`
  ).join('\n');

  const a11yLines = ACCESSIBILITY_AND_UX_GUIDELINES.map(a => `- ${a}`).join('\n');

  return `<title>${MASTER_BLUEPRINT_METADATA.title}</title>

<abstract>
${MASTER_BLUEPRINT_METADATA.abstract} Generated UTC: ${generatedAtUtc}.
</abstract>

<content>
> ${MASTER_BLUEPRINT_METADATA.boundaryDisclaimer}

---

## 1. Global AI Governance and Safety

### 1.1 Formal International Regulatory Structure & Agreements
${bodiesSection}

### 1.2 Inter-Governmental Cooperation, Audits & Policy Recommendations
${cooperationSection}

### 1.3 Frontier AI Risk Mitigation & Quantitative Telemetry (\`S_sys\`, \`p(doom)\`, \`G-SRI\`)
${mitigationFrameworkSection}

### 1.4 Frontier AI Risk Assessment Matrix (Likelihood × Global Impact Severity)

| ID | Threat Category | Failure Mode | Likelihood | Global Severity | Technical Mitigation | Governance Mitigation |
| :--- | :--- | :--- | :---: | :---: | :--- | :--- |
${riskMatrixRows}

---

## 2. Enterprise AI Agent Interoperability Protocol (EAIP)

- **Protocol Specification**: ${EAIP_PROTOCOL_SPECIFICATION.protocolName}
- **Transport & Encoding**: ${EAIP_PROTOCOL_SPECIFICATION.transportAndEncoding}

### 2.1 Canonical Message Schemas
${eaipSchemas}

### 2.2 Authentication, Safety Handshake & Trust Verification
${eaipSecurity}

### 2.3 ${EAIP_PROTOCOL_SPECIFICATION.executiveCognitiveOrchestrator.title}
${orchestratorDuties}

---

## 3. Sentinel AI Governance Platform v2.4

### 3.1 Tiered Human & Autonomous Agent Administration Model
${sentinelTiers}

### 3.2 AGI/ASI Containment, ZKP Compliance, TEE/TPM & PQC WORM Integration
${sentinelContainment}

### 3.3 Continuous Monitoring Runbook Summary (\`OS-TASK-01\` – \`OS-TASK-06\`)
${runbookLoopLines}

### 3.4 Post-Quantum Cryptography Key & Signature Size Budgets (NIST FIPS 203/204/205)

| Primitive | Standard | Public Key | CT / Signature | Security Level | Target Usage |
| :--- | :--- | ---: | ---: | :--- | :--- |
${pqcBudgets}

---

## 4. 2026–2035 Governance Roadmaps, Dashboards & Policy Simulators

### 4.1 Quarterly AGI/ASI Implementation Roadmap (2026–2035)

| Period | ZKP & Regulatory Compliance Milestone | Containment Protocol Update | TEE/TPM Attestation Target | Owner Role |
| :--- | :--- | :--- | :--- | :--- |
${quarterlyRows}

### 4.2 Dedicated Roadmap Tracking Dashboard Design
- **Horizon & Phase Filter**: Segmented filter by horizon band (\`2026–2027\`, \`2028–2031\`, \`2032–2035\`) and quarterly gate state.
- **Milestone Gate Ledger**: Tracks ZKP circuit pinning (\`vkFMv2 -> vkFMv3\`), containment SLA attainment, and hardware PCR coverage per quarter.
- **Accountability & SLA Drift Indicator**: Maps each deliverable directly to an accountable role and flags statutory deadline risk (e.g., EU AI Act Aug 2026 Annex III, NIST IR 8547 2030 classical deprecation).

### 4.3 Dashboard Widget & Simulator Specifications (15 Named Components)

| # | Widget / Module | Stack | Architectural Role | UX & Accessibility Spec |
| ---: | :--- | :--- | :--- | :--- |
${widgetRows}

### 4.4 \`GovernancePolicySimulator\` Specification
- Accepts candidate OPA/Rego policy thresholds (\`Δ_drift\` ceiling, \`S_sys\` firebreak, \`ML-DSA-65\` enforcement, \`vkFMv3\` pinning) against mocked OSCAL 1.2.3 assessment bundles.
- Computes projected control deny rates, downstream G-SIFI clearing throughput impact, and expected recovery time prior to deploying policy-as-code edits into CI/CD or live clusters.

---

## 5. Development Tasks & Engineering Components

### 5.1 \`PromptArchitect\` Comprehensive Implementation Plan
${promptArchitectLines}

### 5.2 Compliance Export Utilities & Regulator-Ready ZIP Bundles
- **\`CompliancePDFExporter\` & Security Assessment Dossier**: Deterministic multi-page jsPDF generators embedding OSCAL 1.1.2/1.2.3 scores, OPA-Rego verdicts, remediation actions, and \`ML-DSA-65\` cryptographic seals.
- **Markdown / CSV / JSON Exporters**: Structured \`<title>/<abstract>/<content>\` XML and Markdown blueprint exporters, plus spreadsheet-ready CSV telemetry snapshots.
- **Regulator-Ready ZIP Bundle Assembler**: Packages \`oscal-1.2.3-compliance-certificate.json\`, \`pqc-worm-merkle-logs.jsonl\`, and detached \`MANIFEST.ML-DSA-65.sig\` into a single tamper-evident archive.

### 5.3 Python Reference Monitoring & \`pqc_worm_logger\` Services

\`\`\`python
${PYTHON_MONITORING_REFERENCE_SNIPPETS.telemetryAndPcrProbePy}
\`\`\`

\`\`\`python
${PYTHON_MONITORING_REFERENCE_SNIPPETS.pqcWormVerifierPy}
\`\`\`

### 5.4 UI/UX & Accessibility Design Guidelines
${a11yLines}
</content>
`;
}
