import { createApp } from './app'
import { seed } from '../seed/seed'
import { applications, cvs, revisions, users } from '../db/schema'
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

async function signupAs(app: ReturnType<typeof createApp>, email: string) {
  const response = await app.request('/api/auth/signup', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'demo-test' })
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
  it('creates a base CV first and a variant CV afterwards', async () => {
    const { app, database } = setup()
    const session = await signupAs(app, 'create.demo@exemple.fr')

    const baseResponse = await app.request('/api/cvs', { method: 'POST', headers: session })
    const variantResponse = await app.request('/api/cvs', { method: 'POST', headers: session })
    const base = (await baseResponse.json()).cv
    const variant = (await variantResponse.json()).cv

    expect(baseResponse.status).toBe(201)
    expect(base.kind).toBe('base')
    expect(base.title).toBe('CV de base')
    expect(base.revision.number).toBe(1)
    expect(base.document.sections).toEqual([])
    expect(variant.kind).toBe('variant')
    expect(variant.title).toBe('Nouveau CV')
    expect(database.select().from(revisions).all()).toHaveLength(5)
  })

  it('duplicates independently and records a distinct application for each offer', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')

    const firstResponse = await app.request(`/api/cvs/${CAMILLE_CV}/duplicate`, {
      method: 'POST',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Front-end · Société A', application: { company: 'Société A', role: 'Front-end', text: 'Offre A' } })
    })
    const secondResponse = await app.request(`/api/cvs/${CAMILLE_CV}/duplicate`, {
      method: 'POST',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Front-end · Société B', application: { company: 'Société B', role: 'Front-end', text: 'Offre B' } })
    })
    const first = (await firstResponse.json()).cv
    const second = (await secondResponse.json()).cv

    expect(firstResponse.status).toBe(201)
    expect(secondResponse.status).toBe(201)
    expect(first.sourceCvId).toBe(CAMILLE_CV)
    expect(first.document).toEqual(second.document)
    expect(first.application.company).toBe('Société A')
    expect(second.application.company).toBe('Société B')
    expect(database.select().from(applications).all()).toHaveLength(3)

    const renamed = await app.request(`/api/cvs/${first.id}`, {
      method: 'PATCH',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Version A' })
    })
    const deleted = await app.request(`/api/cvs/${first.id}`, { method: 'DELETE', headers: session })
    const remaining = await app.request(`/api/cvs/${second.id}`, { headers: session })

    expect(renamed.status).toBe(200)
    expect(deleted.status).toBe(204)
    expect(remaining.status).toBe(200)
    expect((await remaining.json()).cv.application.company).toBe('Société B')
  })

  it('rejects empty titles and empty application text with French validation errors', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const emptyTitle = await app.request(`/api/cvs/${CAMILLE_CV}/duplicate`, {
      method: 'POST',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: '   ' })
    })
    const emptyText = await app.request(`/api/cvs/${CAMILLE_CV}/duplicate`, {
      method: 'POST',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Offre', application: { company: 'Entreprise', text: ' ' } })
    })
    const rename = await app.request(`/api/cvs/${CAMILLE_CV}`, {
      method: 'PATCH',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: '' })
    })

    expect(emptyTitle.status).toBe(400)
    expect((await emptyTitle.json()).error.message).toBe('Le titre est obligatoire')
    expect(emptyText.status).toBe(400)
    expect((await emptyText.json()).error.message).toBe('Le texte de l’offre est obligatoire')
    expect(rename.status).toBe(400)
  })

  it('protects the base CV while variants exist and allows deleting the last variant', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const conflict = await app.request(`/api/cvs/${CAMILLE_CV}`, { method: 'DELETE', headers: session })
    const deleted = await app.request('/api/cvs/00000000-0000-4000-8000-0000000000a2', { method: 'DELETE', headers: session })

    expect(conflict.status).toBe(409)
    expect((await conflict.json()).error.message).toBe('Le CV de base sert de point de départ à tes variantes. Supprime d’abord les variantes.')
    expect(deleted.status).toBe(204)
  })

  it('deletes a variant that another variant was duplicated from, and keeps the copy', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'camille.demo@exemple.fr', 'demo-camille')
    const source = '00000000-0000-4000-8000-0000000000a2'
    const copy = await app.request(`/api/cvs/${source}/duplicate`, {
      method: 'POST',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Copie' })
    })
    const copyId = (await copy.json()).cv.id
    const deleted = await app.request(`/api/cvs/${source}`, { method: 'DELETE', headers: session })
    const kept = await app.request(`/api/cvs/${copyId}`, { headers: session })

    expect(deleted.status).toBe(204)
    expect(kept.status).toBe(200)
    expect((await kept.json()).cv.sourceCvId).toBeNull()
  })

  it('protects the base CV while a blank variant exists', async () => {
    const { app } = setup()
    const session = await loginAs(app, 'louis.demo@exemple.fr', 'demo-louis')
    await app.request('/api/cvs', { method: 'POST', headers: session })
    const conflict = await app.request(`/api/cvs/${LOUIS_CV}`, { method: 'DELETE', headers: session })

    expect(conflict.status).toBe(409)
  })

  it('returns 404 and makes no changes for another account on duplicate, rename, and delete', async () => {
    const { app, database } = setup()
    const session = await loginAs(app, 'louis.demo@exemple.fr', 'demo-louis')
    const before = database.select().from(cvs).all()
    const duplicate = await app.request(`/api/cvs/${CAMILLE_CV}/duplicate`, {
      method: 'POST',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Intrus' })
    })
    const rename = await app.request(`/api/cvs/${CAMILLE_CV}`, {
      method: 'PATCH',
      headers: { ...session, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Intrus' })
    })
    const deleted = await app.request(`/api/cvs/${CAMILLE_CV}`, { method: 'DELETE', headers: session })

    expect(duplicate.status).toBe(404)
    expect(rename.status).toBe(404)
    expect(deleted.status).toBe(404)
    expect(database.select().from(cvs).all()).toEqual(before)
  })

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
    expect(foreignBody).toEqual({ error: { code: 'NOT_FOUND', reason: 'cvNotFound', message: 'Ce CV est introuvable' } })
    expect(await unknown.json()).toEqual(foreignBody)
  })

  it('requires a session to open a CV', async () => {
    const { app } = setup()

    const response = await app.request(`/api/cvs/${CAMILLE_CV}`)

    expect(response.status).toBe(401)
  })
})
