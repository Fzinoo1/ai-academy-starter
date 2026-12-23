import js from '@eslint/js';
import globals from 'globals';

export default [
  js.configs.recommended,
  { files: ['site/js/**/*.js'], languageOptions: { globals: globals.browser } },
  { files: ['scripts/**/*.js', 'tests/**/*.js', '*.config.js'], languageOptions: { globals: globals.node } },
  { files: ['tests/browser/**/*.js', 'scripts/screenshots.js'], languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  { rules: { eqeqeq: 'error', 'prefer-const': 'error', 'no-var': 'error' } }
];
