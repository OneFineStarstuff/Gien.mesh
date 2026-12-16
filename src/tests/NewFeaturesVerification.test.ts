import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, act, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider, useGovernance } from '../context/GovernanceContext.tsx';
import {
  RealTimeNotificationProvider,
  useRealTimeNotification,
} from '../components/common/RealTimeNotificationService.tsx';
import { StakeholderActivityLog } from '../components/dashboard/StakeholderActivityLog.tsx';
import { NotificationHistory } from '../components/dashboard/NotificationHistory.tsx';
import { RecentRiskAlerts } from '../components/dashboard/RecentRiskAlerts.tsx';
import { ComplianceMatrixPage } from '../pages/ComplianceMatrixPage.tsx';
import { ScenarioPlannerPage } from '../pages/ScenarioPlannerPage.tsx';
import { RiskIndicesPage } from '../pages/RiskIndicesPage.tsx';
import {
  RegulatoryAlertTicker,
  RegulatoryNewsTicker,
  HOURLY_REFRESH_MS,
} from '../components/common/RegulatoryAlertTicker.tsx';
import { SystemicRiskHistory } from '../components/charts/SystemicRiskHistory.tsx';
import { SystemDiagnostics } from '../components/dashboard/SystemDiagnostics.tsx';
import { ExportDataModal } from '../components/common/ExportDataModal.tsx';
import { RadarChart } from '../components/common/RadarChart.tsx';
import { RiskIndicesRadar } from '../components/charts/RiskIndicesRadar.tsx';
import { OSCALValidator } from '../components/compliance/OSCALValidator.tsx';
import { SystemicRiskTrendLine } from '../components/charts/SystemicRiskTrendLine.tsx';
import { GlobalGovSearch } from '../components/common/GlobalGovSearch.tsx';
import {
  generateDeterministicRiskHistory,
  sanitizeRiskHistoryPoint,
} from '../utils/riskHistoryEngine.ts';
import { FRAMEWORKS, RISK_INDICES_DATA } from '../data/mockData.ts';

const { mockPdfSave, mockPdfText } = vi.hoisted(() => ({
  mockPdfSave: vi.fn(),
  mockPdfText: vi.fn(),
}));

vi.mock('jspdf', () => {
  class MockJsPDF {
    internal = { pageSize: { getWidth: () => 210, getHeight: () => 297 } };
    setFillColor = vi.fn();
    setDrawColor = vi.fn();
    setTextColor = vi.fn();
    setFont = vi.fn();
    setFontSize = vi.fn();
    rect = vi.fn();
    roundedRect = vi.fn();
    line = vi.fn();
    text = mockPdfText;
    splitTextToSize = (text: string) => [text];
    addPage = vi.fn();
    save = mockPdfSave;
  }
  return { jsPDF: MockJsPDF };
});

vi.mock('../components/charts/OscalComplianceTimeline.tsx', () => ({
  OscalComplianceTimeline: () => React.createElement('div', { 'data-testid': 'mock-oscal-timeline' }),
}));

vi.mock('../components/compliance/RegulatoryInsightSidebar.tsx', () => ({
  RegulatoryInsightSidebar: () => null,
}));

vi.mock('../components/compliance/RegulatoryChecklistWidget.tsx', () => ({
  RegulatoryChecklistWidget: () => React.createElement('div', { 'data-testid': 'mock-checklist' }),
}));

vi.mock('../components/charts/D3RiskVolatilityChart.tsx', () => ({
  D3RiskVolatilityChart: () => React.createElement('div', { 'data-testid': 'mock-d3-volatility' }),
}));

vi.mock('../components/charts/D3SystemicRiskGraph.tsx', () => ({
  D3SystemicRiskGraph: () => React.createElement('div', { 'data-testid': 'mock-d3-graph' }),
}));

vi.mock('../components/charts/AgentCorrelationGraph.tsx', () => ({
  AgentCorrelationGraph: () => React.createElement('div', { 'data-testid': 'mock-agent-correlation' }),
}));

