import { networkInterfaces } from 'node:os'
import { spawn } from 'node:child_process'

function firstLanIpv4() {
  for (const addresses of Object.values(networkInterfaces())) {
    for (const address of addresses ?? []) {
      if (address.family === 'IPv4' && !address.internal) return address.address
    }
  }
  return null
}

const ip = firstLanIpv4()
if (!ip) {
  console.error('Aucune adresse IPv4 locale non interne n’a été trouvée.')
  process.exit(1)
}

const environment = {
  ...process.env,
  FLOWCV_WEB_URL: `http://${ip}:5173`,
  FLOWCV_MCP_URL: 'http://localhost:8787/mcp'
}

console.log(`URL téléphone : http://${ip}:5173`)

const processes = [
  spawn('npm', ['run', 'dev', '-w', 'apps/server'], { env: environment, stdio: 'inherit' }),
  spawn('npm', ['run', 'dev', '-w', 'apps/web', '--', '--host'], { env: environment, stdio: 'inherit' })
]

let shuttingDown = false
function shutdown(signal) {
  if (shuttingDown) return
  shuttingDown = true
  for (const child of processes) child.kill(signal)
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))

for (const child of processes) {
  child.on('exit', (code, signal) => {
    if (!shuttingDown) {
      shutdown('SIGTERM')
      process.exitCode = code ?? (signal ? 1 : 0)
    }
  })
}
