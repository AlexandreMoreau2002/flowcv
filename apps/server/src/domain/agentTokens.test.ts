import { DomainError } from './errors'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'
import { createAgentToken, authenticateAgentToken, listAgentTokens, revokeAgentToken } from './agentTokens'

const databases: ReturnType<typeof createDatabase>[] = []
const user = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
    database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(user.id, user.email, user.name, 'unused', new Date().toISOString())
  return database
}

describe('agent token domain', () => {
  it('creates a one-time token and stores only its hash', () => {
    const database = setup()
    const result = createAgentToken(database, user, 'Claude Code')
    const row = database.$client.prepare('SELECT token_hash, client FROM agent_tokens').get() as { token_hash: string; client: string }

    expect(result.token).toMatch(/^fcv_[A-Za-z0-9_-]{43}$/)
    expect(result.access.client).toBe('Claude Code')
    expect(row.token_hash).not.toContain(result.token)
    expect(row.client).toBe('Claude Code')
    expect(listAgentTokens(database, user)[0]).not.toHaveProperty('token')
  })

  it('authenticates, records last use, and rejects an unknown or revoked token', () => {
    const database = setup()
    const created = createAgentToken(database, user, 'Codex')
    const authenticated = authenticateAgentToken(database, created.token)
    const used = database.$client.prepare('SELECT last_used_at FROM agent_tokens WHERE id = ?').get(created.access.id) as { last_used_at: string | null }

    expect(authenticated.user).toEqual(user)
    expect(authenticated.access.lastUsedAt).toBeTruthy()
    expect(used.last_used_at).toBe(authenticated.access.lastUsedAt)
    expect(() => authenticateAgentToken(database, 'fcv_unknown')).toThrow(DomainError)

    revokeAgentToken(database, user, created.access.id)
    expect(() => authenticateAgentToken(database, created.token)).toThrow(DomainError)
  })

  it('hides another owner access and makes revocation idempotent', () => {
    const database = setup()
    const other = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }
    database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(other.id, other.email, null, 'unused', new Date().toISOString())
    const created = createAgentToken(database, user, 'Claude Code')

    expect(() => revokeAgentToken(database, other, created.access.id)).toThrow(DomainError)
    const revoked = revokeAgentToken(database, user, created.access.id)
    expect(revokeAgentToken(database, user, created.access.id)).toEqual(revoked)
  })
})
