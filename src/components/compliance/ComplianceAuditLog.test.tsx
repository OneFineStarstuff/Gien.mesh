import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ComplianceAuditLog } from './ComplianceAuditLog.tsx';

describe('ComplianceAuditLog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-audit-json');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('exports a cryptographically signed verifiable JSON audit summary and displays verification status', () => {
    render(<ComplianceAuditLog />);

    const exportBtn = screen.getByTestId('export-verifiable-audit-json');
    fireEvent.click(exportBtn);

    const panel = screen.getByTestId('audit-json-verification-panel');
    expect(panel).toBeTruthy();
    expect(screen.getByText(/VERIFIED \(ML-DSA-65\)/i)).toBeTruthy();
    expect(screen.getByText(/ML-DSA-65 signature and Merkle-DAG SHA3-256 chain root verified cleanly/i)).toBeTruthy();
    expect(screen.getByText(/DAG CID:/i)).toBeTruthy();
  });
});
