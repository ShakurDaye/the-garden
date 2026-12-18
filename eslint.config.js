import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['node_modules/**', 'screenshots/**', 'test-results/**', 'src/vendor/**'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.browser } },
    rules: {
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none', ignoreRestSiblings: true },
      ],
      'no-empty': ['error', { allowEmptyCatch: true }],
      'no-import-assign': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/app/router.js', '**/app/registry.js', '**/app/events.js'],
              message: 'Features must not import the app layer (prevents circular dependencies).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/app/**/*.js', 'src/main.js'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['tests/**/*.js', 'scripts/**/*.mjs', 'eslint.config.js'],
    languageOptions: { ecmaVersion: 2023, sourceType: 'module', globals: { ...globals.node } },
    rules: { 'no-unused-vars': ['error', { ignoreRestSiblings: true }] },
  },
];
