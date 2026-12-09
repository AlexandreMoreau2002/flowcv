import { resolve } from 'node:path'

export const config = {
  port: Number(process.env.FLOWCV_PORT ?? 8787),
  dataDir: resolve(process.env.FLOWCV_DATA_DIR ?? './data'),
  sessionDays: Number(process.env.FLOWCV_SESSION_DAYS ?? 30)
}
