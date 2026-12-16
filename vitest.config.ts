import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: [
      'src/**/*.spec.{ts,tsx}',
      'src/tests/**/*.test.{ts,tsx}',
      'src/components/**/*.test.{ts,tsx}',
      'src/context/**/*.test.{ts,tsx}',
      'src/utils/telemetrySimulationEngine.test.ts',
      'src/utils/rbac.test.ts',
      'src/utils/auditSummarySigner.test.ts',
    ],
  },
});
