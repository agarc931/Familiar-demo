import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(dirname, './src'),
      // 'server-only' makes the Next.js build fail if browser code imports a
      // server file. Outside Next.js it always throws, so tests skip it.
      'server-only': path.resolve(dirname, 'node_modules/server-only/empty.js'),
    },
  },
  test: {
    environment: 'node',
    include: ['{src,evals}/**/__tests__/**/*.test.ts'],
  },
})
