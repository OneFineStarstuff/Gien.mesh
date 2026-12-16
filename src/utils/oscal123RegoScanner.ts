import { deterministicHex } from './cryptoSigner.ts';

export type Oscal123ControlStatus = 'COMPLIANT' | 'NON-COMPLIANT';

export interface Oscal123Finding {
  uuid: string;
  'control-id': string;
  title: string;
  framework: string;
  'implementation-status': 'satisfied' | 'not-satisfied';
  metrics: {
    agent_drift?: number;
    quote_age_sec?: number;
    pqc_algorithm?: string;
    worm_locked?: boolean;
    fairness_parity_diff?: number;
    moe_dispersion?: number;
  };
  notes?: string;
}

export interface Oscal123Document {
  'assessment-results': {
    uuid: string;
    metadata: {
      title: string;
      'last-modified': string;
      version: string;
      'oscal-version': string;
    };
    results: Array<{
      uuid: string;
      title: string;
      start: string;
      findings: Oscal123Finding[];
    }>;
  };
}

export interface ParsedRegoThresholds {
  packageName: string;
  maxAgentDrift: number;
  maxQuoteAgeSec: number;
  requirePqcFips204: boolean;
  requireWormLock: boolean;
  maxFairnessParityDiff: number;
  maxMoeDispersion: number;
}

export interface Oscal123ControlScanResult {
  controlId: string;
  title: string;
  framework: string;
  status: Oscal123ControlStatus;
  ruleId: string;
  observedDisplay: string;
  expectedDisplay: string;
  breachReason: string | null;
  remediationActionLabel: string | null;
}

export interface Oscal123RegoScanReport {
  valid: boolean;
  errorMessage?: string;
  oscalVersion: string;
  policyPackage: string;
  evaluatedAtUtc: string;
  totalControls: number;
  compliantCount: number;
  nonCompliantCount: number;
  complianceRatePct: number;
  findings: Oscal123ControlScanResult[];
  policyAuditHash: string;
}

export const MOCK_OSCAL_123_ASSESSMENT_JSON = JSON.stringify(
  {
    'assessment-results': {
      uuid: 'ar-123-gien-2026-12-06',
      metadata: {
        title: 'GIEN Supervisory Mesh OSCAL 1.2.3 Continuous Assessment (Simulated)',
        'last-modified': '2026-12-06T09:00:00Z',
        version: '2026.12.06-r1',
        'oscal-version': '1.2.3',
      },
      results: [
        {
          uuid: 'res-24h-0900utc',
          title: '24-Hour Supervisory Window Ending 09:00 UTC',
          start: '2026-12-05T09:00:00Z',
          findings: [
            {
              uuid: 'f-01',
              'control-id': 'CTRL-ASA-DRIFT-12',
              title: 'Autonomous Supervisory Agent Drift Containment (ASA-12)',
              framework: 'EU AI Act Art. 14 / CI-003',
              'implementation-status': 'not-satisfied',
              metrics: { agent_drift: 0.054 },
              notes: 'ASA-12 policy drift spiked to 0.054 above 0.040 warning ceiling.',
            },
            {
              uuid: 'f-02',
              'control-id': 'CTRL-RTEE-QUOTE-02',
              title: 'Hardware TEE/TPM Remote Attestation Freshness (Lunar L-04)',
              framework: 'DORA Art. 9 / GIEN-ZTAI-02',
              'implementation-status': 'not-satisfied',
              metrics: { quote_age_sec: 4120 },
              notes: 'Lunar L-04 enclave attestation quote age exceeded 3600s SLA.',
            },
            {
              uuid: 'f-03',
              'control-id': 'CTRL-PQC-FIPS-04',
              title: 'Post-Quantum Lattice Signature Enforcement (FIPS 204)',
              framework: 'NIST FIPS 204 / Protocol SGR-028',
              'implementation-status': 'satisfied',
              metrics: { pqc_algorithm: 'ML-DSA-65' },
              notes: 'All supervisory bundle signatures verified with ML-DSA-65.',
            },
            {
              uuid: 'f-04',
              'control-id': 'CTRL-WORM-LOCK-06',
              title: 'Immutable WORM Object Lock Ledger Continuity',
              framework: 'SEC Rule 17a-4(f) / DORA Art. 17',
              'implementation-status': 'satisfied',
              metrics: { worm_locked: true },
              notes: 'S3 Object Lock compliance retention verified across 1,849,204 blocks.',
            },
            {
              uuid: 'f-05',
              'control-id': 'CTRL-ZKML-FAIR-07',
              title: 'zkML SnarkPack Demographic Parity Fairness Proof',
              framework: 'FCRA / ECOA / EU AI Act Art. 10',
              'implementation-status': 'not-satisfied',
              metrics: { fairness_parity_diff: 0.022 },
              notes: 'Observed parity delta 0.022 exceeded 0.015 statutory limit.',
            },
            {
              uuid: 'f-06',
              'control-id': 'CTRL-STAR-MOE-05',
              title: 'StaR-MoE Mixture-of-Experts Router Dispersion Bound',
              framework: 'NIST AI 600-1 / ISO/IEC 42001',
              'implementation-status': 'satisfied',
              metrics: { moe_dispersion: 0.018 },
              notes: 'Expert routing dispersion remained stable at 0.018.',
            },
          ],
        },
      ],
    },
  },
  null,
  2
);

