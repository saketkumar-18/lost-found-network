import nextCoreWebVitals from 'eslint-config-next/core-web-vitals';
import prettier from 'eslint-config-prettier';
import tsPlugin from '@typescript-eslint/eslint-plugin';

const base = [
  ...nextCoreWebVitals,
  prettier,
  {
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      'no-console': ['warn', { allow: ['warn', 'error'] }],
      // React Compiler-era rule that flags valid async fetch patterns in effects.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    ignores: [
      'node_modules/**',
      '.next/**',
      'dist/**',
      'coverage/**',
      'test-results/**',
      'playwright-report/**',
      'public/sw.js',
      'public/uploads/**',
      'scripts/**',
      'prisma/seed.ts',
      'src/generated/**',
      'tests/**',
      'next.config.ts',
      'vitest.config.ts',
      'vitest.integration.config.ts',
      'playwright.config.ts',
      'next-env.d.ts',
    ],
  },
];

export default base;
