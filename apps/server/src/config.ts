import { resolve } from 'node:path'

export const config = {
  port: Number(process.env.FLOWCV_PORT ?? 8787),
  dataDir: resolve(process.env.FLOWCV_DATA_DIR ?? './data'),
  webUrl: process.env.FLOWCV_WEB_URL ?? 'http://localhost:5173',
  sessionDays: Number(process.env.FLOWCV_SESSION_DAYS ?? 30)
}
