import { seededHex } from './prng.ts';

export type PinnedFrameworkId = 'EU_AI_ACT' | 'DORA';

export interface OpaBundleSnapshot {
  frameworkId: PinnedFrameworkId;
  frameworkName: string;
  version: string;
  pinnedDigest: string;
  signedBy: string;
  controls: {
    controlId: string;
    title: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
    status: 'SATISFIED' | 'PARTIAL' | 'NON_COMPLIANT';
    opaRuleHash: string;
  }[];
}

export interface DeltaOscalControlChange {
  controlId: string;
  title: string;
  changeType: 'ADDED' | 'MODIFIED' | 'REMEDIATED' | 'UNCHANGED';
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  previousStatus: string;
  currentStatus: string;
  hashDelta: string;
}

export interface DeltaOscalDiffReport {
  frameworkId: PinnedFrameworkId;
  frameworkName: string;
  baselineVersion: string;
  candidateVersion: string;
  baselineDigest: string;
  candidateDigest: string;
  deltaOscalScore: number;
  addedCount: number;
  modifiedCount: number;
  remediatedCount: number;
  changes: DeltaOscalControlChange[];
}

export const OPA_PINNED_BUNDLES: Record<PinnedFrameworkId, OpaBundleSnapshot[]> = {
  EU_AI_ACT: [
    {
      frameworkId: 'EU_AI_ACT',
      frameworkName: 'EU AI Act (Regulation 2024/1689)',
      version: 'bundle-v2.3.1-pinned',
      pinnedDigest: 'sha256:81b4c09ef2a447183c91de80ab2109fe3a7c8b4d90e1a2b3c4d5e6f708192a3b',
      signedBy: 'ECB-PRA-FINMA College Notary (ML-DSA-65)',
      controls: [
        { controlId: 'EUAIA-ART9-RM', title: 'High-Risk AI Continuous Risk Management', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:91ab42' },
        { controlId: 'EUAIA-ART14-HITL', title: 'Human Oversight & Emergency Stop Latency', severity: 'CRITICAL', status: 'PARTIAL', opaRuleHash: 'rego:7c220f' },
        { controlId: 'EUAIA-ART15-ROBUST', title: 'RTEE Enclave & Adversarial Drift Bounds', severity: 'CRITICAL', status: 'NON_COMPLIANT', opaRuleHash: 'rego:3e881a' },
        { controlId: 'EUAIA-ART55-SYS', title: 'GPAI Systemic Risk Ceilings (S_sys <= 0.35)', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:4d901c' },
      ],
    },
    {
      frameworkId: 'EU_AI_ACT',
      frameworkName: 'EU AI Act (Regulation 2024/1689)',
      version: 'bundle-v2.4.0-pinned',
      pinnedDigest: 'sha256:c940f712bd83e1094f55aa617c8e9012b4a5d6e7f8091a2b3c4d5e6f7a8b9c0d',
      signedBy: 'ECB-PRA-FINMA College Notary (ML-DSA-65)',
      controls: [
        { controlId: 'EUAIA-ART9-RM', title: 'High-Risk AI Continuous Risk Management', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:91ab42' },
        { controlId: 'EUAIA-ART14-HITL', title: 'Human Oversight & Emergency Stop Latency', severity: 'CRITICAL', status: 'SATISFIED', opaRuleHash: 'rego:a418ec' },
        { controlId: 'EUAIA-ART15-ROBUST', title: 'RTEE Enclave & Adversarial Drift Bounds', severity: 'CRITICAL', status: 'PARTIAL', opaRuleHash: 'rego:5b77d9' },
        { controlId: 'EUAIA-ART55-SYS', title: 'GPAI Systemic Risk Ceilings (S_sys <= 0.35)', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:4d901c' },
        { controlId: 'EUAIA-ART56-ZKML', title: 'zkML / vkFMv3 Cryptographic Model Card Proof', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:f2109e' },
      ],
    },
  ],
  DORA: [
    {
      frameworkId: 'DORA',
      frameworkName: 'DORA (EU Digital Operational Resilience Act)',
      version: 'bundle-v2.3.1-pinned',
      pinnedDigest: 'sha256:44e190ac82d3f10b76e98c12a3b4c5d6e7f8091a2b3c4d5e6f708192a3b4c5d6',
      signedBy: 'ESAs Joint Oversight Committee (ML-DSA-65)',
      controls: [
        { controlId: 'DORA-ART9-CRYPTO', title: 'Post-Quantum & Hybrid ICT Asset Protection', severity: 'CRITICAL', status: 'SATISFIED', opaRuleHash: 'rego:18de41' },
        { controlId: 'DORA-ART10-DETECT', title: 'Anomalous Drift Detection & WORM Alerting', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:29ca04' },
        { controlId: 'DORA-ART19-INCIDENT', title: '15-Minute Supervisory Incident Telemetry Relay', severity: 'CRITICAL', status: 'NON_COMPLIANT', opaRuleHash: 'rego:61fe20' },
        { controlId: 'DORA-ART26-TLPT', title: 'Digital Twin Threat-Led Penetration Testing', severity: 'HIGH', status: 'PARTIAL', opaRuleHash: 'rego:8a11c3' },
      ],
    },
    {
      frameworkId: 'DORA',
      frameworkName: 'DORA (EU Digital Operational Resilience Act)',
      version: 'bundle-v2.4.0-pinned',
      pinnedDigest: 'sha256:d812fb440e91a2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f6a7b8c9d0e1',
      signedBy: 'ESAs Joint Oversight Committee (ML-DSA-65)',
      controls: [
        { controlId: 'DORA-ART9-CRYPTO', title: 'Post-Quantum & Hybrid ICT Asset Protection', severity: 'CRITICAL', status: 'SATISFIED', opaRuleHash: 'rego:18de41' },
        { controlId: 'DORA-ART10-DETECT', title: 'Anomalous Drift Detection & WORM Alerting', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:29ca04' },
        { controlId: 'DORA-ART19-INCIDENT', title: '15-Minute Supervisory Incident Telemetry Relay', severity: 'CRITICAL', status: 'SATISFIED', opaRuleHash: 'rego:99b1c2' },
        { controlId: 'DORA-ART26-TLPT', title: 'Digital Twin Threat-Led Penetration Testing', severity: 'HIGH', status: 'SATISFIED', opaRuleHash: 'rego:8b44e0' },
        { controlId: 'DORA-ART28-THIRD', title: 'ICT Sovereign Cloud & Enclave Concentration Cap', severity: 'HIGH', status: 'PARTIAL', opaRuleHash: 'rego:c310fa' },
      ],
    },
  ],
};

export function computeDeltaOscalDiff(
  frameworkId: PinnedFrameworkId,
  baselineIndex = 0,
  candidateIndex = 1
): DeltaOscalDiffReport {
  const bundles = OPA_PINNED_BUNDLES[frameworkId];
  const base = bundles[baselineIndex] || bundles[0];
  const cand = bundles[candidateIndex] || bundles[bundles.length - 1];

  const baseMap = new Map(base.controls.map(c => [c.controlId, c]));
  const changes: DeltaOscalControlChange[] = [];

  for (const c of cand.controls) {
    const prev = baseMap.get(c.controlId);
    if (!prev) {
      changes.push({
        controlId: c.controlId,
        title: c.title,
        changeType: 'ADDED',
        severity: c.severity,
        previousStatus: 'NONE',
        currentStatus: c.status,
        hashDelta: `-> ${c.opaRuleHash}`,
      });
    } else if (prev.status !== c.status || prev.opaRuleHash !== c.opaRuleHash) {
      const isRemediation =
        (prev.status === 'NON_COMPLIANT' || prev.status === 'PARTIAL') &&
        c.status === 'SATISFIED';
      changes.push({
        controlId: c.controlId,
        title: c.title,
        changeType: isRemediation ? 'REMEDIATED' : 'MODIFIED',
        severity: c.severity,
        previousStatus: prev.status,
        currentStatus: c.status,
        hashDelta: `${prev.opaRuleHash} -> ${c.opaRuleHash}`,
      });
    } else {
      changes.push({
        controlId: c.controlId,
        title: c.title,
        changeType: 'UNCHANGED',
        severity: c.severity,
        previousStatus: prev.status,
        currentStatus: c.status,
        hashDelta: c.opaRuleHash,
      });
    }
  }

  const addedCount = changes.filter(c => c.changeType === 'ADDED').length;
  const modifiedCount = changes.filter(c => c.changeType === 'MODIFIED').length;
  const remediatedCount = changes.filter(c => c.changeType === 'REMEDIATED').length;
  const changedTotal = addedCount + modifiedCount + remediatedCount;
  const rawDelta = changedTotal / Math.max(1, cand.controls.length);
  const deltaOscalScore = Number((rawDelta * 0.035).toFixed(4));

  return {
    frameworkId,
    frameworkName: cand.frameworkName,
    baselineVersion: base.version,
    candidateVersion: cand.version,
    baselineDigest: base.pinnedDigest || `sha256:${seededHex(32, base.version)}`,
    candidateDigest: cand.pinnedDigest || `sha256:${seededHex(32, cand.version)}`,
    deltaOscalScore,
    addedCount,
    modifiedCount,
    remediatedCount,
    changes,
  };
}
