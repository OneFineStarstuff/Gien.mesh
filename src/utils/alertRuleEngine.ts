import { RiskIndexItem } from '../types/index.ts';

export type AlertOperator = 'GT' | 'GTE' | 'LT';
export type AlertRuleSeverity = 'ELEVATED' | 'CRITICAL';

export interface CustomAlertRule {
  id: string;
  name: string;
  indexId: string;
  operator: AlertOperator;
  threshold: number;
  severity: AlertRuleSeverity;
  webhookEndpointId: string;
  enabled: boolean;
  createdAtIso: string;
}

export interface AlertRuleEvaluationHit {
  rule: CustomAlertRule;
  currentValue: number;
  indexName: string;
}

export const ALERT_RULES_STORAGE_KEY = 'gien_custom_alert_rules_v1';

export const DEFAULT_CUSTOM_ALERT_RULES: CustomAlertRule[] = [
  {
    id: 'RULE-SSYS-CRIT',
    name: 'S_sys Statutory Breach Webhook',
    indexId: 's_sys',
    operator: 'GTE',
    threshold: 0.35,
    severity: 'CRITICAL',
    webhookEndpointId: 'WH-ECB-01',
    enabled: true,
    createdAtIso: '2026-10-20T08:00:00.000Z',
  },
  {
    id: 'RULE-PDOOM-WATCH',
    name: 'p(doom) Tail Hazard Escalation',
    indexId: 'p_doom',
    operator: 'GT',
    threshold: 0.0005,
    severity: 'CRITICAL',
    webhookEndpointId: 'WH-CISA-02',
    enabled: true,
    createdAtIso: '2026-10-20T08:15:00.000Z',
  },
  {
    id: 'RULE-GSRI-ELEV',
    name: 'G-SRI Contagion Watch',
    indexId: 'g_sri',
    operator: 'GT',
    threshold: 0.28,
    severity: 'ELEVATED',
    webhookEndpointId: 'WH-FINRA-03',
    enabled: true,
    createdAtIso: '2026-10-20T08:30:00.000Z',
  },
];

export function validateNewAlertRuleInput(input: {
  name: string;
  indexId: string;
  thresholdRaw: string;
}): { valid: boolean; error?: string; threshold?: number } {
  const name = input.name.trim();
  if (name.length < 3) {
    return { valid: false, error: 'Rule name must be at least 3 characters.' };
  }
  if (!input.indexId.trim()) {
    return { valid: false, error: 'Select a target risk index.' };
  }
  const threshold = Number(input.thresholdRaw);
  if (!Number.isFinite(threshold) || threshold <= 0) {
    return { valid: false, error: 'Threshold must be a positive number.' };
  }
  return { valid: true, threshold };
}

export function evaluateCustomAlertRules(
  rules: CustomAlertRule[],
  liveRiskIndices: RiskIndexItem[]
): AlertRuleEvaluationHit[] {
  const byId = new Map(liveRiskIndices.map(item => [item.id, item]));
  const hits: AlertRuleEvaluationHit[] = [];

  for (const rule of rules) {
    if (!rule.enabled) continue;
    const index = byId.get(rule.indexId);
    if (!index) continue;

    const triggered =
      rule.operator === 'GT'
        ? index.value > rule.threshold
        : rule.operator === 'GTE'
        ? index.value >= rule.threshold
        : index.value < rule.threshold;

    if (triggered) {
      hits.push({
        rule,
        currentValue: index.value,
        indexName: index.name,
      });
    }
  }

  return hits;
}

export function loadAlertRulesFromStorage(): CustomAlertRule[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return DEFAULT_CUSTOM_ALERT_RULES;
  }
  try {
    const raw = window.localStorage.getItem(ALERT_RULES_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOM_ALERT_RULES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return DEFAULT_CUSTOM_ALERT_RULES;
    return parsed as CustomAlertRule[];
  } catch {
    return DEFAULT_CUSTOM_ALERT_RULES;
  }
}

export function saveAlertRulesToStorage(rules: CustomAlertRule[]): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ALERT_RULES_STORAGE_KEY, JSON.stringify(rules));
  } catch {
    // Ignore storage quota errors
  }
}
