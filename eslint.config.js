import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    rules: {
      // AI responses are untyped JSON by nature, and the resume model is
      // `any` throughout — warn instead of error so new `any`s stay
      // visible without blocking `npm run lint`.
      '@typescript-eslint/no-explicit-any': 'warn',
      // `_`-prefixed args are intentionally unused (e.g. Express error
      // handlers require the 4th `_next` arg to be recognised as such).
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
    },
  },
])
