import React, { useMemo, useState } from 'react';
import { X, Download, FileJson, FileSpreadsheet, CheckCircle2, Archive, Settings, FileCheck2 } from 'lucide-react';
import { useGovernance } from '../../context/GovernanceContext.tsx';
import { CONTROL_DOMAINS, SUPERVISORY_FILING_REF } from '../../data/mockData.ts';
import {
  buildSanitizedAppConfigSnapshot,
  fetchServerRateLimitPolicy,
  triggerAppConfigJsonDownload,
} from '../../utils/appConfigExport.ts';
import { exportRegulatorSignoffPdfDossier } from '../../utils/regulatorSignoffPdfDossier.ts';

type SnapshotSectionKey =
  | 'riskIndices'
  | 'agents'
  | 'crossSectorRisks'
  | 'controlDomains'
  | 'pqcLedger'
  | 'stakeholderAudit';

export const ExportDataModal: React.FC = () => {
  const {
    exportDataModalOpen,
    setExportDataModalOpen,
    state,
    liveRiskIndices,
    liveAgents,
    crossSectorRisks,
    pqcLedgerTelemetry,
    stakeholderActivityLog,
    lastTickTimestamp,
    triggerExportToast,
    theme,
    resolvedTheme,
    simulationMode,
    isPollingEnabled,
    isStreaming,
    streamingSpeed,
    safeguardMode,
    pqcLedgerLocked,
    agentDriftHalted,
    trajectoryThresholds,
    hotkeyConfig,
    personaMetadata,
    webhookEndpoints,
    cloudUserUid,
    cloudSyncStatus,
    regulatoryAuditLog,
  } = useGovernance();

  const [format, setFormat] = useState<'JSON' | 'CSV'>('JSON');
  const [exportingConfig, setExportingConfig] = useState(false);
  const [sections, setSections] = useState<Record<SnapshotSectionKey, boolean>>({
    riskIndices: true,
    agents: true,
    crossSectorRisks: true,
    controlDomains: true,
    pqcLedger: true,
    stakeholderAudit: true,
  });

  const selectedCount = Object.values(sections).filter(Boolean).length;

  const snapshotPayload = useMemo(() => {
    const payload: Record<string, unknown> = {
      schema: 'GIEN-ARCHIVAL-SNAPSHOT-v1.1',
      exportedAtUtc: new Date().toISOString(),
      filingReference: SUPERVISORY_FILING_REF,
      governancePhase: state.phase,
      evaluationWindow: state.evaluationWindow,
      activeRole: state.role,
      lastTickTimestamp,
    };

    if (sections.riskIndices) {
      payload.systemicRiskIndices = liveRiskIndices.map(i => ({
        id: i.id,
        symbol: i.symbol,
        name: i.name,
        value: i.value,
        threshold: i.threshold,
        status: i.status,
      }));
    }
    if (sections.agents) {
      payload.autonomousAgents = liveAgents.map(a => ({
        id: a.id,
        role: a.role,
        cluster: a.cluster,
        driftDelta: a.driftDelta,
        containmentStatus: a.containmentStatus,
        interventions24h: a.interventions24h,
      }));
    }
    if (sections.crossSectorRisks) {
      payload.crossSectorContagion = crossSectorRisks;
    }
    if (sections.controlDomains) {
      payload.controlDomains = CONTROL_DOMAINS.map(cd => ({
        id: cd.id,
        name: cd.name,
        score: cd.score,
        status: cd.status,
        activeControls: cd.activeControls,
        openFindings: cd.openFindings,
      }));
    }
    if (sections.pqcLedger) {
      payload.pqcWormLedger = pqcLedgerTelemetry;
    }
    if (sections.stakeholderAudit) {
      payload.stakeholderActivityLog = stakeholderActivityLog.slice(0, 50);
    }

    return payload;
  }, [
    state.phase,
    state.evaluationWindow,
    state.role,
    lastTickTimestamp,
    sections,
    liveRiskIndices,
    liveAgents,
    crossSectorRisks,
    pqcLedgerTelemetry,
    stakeholderActivityLog,
  ]);

  const csvContent = useMemo(() => {
    const lines: string[] = [
      'Section,Identifier,Label,MetricOrScore,ThresholdOrCapacity,Status,Metadata',
    ];
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;

    if (sections.riskIndices) {
      liveRiskIndices.forEach(i => {
        lines.push(
          [
            'RISK_INDEX',
            esc(i.id),
            esc(`${i.symbol} - ${i.name}`),
            i.value,
            i.threshold,
            esc(i.status),
            esc(i.unit || 'ratio'),
          ].join(',')
        );
      });
    }

    if (sections.agents) {
      liveAgents.forEach(a => {
        lines.push(
          [
            'AUTONOMOUS_AGENT',
            esc(a.id),
            esc(`${a.role} (${a.cluster})`),
            a.driftDelta,
            0.045,
            esc(a.containmentStatus),
            esc(`Interventions: ${a.interventions24h}`),
          ].join(',')
        );
      });
    }

    if (sections.crossSectorRisks) {
      crossSectorRisks.forEach(r => {
        lines.push(
          [
            'CROSS_SECTOR_RISK',
            esc(r.sector),
            esc(r.category),
            r.riskScore,
            r.contagionVelocity,
            esc(r.status),
            esc(`Exposure $${r.exposureBln}B`),
          ].join(',')
        );
      });
    }

    if (sections.controlDomains) {
      CONTROL_DOMAINS.forEach(cd => {
        lines.push(
          [
            'CONTROL_DOMAIN',
            esc(cd.id),
            esc(cd.name),
            cd.score,
            100,
            esc(cd.status),
            esc(`Controls: ${cd.activeControls}, Open Findings: ${cd.openFindings}`),
          ].join(',')
        );
      });
    }

    if (sections.pqcLedger) {
      lines.push(
        [
          'PQC_WORM_LEDGER',
          'WORM-ROOT',
          esc('PQC Integrity & Block Height'),
          pqcLedgerTelemetry.integrityPct,
          100,
          'NOMINAL',
          esc(`Block #${pqcLedgerTelemetry.blockHeight} | ${pqcLedgerTelemetry.txCountLastBlock} tx/block`),
        ].join(',')
      );
    }

    if (sections.stakeholderAudit) {
      stakeholderActivityLog.slice(0, 50).forEach(ev => {
        lines.push(
          [
            'STAKEHOLDER_AUDIT',
            esc(ev.id),
            esc(`${ev.delegateName} (${ev.role})`),
            esc(ev.action),
            esc(ev.institutionCode),
            'ATTESTED',
            esc(ev.details),
          ].join(',')
        );
      });
    }

    return lines.join('\n');
  }, [sections, liveRiskIndices, liveAgents, crossSectorRisks, pqcLedgerTelemetry, stakeholderActivityLog]);

  if (!exportDataModalOpen) return null;

  const toggleSection = (key: SnapshotSectionKey) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleDownloadSnapshot = () => {
    if (selectedCount === 0) return;
    const dateSlug = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    const isJson = format === 'JSON';
    const filename = `GIEN-Dashboard-Archive-${dateSlug}.${isJson ? 'json' : 'csv'}`;
    const content = isJson ? JSON.stringify(snapshotPayload, null, 2) : csvContent;
    const mimeType = isJson ? 'application/json;charset=utf-8;' : 'text/csv;charset=utf-8;';

    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);

    triggerExportToast('Dashboard Archival Snapshot', format, filename);
    setExportDataModalOpen(false);
  };

  const handleExportAppConfig = async () => {
    setExportingConfig(true);
    try {
      const rateLimitPolicy = await fetchServerRateLimitPolicy();
      const snapshot = buildSanitizedAppConfigSnapshot({
        state,
        theme,
        resolvedTheme,
        simulationMode,
        isPollingEnabled,
        isStreaming,
        streamingSpeedMs: streamingSpeed,
        safeguardMode,
        pqcLedgerLocked,
        agentDriftHalted,
        trajectoryThresholds,
        hotkeyConfig,
        personaMetadata,
        webhookEndpoints,
        cloudSync: {
          connected: Boolean(cloudUserUid),
          status: cloudSyncStatus,
        },
        rateLimitPolicy: rateLimitPolicy || undefined,
      });
      const filename = triggerAppConfigJsonDownload(snapshot);
      triggerExportToast('App Configuration & Environment', 'JSON', filename);
    } finally {
      setExportingConfig(false);
    }
  };

  const handleExportSignoffPdf = () => {
    const { filename } = exportRegulatorSignoffPdfDossier({
      filingRef: SUPERVISORY_FILING_REF,
      state,
      riskIndices: liveRiskIndices,
      agents: liveAgents,
      crossSectorRisks,
      regulatoryAuditLog,
      stakeholderActivityLog,
      pqcBlockHeight: pqcLedgerTelemetry.blockHeight,
      pqcLedgerMerkleRoot: pqcLedgerTelemetry.merkleRoot,
      pqcIntegrityPct: pqcLedgerTelemetry.integrityPct,
      simulationMode,
    });
    triggerExportToast('Regulator Sign-Off Dossier', 'PDF', filename);
  };

  const sectionItems: { key: SnapshotSectionKey; label: string; count: string }[] = [
    { key: 'riskIndices', label: 'Systemic Risk Indices (12 Axes)', count: `${liveRiskIndices.length} records` },
    { key: 'agents', label: 'Autonomous Supervisory Agents', count: `${liveAgents.length} agents` },
    { key: 'crossSectorRisks', label: 'Cross-Sector Contagion Matrix', count: `${crossSectorRisks.length} sectors` },
    { key: 'controlDomains', label: 'GIEN Control Domains (CD-01–10)', count: `${CONTROL_DOMAINS.length} domains` },
    { key: 'pqcLedger', label: 'PQC WORM Ledger Telemetry', count: `#${pqcLedgerTelemetry.blockHeight.toLocaleString()}` },
    { key: 'stakeholderAudit', label: 'Stakeholder Profile Audit Trail', count: `${Math.min(50, stakeholderActivityLog.length)} events` },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Export Dashboard Snapshot Data"
      data-testid="export-data-modal"
    >
      <div className="w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden font-sans">
        {/* Header */}
        <div className="px-6 py-4 bg-gray-900/90 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30">
              <Archive size={18} />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Export Dashboard Snapshot Archive
              </h2>
              <p className="text-xs font-mono text-gray-400">
                Download structured JSON or CSV regulatory snapshots for offline archival &amp; WORM storage
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setExportDataModalOpen(false)}
            aria-label="Close Export Data modal"
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Format Selector */}
          <div className="space-y-2">
            <span className="text-xs font-mono uppercase tracking-wider text-gray-400 font-semibold block">
              Archive File Format
            </span>
            <div className="grid grid-cols-2 gap-3 font-mono">
              <button
                type="button"
                onClick={() => setFormat('JSON')}
                aria-pressed={format === 'JSON'}
                className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                  format === 'JSON'
                    ? 'bg-indigo-600/20 border-indigo-500 text-white'
                    : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                <FileJson size={20} className={format === 'JSON' ? 'text-indigo-400' : 'text-gray-500'} />
                <div>
                  <div className="text-xs font-bold">Structured JSON</div>
                  <div className="text-[10px] text-gray-400">Nested schema + metadata</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFormat('CSV')}
                aria-pressed={format === 'CSV'}
                className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                  format === 'CSV'
                    ? 'bg-emerald-600/20 border-emerald-500 text-white'
                    : 'bg-gray-900 border-gray-800 text-gray-400 hover:text-white'
                }`}
              >
                <FileSpreadsheet size={20} className={format === 'CSV' ? 'text-emerald-400' : 'text-gray-500'} />
                <div>
                  <div className="text-xs font-bold">Archival CSV</div>
                  <div className="text-[10px] text-gray-400">Tabular flat-file audit</div>
                </div>
              </button>
            </div>
          </div>

          {/* Dataset Scope Checkboxes */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="uppercase tracking-wider text-gray-400 font-semibold">
                Snapshot Datasets ({selectedCount} / 6 selected)
              </span>
              <span className="text-cyan-400">{state.phase} • {state.role}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {sectionItems.map(item => (
                <label
                  key={item.key}
                  className={`p-2.5 rounded-lg border text-xs flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    sections[item.key]
                      ? 'bg-gray-900 border-indigo-500/40 text-gray-100'
                      : 'bg-gray-950 border-gray-800 text-gray-500'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={sections[item.key]}
                      onChange={() => toggleSection(item.key)}
                      className="accent-indigo-500"
                    />
                    <span className="truncate font-medium">{item.label}</span>
                  </span>
                  <span className="text-[10px] font-mono text-gray-400 shrink-0 tabular-nums">
                    {item.count}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Live Archive Preview */}
          <div className="space-y-1.5">
            <span className="text-xs font-mono uppercase tracking-wider text-gray-400 font-semibold block">
              Snapshot Preview ({format})
            </span>
            <pre className="p-3 rounded-xl bg-black border border-gray-800 text-[10px] font-mono text-cyan-300 max-h-36 overflow-auto leading-relaxed">
              {format === 'JSON'
                ? JSON.stringify(snapshotPayload, null, 2).slice(0, 750) + '\n...'
                : csvContent.split('\n').slice(0, 8).join('\n')}
            </pre>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-900/80 border-t border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-400">
            <CheckCircle2 size={13} />
            <span>Attestation: {SUPERVISORY_FILING_REF} (ML-DSA-65)</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setExportDataModalOpen(false)}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-xs font-mono transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void handleExportAppConfig()}
              disabled={exportingConfig}
              data-testid="export-app-config-json-btn"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 disabled:opacity-50 text-cyan-200 border border-cyan-500/40 text-xs font-mono font-semibold transition-colors whitespace-nowrap"
              title="Export sanitized application configuration, thresholds, hotkeys, and safe environment settings as JSON (secrets redacted)"
            >
              <Settings size={13} />
              <span>{exportingConfig ? 'Exporting…' : 'Export Config (JSON)'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportSignoffPdf}
              data-testid="export-signoff-pdf-btn"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/40 text-xs font-mono font-semibold transition-colors whitespace-nowrap"
              title="Download official full-page Regulator Sign-Off PDF dossier bundling risk indices, audit logs, and Merkle hashes"
            >
              <FileCheck2 size={13} />
              <span>Sign-Off PDF</span>
            </button>
            <button
              type="button"
              disabled={selectedCount === 0}
              onClick={handleDownloadSnapshot}
              data-testid="export-data-download-btn"
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-mono font-bold shadow-lg shadow-indigo-600/20 transition-all"
            >
              <Download size={14} />
              <span>Download {format} Archive</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
