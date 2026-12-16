export interface RagDocumentSample {
  id: string;
  docTitle: string;
  jurisdiction: string;
  corpusSource: string;
  merkleDigest: string;
  provenanceStatus: 'VERIFIED' | 'STALE' | 'UNVERIFIED';
  auditStatus: 'PASS' | 'REVIEW' | 'FLAGGED';
  retrievalLatencyMs: number;
  confidenceScore: number; // 0 - 100
  retrievalPrecision: number; // 0 - 100
  hallucinationRisk: number; // 0 - 100
  chunkTokens: number;
  timestampUtc: string;
}

export interface RagHealthSummary {
  provenanceRatePct: number;
  meanPrecisionPct: number;
  hallucinationRiskPct: number;
  meanConfidencePct: number;
  meanLatencyMs: number;
  verifiedCount: number;
  flaggedCount: number;
  totalSamples: number;
  auditState: 'OPTIMAL' | 'MONITOR' | 'ELEVATED_RISK';
}

export const INITIAL_RAG_SAMPLES: RagDocumentSample[] = [
  {
    id: 'RAG-DOC-01',
    docTitle: 'EU AI Act Art. 14 Human Oversight Annex',
    jurisdiction: 'European Union',
    corpusSource: 'EU Official Journal v2026.4',
    merkleDigest: '0x8f21a90c44b2e190d8a17c3f55b90e12',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 24,
    confidenceScore: 97.8,
    retrievalPrecision: 96.4,
    hallucinationRisk: 1.1,
    chunkTokens: 512,
    timestampUtc: '08:58:12 UTC',
  },
  {
    id: 'RAG-DOC-02',
    docTitle: 'Basel IV FRTB Liquidity Buffer §4.1',
    jurisdiction: 'BCBS / Global',
    corpusSource: 'BIS Supervisory Corpus',
    merkleDigest: '0x3b72f01d9e44a8c211f03b8c6d2e190a',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 31,
    confidenceScore: 96.2,
    retrievalPrecision: 95.1,
    hallucinationRisk: 1.5,
    chunkTokens: 480,
    timestampUtc: '08:58:18 UTC',
  },
  {
    id: 'RAG-DOC-03',
    docTitle: 'NIST AI 600-1 GenAI Provenance Profile',
    jurisdiction: 'United States',
    corpusSource: 'NIST OSCAL 1.1.2 Catalog',
    merkleDigest: '0x9d10c84b2a7e55f1c38d0e4a9b12c7e0',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 19,
    confidenceScore: 98.4,
    retrievalPrecision: 97.2,
    hallucinationRisk: 0.8,
    chunkTokens: 384,
    timestampUtc: '08:58:24 UTC',
  },
  {
    id: 'RAG-DOC-04',
    docTitle: 'DORA Art. 19 ICT Incident Reporting RTS',
    jurisdiction: 'European Union',
    corpusSource: 'ESAs Joint Technical Annex',
    merkleDigest: '0x5a40e22f8c91b7d3e02a4f8b9c1d3e5f',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 42,
    confidenceScore: 93.9,
    retrievalPrecision: 92.8,
    hallucinationRisk: 2.3,
    chunkTokens: 640,
    timestampUtc: '08:58:31 UTC',
  },
  {
    id: 'RAG-DOC-05',
    docTitle: 'Fed SR 26-2 Autonomous Clearing Controls',
    jurisdiction: 'US Federal Reserve',
    corpusSource: 'Federal Reserve Supervision Wire',
    merkleDigest: '0x7c88d13a6e2b49c0f15a2d3c4e5f6a7b',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 36,
    confidenceScore: 94.7,
    retrievalPrecision: 93.5,
    hallucinationRisk: 1.9,
    chunkTokens: 512,
    timestampUtc: '08:58:39 UTC',
  },
  {
    id: 'RAG-DOC-06',
    docTitle: 'MAS/HKMA FEAT Algorithmic Fairness Addendum',
    jurisdiction: 'Singapore / HK',
    corpusSource: 'MAS Supervisory Registry',
    merkleDigest: '0x2e64b91c0d3f7a8e41b2c3d4e5f60718',
    provenanceStatus: 'STALE',
    auditStatus: 'REVIEW',
    retrievalLatencyMs: 78,
    confidenceScore: 86.4,
    retrievalPrecision: 85.0,
    hallucinationRisk: 6.4,
    chunkTokens: 720,
    timestampUtc: '08:58:44 UTC',
  },
  {
    id: 'RAG-DOC-07',
    docTitle: 'SEC Rule 17a-4(f) WORM Retention Mandate',
    jurisdiction: 'United States SEC',
    corpusSource: 'SEC CFR Title 17 Snapshot',
    merkleDigest: '0x4f92a31c8e7d6b5a40392817f6e5d4c3',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 28,
    confidenceScore: 97.1,
    retrievalPrecision: 96.0,
    hallucinationRisk: 1.2,
    chunkTokens: 416,
    timestampUtc: '08:58:50 UTC',
  },
  {
    id: 'RAG-DOC-08',
    docTitle: 'CFE-1.0 Constitutional Invariant CI-012 Spec',
    jurisdiction: 'GIEN Assembly',
    corpusSource: 'TLA+ Apalache Verified Archive',
    merkleDigest: '0x11aa22bb33cc44dd55ee66ff77889900',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 21,
    confidenceScore: 99.1,
    retrievalPrecision: 98.5,
    hallucinationRisk: 0.5,
    chunkTokens: 320,
    timestampUtc: '08:58:55 UTC',
  },
  {
    id: 'RAG-DOC-09',
    docTitle: 'Lunar Relay L-04 Cross-Jurisdiction Addendum',
    jurisdiction: 'Planetary Assembly',
    corpusSource: 'Unindexed Relay Buffer #L04',
    merkleDigest: '0x66de44fa12bc890173ef4a2b9c0d1e2f',
    provenanceStatus: 'UNVERIFIED',
    auditStatus: 'FLAGGED',
    retrievalLatencyMs: 124,
    confidenceScore: 76.8,
    retrievalPrecision: 74.2,
    hallucinationRisk: 14.2,
    chunkTokens: 896,
    timestampUtc: '08:59:02 UTC',
  },
  {
    id: 'RAG-DOC-10',
    docTitle: 'ISO/IEC 42001 Clause 8.4 Risk Treatment',
    jurisdiction: 'Global',
    corpusSource: 'ISO/IEC Certified Vault',
    merkleDigest: '0xaa90bb81cc72dd63ee54ff4500361127',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 33,
    confidenceScore: 95.3,
    retrievalPrecision: 94.1,
    hallucinationRisk: 1.8,
    chunkTokens: 540,
    timestampUtc: '08:59:09 UTC',
  },
  {
    id: 'RAG-DOC-11',
    docTitle: 'GDPR Art. 22 Automated Decision Contestability',
    jurisdiction: 'European Union',
    corpusSource: 'EU Official Journal v2026.4',
    merkleDigest: '0xc012d34e56f789a0b1c2d3e4f5a6b7c8',
    provenanceStatus: 'VERIFIED',
    auditStatus: 'PASS',
    retrievalLatencyMs: 29,
    confidenceScore: 96.6,
    retrievalPrecision: 95.4,
    hallucinationRisk: 1.4,
    chunkTokens: 460,
    timestampUtc: '08:59:15 UTC',
  },
  {
    id: 'RAG-DOC-12',
    docTitle: 'Legacy Synthetic Swap Margin Exemption Note',
    jurisdiction: 'Cross-Border OTC',
    corpusSource: 'External Mirror Cache (Pre-Rot)',
    merkleDigest: '0xdeadbeef1234567890abcdef01234567',
    provenanceStatus: 'STALE',
    auditStatus: 'REVIEW',
    retrievalLatencyMs: 92,
    confidenceScore: 82.5,
    retrievalPrecision: 80.1,
    hallucinationRisk: 9.8,
    chunkTokens: 680,
    timestampUtc: '08:59:21 UTC',
  },
];

