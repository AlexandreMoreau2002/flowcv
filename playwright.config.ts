import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { mkdtempSync } from 'node:fs'
import { defineConfig, devices } from '@playwright/test'

// Workers inherit the runner's env, so the temp data dir is created only once per run.
process.env.FLOWCV_E2E_DATA_DIR ??= mkdtempSync(join(tmpdir(), 'flowcv-e2e-'))
const dataDir = process.env.FLOWCV_E2E_DATA_DIR

export default defineConfig({
  testDir: './e2e',
  timeout: 30_000,
  globalSetup: './e2e/global-setup.ts',
  globalTeardown: './e2e/global-teardown.ts',
  use: { baseURL: 'http://127.0.0.1:5173', locale: 'fr-FR', ...devices['Desktop Chrome'] },
  webServer: [
    {
      command: 'npm run start -w apps/server',
      url: 'http://127.0.0.1:8787/api/me',
      reuseExistingServer: false,
      timeout: 30_000,
      env: { FLOWCV_PORT: '8787', FLOWCV_DATA_DIR: dataDir, FLOWCV_WEB_URL: 'http://127.0.0.1:5173' }
    },
    {
      command: 'npm run build -w apps/web && npm run preview -w apps/web',
      url: 'http://127.0.0.1:5173',
      reuseExistingServer: false,
      timeout: 60_000
    }
  ]
})
