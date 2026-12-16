import React from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { ZkVerificationBadge } from '../components/dashboard/ZkVerificationBadge.tsx';
import { Oscal123RegoScanner } from '../components/compliance/Oscal123RegoScanner.tsx';
import { DigitalTwinPage } from '../pages/DigitalTwinPage.tsx';
import { RegulatoryFormatExporter } from '../components/submission/RegulatoryFormatExporter.tsx';
import { INITIAL_PQC_LEDGER_TELEMETRY } from '../utils/telemetrySimulationEngine.ts';
import { CONTROL_DOMAINS, RISK_INDICES_DATA } from '../data/mockData.ts';

describe('Supervisory Enhancements Integration Suite', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('ZkVerificationBadge reveals simulated NIST FIPS 203/204/205 status on hover and focus', () => {
    render(<ZkVerificationBadge telemetry={INITIAL_PQC_LEDGER_TELEMETRY} />);

    const badge = screen.getByTestId('zk-verification-badge');
    expect(badge.textContent).toContain('VERIFIED');
    expect(screen.queryByTestId('zk-verification-popover')).toBeNull();

    fireEvent.mouseEnter(badge.parentElement!);
    const popover = screen.getByTestId('zk-verification-popover');
    expect(popover.textContent).toContain('NIST FIPS 203 (ML-KEM-768)');
    expect(popover.textContent).toContain('NIST FIPS 204 (ML-DSA-65)');
    expect(popover.textContent).toContain('NIST FIPS 205 (SLH-DSA-128s)');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByTestId('zk-verification-popover')).toBeNull();
  });

  it('Oscal123RegoScanner evaluates OSCAL 1.2.3 against OPA-Rego and remediates non-compliant controls', () => {
    render(
      <MemoryRouter>
        <GovernanceProvider>
          <Oscal123RegoScanner />
        </GovernanceProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('oscal-123-compliant-count').textContent).toContain('3 / 6');
    expect(screen.getByTestId('oscal-123-noncompliant-count').textContent).toBe('3');

    const remediateBtn = screen.getByTestId('remediate-oscal-123-CTRL-ASA-DRIFT-12');
    fireEvent.click(remediateBtn);

    expect(screen.getByTestId('oscal-123-compliant-count').textContent).toContain('4 / 6');
    expect(screen.getByTestId('oscal-123-noncompliant-count').textContent).toBe('2');
    expect(screen.getByTestId('oscal-123-row-CTRL-ASA-DRIFT-12').textContent).toContain('COMPLIANT');
  });

  it('DigitalTwinPage renders interactive SVG trajectory simulator across Panels 13-15', () => {
    render(
      <MemoryRouter>
        <GovernanceProvider>
          <DigitalTwinPage />
        </GovernanceProvider>
      </MemoryRouter>
    );

    expect(screen.getByTestId('digital-twin-svg-chart')).toBeTruthy();
    expect(screen.getByTestId('dt-threshold-035')).toBeTruthy();
    expect(screen.getByTestId('dt-threshold-050')).toBeTruthy();

    // Switch to Panel 14 and trigger failure scenario
    fireEvent.click(screen.getByTestId('dt-tab-panel-14'));
    fireEvent.click(screen.getByTestId('trigger-failure-scenario-btn'));

    expect(screen.getByTestId('dt-chart-peak-summary').textContent).toContain('Peak S_sys');
    const node3 = screen.getByTestId('dt-node-ssys-3');
    fireEvent.mouseEnter(node3);
    expect(screen.getByTestId('digital-twin-svg-tooltip').textContent).toContain('Panel 14');
  });

  it('RegulatoryFormatExporter switches between JSON-LD and PDF-Ready <title>/<abstract>/<content> outputs', () => {
    render(
      <RealTimeNotificationProvider>
        <RegulatoryFormatExporter
          filingRef="SGR-028-TEST"
          packageType="DAILY_SUPERVISORY_BRIEF"
          targetAudience="SUPERVISORY_COLLEGE"
          evaluationWindow="2026-12-05 09:00 UTC -> 2026-12-06 09:00 UTC"
          phase="Phase VI-δ"
          role="REGULATOR"
          signerName="Dr. Helena Vance-Holt"
          institutionCode="EU-COLLEGE"
          pqcAlgorithm="ML-DSA-65"
          riskIndices={RISK_INDICES_DATA}
          controlDomains={CONTROL_DOMAINS}
          selectedDocumentIds={['DOC-01-COMPLIANCE-MATRIX']}
          includedSections={{ execSummary: true, riskIndices: true }}
        />
      </RealTimeNotificationProvider>
    );

    const preview = screen.getByTestId('regulatory-export-preview');
    expect(preview.textContent).toContain('"@context"');
    expect(preview.textContent).toContain('"<title>"');
    expect(preview.textContent).toContain('"<abstract>"');
    expect(preview.textContent).toContain('"<content>"');

    fireEvent.click(screen.getByTestId('export-format-pdfready-btn'));
    expect(preview.textContent).toContain('<regulatoryExport format="PDF_READY"');
    expect(preview.textContent).toContain('<title>');
    expect(preview.textContent).toContain('<abstract>');
    expect(preview.textContent).toContain('<content>');

    fireEvent.click(screen.getByTestId('regulatory-export-copy-btn'));
    expect(screen.getByTestId('regulatory-export-status').textContent).toContain('copied');
  });
});
