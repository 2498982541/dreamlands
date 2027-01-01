import { defineConfig } from 'vitest/config'

export default defineConfig({
  publicDir: 'build/assets',
  server: { host: '127.0.0.1', port: Number(process.env.PORT ?? 41800), strictPort: true },
  test: { pool: 'threads', maxWorkers: 2, isolate: false },
})
