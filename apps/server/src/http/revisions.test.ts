import { eq } from 'drizzle-orm'
import { createApp } from './app'
import { seed } from '../seed/seed'
import { createDatabase } from '../db/database'
import { applications, revisions } from '../db/schema'
import { afterEach, describe, expect, it } from 'vitest'

const CAMILLE_CV = '00000000-0000-4000-8000-0000000000a1'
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

async function getCv(app: ReturnType<typeof createApp>, cookie: string, id = CAMILLE_CV) {
  const response = await app.request(`/api/cvs/${id}`, { headers: { cookie } })
  return (await response.json()).cv
}

describe('revision API', () => {
  it('saves n to n+1 while preserving revision n', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const current = await getCv(app, session.cookie)
    const document = { ...current.document, header: { ...current.document.header, name: 'Camille Retouchée' } }

    const response = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: current.revision.id, document })
    })
    const body = await response.json()
    const stored = database.select().from(revisions).where(eq(revisions.cvId, CAMILLE_CV)).all()

    expect(response.status).toBe(201)
    expect(body.cv.revision.number).toBe(2)
    expect(body.cv.document.header.name).toBe('Camille Retouchée')
    expect(stored).toHaveLength(2)
    expect(stored.find((revision) => revision.number === 1)?.document).toContain('Camille Exemple')
  })

  it('rejects a stale base with the current CV and creates no revision', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const current = await getCv(app, session.cookie)
    const first = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: current.revision.id, document: current.document })
    })
    const second = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: current.revision.id, document: current.document })
    })
    const body = await second.json()

    expect(first.status).toBe(201)
    expect(second.status).toBe(409)
    expect(body).toMatchObject({ error: { code: 'CONFLICT', reason: 'staleRevision', message: 'Une autre session a enregistré une révision plus récente.' }, cv: { revision: { number: 2 } } })
    expect(database.select().from(revisions).where(eq(revisions.cvId, CAMILLE_CV)).all()).toHaveLength(2)
  })

  it('replays an idempotency key without creating another revision', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const current = await getCv(app, session.cookie)
    const input = { baseRevisionId: current.revision.id, document: current.document, idempotencyKey: 'save-once' }
    const first = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify(input)
    })
    const second = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ ...input, baseRevisionId: 'stale-after-first' })
    })
    const firstBody = await first.json()
    const secondBody = await second.json()

    expect(first.status).toBe(201)
    expect(second.status).toBe(200)
    expect(secondBody.cv.revision.id).toBe(firstBody.cv.revision.id)
    expect(database.select().from(revisions).where(eq(revisions.cvId, CAMILLE_CV)).all()).toHaveLength(2)
  })

  it('returns the original revision when replayed after a newer revision', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const current = await getCv(app, session.cookie)
    const input = { baseRevisionId: current.revision.id, document: current.document, idempotencyKey: 'replay-old-save' }
    const first = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify(input)
    })
    const firstBody = await first.json()
    const newer = await getCv(app, session.cookie)
    await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: newer.revision.id, document: newer.document, idempotencyKey: 'newer-save' })
    })
    const replay = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify(input)
    })

    expect(replay.status).toBe(200)
    expect((await replay.json()).cv.revision.id).toBe(firstBody.cv.revision.id)
  })

  it('rejects an invalid document without creating a revision', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const current = await getCv(app, session.cookie)
    const response = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: current.revision.id, document: { ...current.document, header: { ...current.document.header, name: 42 } } })
    })

    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: { code: 'VALIDATION', reason: 'invalidCvDocument', message: 'Le document du CV est invalide' } })
    expect(database.select().from(revisions).where(eq(revisions.cvId, CAMILLE_CV)).all()).toHaveLength(1)
  })

  it('returns 404 for another account and creates nothing', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'louis.demo@exemple.fr', 'demo-louis')
    const response = await app.request(`/api/cvs/${CAMILLE_CV}/revisions`, {
      method: 'POST',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: 'unknown', document: {} })
    })

    expect(response.status).toBe(404)
    expect(database.select().from(revisions).where(eq(revisions.cvId, CAMILLE_CV)).all()).toHaveLength(1)
  })
})

describe('application API', () => {
  it('creates then updates the single application row', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const created = await app.request(`/api/cvs/${CAMILLE_CV}/application`, {
      method: 'PUT',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ company: 'Entreprise', role: 'Backend', link: ' ', text: ' Offre fictive ' })
    })
    const updated = await app.request(`/api/cvs/${CAMILLE_CV}/application`, {
      method: 'PUT',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ company: '', role: 'Senior', link: 'https://example.test', text: 'Nouvelle offre' })
    })
    const body = await updated.json()

    expect(created.status).toBe(200)
    expect(updated.status).toBe(200)
    expect(body.cv.application).toMatchObject({ company: null, role: 'Senior', link: 'https://example.test', text: 'Nouvelle offre' })
    expect(database.select().from(applications).where(eq(applications.cvId, CAMILLE_CV)).all()).toHaveLength(1)
  })

  it('rejects empty application text', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const response = await app.request(`/api/cvs/${CAMILLE_CV}/application`, {
      method: 'PUT',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ text: '   ' })
    })

    expect(response.status).toBe(400)
    expect((await response.json()).error.message).toBe('Le texte de l’offre est obligatoire')
  })

  it('returns 404 for another account application updates', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'louis.demo@exemple.fr', 'demo-louis')
    const response = await app.request(`/api/cvs/${CAMILLE_CV}/application`, {
      method: 'PUT',
      headers: { cookie: session.cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ text: 'Intrusion' })
    })

    expect(response.status).toBe(404)
  })
})
