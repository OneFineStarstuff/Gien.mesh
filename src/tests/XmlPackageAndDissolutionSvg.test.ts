import React from 'react';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';
import { RealTimeNotificationProvider } from '../components/common/RealTimeNotificationService.tsx';
import { SubmissionPackagesPage } from '../pages/SubmissionPackagesPage.tsx';
import { ScenarioPlannerPage } from '../pages/ScenarioPlannerPage.tsx';

describe('XML Submission Package Wizard & Dissolution Arc SVG Simulator', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('SubmissionPackagesPage assembles XML (<title>, <abstract>, <content>), exports .xml, and simulates PQC Bundled Dispatch', async () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-xml');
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

    const xmlPreview = screen.getByTestId('xml-package-preview');
    expect(xmlPreview.textContent).toContain('<title>');
    expect(xmlPreview.textContent).toContain('<abstract>');
    expect(xmlPreview.textContent).toContain('<content>');
    expect(xmlPreview.textContent).toContain('<selectedDocuments count="6">');

    // Uncheck one Compliance Matrix document and confirm XML count & digest update
    const initialDigest = screen.getByTestId('xml-payload-digest').textContent;
    fireEvent.click(screen.getByTestId('xml-doc-checkbox-DOC-CM-02'));
    expect(screen.getByTestId('xml-selected-doc-count').textContent).toContain('5/6');
    expect(screen.getByTestId('xml-package-preview').textContent).toContain('<selectedDocuments count="5">');
    expect(screen.getByTestId('xml-payload-digest').textContent).not.toBe(initialDigest);

    // Download assembled XML file
    fireEvent.click(screen.getByTestId('xml-download-btn'));
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(1);

    // Simulate PQC-signed Bundled Dispatch
    fireEvent.click(screen.getByTestId('bundled-dispatch-btn'));
    await waitFor(
      () => {
        const receipt = screen.getByTestId('bundled-dispatch-receipt');
        expect(receipt.textContent).toContain('ML-KEM-768');
        expect(receipt.textContent).toContain('EU-AI-OFFICE');
        expect(receipt.textContent).toContain('194/194 NODES ACK');
      },
      { timeout: 2000 }
    );
  });

  it('ScenarioPlannerPage configures timeline, invariant mode, and Infinity Pillars under Ω-GAR Dissolution Arc and renders interactive SVG trajectory chart', async () => {
    render(React.createElement(ScenarioPlannerPage));

    fireEvent.click(screen.getByText(/Ω-GAR Dissolution Arc/i));

    // Timeline, invariant mode, and Infinity Pillars remain accessible under Dissolution Arc
    const timelineInput = screen.getByLabelText(/Transition Timeline Horizon/i) as HTMLInputElement;
    fireEvent.change(timelineInput, { target: { value: '60' } });
    expect(timelineInput.value).toBe('60');

    fireEvent.click(screen.getByTestId('invariant-mode-ADAPTIVE'));
    fireEvent.click(screen.getByTestId('pillar-toggle-4'));

    fireEvent.click(screen.getByRole('button', { name: /Run Transition Simulation/i }));

    await waitFor(
      () => {
        const svgChart = screen.getByTestId('transition-risk-svg-chart');
        expect(svgChart).toBeTruthy();
        expect(screen.getByTestId('svg-line-sSys')).toBeTruthy();
        expect(screen.getByTestId('svg-line-gSri')).toBeTruthy();
      },
      { timeout: 2000 }
    );

    // Hover SVG node and verify exact trajectory tooltip readout
    const node = screen.getByTestId('svg-node-sSys-1');
    fireEvent.mouseEnter(node);
    const tooltip = screen.getByTestId('svg-trajectory-tooltip');
    expect(tooltip.textContent).toContain('S_sys:');
    expect(tooltip.textContent).toContain('G-SRI:');
  });
});