export const MOCK_OSCAL_123_COMPLIANT_JSON = JSON.stringify(
  {
    'assessment-results': {
      uuid: 'ar-123-gien-2026-12-06-clean',
      metadata: {
        title: 'GIEN Supervisory Mesh OSCAL 1.2.3 Remediated Baseline (Simulated)',
        'last-modified': '2026-12-06T09:00:00Z',
        version: '2026.12.06-r2',
        'oscal-version': '1.2.3',
      },
      results: [
        {
          uuid: 'res-24h-clean',
          title: 'Post-Remediation Clean Assessment',
          start: '2026-12-05T09:00:00Z',
          findings: [
            {
              uuid: 'f-01',
              'control-id': 'CTRL-ASA-DRIFT-12',
              title: 'Autonomous Supervisory Agent Drift Containment (ASA-12)',
              framework: 'EU AI Act Art. 14 / CI-003',
              'implementation-status': 'satisfied',
              metrics: { agent_drift: 0.024 },
            },
            {
              uuid: 'f-02',
              'control-id': 'CTRL-RTEE-QUOTE-02',
              title: 'Hardware TEE/TPM Remote Attestation Freshness (Lunar L-04)',
              framework: 'DORA Art. 9 / GIEN-ZTAI-02',
              'implementation-status': 'satisfied',
              metrics: { quote_age_sec: 420 },
            },
            {
              uuid: 'f-03',
              'control-id': 'CTRL-PQC-FIPS-04',
              title: 'Post-Quantum Lattice Signature Enforcement (FIPS 204)',
              framework: 'NIST FIPS 204 / Protocol SGR-028',
              'implementation-status': 'satisfied',
              metrics: { pqc_algorithm: 'ML-DSA-65' },
            },
            {
              uuid: 'f-04',
              'control-id': 'CTRL-WORM-LOCK-06',
              title: 'Immutable WORM Object Lock Ledger Continuity',
              framework: 'SEC Rule 17a-4(f) / DORA Art. 17',
              'implementation-status': 'satisfied',
              metrics: { worm_locked: true },
            },
            {
              uuid: 'f-05',
              'control-id': 'CTRL-ZKML-FAIR-07',
              title: 'zkML SnarkPack Demographic Parity Fairness Proof',
              framework: 'FCRA / ECOA / EU AI Act Art. 10',
              'implementation-status': 'satisfied',
              metrics: { fairness_parity_diff: 0.009 },
            },
            {
              uuid: 'f-06',
              'control-id': 'CTRL-STAR-MOE-05',
              title: 'StaR-MoE Mixture-of-Experts Router Dispersion Bound',
              framework: 'NIST AI 600-1 / ISO/IEC 42001',
              'implementation-status': 'satisfied',
              metrics: { moe_dispersion: 0.018 },
            },
          ],
        },
      ],
    },
  },
  null,
  2
);

