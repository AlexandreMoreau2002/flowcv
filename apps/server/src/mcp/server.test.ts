import { createApp } from '../http/app'
import { createCv } from '../domain/cvs'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'
import { createAgentToken } from '../domain/agentTokens'

const databases: ReturnType<typeof createDatabase>[] = []
const camille = { id: 'camille', email: 'camille@exemple.fr' }
const louis = { id: 'louis', email: 'louis@exemple.fr' }

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const createdAt = new Date().toISOString()
  const insertUser = database.$client.prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
  insertUser.run(camille.id, camille.email, 'unused', createdAt)
  insertUser.run(louis.id, louis.email, 'unused', createdAt)
  const camilleCv = createCv(database, camille)
  const louisCv = createCv(database, louis)
  const access = createAgentToken(database, camille, 'Claude Code')
  return { app: createApp(database), database, access, camilleCv, louisCv }
}

async function mcp(app: ReturnType<typeof createApp>, token: string | undefined, message: unknown) {
  const headers: Record<string, string> = {
    accept: 'application/json, text/event-stream',
    'content-type': 'application/json'
  }
  if (token) headers.authorization = `Bearer ${token}`
  const response = await app.request('/mcp', { method: 'POST', headers, body: JSON.stringify(message) })
  return { response, body: await response.json() as Record<string, any> }
}

const initialize = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'test-client', version: '1.0.0' }
  }
}

describe('MCP server', () => {
  it('rejects missing and unknown bearer tokens before MCP processing', async () => {
    const { app } = setup()

    const missing = await mcp(app, undefined, initialize)
    const unknown = await mcp(app, 'fcv_unknown', initialize)

    expect(missing.response.status).toBe(401)
    expect(missing.body).toEqual({ error: { code: 'UNAUTHORIZED', message: 'Un jeton agent est requis' } })
    expect(unknown.response.status).toBe(401)
    expect(unknown.body.error.code).toBe('UNAUTHORIZED')
  })

  it('initializes and exposes only the two read tools', async () => {
    const { app, access } = setup()
    const initialized = await mcp(app, access.token, initialize)
    const tools = await mcp(app, access.token, { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })

    expect(initialized.response.status).toBe(200)
    expect(tools.response.status).toBe(200)
    expect(tools.body.result.tools.map((tool: { name: string }) => tool.name)).toEqual(['list_cvs', 'get_cv'])
  })

  it('lists owned CVs and reads a current CV as JSON text', async () => {
    const { app, access, camilleCv } = setup()
    const list = await mcp(app, access.token, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_cvs', arguments: {} } })
    const read = await mcp(app, access.token, { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: camilleCv.id } } })
    const listed = JSON.parse(list.body.result.content[0].text) as Array<Record<string, unknown>>
    const document = JSON.parse(read.body.result.content[0].text) as Record<string, any>

    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({ id: camilleCv.id, title: 'CV de base', type: 'base', currentRevision: 1 })
    expect(listed[0].link).toBe(`http://localhost:5173/cv/${camilleCv.id}`)
    expect(document).toMatchObject({ id: camilleCv.id, revision: { number: 1 }, link: `http://localhost:5173/cv/${camilleCv.id}` })
    expect(document.document).toBeTruthy()
  })

  it('returns the same not-found tool error for another owner CV and an unknown CV', async () => {
    const { app, access, louisCv } = setup()
    const other = await mcp(app, access.token, { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: louisCv.id } } })
    const unknown = await mcp(app, access.token, { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: 'unknown' } } })

    expect(other.body.result).toMatchObject({ isError: true, content: [{ text: 'Ce CV est introuvable' }] })
    expect(unknown.body.result).toEqual(other.body.result)
  })

  it('rejects the next call after revocation', async () => {
    const { app, access, database } = setup()
    const user = { id: camille.id, email: camille.email }
    const initialized = await mcp(app, access.token, initialize)
    const revoke = database.$client.prepare('UPDATE agent_tokens SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), access.access.id)
    const call = await mcp(app, access.token, { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'list_cvs', arguments: {} } })

    expect(initialized.response.status).toBe(200)
    expect(revoke.changes).toBe(1)
    expect(user.email).toBe('camille@exemple.fr')
    expect(call.response.status).toBe(401)
    expect(call.body.error.code).toBe('UNAUTHORIZED')
  })
})
