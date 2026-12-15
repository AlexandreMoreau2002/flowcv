import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApp } from './app'
import { mkdtempSync } from 'node:fs'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []

afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  return { database, app: createApp(database, { dataDir: mkdtempSync(join(tmpdir(), 'flowcv-data-http-')) }) }
}

function cookie(response: Response) {
  return response.headers.get('set-cookie')?.split(';')[0] ?? ''
}

async function signup(app: ReturnType<typeof createApp>, email: string) {
  return app.request('/api/auth/signup', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'abcde' })
  })
}

describe('API Data', () => {
  it('lit, modifie, rejoue et signale un conflit', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'data@a.fr'))
    const json = { cookie: session, 'content-type': 'application/json' }
    const first = await (await app.request('/api/data', { headers: { cookie: session } })).json()
    expect(first).toMatchObject({ data: { revision: { number: 1 } }, photo: null, sourceCount: 0 })

    const body = JSON.stringify({ baseRevisionId: first.data.revision.id, idempotencyKey: 'k', operations: [{ op: 'set_infos', infos: { name: 'Camille Demo' } }] })
    const saved = await app.request('/api/data/changes', { method: 'POST', headers: json, body })
    expect(saved.status).toBe(201)
    expect((await app.request('/api/data/changes', { method: 'POST', headers: json, body })).status).toBe(200)

    const stale = await app.request('/api/data/changes', { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: first.data.revision.id, operations: [{ op: 'set_infos', infos: { name: 'X' } }] }) })
    expect(stale.status).toBe(409)
    const conflict = await stale.json()
    expect(conflict.error.reason).toBe('staleData')
    expect(conflict.data.revision.number).toBe(2)
  })

  it('refuse plus de 200 opérations et une opération inconnue', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'ops@a.fr'))
    const json = { cookie: session, 'content-type': 'application/json' }
    const first = await (await app.request('/api/data', { headers: { cookie: session } })).json()
    const operation = { op: 'set_infos', infos: { name: 'Camille Demo' } }
    const send = (operations: unknown[]) => app.request('/api/data/changes', { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: first.data.revision.id, operations }) })
    expect((await send(Array.from({ length: 201 }, () => operation))).status).toBe(400)
    expect((await send([{ op: 'inconnue' }])).status).toBe(400)
  })

  it("liste l'historique, lit une révision et la restaure", async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'hist@a.fr'))
    const json = { cookie: session, 'content-type': 'application/json' }
    const first = await (await app.request('/api/data', { headers: { cookie: session } })).json()
    await app.request('/api/data/changes', { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: first.data.revision.id, operations: [{ op: 'set_infos', infos: { name: 'Camille Demo' } }] }) })
    const { revisions } = await (await app.request('/api/data/revisions', { headers: { cookie: session } })).json()
    expect(revisions).toHaveLength(2)
    const old = await (await app.request(`/api/data/revisions/${first.data.revision.id}`, { headers: { cookie: session } })).json()
    expect(old.data.revision.number).toBe(1)
    const restored = await app.request(`/api/data/revisions/${first.data.revision.id}/restore`, { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: revisions[0].id }) })
    expect(restored.status).toBe(201)
    expect((await restored.json()).data.revision.number).toBe(3)
  })

  it('dépose, sert et supprime la photo, refuse un PDF', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'photo@a.fr'))
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
    expect((await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session }, body: png })).status).toBe(200)
    const served = await app.request('/api/data/photo', { headers: { cookie: session } })
    expect(served.headers.get('content-type')).toBe('image/png')
    expect(served.headers.get('cache-control')).toBe('private, no-store')
    expect(served.headers.get('x-content-type-options')).toBe('nosniff')
    expect((await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session }, body: Buffer.from('%PDF-1.4') })).status).toBe(400)
    expect((await app.request('/api/data/photo', { method: 'DELETE', headers: { cookie: session } })).status).toBe(204)
    expect((await app.request('/api/data/photo', { headers: { cookie: session } })).status).toBe(404)
  })

  it("n'expose ni chemin disque ni empreinte", async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'sec@a.fr'))
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
    const photo = await (await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session }, body: png })).text()
    const file = await (await app.request('/api/data/sources', { method: 'POST', headers: { cookie: session }, body: Buffer.from([0x50, 0x4b, 0x03, 0x04]) })).text()
    const list = await (await app.request('/api/data/sources', { headers: { cookie: session } })).text()
    for (const text of [photo, file, list]) expect(text).not.toMatch(/sha256|path|files\//)
  })

  it('refuse un envoi trop gros avant de le lire', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'big@a.fr'))
    const big = Buffer.alloc(5 * 1024 * 1024 + 1)
    big[0] = 0x89
    const response = await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session, 'content-length': String(big.length) }, body: big })
    expect(response.status).toBe(400)
    expect((await response.json()).error.reason).toBe('fileTooLarge')
  })

  it('isole les fichiers Sources entre comptes', async () => {
    const { app } = setup()
    const camille = cookie(await signup(app, 'c@a.fr'))
    const louis = cookie(await signup(app, 'l@a.fr'))
    const created = await app.request('/api/data/sources', { method: 'POST', headers: { cookie: camille, 'x-file-name': encodeURIComponent('Export LinkedIn é.zip') }, body: Buffer.from([0x50, 0x4b, 0x03, 0x04]) })
    expect(created.status).toBe(201)
    const { file } = await created.json()
    expect(file.name).toBe('Export LinkedIn é.zip')
    const served = await app.request(`/api/data/sources/${file.id}`, { headers: { cookie: camille } })
    expect(served.headers.get('content-disposition')).toContain("filename*=UTF-8''Export%20LinkedIn%20%C3%A9.zip")
    expect(served.headers.get('content-disposition')).toMatch(/^attachment;/)
    expect(served.headers.get('x-content-type-options')).toBe('nosniff')
    expect((await app.request(`/api/data/sources/${file.id}`, { headers: { cookie: louis } })).status).toBe(404)
    expect((await (await app.request('/api/data/sources', { headers: { cookie: louis } })).json()).files).toEqual([])
    expect((await app.request(`/api/data/sources/${file.id}`, { method: 'DELETE', headers: { cookie: camille } })).status).toBe(204)
    expect((await app.request('/api/data/photo', { headers: {} })).status).toBe(401)
  })

  it('refuse un restore périmé', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'old@a.fr'))
    const json = { cookie: session, 'content-type': 'application/json' }
    const first = await (await app.request('/api/data', { headers: { cookie: session } })).json()
    await app.request('/api/data/changes', { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: first.data.revision.id, operations: [{ op: 'set_infos', infos: { name: 'Camille Demo' } }] }) })
    const response = await app.request(`/api/data/revisions/${first.data.revision.id}/restore`, { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: first.data.revision.id }) })
    expect(response.status).toBe(409)
    expect((await response.json()).error.reason).toBe('staleData')
  })

  it('refuse une photo vide et supprime sans photo', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'vide@a.fr'))
    const empty = await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session }, body: Buffer.alloc(0) })
    expect(empty.status).toBe(400)
    expect((await empty.json()).error.reason).toBe('fileTypeNotAllowed')
    expect((await app.request('/api/data/photo', { method: 'DELETE', headers: { cookie: session } })).status).toBe(204)
  })

  it('refuse un envoi en flux sans Content-Length au-delà du plafond', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'flux@a.fr'))
    const chunk = Buffer.alloc(1024 * 1024)
    let sent = 0
    const body = new ReadableStream({
      pull(controller) {
        if (sent++ < 6) controller.enqueue(chunk)
        else controller.close()
      }
    })
    const response = await app.request(new Request('http://localhost/api/data/photo', { method: 'PUT', headers: { cookie: session }, body, duplex: 'half' } as RequestInit))
    expect(response.status).toBe(400)
    expect((await response.json()).error.reason).toBe('fileTooLarge')
  })

  it('refuse plus de 20 Mo sur les sources', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'gros@a.fr'))
    const big = Buffer.alloc(20 * 1024 * 1024 + 1)
    const response = await app.request('/api/data/sources', { method: 'POST', headers: { cookie: session }, body: big })
    expect(response.status).toBe(400)
    expect((await response.json()).error.reason).toBe('fileTooLarge')
  })

  it('refuse un corps trop gros sur /changes', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'json@a.fr'))
    const response = await app.request('/api/data/changes', { method: 'POST', headers: { cookie: session, 'content-type': 'application/json' }, body: 'x'.repeat(2 * 1024 * 1024 + 1) })
    expect(response.status).toBe(400)
    expect((await response.json()).error.reason).toBe('bodyTooLarge')
  })

  it('nomme fichier une source au nom mal encodé et protège le guillemet', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'nom@a.fr'))
    const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04])
    const bad = await (await app.request('/api/data/sources', { method: 'POST', headers: { cookie: session, 'x-file-name': '%E0%A4%A' }, body: zip })).json()
    expect(bad.file.name).toBe('fichier')
    const quoted = await (await app.request('/api/data/sources', { method: 'POST', headers: { cookie: session, 'x-file-name': encodeURIComponent('Mon "export".zip') }, body: zip })).json()
    const served = await app.request(`/api/data/sources/${quoted.file.id}`, { headers: { cookie: session } })
    expect(served.headers.get('content-disposition')).toMatch(/^attachment; filename="[^"]*"; filename\*=UTF-8''/)
  })
})
