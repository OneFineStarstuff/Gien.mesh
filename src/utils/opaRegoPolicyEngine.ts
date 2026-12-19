import { AutonomousAgent, ControlDomain, RiskIndexItem } from '../types/index.ts';

export interface RegoTelemetryInput {
  metrics: Record<string, number>;
  agents: {
    activeCount: number;
    maxDrift: number;
    quarantinedCount: number;
  };
  compliance: {
    avgScore: number;
    minScore: number;
    totalDomains: number;
    domains: Array<{
      code: string;
      name: string;
      score: number;
      description: string;
    }>;
  };
  controls: {
    safeguardMode: boolean;
    pqcLedgerLocked: boolean;
    killSwitchArmed: boolean;
  };
}

export interface RegoFinding {
  id: string;
  severity: 'DENY' | 'WARN';
  message: string;
  expression: string;
}

export interface RegoSimulationResult {
  valid: boolean;
  errorMessage?: string;
  policyPackage: string;
  defaultAllow: boolean;
  ruleCount: number;
  allow: boolean;
  verdict: 'PASS' | 'WARN' | 'DENY' | 'ERROR';
  findings: RegoFinding[];
}

export interface OpaRegoPreset {
  id: string;
  label: string;
  description: string;
  policyCode: string;
}

export const OPA_REGO_PRESETS: OpaRegoPreset[] = [
  {
    id: 'sentinel-ceiling-gate',
    label: 'Sentinel v2.4 Systemic Ceiling Gate',
    description: 'Blocks deployment when S_sys, G-SRI, p(doom), or agent drift breach thresholds.',
    policyCode: `package gien.sentinel.containment

default allow = true

deny[msg] {
  input.metrics.s_sys > 0.350
  msg := "S_sys exceeded statutory ceiling (0.350) — engage Safeguard Mode."
}

deny[msg] {
  input.metrics.p_doom > 0.00050
  msg := "p(doom) hazard exceeded emergency containment gate (0.00050)."
}

warn[msg] {
  input.agents.maxDrift > 0.030
  msg := "Autonomous agent drift above early-warning floor (0.030)."
}

warn[msg] {
  input.metrics.g_sri > 0.250
  msg := "G-SRI elevated above advisory watch threshold (0.250)."
}`,
  },
  {
    id: 'eu-ai-act-dora',
    label: 'EU AI Act Art. 14 & DORA Resilience',
    description: 'Validates compliance domain minimums and kill-switch arming posture.',
    policyCode: `package gien.regulatory.eu_dora

default allow = true

deny[msg] {
  input.compliance.minScore < 75
  msg := "One or more compliance domains fell below 75% mandatory floor."
}

warn[msg] {
  input.compliance.avgScore < 92
  msg := "Portfolio compliance average below 92% target supervisory grade."
}

deny[msg] {
  input.controls.killSwitchArmed == false
  msg := "Hardware kill-switch must remain armed under EU AI Act Art. 14."
}`,
  },
  {
    id: 'zero-trust-lockdown',
    label: 'Zero-Trust Lockdown Audit',
    description: 'Verifies Safeguard containment and immutable PQC ledger lockdown flags.',
    policyCode: `package gien.zerotrust.lockdown

default allow = true

warn[msg] {
  input.controls.safeguardMode == false
  msg := "Safeguard containment is currently DISARMED (supervised baseline)."
}

warn[msg] {
  input.controls.pqcLedgerLocked == false
  msg := "PQC WORM ledger is writable; lock down during active incidents."
}`,
  },
];

export function buildRegoTelemetryInput(
  liveRiskIndices: RiskIndexItem[],
  liveAgents: AutonomousAgent[],
  domains: ControlDomain[],
  controls: {
    safeguardMode: boolean;
    pqcLedgerLocked: boolean;
    killSwitchArmed: boolean;
  }
): RegoTelemetryInput {
  const metrics: Record<string, number> = {};
  for (const idx of liveRiskIndices) {
    metrics[idx.id] = Number(idx.value.toFixed(6));
  }

  const maxDrift = liveAgents.reduce((max, a) => Math.max(max, a.driftDelta ?? 0), 0);
  const quarantinedCount = liveAgents.filter(
    a => a.containmentStatus === 'QUARANTINED' || a.containmentStatus === 'CONTAINED'
  ).length;

  const domainScores = domains.map(d => d.score);
  const avgScore =
    domainScores.length > 0
      ? Number((domainScores.reduce((s, n) => s + n, 0) / domainScores.length).toFixed(2))
      : 0;
  const minScore = domainScores.length > 0 ? Math.min(...domainScores) : 0;

  return {
    metrics,
    agents: {
      activeCount: liveAgents.length,
      maxDrift: Number(maxDrift.toFixed(4)),
      quarantinedCount,
    },
    compliance: {
      avgScore,
      minScore,
      totalDomains: domains.length,
      domains: domains.map(d => ({
        code: d.code,
        name: d.name,
        score: d.score,
        description: d.description,
      })),
    },
    controls,
  };
}