function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val));
}

export function deriveAuditStatus(
  provenanceStatus: RagDocumentSample['provenanceStatus'],
  confidenceScore: number,
  hallucinationRisk: number
): RagDocumentSample['auditStatus'] {
  if (provenanceStatus === 'UNVERIFIED' || hallucinationRisk >= 11 || confidenceScore < 80) {
    return 'FLAGGED';
  }
  if (provenanceStatus === 'STALE' || hallucinationRisk >= 5 || confidenceScore < 90) {
    return 'REVIEW';
  }
  return 'PASS';
}

/**
 * Deterministically steps RAG telemetry samples to simulate live retrieval pipeline observations.
 */
export function stepRagRetrievalSamples(
  samples: RagDocumentSample[],
  tickIndex: number,
  timestampLabel?: string
): RagDocumentSample[] {
  const ts = timestampLabel || new Date().toISOString().slice(11, 19) + ' UTC';
  return samples.map((sample, idx) => {
    const wave = Math.sin((tickIndex + 1) * 1.37 + idx * 0.91);
    const latencyDelta = Math.round(wave * (sample.provenanceStatus === 'VERIFIED' ? 4 : 9));
    const confDelta = Number((wave * -0.9).toFixed(1));
    const precDelta = Number((wave * -0.7).toFixed(1));
    const hallDelta = Number((wave * 0.45).toFixed(1));

    const nextLatency = Math.round(clamp(sample.retrievalLatencyMs + latencyDelta, 14, 155));
    const nextConfidence = Number(clamp(sample.confidenceScore + confDelta, 70, 99.7).toFixed(1));
    const nextPrecision = Number(clamp(sample.retrievalPrecision + precDelta, 68, 99.5).toFixed(1));
    const nextHallucination = Number(clamp(sample.hallucinationRisk + hallDelta, 0.3, 22.0).toFixed(1));

    return {
      ...sample,
      retrievalLatencyMs: nextLatency,
      confidenceScore: nextConfidence,
      retrievalPrecision: nextPrecision,
      hallucinationRisk: nextHallucination,
      auditStatus: deriveAuditStatus(sample.provenanceStatus, nextConfidence, nextHallucination),
      timestampUtc: ts,
    };
  });
}

