import { defineConfig } from 'oxlint'

export default defineConfig({
  categories: { correctness: 'error' },
  rules: { 'typescript/no-explicit-any': 'error', 'no-debugger': 'error' },
  ignorePatterns: [
    '.astro/**',
    '.reference/**',
    '.superpowers/**',
    '.cloudflare/**',
    '.lighthouse/**',
    'dist/**',
    'test-results/**',
    'playwright-report/**',
  ],
})
