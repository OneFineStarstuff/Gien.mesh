/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  roots: ['<rootDir>/src'],
  testMatch: [
    '<rootDir>/src/context/GovernanceContext.test.tsx',
    '<rootDir>/src/components/dashboard/SystemDiagnostics.test.tsx',
  ],
  transform: {
    '^.+\\.(ts|tsx)$': [
      'ts-jest',
      {
        diagnostics: false,
        tsconfig: {
          target: 'ES2022',
          module: 'CommonJS',
          moduleResolution: 'node',
          jsx: 'react-jsx',
          esModuleInterop: true,
          allowImportingTsExtensions: false,
          noEmit: false,
          strict: true,
          skipLibCheck: true,
          types: ['jest', 'node'],
        },
      },
    ],
  },
  moduleNameMapper: {
    '^vitest$': '<rootDir>/src/tests/jestVitestShim.ts',
    '^(\\.{1,2}/.*)\\.(ts|tsx)$': '$1',
    '\\.(css|less|scss|sass)$': '<rootDir>/src/tests/styleMock.cjs',
  },
  setupFilesAfterEnv: ['<rootDir>/src/tests/jest.setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
};