export const MOCK_OPA_REGO_POLICY = `package gien.oscal123.compliance

# OPA-Rego Policy Gate for OSCAL 1.2.3 Assessment Results (Simulated)
max_agent_drift = 0.040
max_quote_age_sec = 3600
require_pqc_fips_204 = true
require_worm_lock = true
max_fairness_parity_diff = 0.015
max_moe_dispersion = 0.030

default allow = false

allow {
  input.oscal_version == "1.2.3"
  count(violation) == 0
}

violation[msg] {
  f := input.findings[_]
  f.metrics.agent_drift > max_agent_drift
  msg := sprintf("NON-COMPLIANT %s: drift %.3f > %.3f", [f.control_id, f.metrics.agent_drift, max_agent_drift])
}

violation[msg] {
  f := input.findings[_]
  f.metrics.quote_age_sec > max_quote_age_sec
  msg := sprintf("NON-COMPLIANT %s: RTEE quote age %ds > %ds", [f.control_id, f.metrics.quote_age_sec, max_quote_age_sec])
}

violation[msg] {
  require_worm_lock
  f := input.findings[_]
  f.metrics.worm_locked == false
  msg := sprintf("NON-COMPLIANT %s: WORM lock disabled", [f.control_id])
}`;

export const OSCAL123_PRESETS = [
  {
    id: 'DEFAULT_BREACHES',
    label: 'Default (3 Violations)',
    json: MOCK_OSCAL_123_ASSESSMENT_JSON,
    rego: MOCK_OPA_REGO_POLICY,
  },
  {
    id: 'CLEAN_BASELINE',
    label: 'Clean Compliant Baseline',
    json: MOCK_OSCAL_123_COMPLIANT_JSON,
    rego: MOCK_OPA_REGO_POLICY,
  },
] as const;

export function parseRegoThresholds(regoText: string): ParsedRegoThresholds {
  const pkgMatch = regoText.match(/^\s*package\s+([a-zA-Z0-9_.]+)/m);
  const num = (key: string, fallback: number): number => {
    const m = regoText.match(new RegExp(`${key}\\s*=\\s*([0-9]+(?:\\.[0-9]+)?)`));
    return m ? Number(m[1]) : fallback;
  };
  const bool = (key: string, fallback: boolean): boolean => {
    const m = regoText.match(new RegExp(`${key}\\s*=\\s*(true|false)`));
    return m ? m[1] === 'true' : fallback;
  };

  return {
    packageName: pkgMatch ? pkgMatch[1] : 'gien.oscal123.compliance',
    maxAgentDrift: num('max_agent_drift', 0.04),
    maxQuoteAgeSec: num('max_quote_age_sec', 3600),
    requirePqcFips204: bool('require_pqc_fips_204', true),
    requireWormLock: bool('require_worm_lock', true),
    maxFairnessParityDiff: num('max_fairness_parity_diff', 0.015),
    maxMoeDispersion: num('max_moe_dispersion', 0.03),
  };
}

