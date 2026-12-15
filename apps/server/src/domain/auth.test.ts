import { DomainError } from './errors'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'
import { changePassword, hashPassword, requestPasswordReset, resetPassword, updateProfile } from './auth'

const databases: ReturnType<typeof createDatabase>[] = []
const user = { id: 'alexandre', email: 'alexandre@exemple.fr', name: null, locale: null }

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(user.id, user.email, user.name, 'unused', new Date().toISOString())
  return database
}

describe('auth domain', () => {
  it('updates only the owned profile and rejects another user email', () => {
    const database = setup()
    database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run('other', 'other@exemple.fr', null, 'unused', new Date().toISOString())

    expect(updateProfile(database, user, 'Alexandre', 'new@exemple.fr')).toEqual({ id: user.id, locale: null, name: 'Alexandre', email: 'new@exemple.fr' })
    expect(() => updateProfile(database, user, 'Alexandre', 'other@exemple.fr')).toThrow(DomainError)
  })

  it('keeps the current session and closes other sessions when changing password', () => {
    const database = setup()
    const current = { id: 'current', userId: user.id, expiresAt: '2999-01-01T00:00:00.000Z', createdAt: new Date().toISOString() }
    const other = { id: 'other-session', userId: user.id, expiresAt: '2999-01-01T00:00:00.000Z', createdAt: new Date().toISOString() }
    database.$client.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword('abcde'), user.id)
    database.$client.prepare('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(current.id, current.userId, current.expiresAt, current.createdAt)
    database.$client.prepare('INSERT INTO sessions (id, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)').run(other.id, other.userId, other.expiresAt, other.createdAt)
    expect(() => changePassword(database, user, current.id, 'abcde', 'new-password')).not.toThrow()
    expect(database.$client.prepare('SELECT id FROM sessions').all()).toEqual([{ id: current.id }])
  })

  it('creates a hashed one-time reset token and invalidates the previous one', () => {
    const database = setup()
    const first = requestPasswordReset(database, user.email)
    const second = requestPasswordReset(database, user.email)
    const rows = database.$client.prepare('SELECT token_hash, used_at FROM password_resets').all() as Array<{ token_hash: string; used_at: string | null }>

    expect(first).toBeTruthy()
    expect(second).toBeTruthy()
    expect(rows).toHaveLength(2)
    expect(rows[0].token_hash).not.toContain(first)
    expect(rows[0].used_at).toBeTruthy()
    expect(() => resetPassword(database, first ?? '', 'new-password')).toThrow('Ce lien n’est plus valable. Demande un nouveau lien.')
    expect(() => resetPassword(database, second ?? '', 'new-password')).not.toThrow()
    expect(() => resetPassword(database, second ?? '', 'new-password')).toThrow('Ce lien n’est plus valable. Demande un nouveau lien.')
  })

  it('returns no reset token for an unknown account', () => {
    const database = setup()

    expect(requestPasswordReset(database, 'unknown@exemple.fr')).toBeNull()
  })

  it('rejects an expired reset token', () => {
    const database = setup()
    const token = requestPasswordReset(database, user.email)
    database.$client.prepare('UPDATE password_resets SET expires_at = ?').run('2000-01-01T00:00:00.000Z')

    expect(() => resetPassword(database, token ?? '', 'new-password')).toThrow('Ce lien n’est plus valable. Demande un nouveau lien.')
  })
})
