import { describe, it, expect } from 'vitest';
import { ROLES_CONFIG, hasPermission, getRoleConfig, canAccessRoute } from './rbac.ts';

describe('RBAC permissions & role definitions', () => {
  it('defines distinct role metadata for Regulator, Engineer, Executive, Educational Researcher, and Financial Institution', () => {
    expect(ROLES_CONFIG.REGULATOR.shortLabel).toBe('Regulator');
    expect(ROLES_CONFIG.ENGINEER.shortLabel).toBe('Engineer');
    expect(ROLES_CONFIG.EXECUTIVE.shortLabel).toBe('Executive');
    expect(ROLES_CONFIG.RESEARCHER.shortLabel).toBe('Education / Research');
    expect(ROLES_CONFIG.FINANCIAL_INSTITUTION.shortLabel).toBe('Financial Institution');
  });

  it('enforces least-privilege separation across stakeholder roles', () => {
    // Regulator can inspect unredacted ledger & export supervisory packages
    expect(hasPermission('REGULATOR', 'VIEW_UNREDACTED_AUDIT_LEDGER')).toBe(true);
    expect(hasPermission('REGULATOR', 'EXPORT_SUPERVISORY_PACKAGES')).toBe(true);
    expect(hasPermission('REGULATOR', 'VIEW_HARDWARE_TEE_QUOTES')).toBe(false);

    // Governance Engineer has enclave & raw drift permissions, not financial exposure $bln
    expect(hasPermission('ENGINEER', 'VIEW_HARDWARE_TEE_QUOTES')).toBe(true);
    expect(hasPermission('ENGINEER', 'AUTO_REMEDIATE_DEVIATIONS')).toBe(true);
    expect(hasPermission('ENGINEER', 'VIEW_FINANCIAL_EXPOSURE_BLN')).toBe(false);

    // Executive has financial exposure & solvency view, not unredacted audit ledger
    expect(hasPermission('EXECUTIVE', 'VIEW_FINANCIAL_EXPOSURE_BLN')).toBe(true);
    expect(hasPermission('EXECUTIVE', 'VIEW_UNREDACTED_AUDIT_LEDGER')).toBe(false);

    // Educational Researcher cannot arm kill-switch or trigger containment
    expect(hasPermission('RESEARCHER', 'VIEW_CONSTITUTIONAL_TLA_PROOFS')).toBe(true);
    expect(hasPermission('RESEARCHER', 'ARM_KILL_SWITCH')).toBe(false);
    expect(hasPermission('RESEARCHER', 'TRIGGER_EMERGENCY_CONTAINMENT')).toBe(false);
  });

  it('enforces route-level access control per role', () => {
    expect(canAccessRoute('REGULATOR', '/submission-packages')).toBe(true);
    expect(canAccessRoute('ENGINEER', '/compliance-scanner')).toBe(true);
    expect(canAccessRoute('ENGINEER', '/submission-packages')).toBe(false);
    expect(canAccessRoute('EXECUTIVE', '/dashboard')).toBe(true);
    expect(canAccessRoute('EXECUTIVE', '/cryptographic-integrity')).toBe(false);
    expect(canAccessRoute('RESEARCHER', '/constitutional')).toBe(true);
    expect(canAccessRoute('RESEARCHER', '/compliance-scanner')).toBe(false);
  });

  it('falls back to REGULATOR role config when given an unknown role', () => {
    // @ts-expect-error testing runtime fallback for invalid role string
    const fallback = getRoleConfig('UNKNOWN_ROLE');
    expect(fallback.id).toBe('REGULATOR');
  });
});