function evaluateFinding(
  finding: Oscal123Finding,
  thresholds: ParsedRegoThresholds
): Oscal123ControlScanResult {
  const m = finding.metrics ?? {};

  if (typeof m.agent_drift === 'number') {
    const ok = m.agent_drift <= thresholds.maxAgentDrift;
    return {
      controlId: finding['control-id'],
      title: finding.title,
      framework: finding.framework,
      status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
      ruleId: 'rego.agent_drift_ceiling',
      observedDisplay: `agent_drift = ${m.agent_drift.toFixed(3)}`,
      expectedDisplay: `<= ${thresholds.maxAgentDrift.toFixed(3)}`,
      breachReason: ok
        ? null
        : `Observed agent drift ${m.agent_drift.toFixed(3)} exceeds Rego max_agent_drift (${thresholds.maxAgentDrift.toFixed(3)}).`,
      remediationActionLabel: ok ? null : 'Quarantine ASA-12 & Reset Policy Weights',
    };
  }

  if (typeof m.quote_age_sec === 'number') {
    const ok = m.quote_age_sec <= thresholds.maxQuoteAgeSec;
    return {
      controlId: finding['control-id'],
      title: finding.title,
      framework: finding.framework,
      status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
      ruleId: 'rego.rtee_quote_freshness',
      observedDisplay: `quote_age_sec = ${m.quote_age_sec}s`,
      expectedDisplay: `<= ${thresholds.maxQuoteAgeSec}s`,
      breachReason: ok
        ? null
        : `Enclave quote age ${m.quote_age_sec}s exceeds Rego max_quote_age_sec (${thresholds.maxQuoteAgeSec}s).`,
      remediationActionLabel: ok ? null : 'Refresh RTEE PCR Quote & Patch Microcode',
    };
  }

  if (typeof m.pqc_algorithm === 'string') {
    const validAlgos = ['ML-DSA-65', 'ML-DSA-87', 'SLH-DSA-SHA2-128s'];
    const ok = !thresholds.requirePqcFips204 || validAlgos.includes(m.pqc_algorithm);
    return {
      controlId: finding['control-id'],
      title: finding.title,
      framework: finding.framework,
      status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
      ruleId: 'rego.require_pqc_fips_204',
      observedDisplay: `pqc_algorithm = ${m.pqc_algorithm}`,
      expectedDisplay: thresholds.requirePqcFips204 ? 'ML-DSA-65 / ML-DSA-87 / SLH-DSA' : 'Any',
      breachReason: ok
        ? null
        : `Signature algorithm '${m.pqc_algorithm}' violates NIST FIPS 204/205 policy gate.`,
      remediationActionLabel: ok ? null : 'Enforce ML-DSA-65 Signing Profile',
    };
  }

  if (typeof m.worm_locked === 'boolean') {
    const ok = !thresholds.requireWormLock || m.worm_locked === true;
    return {
      controlId: finding['control-id'],
      title: finding.title,
      framework: finding.framework,
      status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
      ruleId: 'rego.require_worm_lock',
      observedDisplay: `worm_locked = ${String(m.worm_locked)}`,
      expectedDisplay: thresholds.requireWormLock ? 'true' : 'optional',
      breachReason: ok
        ? null
        : 'SEC Rule 17a-4 S3 Object Lock WORM flag is false; audit immutability breached.',
      remediationActionLabel: ok ? null : 'Engage WORM S3 Object Lock Seal',
    };
  }

  if (typeof m.fairness_parity_diff === 'number') {
    const ok = m.fairness_parity_diff <= thresholds.maxFairnessParityDiff;
    return {
      controlId: finding['control-id'],
      title: finding.title,
      framework: finding.framework,
      status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
      ruleId: 'rego.zkml_fairness_parity',
      observedDisplay: `fairness_parity_diff = ${m.fairness_parity_diff.toFixed(3)}`,
      expectedDisplay: `<= ${thresholds.maxFairnessParityDiff.toFixed(3)}`,
      breachReason: ok
        ? null
        : `Demographic parity variance ${m.fairness_parity_diff.toFixed(3)} breaches max_fairness_parity_diff (${thresholds.maxFairnessParityDiff.toFixed(3)}).`,
      remediationActionLabel: ok ? null : 'Rebalance Weights & Regenerate SnarkPack Proof',
    };
  }

  if (typeof m.moe_dispersion === 'number') {
    const ok = m.moe_dispersion <= thresholds.maxMoeDispersion;
    return {
      controlId: finding['control-id'],
      title: finding.title,
      framework: finding.framework,
      status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
      ruleId: 'rego.star_moe_dispersion',
      observedDisplay: `moe_dispersion = ${m.moe_dispersion.toFixed(3)}`,
      expectedDisplay: `<= ${thresholds.maxMoeDispersion.toFixed(3)}`,
      breachReason: ok
        ? null
        : `MoE routing dispersion ${m.moe_dispersion.toFixed(3)} exceeds max_moe_dispersion (${thresholds.maxMoeDispersion.toFixed(3)}).`,
      remediationActionLabel: ok ? null : 'Pin Expert Router Cache & Damp Oscillations',
    };
  }

  const ok = finding['implementation-status'] === 'satisfied';
  return {
    controlId: finding['control-id'],
    title: finding.title,
    framework: finding.framework,
    status: ok ? 'COMPLIANT' : 'NON-COMPLIANT',
    ruleId: 'rego.implementation_status',
    observedDisplay: `status = ${finding['implementation-status']}`,
    expectedDisplay: 'satisfied',
    breachReason: ok ? null : 'OSCAL finding implementation-status is not-satisfied.',
    remediationActionLabel: ok ? null : 'Mark Control Satisfied After Verification',
  };
}

