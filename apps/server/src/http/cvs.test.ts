import { createApp } from './app'
import { seed } from '../seed/seed'
import { cvs, users } from '../db/schema'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const CAMILLE_CV = '00000000-0000-4000-8000-0000000000a1'
const LOUIS_CV = '00000000-0000-4000-8000-0000000000b1'
const UNKNOWN_CV = '11111111-1111-4111-8111-111111111111'

const databases: ReturnType<typeof createDatabase>[] = []

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  seed(database)
  return { app: createApp(database), database }
}

async function loginAs(app: ReturnType<typeof createApp>, email: string, password: string) {
  const response = await app.request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  return { cookie: response.headers.get('set-cookie')?.split(';')[0] ?? '' }
}

describe('seed', () => {
  it('creates two fictitious accounts and stays idempotent', () => {
    const { database } = setup()

    seed(database)

    expect(database.select().from(users).all()).toHaveLength(2)
    expect(database.select().from(cvs).all()).toHaveLength(3)
  })
})

describe('CV API', () => {
  it('lists only the CVs owned by the signed-in account', async () => {
    const { app } = setup()
    const camille = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const louis = await loginAs(app, 'louis.demo@exemple.fr', 'demo-louis')

    const camilleList = await (await app.request('/api/cvs', { headers: camille })).json()
    const louisList = await (await app.request('/api/cvs', { headers: louis })).json()

    expect(camilleList.cvs.map((cv: { id: string }) => cv.id)).toEqual([
      CAMILLE_CV,
      '00000000-0000-4000-8000-0000000000a2'
    ])
    expect(louisList.cvs.map((cv: { id: string }) => cv.id)).toEqual([LOUIS_CV])
  })

  it('opens an owned CV with its title and validated document', async () => {
    const { app } = setup()
    const camille = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')

    const response = await app.request(`/api/cvs/${CAMILLE_CV}`, { headers: camille })
    const body = await response.json()

    expect(response.status).toBe(200)
    expect(body.cv.title).toBe('CV de base')
    expect(body.cv.document.header.name).toBe('Camille Exemple')
  })

  it('answers 404 NOT_FOUND for another account CV and for an unknown id alike', async () => {
    const { app } = setup()
    const louis = await loginAs(app, 'louis.demo@exemple.fr', 'demo-louis')

    const foreign = await app.request(`/api/cvs/${CAMILLE_CV}`, { headers: louis })
    const unknown = await app.request(`/api/cvs/${UNKNOWN_CV}`, { headers: louis })
    const foreignBody = await foreign.json()

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(foreignBody).toEqual({ error: { code: 'NOT_FOUND', message: 'Ce CV est introuvable' } })
    expect(await unknown.json()).toEqual(foreignBody)
  })

  it('requires a session to open a CV', async () => {
    const { app } = setup()

    const response = await app.request(`/api/cvs/${CAMILLE_CV}`)

    expect(response.status).toBe(401)
  })
})