export function computeRagHealthMetrics(samples: RagDocumentSample[]): RagHealthSummary {
  if (samples.length === 0) {
    return {
      provenanceRatePct: 0,
      meanPrecisionPct: 0,
      hallucinationRiskPct: 0,
      meanConfidencePct: 0,
      meanLatencyMs: 0,
      verifiedCount: 0,
      flaggedCount: 0,
      totalSamples: 0,
      auditState: 'ELEVATED_RISK',
    };
  }

  const totalSamples = samples.length;
  const verifiedCount = samples.filter(s => s.provenanceStatus === 'VERIFIED').length;
  const flaggedCount = samples.filter(s => s.auditStatus === 'FLAGGED').length;

  const provenanceRatePct = Number(((verifiedCount / totalSamples) * 100).toFixed(1));
  const meanPrecisionPct = Number(
    (samples.reduce((acc, s) => acc + s.retrievalPrecision, 0) / totalSamples).toFixed(1)
  );
  const hallucinationRiskPct = Number(
    (samples.reduce((acc, s) => acc + s.hallucinationRisk, 0) / totalSamples).toFixed(2)
  );
  const meanConfidencePct = Number(
    (samples.reduce((acc, s) => acc + s.confidenceScore, 0) / totalSamples).toFixed(1)
  );
  const meanLatencyMs = Math.round(
    samples.reduce((acc, s) => acc + s.retrievalLatencyMs, 0) / totalSamples
  );

  let auditState: RagHealthSummary['auditState'] = 'OPTIMAL';
  if (hallucinationRiskPct >= 6 || provenanceRatePct < 70 || flaggedCount >= 3) {
    auditState = 'ELEVATED_RISK';
  } else if (hallucinationRiskPct >= 3 || provenanceRatePct < 85 || flaggedCount >= 1) {
    auditState = 'MONITOR';
  }

  return {
    provenanceRatePct,
    meanPrecisionPct,
    hallucinationRiskPct,
    meanConfidencePct,
    meanLatencyMs,
    verifiedCount,
    flaggedCount,
    totalSamples,
    auditState,
  };
}

export interface RagHighLoadSimulationResult {
  targetRps: number;
  loadMultiplier: number;
  projectedMeanLatencyMs: number;
  projectedPrecisionPct: number;
  projectedHallucinationRiskPct: number;
  projectedSSysDelta: number;
  projectedASriDelta: number;
  projectedDeltaDrift: number;
  projectedSSysTotal: number;
  containmentAction: string;
  riskLevel: 'NOMINAL' | 'ELEVATED' | 'CRITICAL';
  stressedSamples: RagDocumentSample[];
}

