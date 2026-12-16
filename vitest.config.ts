import { defineConfig } from 'vitest/config'

// Windows: firebase emulators:exec can start us with a lowercase drive letter, which makes Vitest load itself twice.
export default defineConfig({
  root: process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase()),
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 15000, fileParallelism: false },
})
