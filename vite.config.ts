import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Relative paths, so the built page works at any address, including GitHub Pages.
  base: './',
  plugins: [react()],
  worker: { format: 'iife' },
  test: { include: ['tests/**/*.test.ts'], testTimeout: 60_000 },
})