const ActivityTriggerHarness: React.FC = () => {
  const { logStakeholderActivity } = useGovernance();
  return React.createElement(
    'div',
    null,
    React.createElement(
      'button',
      {
        type: 'button',
        onClick: () =>
          logStakeholderActivity({
            role: 'REGULATOR',
            delegateName: 'Dr. Elena Vance',
            institutionCode: 'ESMA-EU-01',
            action: 'CLEARANCE_CHANGED',
            details: 'Elevated supervisory clearance to L4 Quorum Signer.',
            previousValue: 'L3_VERIFIER',
            newValue: 'L4_QUORUM_SIGNER',
          }),
      },
      'Log Profile Change'
    ),
    React.createElement(StakeholderActivityLog, { maxItems: 15 })
  );
};

const NotificationTriggerHarness: React.FC = () => {
  const { pushNotification } = useRealTimeNotification();
  return React.createElement(
    'div',
    null,
    React.createElement(
      'button',
      {
        type: 'button',
        onClick: () =>
          pushNotification({
            title: 'RealTime High Contagion Surge',
            message: 'Simulated CCR-I liquidity variance detected.',
            severity: 'WARNING',
            source: 'SYSTEMIC_RISK_MONITOR',
            metricKey: 'CCR-I',
            breachValue: 0.31,
            threshold: 0.25,
            citation: 'DORA Art. 28',
          }),
      },
      'Push Warning Notification'
    ),
    React.createElement(
      'button',
      {
        type: 'button',
        onClick: () =>
          pushNotification({
            title: 'RealTime Critical Kernel Breach',
            message: 'Simulated p(doom)_kernel excursion triggered.',
            severity: 'CRITICAL',
            source: 'AGENT_CONTAINMENT',
            metricKey: 'p(doom)_kernel',
            breachValue: 0.0014,
            threshold: 0.001,
            citation: 'EU AI Act Art. 55',
          }),
      },
      'Push Critical Notification'
    ),
    React.createElement(RecentRiskAlerts, { maxItems: 10 }),
    React.createElement(NotificationHistory, { isOpen: true, onClose: () => {} })
  );
};

