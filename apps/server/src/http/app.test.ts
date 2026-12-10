import { createApp } from './app'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  return { app: createApp(database), database }
}

function cookie(response: Response) {
  return response.headers.get('set-cookie')?.split(';')[0] ?? ''
}

const jsonHeaders = { 'content-type': 'application/json' }

async function signup(app: ReturnType<typeof createApp>, email = 'a@a.fr', password = 'abcde') {
  return app.request('/api/auth/signup', {
    method: 'POST',
    headers: jsonHeaders,
    body: JSON.stringify({ email, password })
  })
}

describe('auth API', () => {
  it('creates a cookie with the required attributes and lists an empty owned library', async () => {
    const { app } = setup()
    const response = await signup(app)
    const session = cookie(response)

    expect(response.status).toBe(201)
    expect(response.headers.get('set-cookie')).toContain('HttpOnly')
    expect(response.headers.get('set-cookie')).toContain('SameSite=Lax')
    expect((await app.request('/api/me', { headers: { cookie: session } })).status).toBe(200)
    expect((await app.request('/api/cvs', { headers: { cookie: session } })).status).toBe(200)
  })

  it('rejects duplicate email regardless of case', async () => {
    const { app } = setup()

    expect((await signup(app, 'A@A.FR')).status).toBe(201)
    const duplicate = await signup(app, 'a@a.fr')

    expect(duplicate.status).toBe(409)
    expect(await duplicate.json()).toEqual({ error: { code: 'CONFLICT', message: 'Cette adresse e-mail est déjà utilisée' } })
  })

  it('rejects a four-character password and accepts five characters', async () => {
    const { app } = setup()

    const short = await signup(app, 'short@a.fr', 'abcd')
    const accepted = await signup(app, 'five@a.fr', 'abcde')

    expect(short.status).toBe(400)
    expect((await short.json()).error.code).toBe('VALIDATION')
    expect(accepted.status).toBe(201)
  })

  it('rejects an invalid email with a validation message', async () => {
    const { app } = setup()
    const response = await signup(app, 'not-an-email')

    expect(response.status).toBe(400)
    expect((await response.json()).error.message).toBe('Adresse e-mail invalide')
  })

  it('logs in with valid credentials', async () => {
    const { app } = setup()
    await signup(app, 'login@a.fr', 'abcde')
    const response = await app.request('/api/auth/login', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email: 'login@a.fr', password: 'abcde' })
    })

    expect(response.status).toBe(200)
    expect(response.headers.get('set-cookie')).toContain('flowcv_session=')
  })

  it('uses the same unauthorized response for bad and unknown credentials', async () => {
    const { app } = setup()
    await signup(app, 'known@a.fr', 'abcde')
    const bad = await app.request('/api/auth/login', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email: 'known@a.fr', password: 'wrong' })
    })
    const unknown = await app.request('/api/auth/login', {
      method: 'POST',
      headers: jsonHeaders,
      body: JSON.stringify({ email: 'unknown@a.fr', password: 'wrong' })
    })

    expect(bad.status).toBe(401)
    expect(unknown.status).toBe(401)
    expect(await bad.json()).toEqual(await unknown.json())
  })

  it('removes a session on logout and rejects the old cookie', async () => {
    const { app, database } = setup()
    const session = cookie(await signup(app))

    const logout = await app.request('/api/auth/logout', { method: 'POST', headers: { cookie: session } })
    const replay = await app.request('/api/me', { headers: { cookie: session } })
    const rows = database.$client.prepare('SELECT id FROM sessions').all()

    expect(logout.status).toBe(204)
    expect(replay.status).toBe(401)
    expect(rows).toHaveLength(0)
  })

  it('rejects protected routes without a session', async () => {
    const { app } = setup()

    expect((await app.request('/api/me')).status).toBe(401)
    expect((await app.request('/api/cvs')).status).toBe(401)
  })

  it('rejects an expired session', async () => {
    const { app, database } = setup()
    const session = cookie(await signup(app))
    const id = session.split('=')[1]

    database.$client.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?').run('2000-01-01T00:00:00.000Z', id)

    expect((await app.request('/api/me', { headers: { cookie: session } })).status).toBe(401)
  })

  it('creates, lists, and revokes an agent access without returning the token again', async () => {
    const { app } = setup()
    const session = cookie(await signup(app))
    const created = await app.request('/api/agent-tokens', {
      method: 'POST',
      headers: { cookie: session, ...jsonHeaders },
      body: JSON.stringify({ client: 'Claude Code' })
    })
    const createdBody = await created.json() as { access: { id: string }; token: string; mcpUrl: string }
    expect(createdBody.mcpUrl).toMatch(/\/mcp$/)
    const listed = await app.request('/api/agent-tokens', { headers: { cookie: session } })
    const listBody = await listed.json() as { accesses: Array<Record<string, unknown>> }
    const revoked = await app.request(`/api/agent-tokens/${createdBody.access.id}/revoke`, {
      method: 'POST',
      headers: { cookie: session }
    })

    expect(created.status).toBe(201)
    expect(createdBody.token).toMatch(/^fcv_/)
    expect(listed.status).toBe(200)
    expect(listBody.accesses[0]).not.toHaveProperty('token')
    expect(revoked.status).toBe(200)
    expect((await revoked.json()).access.revokedAt).toBeTruthy()
  })
})