export function simulateHighLoadRagStress(
  samples: RagDocumentSample[],
  targetRps: number,
  baseSSys = 0.242,
  baseASri = 0.342
): RagHighLoadSimulationResult {
  const clampedRps = Math.max(50, Math.min(3000, Math.round(targetRps)));
  const loadMultiplier = Number((clampedRps / 250).toFixed(2));
  const stressFactor = Math.max(0, (clampedRps - 250) / 2250); // 0 at baseline 250 RPS, 1 at 2500 RPS

  const stressedSamples: RagDocumentSample[] = samples.map((s, idx) => {
    const jitter = 1 + ((idx % 4) * 0.06);
    const addedLatency = Math.round(stressFactor * 95 * jitter);
    const precisionDrop = Number((stressFactor * 11.5 * jitter).toFixed(1));
    const confidenceDrop = Number((stressFactor * 10.2 * jitter).toFixed(1));
    const hallSpike = Number((stressFactor * 7.8 * jitter).toFixed(1));

    const retrievalLatencyMs = Math.round(clamp(s.retrievalLatencyMs + addedLatency, 14, 280));
    const retrievalPrecision = Number(clamp(s.retrievalPrecision - precisionDrop, 52, 99.5).toFixed(1));
    const confidenceScore = Number(clamp(s.confidenceScore - confidenceDrop, 55, 99.7).toFixed(1));
    const hallucinationRisk = Number(clamp(s.hallucinationRisk + hallSpike, 0.3, 35.0).toFixed(1));

    return {
      ...s,
      retrievalLatencyMs,
      retrievalPrecision,
      confidenceScore,
      hallucinationRisk,
      auditStatus: deriveAuditStatus(s.provenanceStatus, confidenceScore, hallucinationRisk),
    };
  });

  const summary = computeRagHealthMetrics(stressedSamples);
  const projectedSSysDelta = Number((stressFactor * 0.148).toFixed(3));
  const projectedASriDelta = Number((stressFactor * 0.112).toFixed(3));
  const projectedDeltaDrift = Number((0.041 + stressFactor * 0.022).toFixed(3));
  const projectedSSysTotal = Number((baseSSys + projectedSSysDelta).toFixed(3));

  let riskLevel: RagHighLoadSimulationResult['riskLevel'] = 'NOMINAL';
  let containmentAction = `RAG retrieval pool handling ${clampedRps} RPS within statutory latency envelope (base A-SRI ${baseASri.toFixed(3)}).`;

  if (projectedSSysTotal >= 0.35 || summary.hallucinationRiskPct >= 8.5 || summary.meanLatencyMs >= 110) {
    riskLevel = 'CRITICAL';
    containmentAction = 'Circuit breaker armed: auto-shedding unverified shards, enforcing Merkle-only cache fallback & OPA latency gate.';
  } else if (projectedSSysTotal >= 0.29 || summary.hallucinationRiskPct >= 5.0 || summary.meanLatencyMs >= 75) {
    riskLevel = 'ELEVATED';
    containmentAction = 'Adaptive NLI verification throttling engaged; prioritizing EU Official Journal & NIST OSCAL pinned vector shards.';
  }

  return {
    targetRps: clampedRps,
    loadMultiplier,
    projectedMeanLatencyMs: summary.meanLatencyMs,
    projectedPrecisionPct: summary.meanPrecisionPct,
    projectedHallucinationRiskPct: summary.hallucinationRiskPct,
    projectedSSysDelta,
    projectedASriDelta,
    projectedDeltaDrift,
    projectedSSysTotal,
    containmentAction,
    riskLevel,
    stressedSamples,
  };
}

export interface RagProvenanceAuditRecord {
  auditId: string;
  documentId: string;
  docTitle: string;
  corpusSource: string;
  jurisdiction: string;
  merkleDigest: string;
  retrievedAtUtc: string;
  verifiedAtUtc: string;
  verificationStatus: 'VERIFIED' | 'STALE' | 'UNVERIFIED';
  verifierNode: string;
  confidenceScore: number;
  retrievalLatencyMs: number;
  citationValid: boolean;
}

const VERIFIER_NODES = [
  'RTEE-EU-01 (Intel TDX)',
  'RTEE-US-01 (AMD SEV-SNP)',
  'TPM-GIEN-01 (OPTIGA)',
  'RTEE-AP-01 (H100 Conf)',
];

export function fetchRagProvenanceRecords(
  samples: RagDocumentSample[],
  statusFilter: 'ALL' | 'VERIFIED' | 'STALE' | 'UNVERIFIED' = 'ALL'
): RagProvenanceAuditRecord[] {
  const records: RagProvenanceAuditRecord[] = samples.map((s, idx) => ({
    auditId: `RAG-AUD-${String(1042 - idx).padStart(4, '0')}`,
    documentId: s.id,
    docTitle: s.docTitle,
    corpusSource: s.corpusSource,
    jurisdiction: s.jurisdiction,
    merkleDigest: s.merkleDigest,
    retrievedAtUtc: s.timestampUtc,
    verifiedAtUtc: s.timestampUtc,
    verificationStatus: s.provenanceStatus,
    verifierNode: VERIFIER_NODES[idx % VERIFIER_NODES.length],
    confidenceScore: s.confidenceScore,
    retrievalLatencyMs: s.retrievalLatencyMs,
    citationValid: s.provenanceStatus === 'VERIFIED',
  }));

  if (statusFilter === 'ALL') return records;
  return records.filter(r => r.verificationStatus === statusFilter);
}

