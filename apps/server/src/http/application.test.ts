import { createApp } from './app'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

async function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const app = createApp(database)
  const signup = await app.request('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'offre@exemple.fr', password: 'abcde' }) })
  const headers = { cookie: signup.headers.get('set-cookie')?.split(';')[0] ?? '', 'content-type': 'application/json' }
  const { cv } = await (await app.request('/api/cvs', { method: 'POST', headers })).json()
  const put = (path: string, body: unknown) => app.request(`/api/cvs/${cv.id}/${path}`, { method: 'PUT', headers, body: JSON.stringify(body) })
  return { app, cv, put }
}

const requirements = [{ name: 'Python', variants: ['Django'], importance: 'required' }]

describe('PUT /api/cvs/:id/application/requirements', () => {
  it('remplace les exigences de l’offre', async () => {
    const { put } = await setup()
    await put('application', { text: 'Offre fictive' })
    const saved = await put('application/requirements', { requirements })
    expect(saved.status).toBe(200)
    expect((await saved.json()).cv.application).toMatchObject({ text: 'Offre fictive', requirements, requirementsBy: null })
  })

  it('refuse une exigence invalide, un CV sans offre et une session absente', async () => {
    const { app, cv, put } = await setup()
    const missing = await put('application/requirements', { requirements })
    expect(missing.status).toBe(404)
    expect((await missing.json()).error.reason).toBe('applicationNotFound')
    expect((await put('application/requirements', { requirements: [{ name: '', importance: 'required' }] })).status).toBe(400)
    expect((await app.request(`/api/cvs/${cv.id}/application/requirements`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ requirements }) })).status).toBe(401)
  })
})
