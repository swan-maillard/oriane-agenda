import js from '@eslint/js'
import vuejsAccessibility from 'eslint-plugin-vuejs-accessibility'
import pluginVue from 'eslint-plugin-vue'
import prettier from 'eslint-config-prettier'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/target/**',
      '**/gen/**',
      '**/dist-desktop/**',
      '**/node_modules/**',
      '**/coverage/**',
      '**/playwright-report/**',
      '**/test-results/**',
      'docs/references/**',
      '.local/**',
      '.claude/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  ...vuejsAccessibility.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
    rules: {
      // A label linked by `for` is enough (RGAA 11.1); nesting is not required too.
      'vuejs-accessibility/label-has-for': ['error', { required: { some: ['nesting', 'id'] } }],
      // Optional typed props are `undefined` by design (Vue 3.5 props destructure).
      'vue/require-default-prop': 'off',
    },
  },
  prettier,
  {
    files: ['**/*.{ts,vue}'],
    languageOptions: { globals: { ...globals.browser } },
  },
  {
    files: ['**/*.{js,mjs}', 'app/*.ts', 'app/e2e/**', 'desktop/**'],
    languageOptions: { globals: { ...globals.node } },
  },
)
