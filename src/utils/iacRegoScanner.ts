export type PolicyFindingSeverity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export interface RegoPolicyFinding {
  ruleId: string;
  packageName: string;
  controlDomain: string;
  frameworkCitation: string;
  title: string;
  passed: boolean;
  severity: PolicyFindingSeverity;
  message: string;
  remediationHint: string;
  regoSnippet: string;
}

export interface IaCScanReport {
  scanId: string;
  timestampUtc: string;
  manifestFormat: 'KUBERNETES_YAML' | 'TERRAFORM_HCL' | 'JSON_CONFIG';
  passedCount: number;
  failedCount: number;
  totalRules: number;
  complianceScorePct: number;
  overallVerdict: 'PASS' | 'FAIL';
  findings: RegoPolicyFinding[];
}

export interface ScannerUnitTestCase {
  id: string;
  name: string;
  description: string;
  manifest: string;
  expectedVerdict: 'PASS' | 'FAIL';
  expectedFailedRules: string[];
}

export interface ScannerUnitTestResult {
  testId: string;
  testName: string;
  passed: boolean;
  durationMs: number;
  expectedVerdict: 'PASS' | 'FAIL';
  actualVerdict: 'PASS' | 'FAIL';
  expectedFailedRules: string[];
  actualFailedRules: string[];
  assertionDetails: string;
}

export const SAMPLE_IAC_MANIFESTS: { id: string; label: string; content: string }[] = [
  {
    id: 'compliant-k8s',
    label: 'Compliant G-SIFI K8s Deployment',
    content: `apiVersion: apps/v1
kind: Deployment
metadata:
  name: gien-omni-sentinel-api
  annotations:
    gien.mesh/rtee-enclave: "amd-sev-snp"
    gien.mesh/pqc-signature: "ML-DSA-65"
    gien.mesh/worm-audit-sink: "sec-17a4-firestore"
    gien.mesh/human-oversight-webhook: "https://killswitch.gien.mesh/veto"
spec:
  template:
    spec:
      securityContext:
        runAsNonRoot: true
      containers:
        - name: sentinel-core
          image: ghcr.io/gien/sentinel-api:v4.0.2
          securityContext:
            readOnlyRootFilesystem: true
            allowPrivilegeEscalation: false
          resources:
            limits:
              cpu: "2000m"
              memory: "4Gi"`
  },
  {
    id: 'noncompliant-pod',
    label: 'Non-Compliant Exposed Container',
    content: `apiVersion: v1
kind: Pod
metadata:
  name: unguarded-agent-runner
spec:
  containers:
    - name: agent-exec
      image: public-registry/agent:latest
      securityContext:
        privileged: true
        runAsNonRoot: false`
  },
  {
    id: 'terraform-rtee',
    label: 'Terraform Partial Enclave Cluster',
    content: `resource "kubernetes_deployment" "sentinel_node" {
  metadata {
    name = "sentinel-worker"
    annotations = {
      "gien.mesh/pqc-signature" = "ML-DSA-65"
      "gien.mesh/worm-audit-sink" = "sec-17a4-worm"
    }
  }
  spec {
    template {
      spec {
        security_context {
          run_as_non_root = true
        }
        container {
          name = "worker"
          security_context {
            read_only_root_filesystem = true
          }
          resources {
            limits = { cpu = "1000m", memory = "2Gi" }
          }
        }
      }
    }
  }
}`
  }
];

