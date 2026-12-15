import { createApp } from './app'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

async function session() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const app = createApp(database)
  const signup = await app.request('/api/auth/signup', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: 'langue@a.fr', password: 'abcde' })
  })
  return { app, cookie: signup.headers.get('set-cookie')?.split(';')[0] ?? '' }
}

describe('langue du compte', () => {
  it('suit le navigateur par défaut puis garde le choix', async () => {
    const { app, cookie } = await session()
    expect((await (await app.request('/api/me', { headers: { cookie } })).json()).user.locale).toBeNull()

    const saved = await app.request('/api/me/locale', {
      method: 'PUT',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ locale: 'en' })
    })
    expect(saved.status).toBe(200)
    expect((await (await app.request('/api/me', { headers: { cookie } })).json()).user.locale).toBe('en')
  })

  it('refuse une langue inconnue', async () => {
    const { app, cookie } = await session()
    const response = await app.request('/api/me/locale', {
      method: 'PUT',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ locale: 'de' })
    })
    expect(response.status).toBe(400)
  })
})
