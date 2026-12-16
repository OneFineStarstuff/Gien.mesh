import React from 'react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { CONTROL_DOMAINS, FRAMEWORKS } from '../data/mockData.ts';
import {
  filterFrameworks,
  filterControlDomains,
  getCellData,
  evaluateRegoPolicySnippet,
  SUB_CONTROLS_BY_DOMAIN,
} from '../utils/complianceMatrixEngine.ts';
import { StatusBadge } from '../components/common/StatusBadge.tsx';
import { ComplianceMatrixPage } from '../pages/ComplianceMatrixPage.tsx';
import { GovernanceProvider } from '../context/GovernanceContext.tsx';

vi.mock('../components/charts/OscalComplianceTimeline.tsx', () => ({
  OscalComplianceTimeline: () => React.createElement('div', { 'data-testid': 'mock-oscal-timeline' }),
}));

vi.mock('../components/compliance/RegulatoryInsightSidebar.tsx', () => ({
  RegulatoryInsightSidebar: () => null,
}));

vi.mock('../components/compliance/RegulatoryChecklistWidget.tsx', () => ({
  RegulatoryChecklistWidget: () => React.createElement('div', { 'data-testid': 'mock-checklist' }),
}));

describe('ComplianceMatrix Filtering, StatusBadges & OPA-Rego Inspection', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    cleanup();
  });

  it('filters FRAMEWORKS accurately across category, treaty flag, single framework, and search query', () => {
    expect(FRAMEWORKS.length).toBeGreaterThanOrEqual(20);

    const aiSafety = filterFrameworks(FRAMEWORKS, {
      selectedFrameworkFilter: 'ALL',
      treatyOnly: false,
      selectedCategory: 'AI_SAFETY',
      searchQuery: '',
    });
    expect(aiSafety.every(f => f.category === 'AI_SAFETY')).toBe(true);
    expect(aiSafety.length).toBe(4);

    const treatyOnly = filterFrameworks(FRAMEWORKS, {
      selectedFrameworkFilter: 'ALL',
      treatyOnly: true,
      selectedCategory: 'ALL',
      searchQuery: '',
    });
    expect(treatyOnly.every(f => Boolean(f.isTreatyGrade))).toBe(true);
    expect(treatyOnly.length).toBe(5);

    const singleFw = filterFrameworks(FRAMEWORKS, {
      selectedFrameworkFilter: 'DORA',
      treatyOnly: false,
      selectedCategory: 'ALL',
      searchQuery: '',
    });
    expect(singleFw).toHaveLength(1);
    expect(singleFw[0].id).toBe('DORA');

    const bySearch = filterFrameworks(FRAMEWORKS, {
      selectedFrameworkFilter: 'ALL',
      treatyOnly: false,
      selectedCategory: 'ALL',
      searchQuery: 'hong kong',
    });
    expect(bySearch.length).toBeGreaterThanOrEqual(1);
    expect(bySearch.some(f => f.id === 'HKMA_FINTECH')).toBe(true);
  });

  it('produces all 5 status variants deterministically and filters control domains by status', () => {
    const cd01 = CONTROL_DOMAINS.find(d => d.id === 'CD-01')!;
    const cd02 = CONTROL_DOMAINS.find(d => d.id === 'CD-02')!;
    const cd04 = CONTROL_DOMAINS.find(d => d.id === 'CD-04')!;
    const cd08 = CONTROL_DOMAINS.find(d => d.id === 'CD-08')!;
    const cfe = FRAMEWORKS.find(f => f.id === 'CFE_1_0')!;
    const dora = FRAMEWORKS.find(f => f.id === 'DORA')!;
    const nist600 = FRAMEWORKS.find(f => f.id === 'NIST_AI_600_1')!;
    const sec17a4 = FRAMEWORKS.find(f => f.id === 'SEC_17A_4')!;

    expect(getCellData(cd01, cfe).status).toBe('COMPLIANT');
    expect(getCellData(cd02, dora).status).toBe('PARTIAL');
    expect(getCellData(cd04, dora).status).toBe('NON_COMPLIANT');
    expect(getCellData(cd02, nist600).status).toBe('PENDING');
    expect(getCellData(cd08, sec17a4).status).toBe('NOT_APPLICABLE');

    const nonCompliantDomains = filterControlDomains(CONTROL_DOMAINS, FRAMEWORKS, 'ALL', 'NON_COMPLIANT');
    expect(nonCompliantDomains.some(d => d.id === 'CD-04')).toBe(true);
    expect(nonCompliantDomains.some(d => d.id === 'CD-01')).toBe(false);
  });

  it('evaluates OPA-Rego policy predicates deterministically for passing and failing inputs', () => {
    const passResult = evaluateRegoPolicySnippet({
      controlDomain: 'CD-03',
      merkleLeafValid: true,
      pqcAlgorithm: 'ML-DSA-65',
      driftDelta: 0.025,
      rteeAttestation: true,
    });
    expect(passResult.allow).toBe(true);
    expect(passResult.violationDetected).toBe(false);

    const failResult = evaluateRegoPolicySnippet({
      controlDomain: 'CD-04',
      merkleLeafValid: false,
      pqcAlgorithm: 'ML-DSA-65',
      driftDelta: 0.068,
      rteeAttestation: false,
    });
    expect(failResult.allow).toBe(false);
    expect(failResult.violationDetected).toBe(true);
    expect(failResult.reasons.length).toBeGreaterThanOrEqual(3);
  });

  it('renders all 5 Compliance Matrix StatusBadge styles cleanly', () => {
    const statuses = ['COMPLIANT', 'PARTIAL', 'NON_COMPLIANT', 'PENDING', 'NOT_APPLICABLE'] as const;
    render(
      React.createElement(
        'div',
        null,
        statuses.map(s => React.createElement(StatusBadge, { key: s, status: s }))
      )
    );

    expect(screen.getByText('COMPLIANT')).toBeTruthy();
    expect(screen.getByText('PARTIAL')).toBeTruthy();
    expect(screen.getByText('NON COMPLIANT')).toBeTruthy();
    expect(screen.getByText('PENDING')).toBeTruthy();
    expect(screen.getByText('NOT APPLICABLE')).toBeTruthy();
  });

  it('renders ComplianceMatrixPage, filters rows, expands sub-controls, opens cell DetailDrawer, and simulates OPA-Rego check', () => {
    render(
      React.createElement(
        MemoryRouter,
        null,
        React.createElement(GovernanceProvider, null, React.createElement(ComplianceMatrixPage))
      )
    );

    expect(screen.getByText('20 Frameworks Displayed')).toBeTruthy();

    // Expand/collapse sub-controls on CD-02
    const cd02Toggle = screen.getByRole('button', { name: 'Toggle sub-controls for CD-02' });
    fireEvent.click(cd02Toggle);
    expect(screen.getByText(new RegExp(SUB_CONTROLS_BY_DOMAIN['CD-02'][0].id))).toBeTruthy();

    // Filter to EU AI Act only
    const fwSelect = screen.getByLabelText('Filter Matrix by Framework');
    fireEvent.change(fwSelect, { target: { value: 'EU_AI_ACT' } });
    expect(screen.getByText('1 Frameworks Displayed')).toBeTruthy();

    // Filter to CD-04 domain only
    const domainSelect = screen.getByLabelText('Filter Matrix by Control Domain');
    fireEvent.change(domainSelect, { target: { value: 'CD-04' } });

    // Open cell detail drawer
    const inspectCells = screen.getAllByTitle('Click to inspect OSCAL mapping & OPA policy');
    expect(inspectCells.length).toBeGreaterThan(0);
    fireEvent.click(inspectCells[0]);

    expect(screen.getByText('Interactive OPA-Rego Policy Check')).toBeTruthy();
    expect(screen.getByText('OSCAL-CTRL-CD-04-EUAIAct')).toBeTruthy();

    // Toggle RTEE attestation checkbox & adjust drift to pass policy
    const driftInput = screen.getByLabelText('input.drift_delta');
    fireEvent.change(driftInput, { target: { value: '0.02' } });
    const rteeCheckbox = screen.getByLabelText('rtee_attestation') as HTMLInputElement;
    if (!rteeCheckbox.checked) {
      fireEvent.click(rteeCheckbox);
    }

    fireEvent.click(screen.getByRole('button', { name: /Simulate OPA-Rego Check/i }));
    expect(within(document.body).getByText('Verdict: ALLOW (COMPLIANT)')).toBeTruthy();

    // Test new Compliance Standard and Severity Level advanced filters + Reset Filters
    const resetBtn = screen.getByTestId('reset-compliance-filters-btn');
    fireEvent.click(resetBtn);
    expect(screen.getByText('20 Frameworks Displayed')).toBeTruthy();

    const stdSelect = screen.getByTestId('filter-compliance-standard');
    fireEvent.change(stdSelect, { target: { value: 'ISO_42001' } });
    expect(screen.getByText('4 Frameworks Displayed')).toBeTruthy();

    const sevSelect = screen.getByTestId('filter-compliance-severity');
    fireEvent.change(sevSelect, { target: { value: 'CRITICAL' } });
    const matrixTable = screen.getByRole('table');
    expect(within(matrixTable).queryByText(/CD-01:/)).toBeNull();
    expect(within(matrixTable).getByText(/CD-04:/)).toBeTruthy();

    fireEvent.click(screen.getByTestId('reset-compliance-filters-btn'));
    expect(screen.getByText('20 Frameworks Displayed')).toBeTruthy();
  });
});

