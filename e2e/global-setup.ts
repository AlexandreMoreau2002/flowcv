import { execFileSync } from 'node:child_process'

// Loads the fictitious accounts into the temporary e2e database.
export default function globalSetup() {
  execFileSync('npm', ['run', 'seed', '-w', 'apps/server'], {
    env: { ...process.env, FLOWCV_DATA_DIR: process.env.FLOWCV_E2E_DATA_DIR },
    stdio: 'ignore'
  })
}