export function scanOscal123WithRego(
  oscalJsonStr: string,
  regoText: string,
  evaluatedAtUtc = '2026-12-06T09:00:00Z'
): Oscal123RegoScanReport {
  const thresholds = parseRegoThresholds(regoText);

  let parsed: Partial<Oscal123Document>;
  try {
    parsed = JSON.parse(oscalJsonStr) as Partial<Oscal123Document>;
  } catch (err) {
    return {
      valid: false,
      errorMessage: `Invalid OSCAL JSON syntax: ${err instanceof Error ? err.message : String(err)}`,
      oscalVersion: 'UNKNOWN',
      policyPackage: thresholds.packageName,
      evaluatedAtUtc,
      totalControls: 0,
      compliantCount: 0,
      nonCompliantCount: 0,
      complianceRatePct: 0,
      findings: [],
      policyAuditHash: '0x0',
    };
  }

  const ar = parsed?.['assessment-results'];
  const oscalVersion = ar?.metadata?.['oscal-version'] ?? 'MISSING';
  if (!ar || oscalVersion !== '1.2.3') {
    return {
      valid: false,
      errorMessage: `Expected assessment-results.metadata["oscal-version"] === "1.2.3" (found "${oscalVersion}").`,
      oscalVersion,
      policyPackage: thresholds.packageName,
      evaluatedAtUtc,
      totalControls: 0,
      compliantCount: 0,
      nonCompliantCount: 0,
      complianceRatePct: 0,
      findings: [],
      policyAuditHash: '0x0',
    };
  }

  const allFindings = (ar.results ?? []).flatMap((r) => r.findings ?? []);
  if (allFindings.length === 0) {
    return {
      valid: false,
      errorMessage: 'No findings found under assessment-results.results[].findings[].',
      oscalVersion,
      policyPackage: thresholds.packageName,
      evaluatedAtUtc,
      totalControls: 0,
      compliantCount: 0,
      nonCompliantCount: 0,
      complianceRatePct: 0,
      findings: [],
      policyAuditHash: '0x0',
    };
  }

  const results = allFindings.map((f) => evaluateFinding(f, thresholds));
  const compliantCount = results.filter((r) => r.status === 'COMPLIANT').length;
  const nonCompliantCount = results.length - compliantCount;
  const complianceRatePct = Math.round((compliantCount / results.length) * 100);
  const policyAuditHash =
    '0x' +
    deterministicHex(
      `${oscalVersion}|${thresholds.packageName}|${results.map((r) => `${r.controlId}:${r.status}`).join('|')}`,
      64
    );

  return {
    valid: true,
    oscalVersion,
    policyPackage: thresholds.packageName,
    evaluatedAtUtc,
    totalControls: results.length,
    compliantCount,
    nonCompliantCount,
    complianceRatePct,
    findings: results,
    policyAuditHash,
  };
}

export function applyOscal123Remediation(
  oscalJsonStr: string,
  controlId: string,
  regoText: string
): { updatedJson: string; patched: boolean } {
  const thresholds = parseRegoThresholds(regoText);
  let parsed: Oscal123Document;
  try {
    parsed = JSON.parse(oscalJsonStr) as Oscal123Document;
  } catch {
    return { updatedJson: oscalJsonStr, patched: false };
  }

  const results = parsed?.['assessment-results']?.results;
  if (!Array.isArray(results)) {
    return { updatedJson: oscalJsonStr, patched: false };
  }

  let patched = false;
  for (const res of results) {
    for (const finding of res.findings ?? []) {
      if (finding['control-id'] !== controlId) continue;
      finding['implementation-status'] = 'satisfied';
      const m = finding.metrics ?? {};
      if (typeof m.agent_drift === 'number') {
        m.agent_drift = Number((thresholds.maxAgentDrift * 0.6).toFixed(3));
      }
      if (typeof m.quote_age_sec === 'number') {
        m.quote_age_sec = Math.min(300, Math.floor(thresholds.maxQuoteAgeSec * 0.2));
      }
      if (typeof m.pqc_algorithm === 'string') {
        m.pqc_algorithm = 'ML-DSA-65';
      }
      if (typeof m.worm_locked === 'boolean') {
        m.worm_locked = true;
      }
      if (typeof m.fairness_parity_diff === 'number') {
        m.fairness_parity_diff = Number((thresholds.maxFairnessParityDiff * 0.6).toFixed(3));
      }
      if (typeof m.moe_dispersion === 'number') {
        m.moe_dispersion = Number((thresholds.maxMoeDispersion * 0.55).toFixed(3));
      }
      finding.metrics = m;
      finding.notes = `Remediated via OPA-Rego trigger (${thresholds.packageName}).`;
      patched = true;
    }
  }

  return {
    updatedJson: patched ? JSON.stringify(parsed, null, 2) : oscalJsonStr,
    patched,
  };
}
