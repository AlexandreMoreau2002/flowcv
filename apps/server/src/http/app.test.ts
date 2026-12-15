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
    expect(await duplicate.json()).toEqual({ error: { code: 'CONFLICT', reason: 'emailTaken', message: 'Cette adresse e-mail est déjà utilisée' } })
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

  it('updates the profile and changes the password while keeping the current session', async () => {
    const { app, database } = setup()
    const session = cookie(await signup(app, 'profile@a.fr', 'abcde'))
    const profile = await app.request('/api/me', { headers: { cookie: session } })
    const profileBody = await profile.json() as { user: { id: string; name: string | null } }
    const updated = await app.request('/api/me', {
      method: 'PATCH',
      headers: { cookie: session, ...jsonHeaders },
      body: JSON.stringify({ name: 'Alexandre', email: 'profile-new@a.fr' })
    })
    const changed = await app.request('/api/me/password', {
      method: 'POST',
      headers: { cookie: session, ...jsonHeaders },
      body: JSON.stringify({ currentPassword: 'abcde', newPassword: 'new-password' })
    })
    const oldLogin = await app.request('/api/auth/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: 'profile-new@a.fr', password: 'abcde' }) })
    const newLogin = await app.request('/api/auth/login', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: 'profile-new@a.fr', password: 'new-password' }) })

    expect(profileBody.user).toMatchObject({ name: null })
    expect(updated.status).toBe(200)
    expect((await updated.json()).user).toMatchObject({ id: profileBody.user.id, name: 'Alexandre', email: 'profile-new@a.fr' })
    expect(changed.status).toBe(204)
    expect((await app.request('/api/me', { headers: { cookie: session } })).status).toBe(200)
    expect(oldLogin.status).toBe(401)
    expect(newLogin.status).toBe(200)
    expect(database.$client.prepare('SELECT id FROM sessions').all()).toHaveLength(2)
  })

  it('validates profile and password inputs', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'validation@a.fr', 'abcde'))
    const invalidEmail = await app.request('/api/me', { method: 'PATCH', headers: { cookie: session, ...jsonHeaders }, body: JSON.stringify({ name: '', email: 'not-an-email' }) })
    const longName = await app.request('/api/me', { method: 'PATCH', headers: { cookie: session, ...jsonHeaders }, body: JSON.stringify({ name: 'a'.repeat(81), email: 'validation@a.fr' }) })
    const wrongPassword = await app.request('/api/me/password', { method: 'POST', headers: { cookie: session, ...jsonHeaders }, body: JSON.stringify({ currentPassword: 'wrong', newPassword: 'new-password' }) })
    const shortPassword = await app.request('/api/me/password', { method: 'POST', headers: { cookie: session, ...jsonHeaders }, body: JSON.stringify({ currentPassword: 'abcde', newPassword: 'abcd' }) })

    expect(invalidEmail.status).toBe(400)
    expect(longName.status).toBe(400)
    expect(wrongPassword.status).toBe(400)
    expect((await wrongPassword.json()).error.message).toBe('Le mot de passe actuel est incorrect')
    expect(shortPassword.status).toBe(400)
  })

  it('does not enumerate reset accounts and logs only known reset links', async () => {
    const logs: string[] = []
    const { database } = setup()
    const loggedApp = createApp(database, { log: (message) => logs.push(message) })
    await signup(loggedApp, 'known-reset@a.fr', 'abcde')
    const known = await loggedApp.request('/api/auth/password-reset', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: 'known-reset@a.fr' }) })
    const unknown = await loggedApp.request('/api/auth/password-reset', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: 'unknown-reset@a.fr' }) })

    expect(known.status).toBe(202)
    expect(unknown.status).toBe(202)
    expect(await known.json()).toEqual(await unknown.json())
    expect(logs).toHaveLength(1)
    expect(logs[0]).toMatch(/Lien de réinitialisation pour known-reset@a\.fr : .*\/reinitialiser\?jeton=/)
  })

  it('rejects a reset token after it was used', async () => {
    const logs: string[] = []
    const { database } = setup()
    const app = createApp(database, { log: (message) => logs.push(message) })
    const session = cookie(await signup(app, 'confirm@a.fr', 'abcde'))
    await app.request('/api/auth/password-reset', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ email: 'confirm@a.fr' }) })
    const token = logs[0].split('jeton=')[1]
    const first = await app.request('/api/auth/password-reset/confirm', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ token, password: 'new-password' }) })
    const second = await app.request('/api/auth/password-reset/confirm', { method: 'POST', headers: jsonHeaders, body: JSON.stringify({ token, password: 'new-password' }) })

    expect(first.status).toBe(204)
    expect(second.status).toBe(400)
    expect((await second.json()).error.message).toBe('Ce lien n’est plus valable. Demande un nouveau lien.')
    expect((await app.request('/api/me', { headers: { cookie: session } })).status).toBe(401)
  })
})