function detectFormat(manifest: string): IaCScanReport['manifestFormat'] {
  const trimmed = manifest.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'JSON_CONFIG';
  if (/resource\s+"|provider\s+"|module\s+"/i.test(trimmed)) return 'TERRAFORM_HCL';
  return 'KUBERNETES_YAML';
}

export function evaluateIaCManifest(manifestText: string): IaCScanReport {
  const normalized = manifestText.toLowerCase();
  const format = detectFormat(manifestText);

  const rules: RegoPolicyFinding[] = [
    {
      ruleId: 'GIEN-REGO-01',
      packageName: 'gien.crypto.pqc_attestation',
      controlDomain: 'CD-03: Cryptographic Integrity & PQC Ledger',
      frameworkCitation: 'NIST FIPS 204 (ML-DSA-65) / DORA Art. 9',
      title: 'Post-Quantum Cryptographic Attestation Header',
      passed:
        normalized.includes('ml-dsa-65') ||
        normalized.includes('slh-dsa') ||
        normalized.includes('pqc-signature'),
      severity: 'CRITICAL',
      message:
        normalized.includes('ml-dsa-65') || normalized.includes('pqc-signature')
          ? 'Workload declares NIST FIPS 204 (ML-DSA-65) signature attestation.'
          : 'Missing ML-DSA-65 / PQC workload attestation annotation.',
      remediationHint: 'Add annotation `gien.mesh/pqc-signature: "ML-DSA-65"` to deployment metadata.',
      regoSnippet: `package gien.crypto.pqc_attestation
deny[msg] {
  not contains_pqc_alg(input.metadata.annotations["gien.mesh/pqc-signature"])
  msg := "Missing ML-DSA-65 PQC attestation"
}`
    },
    {
      ruleId: 'GIEN-REGO-02',
      packageName: 'gien.runtime.least_privilege',
      controlDomain: 'CD-04: Zero-Trust Architecture & Container Hardening',
      frameworkCitation: 'NIS2 Art. 21 / NIST SP 800-53 CM-7',
      title: 'Non-Root Execution & Read-Only Root Filesystem',
      passed:
        (normalized.includes('runasnonroot: true') || normalized.includes('run_as_non_root = true')) &&
        (normalized.includes('readonlyrootfilesystem: true') || normalized.includes('read_only_root_filesystem = true')) &&
        !normalized.includes('privileged: true'),
      severity: 'CRITICAL',
      message:
        (normalized.includes('runasnonroot: true') || normalized.includes('run_as_non_root = true')) &&
        !normalized.includes('privileged: true')
          ? 'Container enforces runAsNonRoot and readOnlyRootFilesystem without privileged escalation.'
          : 'Container permits root, writable rootfs, or privileged mode.',
      remediationHint: 'Set `runAsNonRoot: true`, `readOnlyRootFilesystem: true`, and remove `privileged: true`.',
      regoSnippet: `package gien.runtime.least_privilege
deny[msg] {
  container := input.spec.containers[_]
  not container.securityContext.readOnlyRootFilesystem
  msg := "Container must mount root filesystem read-only"
}`
    },
    {
      ruleId: 'GIEN-REGO-03',
      packageName: 'gien.enclave.rtee_isolation',
      controlDomain: 'CD-04: Zero-Trust Architecture & TEE Attestation',
      frameworkCitation: 'ISO/IEC 42001 Cl. 8.4 / Protocol SGR-028 §5.1',
      title: 'Hardware Confidential Compute / RTEE Enclave Binding',
      passed:
        normalized.includes('rtee-enclave') ||
        normalized.includes('amd-sev-snp') ||
        normalized.includes('intel-tdx'),
      severity: 'HIGH',
      message:
        normalized.includes('rtee-enclave') || normalized.includes('amd-sev-snp') || normalized.includes('intel-tdx')
          ? 'Confidential hardware enclave binding (AMD SEV-SNP / Intel TDX) verified.'
          : 'No RTEE / SEV-SNP / TDX hardware isolation binding specified.',
      remediationHint: 'Bind workload to confidential enclave via `gien.mesh/rtee-enclave: "amd-sev-snp"`.',
      regoSnippet: `package gien.enclave.rtee_isolation
deny[msg] {
  not input.metadata.annotations["gien.mesh/rtee-enclave"]
  msg := "AI runtime requires RTEE hardware isolation"
}`
    },
    {
      ruleId: 'GIEN-REGO-04',
      packageName: 'gien.audit.worm_ledger',
      controlDomain: 'CD-06: Cross-Jurisdictional Compliance Assurance',
      frameworkCitation: 'SEC Rule 17a-4(f) / EU AI Act Art. 12',
      title: 'Immutable WORM Audit Log Sink Integration',
      passed:
        normalized.includes('worm-audit-sink') ||
        normalized.includes('sec-17a4') ||
        normalized.includes('audit_logs'),
      severity: 'HIGH',
      message:
        normalized.includes('worm-audit-sink') || normalized.includes('sec-17a4')
          ? 'Append-only SEC 17a-4 WORM audit sink configured.'
          : 'Missing immutable WORM audit sink annotation or log collector.',
      remediationHint: 'Configure `gien.mesh/worm-audit-sink: "sec-17a4-firestore"`.',
      regoSnippet: `package gien.audit.worm_ledger
deny[msg] {
  not input.metadata.annotations["gien.mesh/worm-audit-sink"]
  msg := "Missing SEC 17a-4 WORM audit telemetry sink"
}`
    },
    {
      ruleId: 'GIEN-REGO-05',
      packageName: 'gien.safety.human_oversight',
      controlDomain: 'CD-07: Autonomous Agent Oversight & Containment',
      frameworkCitation: 'EU AI Act Art. 14(4) / Fed SR 11-7',
      title: 'Human Oversight & Emergency Kill-Switch Webhook',
      passed:
        normalized.includes('human-oversight-webhook') ||
        normalized.includes('killswitch') ||
        normalized.includes('circuit-breaker'),
      severity: 'HIGH',
      message:
        normalized.includes('human-oversight-webhook') || normalized.includes('killswitch')
          ? 'Deterministic human-oversight veto / kill-switch hook registered.'
          : 'Missing EU AI Act Art. 14 emergency kill-switch oversight webhook.',
      remediationHint: 'Register `gien.mesh/human-oversight-webhook` pointing to supervisor veto endpoint.',
      regoSnippet: `package gien.safety.human_oversight
deny[msg] {
  not input.metadata.annotations["gien.mesh/human-oversight-webhook"]
  msg := "Autonomous workload lacks Art. 14 kill-switch webhook"
}`
    },
    {
      ruleId: 'GIEN-REGO-06',
      packageName: 'gien.resilience.resource_bounds',
      controlDomain: 'CD-05: Systemic Risk Monitoring & Telemetry',
      frameworkCitation: 'DORA Art. 11 / NIST AI RMF MANAGE 2.2',
      title: 'Deterministic Compute Resource Limits Declared',
      passed:
        normalized.includes('limits') &&
        normalized.includes('cpu') &&
        normalized.includes('memory'),
      severity: 'MEDIUM',
      message:
        normalized.includes('limits') && normalized.includes('cpu') && normalized.includes('memory')
          ? 'Bounded CPU and memory limits prevent noisy-neighbor compute exhaustion.'
          : 'Workload omits explicit CPU and memory resource limits.',
      remediationHint: 'Specify explicit `resources.limits.cpu` and `resources.limits.memory`.',
      regoSnippet: `package gien.resilience.resource_bounds
deny[msg] {
  not input.spec.containers[_].resources.limits.memory
  msg := "Container must declare memory upper bound"
}`
    }
  ];

  const passedCount = rules.filter(r => r.passed).length;
  const failedCount = rules.length - passedCount;
  const complianceScorePct = Math.round((passedCount / rules.length) * 100);

  return {
    scanId: `REGO-IAC-${Date.now().toString().slice(-6)}`,
    timestampUtc: new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC',
    manifestFormat: format,
    passedCount,
    failedCount,
    totalRules: rules.length,
    complianceScorePct,
    overallVerdict: failedCount === 0 ? 'PASS' : 'FAIL',
    findings: rules
  };
}

export const OPA_SCANNER_TEST_CASES: ScannerUnitTestCase[] = [
  {
    id: 'TEST-OPA-01',
    name: 'Hardened G-SIFI Deployment Passes All 6 Rego Gates',
    description: 'Verifies compliant Kubernetes manifest with ML-DSA-65, SEV-SNP, WORM sink, Art. 14 webhook, and non-root limits returns PASS.',
    manifest: SAMPLE_IAC_MANIFESTS[0].content,
    expectedVerdict: 'PASS',
    expectedFailedRules: []
  },
  {
    id: 'TEST-OPA-02',
    name: 'Privileged Root Pod Fails All Security & Governance Rules',
    description: 'Verifies exposed privileged Pod triggers failures across GIEN-REGO-01 through GIEN-REGO-06.',
    manifest: SAMPLE_IAC_MANIFESTS[1].content,
    expectedVerdict: 'FAIL',
    expectedFailedRules: [
      'GIEN-REGO-01',
      'GIEN-REGO-02',
      'GIEN-REGO-03',
      'GIEN-REGO-04',
      'GIEN-REGO-05',
      'GIEN-REGO-06'
    ]
  },
  {
    id: 'TEST-OPA-03',
    name: 'Terraform Partial Enclave Fails RTEE & Kill-Switch Gates',
    description: 'Verifies Terraform HCL declaring PQC + WORM + non-root but omitting RTEE enclave & kill-switch triggers GIEN-REGO-03 & GIEN-REGO-05.',
    manifest: SAMPLE_IAC_MANIFESTS[2].content,
    expectedVerdict: 'FAIL',
    expectedFailedRules: ['GIEN-REGO-03', 'GIEN-REGO-05']
  }
];

export function runScannerUnitTest(testCase: ScannerUnitTestCase): ScannerUnitTestResult {
  const start = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const report = evaluateIaCManifest(testCase.manifest);
  const end = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const actualFailedRules = report.findings.filter(f => !f.passed).map(f => f.ruleId);
  const verdictMatch = report.overallVerdict === testCase.expectedVerdict;
  const rulesMatch =
    actualFailedRules.length === testCase.expectedFailedRules.length &&
    testCase.expectedFailedRules.every(r => actualFailedRules.includes(r));

  const passed = verdictMatch && rulesMatch;

  return {
    testId: testCase.id,
    testName: testCase.name,
    passed,
    durationMs: Number(Math.max(0.1, end - start).toFixed(2)),
    expectedVerdict: testCase.expectedVerdict,
    actualVerdict: report.overallVerdict,
    expectedFailedRules: testCase.expectedFailedRules,
    actualFailedRules,
    assertionDetails: passed
      ? `Assertion OK: Verdict=${report.overallVerdict}, failedRules=[${actualFailedRules.join(', ')}]`
      : `Assertion Mismatch: expected ${testCase.expectedVerdict} [${testCase.expectedFailedRules.join(',')}], got ${report.overallVerdict} [${actualFailedRules.join(',')}]`
  };
}

export function runAllScannerUnitTests(): {
  executedAtUtc: string;
  totalTests: number;
  passedTests: number;
  failedTests: number;
  results: ScannerUnitTestResult[];
} {
  const results = OPA_SCANNER_TEST_CASES.map(runScannerUnitTest);
  const passedTests = results.filter(r => r.passed).length;
  return {
    executedAtUtc: new Date().toISOString(),
    totalTests: results.length,
    passedTests,
    failedTests: results.length - passedTests,
    results
  };
}
