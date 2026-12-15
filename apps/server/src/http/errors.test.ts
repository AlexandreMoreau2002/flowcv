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
  return createApp(database)
}

describe('erreurs HTTP', () => {
  it('renvoie code, reason et message', async () => {
    const response = await setup().request('/api/me')
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: { code: 'UNAUTHORIZED', reason: 'sessionRequired', message: 'Une session valide est requise' } })
  })

  it('donne le reason invalidInput aux corps invalides', async () => {
    const response = await setup().request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    expect(response.status).toBe(400)
    expect((await response.json()).error.reason).toBe('invalidInput')
  })
})
