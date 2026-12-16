import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

// Flat ESLint configuration enforcing CI Trust Backbone determinism & Firestore security rules
export default [
  {
    ignores: ['dist/**/*'],
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-properties': [
        'error',
        {
          object: 'Math',
          property: 'random',
          message:
            'Non-deterministic Math.random() is prohibited in GIEN supervisory telemetry. Use src/utils/prng.ts (createSeededRng / defaultDeterministicRng / seededHex).',
        },
      ],
    },
  },
  firebaseRulesPlugin.configs['flat/recommended'],
];
