// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'node_modules/*', '.expo/*', 'playwright-report/*', 'test-results/*', 'src/types/database.ts'],
  },
  {
    files: ['**/*.test.ts', '**/*.test.tsx', 'jest.setup.js', '__tests__/**'],
    languageOptions: { globals: { jest: 'readonly', describe: 'readonly', it: 'readonly', expect: 'readonly', beforeEach: 'readonly', afterEach: 'readonly', test: 'readonly' } },
  },
  {
    files: ['scripts/**/*.js'],
    languageOptions: { globals: { __dirname: 'readonly', require: 'readonly', process: 'readonly', module: 'writable', console: 'readonly' } },
  },
]);
