import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { RiskIndicesRadar } from '../components/charts/RiskIndicesRadar.tsx';
import { SubmissionPackagesPage } from '../pages/SubmissionPackagesPage.tsx';
import { RISK_INDICES_DATA } from '../data/mockData.ts';

describe('Real-Time Radar Status Rings & Interactive SGR-028 Submission Package Builder', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('RiskIndicesRadar renders 12 nodes with color-coded status rings and updates positions & ring colors dynamically on threshold breach', () => {
    const initialIndices = RISK_INDICES_DATA.map((item) => ({
      ...item,
      value: Number((item.threshold * 0.45).toFixed(4)),
      status: 'NOMINAL' as const,
    }));

    const { rerender } = render(React.createElement(RiskIndicesRadar, { indices: initialIndices }));

    const container = screen.getByTestId('risk-indices-radar');
    expect(container.getAttribute('data-overall-severity')).toBe('NOMINAL');

    const initialNode = screen.getByTestId('radar-node-S_sys');
    const initialRing = screen.getByTestId('radar-status-ring-S_sys');
    const initialCy = initialNode.getAttribute('cy');
    expect(initialRing.getAttribute('data-status-ring')).toBe('NOMINAL');
    expect(screen.getByTestId('radar-breach-summary').textContent).toContain('Breached: 0');

    // Inject threshold breach on S_sys and G-SRI
    const breachedIndices = initialIndices.map((item) =>
      item.symbol === 'S_sys' || item.symbol === 'G-SRI'
        ? { ...item, value: Number((item.threshold * 1.25).toFixed(4)), status: 'CRITICAL' as const }
        : item
    );

    rerender(React.createElement(RiskIndicesRadar, { indices: breachedIndices }));

    expect(container.getAttribute('data-overall-severity')).toBe('CRITICAL');
    const updatedNode = screen.getByTestId('radar-node-S_sys');
    const updatedRing = screen.getByTestId('radar-status-ring-S_sys');
    expect(updatedNode.getAttribute('cy')).not.toBe(initialCy);
    expect(updatedRing.getAttribute('data-status-ring')).toBe('CRITICAL');
    expect(screen.getByTestId('radar-concentric-ring-1.00').getAttribute('data-ring-severity')).toBe('CRITICAL');
    expect(screen.getByTestId('radar-breach-summary').textContent).toContain('Breached: 2');

    // Hover interaction still displays exact SVG tooltip
    fireEvent.mouseEnter(updatedNode);
    const tooltip = screen.getByTestId('radar-node-tooltip');
    expect(tooltip.textContent).toContain('S_sys');
    expect(tooltip.textContent).toContain(String(breachedIndices[0].value));
  });

  it('SubmissionPackagesPage allows selecting OSCAL results, Merkle artefacts, and architectural proofs to verify & export a signed SGR-028 JSON filing', async () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-sgr028');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    render(
      React.createElement(
        RealTimeNotificationProvider,
        null,
        React.createElement(
          GovernanceProvider,
          null,
          React.createElement(SubmissionPackagesPage)
        )
      )
    );

    const selector = screen.getByTestId('sgr028-artifact-selector');
    expect(selector).toBeTruthy();

    const initialTotal = screen.getByTestId('sgr028-selected-total').textContent;
    const initialRoot = screen.getByTestId('sgr028-live-merkle-root').textContent;

    // Toggle off one OSCAL assessment result and verify total & Merkle root update
    const oscalCheckbox = screen.getByTestId('sgr028-checkbox-OSCAL-ASSESS-CORE-112');
    fireEvent.click(oscalCheckbox);
    expect(screen.getByTestId('sgr028-selected-total').textContent).not.toBe(initialTotal);
    expect(screen.getByTestId('sgr028-live-merkle-root').textContent).not.toBe(initialRoot);

    // Switch to Merkle Artefacts tab and toggle one block
    fireEvent.click(screen.getByTestId('sgr028-tab-merkle'));
    const merkleCheckbox = screen.getByTestId('sgr028-checkbox-WORM-1849204');
    fireEvent.click(merkleCheckbox);

    // Switch to Architectural Proofs tab and switch PQC signature algorithm
    fireEvent.click(screen.getByTestId('sgr028-tab-proof'));
    expect(screen.getByTestId('sgr028-checkbox-ZKML-01')).toBeTruthy();

    fireEvent.change(screen.getByTestId('sgr028-algorithm-select'), {
      target: { value: 'ML-DSA-87' },
    });
    expect(screen.getByTestId('sgr028-live-pqc-signature').textContent).toContain('ML-DSA-87::0x');

    // Verify SGR-028 cryptographic seal parity
    fireEvent.click(screen.getByTestId('sgr028-verify-btn'));
    await waitFor(() => {
      expect(screen.getByTestId('sgr028-verification-result').textContent).toContain('VERIFIED:');
    });

    // Export single-file signed SGR-028 JSON
    fireEvent.click(screen.getByTestId('sgr028-export-json-btn'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByTestId('submission-action-status').textContent).toContain('SGR028-signed.json');
    });
  });
});
