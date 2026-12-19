import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Plus,
  Trash2,
  Power,
  Send,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import {
  AlertOperator,
  AlertRuleSeverity,
  CustomAlertRule,
  evaluateCustomAlertRules,
  loadAlertRulesFromStorage,
  saveAlertRulesToStorage,
  validateNewAlertRuleInput,
} from '../../utils/alertRuleEngine.ts';
import { RiskThresholdBreach } from '../../utils/riskThresholdMonitor.ts';

export const AlertRuleBuilder: React.FC = () => {
  const {
    liveRiskIndices,
    webhookEndpoints,
    fireTestWebhook,
    triggerExportToast,
  } = useGovernance();

  const [rules, setRules] = useState<CustomAlertRule[]>(() => loadAlertRulesFromStorage());
  const [name, setName] = useState('');
  const [indexId, setIndexId] = useState('s_sys');
  const [operator, setOperator] = useState<AlertOperator>('GTE');
  const [thresholdRaw, setThresholdRaw] = useState('0.32');
  const [severity, setSeverity] = useState<AlertRuleSeverity>('CRITICAL');
  const [webhookEndpointId, setWebhookEndpointId] = useState(
    () => webhookEndpoints[0]?.id ?? 'WH-ECB-01'
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [firingRuleId, setFiringRuleId] = useState<string | null>(null);

  const persist = (next: CustomAlertRule[]) => {
    setRules(next);
    saveAlertRulesToStorage(next);
  };

  const activeHits = useMemo(
    () => evaluateCustomAlertRules(rules, liveRiskIndices),
    [rules, liveRiskIndices]
  );

  const hitByRuleId = useMemo(
    () => new Map(activeHits.map(h => [h.rule.id, h])),
    [activeHits]
  );

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNewAlertRuleInput({ name, indexId, thresholdRaw });
    if (!validation.valid || validation.threshold === undefined) {
      setFormError(validation.error ?? 'Invalid rule parameters.');
      return;
    }
    setFormError(null);
    const nextRule: CustomAlertRule = {
      id: `RULE-${Date.now().toString(36).toUpperCase()}`,
      name: name.trim(),
      indexId,
      operator,
      threshold: validation.threshold,
      severity,
      webhookEndpointId,
      enabled: true,
      createdAtIso: new Date().toISOString(),
    };
    persist([nextRule, ...rules]);
    setName('');
    triggerExportToast(`Alert rule "${nextRule.name}" created`, 'JSON', 'alert-rules.json');
  };

  const handleToggleRule = (id: string) => {
    persist(rules.map(r => (r.id === id ? { ...r, enabled: !r.enabled } : r)));
  };

  const handleDeleteRule = (id: string) => {
    persist(rules.filter(r => r.id !== id));
  };

  const handleTestFire = async (rule: CustomAlertRule) => {
    const idx = liveRiskIndices.find(i => i.id === rule.indexId);
    const value = idx?.value ?? rule.threshold * 1.05;
    const breach: RiskThresholdBreach = {
      indexId: rule.indexId,
      riskId: idx?.symbol ?? rule.indexId.toUpperCase(),
      name: `${rule.name} (${idx?.name ?? rule.indexId})`,
      value,
      threshold: rule.threshold,
      exceedanceRatio: rule.threshold > 0 ? Number((value / rule.threshold).toFixed(2)) : 1,
      severity: rule.severity === 'CRITICAL' ? 'CRITICAL' : 'WARNING',
      decimals: rule.indexId === 'p_doom' ? 6 : 3,
      citation: 'Custom Dashboard Webhook Alert Rule',
      mitigationAction: `Review webhook dispatch target ${rule.webhookEndpointId} and inspect telemetry.`,
    };
    setFiringRuleId(rule.id);
    try {
      await fireTestWebhook(breach);
      triggerExportToast(
        `Webhook test dispatched for ${rule.name}`,
        'JSON',
        `${rule.id.toLowerCase()}-webhook.json`
      );
    } finally {
      setFiringRuleId(null);
    }
  };

  return (
    <section
      data-testid="alert-rule-builder"
      aria-label="Real-Time Alerting Rule Builder"
      className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4 font-sans"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-800 pb-3">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 shrink-0">
            <BellRing size={18} />
          </div>
          <div>
            <h3 className="text-sm lg:text-base font-bold text-white tracking-tight flex flex-wrap items-center gap-2">
              <span>Real-Time Alerting Rule Builder</span>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                {activeHits.length} TRIGGERED
              </span>
            </h3>
            <p className="text-xs text-gray-400 font-mono mt-0.5">
              Define threshold triggers that dispatch signed webhook notifications on live risk index breaches.
            </p>
          </div>
        </div>
      </div>

      {/* Add Rule Form */}
      <form
        onSubmit={handleAddRule}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 font-mono text-xs bg-gray-950 border border-gray-800 rounded-xl p-3.5"
      >
        <input
          type="text"
          data-testid="alert-rule-name-input"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Rule name (e.g. p(doom) spike)"
          className="lg:col-span-2 bg-gray-900 border border-gray-700 focus:border-rose-400 rounded-lg px-2.5 py-2 text-white focus:outline-none"
        />

        <select
          data-testid="alert-rule-index-select"
          value={indexId}
          onChange={e => setIndexId(e.target.value)}
          aria-label="Target Risk Index"
          className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-2 text-white focus:outline-none"
        >
          {liveRiskIndices.map(idx => (
            <option key={idx.id} value={idx.id}>
              {idx.symbol || idx.id} ({idx.value.toFixed(idx.id === 'p_doom' ? 5 : 3)})
            </option>
          ))}
        </select>

        <div className="flex gap-1.5">
          <select
            value={operator}
            onChange={e => setOperator(e.target.value as AlertOperator)}
            aria-label="Comparison operator"
            className="bg-gray-900 border border-gray-700 rounded-lg px-1.5 py-2 text-white focus:outline-none"
          >
            <option value="GTE">&ge;</option>
            <option value="GT">&gt;</option>
            <option value="LT">&lt;</option>
          </select>
          <input
            type="number"
            step="any"
            data-testid="alert-rule-threshold-input"
            value={thresholdRaw}
            onChange={e => setThresholdRaw(e.target.value)}
            aria-label="Threshold value"
            className="w-full min-w-0 bg-gray-900 border border-gray-700 rounded-lg px-2 py-2 text-cyan-300 focus:outline-none"
          />
        </div>

        <select
          value={webhookEndpointId}
          onChange={e => setWebhookEndpointId(e.target.value)}
          aria-label="Webhook endpoint"
          className="bg-gray-900 border border-gray-700 rounded-lg px-2 py-2 text-gray-200 focus:outline-none"
        >
          {webhookEndpoints.map(ep => (
            <option key={ep.id} value={ep.id}>
              {ep.name}
            </option>
          ))}
          {webhookEndpoints.length === 0 && <option value="WH-ECB-01">WH-ECB-01 (default)</option>}
        </select>

        <div className="flex gap-1.5">
          <select
            value={severity}
            onChange={e => setSeverity(e.target.value as AlertRuleSeverity)}
            aria-label="Severity"
            className="bg-gray-900 border border-gray-700 rounded-lg px-1.5 py-2 text-amber-300 focus:outline-none"
          >
            <option value="CRITICAL">CRIT</option>
            <option value="ELEVATED">ELEV</option>
          </select>
          <button
            type="submit"
            data-testid="alert-rule-add-btn"
            className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus size={13} />
            <span>Add</span>
          </button>
        </div>
      </form>

      {formError && (
        <div className="text-xs font-mono text-rose-400 flex items-center gap-1.5">
          <AlertTriangle size={13} />
          <span>{formError}</span>
        </div>
      )}

      {/* Rules List */}
      <div className="space-y-2 font-mono text-xs">
        {rules.map(rule => {
          const hit = hitByRuleId.get(rule.id);
          const idx = liveRiskIndices.find(i => i.id === rule.indexId);
          return (
            <div
              key={rule.id}
              data-testid={`alert-rule-row-${rule.id}`}
              className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                hit
                  ? 'bg-rose-950/35 border-rose-500/60'
                  : rule.enabled
                  ? 'bg-gray-950 border-gray-800'
                  : 'bg-gray-950/50 border-gray-800/60 opacity-65'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-white truncate">{rule.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${
                      rule.severity === 'CRITICAL'
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    {rule.severity}
                  </span>
                  {hit ? (
                    <span className="inline-flex items-center gap-1 text-[10px] text-rose-300 font-bold">
                      <AlertTriangle size={11} /> BREACHED ({hit.currentValue.toFixed(rule.indexId === 'p_doom' ? 5 : 3)})
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                      <CheckCircle2 size={11} /> NOMINAL
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-gray-400">
                  Condition: <strong className="text-cyan-300">{idx?.symbol ?? rule.indexId}</strong>{' '}
                  {rule.operator === 'GTE' ? '≥' : rule.operator === 'GT' ? '>' : '<'}{' '}
                  <strong className="text-white">{rule.threshold}</strong> • Webhook:{' '}
                  <span className="text-indigo-300">{rule.webhookEndpointId}</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleTestFire(rule)}
                  disabled={firingRuleId === rule.id}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/40 text-[11px] whitespace-nowrap"
                >
                  <Send size={11} />
                  <span>{firingRuleId === rule.id ? 'Sending...' : 'Test Fire'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleRule(rule.id)}
                  aria-label={rule.enabled ? 'Disable rule' : 'Enable rule'}
                  className={`p-1.5 rounded-lg border transition-colors ${
                    rule.enabled
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                      : 'bg-gray-900 text-gray-500 border-gray-700'
                  }`}
                >
                  <Power size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteRule(rule.id)}
                  aria-label="Delete rule"
                  className="p-1.5 rounded-lg bg-gray-900 hover:bg-rose-950 text-gray-400 hover:text-rose-300 border border-gray-800"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
