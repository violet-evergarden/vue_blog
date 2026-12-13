import js from '@eslint/js'
import skipFormatting from '@vue/eslint-config-prettier/skip-formatting'
import { defineConfig, globalIgnores } from 'eslint/config'
import pluginVue from 'eslint-plugin-vue'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist/**', '.ssr/**', 'node_modules/**']),

  js.configs.recommended,
  tseslint.configs.recommended,
  pluginVue.configs['flat/recommended'],

  {
    name: 'blog/vue',
    files: ['**/*.vue'],
    languageOptions: {
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      // 未定义变量由 TypeScript 负责检查
      'no-undef': 'off',
    },
  },

  {
    name: 'blog/pages',
    files: ['src/pages/**/*.vue'],
    rules: {
      // 页面组件沿用 Home / About 这类单单词命名
      'vue/multi-word-component-names': 'off',
    },
  },

  // 关闭与 Prettier 冲突的格式化规则
  skipFormatting,
])
