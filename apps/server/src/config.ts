import { resolve } from 'node:path'

const port = Number(process.env.FLOWCV_PORT ?? 8787)

export const config = {
  port,
  dataDir: resolve(process.env.FLOWCV_DATA_DIR ?? './data'),
  webUrl: process.env.FLOWCV_WEB_URL ?? 'http://localhost:5173',
  mcpUrl: process.env.FLOWCV_MCP_URL ?? `http://localhost:${port}/mcp`,
  sessionDays: Number(process.env.FLOWCV_SESSION_DAYS ?? 30)
}