function resolveInputPath(input: unknown, path: string): unknown {
  const clean = path.trim().replace(/^input\./, '');
  const segments = clean.split('.').filter(Boolean);
  let current: unknown = input;
  for (const seg of segments) {
    if (current && typeof current === 'object' && seg in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[seg];
    } else {
      return undefined;
    }
  }
  return current;
}

function parseLiteral(raw: string): string | number | boolean {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  const num = Number(trimmed);
  if (!Number.isNaN(num)) return num;
  return trimmed;
}

function evaluateCondition(expr: string, input: RegoTelemetryInput): boolean {
  const match = expr.match(/^(input\.[a-zA-Z0-9_.-]+)\s*(>=|<=|==|!=|>|<)\s*(.+)$/);
  if (!match) return false;
  const [, leftPath, op, rightRaw] = match;
  const leftVal = resolveInputPath(input, leftPath);
  const rightVal = parseLiteral(rightRaw);

  if (typeof leftVal === 'number' && typeof rightVal === 'number') {
    switch (op) {
      case '>':
        return leftVal > rightVal;
      case '>=':
        return leftVal >= rightVal;
      case '<':
        return leftVal < rightVal;
      case '<=':
        return leftVal <= rightVal;
      case '==':
        return leftVal === rightVal;
      case '!=':
        return leftVal !== rightVal;
    }
  }

  switch (op) {
    case '==':
      return leftVal === rightVal;
    case '!=':
      return leftVal !== rightVal;
    default:
      return false;
  }
}

export function evaluateOpaRegoPolicy(
  source: string,
  input: RegoTelemetryInput
): RegoSimulationResult {
  const trimmed = source.trim();
  if (!trimmed) {
    return {
      valid: false,
      errorMessage: 'Policy source is empty. Declare a package and at least one deny/warn rule.',
      policyPackage: 'unknown',
      defaultAllow: true,
      ruleCount: 0,
      allow: false,
      verdict: 'ERROR',
      findings: [],
    };
  }

  const pkgMatch = trimmed.match(/^\s*package\s+([a-zA-Z0-9_.]+)/m);
  if (!pkgMatch) {
    return {
      valid: false,
      errorMessage: 'Missing required `package <name>` declaration.',
      policyPackage: 'unknown',
      defaultAllow: true,
      ruleCount: 0,
      allow: false,
      verdict: 'ERROR',
      findings: [],
    };
  }

  // Balanced brace validation
  let depth = 0;
  for (const ch of trimmed) {
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    if (depth < 0) break;
  }
  if (depth !== 0) {
    return {
      valid: false,
      errorMessage: 'Unbalanced braces `{}` in Rego policy body.',
      policyPackage: pkgMatch[1],
      defaultAllow: true,
      ruleCount: 0,
      allow: false,
      verdict: 'ERROR',
      findings: [],
    };
  }

  const defaultAllowMatch = trimmed.match(/default\s+allow\s*=\s*(true|false)/);
  const defaultAllow = defaultAllowMatch ? defaultAllowMatch[1] === 'true' : true;

  const ruleRegex = /(deny|warn)\s*\[\s*msg\s*\]\s*\{([^}]*)\}/g;
  const findings: RegoFinding[] = [];
  let ruleCount = 0;
  let match: RegExpExecArray | null;

  while ((match = ruleRegex.exec(trimmed)) !== null) {
    ruleCount += 1;
    const severity = match[1].toUpperCase() as 'DENY' | 'WARN';
    const bodyLines = match[2]
      .split('\n')
      .map(l => l.replace(/#.*$/, '').trim())
      .filter(Boolean);

    const conditions: string[] = [];
    let message = `${severity} condition triggered by live telemetry.`;

    for (const line of bodyLines) {
      const msgMatch = line.match(/^msg\s*:=\s*["'](.+)["']$/);
      if (msgMatch) {
        message = msgMatch[1];
      } else {
        conditions.push(line);
      }
    }

    if (conditions.length > 0 && conditions.every(c => evaluateCondition(c, input))) {
      findings.push({
        id: `${severity}-${ruleCount}`,
        severity,
        message,
        expression: conditions.join(' && '),
      });
    }
  }

  const hasDeny = findings.some(f => f.severity === 'DENY');
  const hasWarn = findings.some(f => f.severity === 'WARN');
  const allow = hasDeny ? false : defaultAllow;
  const verdict: RegoSimulationResult['verdict'] = hasDeny ? 'DENY' : hasWarn ? 'WARN' : 'PASS';

  return {
    valid: true,
    policyPackage: pkgMatch[1],
    defaultAllow,
    ruleCount,
    allow,
    verdict,
    findings,
  };
}
