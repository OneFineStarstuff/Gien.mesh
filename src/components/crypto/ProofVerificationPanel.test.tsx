import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { GovernanceProvider } from '../../context/GovernanceContext.tsx';
import { ProofVerificationPanel } from './ProofVerificationPanel.tsx';

describe('ProofVerificationPanel', () => {
  it('verifies a loaded valid zk-SNARK artifact and rejects tampered artifacts against GovernanceContext', () => {
    render(
      <GovernanceProvider>
        <ProofVerificationPanel isOpen={true} onClose={() => {}} />
      </GovernanceProvider>
    );

    expect(screen.getByTestId('proof-verification-panel')).toBeTruthy();
    expect(screen.getByTestId('proof-panel-active-policy').textContent).toContain('Phase VI-δ');

    fireEvent.click(screen.getByTestId('load-sample-valid-proof'));
    expect(screen.getByTestId('zk-proof-verification-result').textContent).toContain('VERIFIED');

    fireEvent.click(screen.getByTestId('load-sample-tampered-proof'));
    expect(screen.getByTestId('zk-proof-verification-result').textContent).toContain('INVALID_ARTIFACT');
  });
});