describe('New Features Verification Suite', () => {
  beforeEach(() => {
    localStorage.clear();
    mockPdfSave.mockClear();
    mockPdfText.mockClear();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('StakeholderActivityLog reacts to GovernanceContext updates, toggles sort order, and exports filtered CSV via Download CSV', () => {
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-csv');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(ActivityTriggerHarness)
      )
    );

    const timeline = screen.getByTestId('stakeholder-activity-timeline');
    expect(timeline.textContent).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Log Profile Change/i }));
    expect(screen.getByText(/Elevated supervisory clearance to L4 Quorum Signer/i)).toBeTruthy();
    expect(screen.getByText('Dr. Elena Vance')).toBeTruthy();

    const sortBtn = screen.getByRole('button', { name: /Newest First/i });
    fireEvent.click(sortBtn);
    expect(screen.getByRole('button', { name: /Oldest First/i })).toBeTruthy();

    const downloadCsvBtn = screen.getByRole('button', { name: /Download CSV/i });
    fireEvent.click(downloadCsvBtn);
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('RecentRiskAlerts & NotificationHistory subscribe to RealTimeNotificationService, filter by severity, investigate, and batch acknowledge / dismiss all', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(
            RealTimeNotificationProvider,
            null,
            React.createElement(NotificationTriggerHarness)
          )
        )
      )
    );

    fireEvent.click(screen.getByRole('button', { name: /Push Warning Notification/i }));
    fireEvent.click(screen.getByRole('button', { name: /Push Critical Notification/i }));

    const alertsList = screen.getByTestId('recent-risk-alerts-list');
    expect(alertsList.textContent).toContain('RealTime Critical Kernel Breach');
    expect(alertsList.textContent).toContain('RealTime High Contagion Surge');

    fireEvent.click(
      screen.getByRole('button', { name: /Investigate RealTime Critical Kernel Breach/i })
    );
    expect(screen.getByTestId('risk-alert-investigation-panel').textContent).toContain(
      'Active Supervisory Investigation'
    );

    const criticalBtn = screen.getByRole('button', { name: /^Critical$/i });
    fireEvent.click(criticalBtn);
    const panel = screen.getByTestId('notification-history-panel');
    expect(panel.textContent).toContain('RealTime Critical Kernel Breach');
    expect(panel.textContent).not.toContain('RealTime High Contagion Surge');

    const allBtn = screen.getByRole('button', { name: /^All$/i });
    fireEvent.click(allBtn);

    fireEvent.click(screen.getByRole('button', { name: /Batch Acknowledge/i }));
    fireEvent.click(screen.getByRole('button', { name: /Dismiss All/i }));
    expect(screen.getByText(/No matching risk alerts/i)).toBeTruthy();
  });

  it('ComplianceMatrixPage opens right slide-in DetailDrawer with OSCAL 1.1.2 validation, OPA-Rego snippet, Merkle hashes, and exports filtered jsPDF report', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(ComplianceMatrixPage)
        )
      )
    );

    const firstFw = FRAMEWORKS[0];
    const cellButton = screen.getAllByRole('button', {
      name: new RegExp(`Inspect CD-01 vs ${firstFw.shortCode}`, 'i'),
    })[0];

    fireEvent.click(cellButton);

    const drawer = screen.getByTestId('detail-drawer-panel');
    expect(drawer).toBeTruthy();
    expect(drawer.textContent).toContain('Control Domain Description');
    expect(drawer.textContent).toContain('OSCAL 1.1.2 Validation Data');
    expect(drawer.textContent).toContain('Automated OPA-Rego Policy Gate');
    expect(drawer.textContent).toContain('Fictional Evidence Artifact Hashes');
    expect(drawer.textContent).toContain('WORM Merkle Leaf Digest');

    // Close drawer and verify Export PDF triggers jsPDF with filtered domain descriptions & status badges
    fireEvent.click(screen.getByTestId('compliance-export-pdf'));
    expect(mockPdfSave).toHaveBeenCalledTimes(1);
    expect(mockPdfText).toHaveBeenCalled();
  });

  it('RiskIndicesPage renders SVG RadarChart Constellation and 12-index table with raw SVG polyline trend sparklines', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(RiskIndicesPage)
        )
      )
    );

    expect(screen.getByRole('img', { name: /Risk Constellation normalized 12-index radar chart/i })).toBeTruthy();
    const table = screen.getByTestId('risk-indices-sparkline-table');
    expect(table).toBeTruthy();
    const polylines = table.querySelectorAll('svg polyline');
    expect(polylines.length).toBe(12);
  });

  it('ScenarioPlannerPage displays Eternal Corpus Transmission Protocol Status under Ω-GAR Dissolution Arc and executes simulation', async () => {
    vi.useFakeTimers();

    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(ScenarioPlannerPage)
      )
    );

    fireEvent.click(screen.getByText(/Ω-GAR Dissolution Arc/i));

    const eternalSelect = screen.getByLabelText(/Eternal Corpus Transmission Protocol Status/i) as HTMLSelectElement;
    expect(eternalSelect).toBeTruthy();

    fireEvent.change(eternalSelect, { target: { value: 'ACTIVE_BROADCAST' } });
    expect(eternalSelect.value).toBe('ACTIVE_BROADCAST');

    fireEvent.click(screen.getByRole('button', { name: /Run Transition Simulation/i }));
    await act(async () => {
      vi.advanceTimersByTime(450);
    });

    expect(screen.getByText(/Eternal Corpus Protocol: ACTIVE BROADCAST/i)).toBeTruthy();
  });

  it('RegulatoryAlertTicker refreshes hourly (3600000ms) via Gemini search grounding endpoint', async () => {
    vi.useFakeTimers();
    expect(HOURLY_REFRESH_MS).toBe(3600000);
    expect(RegulatoryNewsTicker).toBe(RegulatoryAlertTicker);

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        updates: [
          {
            id: 'LIVE-EU-AI-01',
            title: 'EU AI Office Publishes GPAI Systemic Risk Code of Practice Final Draft',
            summary: 'Details Article 55 systemic risk evaluations and post-market monitoring.',
            source: 'eur-lex.europa.eu',
            url: 'https://eur-lex.europa.eu/eli/reg/2024/1689/oj',
            publishedAt: '2026-11-25',
            frameworkTag: 'EU AI Act',
            jurisdiction: 'European Union',
          },
        ],
        groundingSearchQueries: ['EU AI Act compliance', 'DORA operational resilience'],
        lastUpdatedUtc: '2026-11-25T09:00:00Z',
        sourceMode: 'GEMINI_SEARCH_GROUNDING',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(React.createElement(RegulatoryAlertTicker, { autoPlayIntervalMs: 60000 }));

    await act(async () => {
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText(/EU AI Office Publishes GPAI Systemic Risk Code of Practice Final Draft/i)
    ).toBeTruthy();

    await act(async () => {
      vi.advanceTimersByTime(HOURLY_REFRESH_MS);
      await Promise.resolve();
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('SystemicRiskHistory generates deterministic 30-day G-SRI & p(doom) trend, sanitizes bounds, and switches horizons', async () => {
    const series = generateDeterministicRiskHistory(30, '2026-11-25', 'GIEN-30D-RISK-HISTORY');
    expect(series).toHaveLength(30);
    expect(series[0].dateLabel).toBe('2026-10-27');
    expect(series[29].dateLabel).toBe('2026-11-25');

    const sanitized = sanitizeRiskHistoryPoint({
      id: 'bad id!@#',
      ownerUid: 'u-123',
      dateLabel: 'invalid-date',
      dayIndex: 999,
      gSri: 4.5,
      pDoom: -0.2,
      sSys: 0.25,
      sourceTag: 'TELEMETRY_SYNC',
    });
    expect(sanitized.id).toMatch(/^[a-zA-Z0-9_-]+$/);
    expect(sanitized.dateLabel).toBe('2026-11-25');
    expect(sanitized.dayIndex).toBe(365);
    expect(sanitized.gSri).toBe(1);
    expect(sanitized.pDoom).toBe(0);

    render(React.createElement(SystemicRiskHistory));

    const card = screen.getByTestId('systemic-risk-history-card');
    expect(card.textContent).toContain('30D G-SRI DELTA');

    fireEvent.click(screen.getByRole('button', { name: '7D' }));
    await waitFor(() => {
      expect(card.textContent).toContain('7D G-SRI DELTA');
    });
  });

  it('RadarChart renders 12 raw SVG risk nodes and shows SVG tooltip with index value, description, and threshold status on hover', () => {
    render(React.createElement(RadarChart, { indices: RISK_INDICES_DATA }));

    const sSysNode = screen.getByTestId('radar-node-S_sys');
    expect(sSysNode).toBeTruthy();

    fireEvent.mouseEnter(sSysNode);

    const tooltip = screen.getByTestId('radar-node-tooltip');
    expect(tooltip.tagName.toLowerCase()).toBe('g');
    expect(tooltip.textContent).toContain('S_sys');
    expect(tooltip.textContent).toContain(String(RISK_INDICES_DATA[0].value));
    expect(tooltip.textContent).toContain(RISK_INDICES_DATA[0].status);

    const summary = screen.getByTestId('radar-hover-summary');
    expect(summary.textContent).toContain('Status:');
  });

  it('SystemDiagnostics monitors connection status, latency, and throughput on the dashboard', async () => {
    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(SystemDiagnostics)
      )
    );

    const panel = screen.getByTestId('system-diagnostics');
    expect(panel.textContent).toContain('CONNECTED');
    expect(screen.getByTestId('diagnostics-latency-value').textContent).toMatch(/\d+ ms/);
    expect(screen.getByTestId('diagnostics-throughput-value').textContent).toMatch(/[\d.]+ ev\/s/);

    fireEvent.click(screen.getByTestId('diagnostics-ping-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('diagnostics-latency-value').textContent).toMatch(/\d+ ms/);
    });
  });

  it('ExportDataModal downloads structured JSON and CSV dashboard archival snapshots', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-archive');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    const ExportModalHarness: React.FC = () => {
      const { setExportDataModalOpen } = useGovernance();
      return React.createElement(
        'div',
        null,
        React.createElement(
          'button',
          { type: 'button', onClick: () => setExportDataModalOpen(true) },
          'Open Export Modal'
        ),
        React.createElement(ExportDataModal)
      );
    };

    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(ExportModalHarness)
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Open Export Modal' }));
    const modal = screen.getByTestId('export-data-modal');
    expect(modal.textContent).toContain('Export Dashboard Snapshot Archive');

    fireEvent.click(screen.getByRole('button', { name: /Archival CSV/i }));
    fireEvent.click(screen.getByTestId('export-data-download-btn'));

    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it('ExpandableComplianceDetailDrawer opens on cell click, fetches OSCAL record, displays OSCAL ID, OPA-Rego, Merkle artifacts, and toggles width', async () => {
    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(ComplianceMatrixPage)
        )
      )
    );

    const cellBtn = screen.getByRole('button', { name: /Inspect CD-01 vs EU AI Act/i });
    fireEvent.click(cellBtn);

    const drawer = screen.getByTestId('expandable-compliance-detail-drawer');
    expect(drawer).toBeTruthy();
    expect(screen.getByTestId('drawer-oscal-control-id').textContent).toBeTruthy();
    expect(drawer.textContent).toContain('Automated OPA-Rego Policy Gate');
    expect(screen.getByTestId('evidence-artifact-hashes-list').textContent).toContain('0x');

    await waitFor(() => {
      expect(screen.getByTestId('drawer-fetch-status').textContent).toContain('OSCAL RECORD FETCHED');
    });

    const expandBtn = screen.getByRole('button', { name: /Expand drawer width/i });
    fireEvent.click(expandBtn);
    expect(screen.getByRole('button', { name: /Collapse drawer width/i })).toBeTruthy();
  });

  it('RiskIndicesRadar and normalized RadarChart accept 0-1 indices and reveal exact values and descriptions in SVG tooltips on hover', () => {
    render(
      React.createElement(
        'div',
        null,
        React.createElement(RiskIndicesRadar, { indices: RISK_INDICES_DATA }),
        React.createElement(RadarChart, {
          data: [
            { label: 'ALPHA', value: 0.42, description: 'Alpha systemic latency ratio' },
            { label: 'BETA', value: 0.68, description: 'Beta contagion velocity' },
            { label: 'GAMMA', value: 0.29 },
            { label: 'DELTA', value: 0.81 },
          ],
        })
      )
    );

    const riskRadar = screen.getByTestId('risk-indices-radar');
    expect(riskRadar).toBeTruthy();

    const sSysNode = screen.getByTestId('radar-node-S_sys');
    fireEvent.mouseEnter(sSysNode);
    const firstTooltip = screen.getAllByTestId('radar-node-tooltip')[0];
    expect(firstTooltip.tagName.toLowerCase()).toBe('g');
    expect(firstTooltip.textContent).toContain(String(RISK_INDICES_DATA[0].value));

    const alphaNode = screen.getByTestId('radar-node-ALPHA');
    fireEvent.mouseEnter(alphaNode);
    const tooltips = screen.getAllByTestId('radar-node-tooltip');
    expect(tooltips.some(el => el.tagName.toLowerCase() === 'g' && el.textContent?.includes('0.42'))).toBe(true);
    expect(tooltips.some(el => el.textContent?.includes('Alpha systemic latency'))).toBe(true);
  });

  it('OSCALValidator displays green/red SSP status, Merkle root hash, and exports formatted JSON', async () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-oscal');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(React.createElement(OSCALValidator));

    fireEvent.click(screen.getByTestId('oscal-load-ssp-sample'));
    await waitFor(() => {
      const statusBanner = screen.getByTestId('oscal-ssp-status');
      expect(statusBanner.textContent).toContain('PASS (GREEN)');
    });
    expect(screen.getByTestId('oscal-evidence-merkle-root').textContent).toMatch(/^0x[0-9a-f]{64}$/);

    fireEvent.click(screen.getByTestId('oscal-export-json-btn'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('oscal-load-invalid-sample'));
    await waitFor(() => {
      const statusBanner = screen.getByTestId('oscal-ssp-status');
      expect(statusBanner.textContent).toContain('FAIL (RED)');
    });

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
    clickSpy.mockRestore();
  });

  it('SystemicRiskTrendLine renders Recharts simulation history and toggles risk metrics', () => {
    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(SystemicRiskTrendLine)
      )
    );

    const sSysBtn = screen.getByTestId('metric-toggle-S_sys');
    const cSriBtn = screen.getByTestId('metric-toggle-C-SRI');
    expect(sSysBtn.getAttribute('aria-pressed')).toBe('true');
    expect(cSriBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(cSriBtn);
    expect(cSriBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(sSysBtn);
    expect(sSysBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('ComplianceMatrixPage PDF Export (Print) triggers browser print-to-PDF safely', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(ComplianceMatrixPage)
        )
      )
    );

    fireEvent.click(screen.getByTestId('compliance-print-pdf'));
    expect(printSpy).toHaveBeenCalledTimes(1);
    printSpy.mockRestore();
  });

  it('ScenarioPlannerPage renders AI strategic directive panel from /api/scenario-recommendation', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        executiveDirective: 'AI directive: maintain strict ML-DSA-65 continuity.',
        strategicActions: ['Verify vkFMv3 rotation', 'Hold Δ_drift <= 0.035'],
        constitutionalSafeguard: 'CFE-1.0 invariants CI-001..024 intact.',
        modelUsed: 'gemini-4-hydrogen',
        sourceMode: 'GEMINI_AI',
        generatedAtUtc: '2026-11-30T09:00:00.000Z',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    render(React.createElement(ScenarioPlannerPage));
    fireEvent.click(screen.getByRole('button', { name: /Run Transition Simulation/i }));

    await waitFor(() => {
      const panel = screen.getByTestId('scenario-ai-recommendation');
      expect(panel.textContent).toContain('gemini-4-hydrogen');
      expect(panel.textContent).toContain('Verify vkFMv3 rotation');
    });
  });

  it('GlobalGovSearch indexes DevSecOps Docs and triggers Search Grounding', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        query: 'DevSecOps',
        lastUpdatedUtc: '2026-11-30T09:00:00.000Z',
        sourceMode: 'CURATED_CORPUS_FALLBACK',
        groundingSearchQueries: ['NIST SP 800-218A DevSecOps'],
        updates: [
          {
            title: 'NIST SP 800-218A AI SSDF Pipeline Controls',
            source: 'NIST CSRC',
            url: 'https://csrc.nist.gov',
            summary: 'Attested build pipelines and OPA-Rego gates.',
            timestamp: '2026-11',
            jurisdiction: 'US / Global',
            frameworkTag: 'DevSecOps',
          },
        ],
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const SearchHarness: React.FC = () => {
      const { setCommandPaletteOpen } = useGovernance();
      React.useEffect(() => {
        setCommandPaletteOpen(true);
      }, [setCommandPaletteOpen]);
      return React.createElement(GlobalGovSearch);
    };

    render(
      React.createElement(
        GovernanceProvider,
        null,
        React.createElement(
          MemoryRouter,
          null,
          React.createElement(SearchHarness)
        )
      )
    );

    const devSecOpsTab = await screen.findByRole('button', { name: 'DevSecOps Docs' });
    fireEvent.click(devSecOpsTab);
    expect(screen.getAllByText(/Sentinel v2.4 DevSecOps Pipeline/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByTestId('global-search-grounding-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('global-search-grounding-results').textContent).toContain(
        'NIST SP 800-218A AI SSDF Pipeline Controls'
      );
    });
  });
});

