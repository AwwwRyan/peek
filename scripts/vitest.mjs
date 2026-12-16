// Windows: if the shell's drive letter casing (e: vs E:) differs from Node's canonical path, Vitest loads
// itself twice and fails with "failed to find the runner". Normalise the cwd, then run the Vitest CLI.
import { realpathSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

process.chdir(realpathSync.native(process.cwd()))
await import(pathToFileURL(realpathSync.native('node_modules/vitest/vitest.mjs')).href)
