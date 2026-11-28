import { defineConfig } from 'vitest/config'
import { loadEnv } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const basePath = env.VITE_BASE_PATH || '/'

  return {
    base: basePath,
    plugins: [react()],
    server: {
      proxy: {
        [`${basePath.replace(/\/$/, '')}/api`]: {
          target: 'http://localhost:3001',
          rewrite: (path) => path.replace(basePath.replace(/\/$/, ''), ''),
        },
      },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html'],
        include: ['src/components/**/*.tsx'],
        exclude: ['**/*.test.tsx'],
        thresholds: {
          lines: 60,
          statements: 60,
          functions: 60,
          branches: 60,
        },
      },
    },
  }
})
