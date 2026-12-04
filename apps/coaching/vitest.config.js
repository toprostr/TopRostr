import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    coverage: {
      provider: 'v8',
      reporter: [['text', { skipFull: false }], 'text-summary'],
      include: ['src/**/*.{js,jsx}', 'api/**/*.js', 'site-build.js', 'vite.config.js'],
      exclude: ['**/*.test.{js,jsx}', 'src/test/**'],
      thresholds: {
        lines: 80,
        statements: 80,
        functions: 80,
        branches: 80,
      },
    },
  },
})
