import { createApp } from './app'
import { fixtureCvDocument } from '@flowcv/cv'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []

afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

function testPdf() {
  const content = 'BT /F1 12 Tf 72 720 Td (Camille Exemple) Tj 0 -18 Td (Developpeuse web) Tj 0 -18 Td (Grenoble) Tj ET'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'
  ]
  let output = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((object, index) => {
    offsets.push(output.length)
    output += `${index + 1} 0 obj\n${object}\nendobj\n`
  })
  const start = output.length
  output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, '0')} 00000 n `).join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`
  return Buffer.from(output)
}

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  return { database, app: createApp(database, { dataDir: `/tmp/flowcv-history-${Date.now()}`, render: async () => testPdf() }) }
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

describe('revision history API', () => {
  it('lists, reads, and restores immutable revisions while preserving exports', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'history@a.fr'))
    const created = await app.request('/api/cvs', { method: 'POST', headers: { cookie: session } })
    const r1 = (await created.json()).cv
    const r2Document = { ...r1.document, header: { ...r1.document.header, name: 'Version 2' } }
    const saved = await app.request(`/api/cvs/${r1.id}/revisions`, {
      method: 'POST',
      headers: { cookie: session, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: r1.revision.id, document: r2Document })
    })
    const r2 = (await saved.json()).cv
    const firstExport = await app.request(`/api/cvs/${r1.id}/revisions/${r1.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    const secondExport = await app.request(`/api/cvs/${r1.id}/revisions/${r2.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    const firstExportBody = (await firstExport.json()).export
    const secondExportBody = (await secondExport.json()).export
    const firstPdf = await app.request(`/api/cvs/${r1.id}/revisions/${r1.revision.id}/pdf`, { headers: { cookie: session } })
    const secondPdf = await app.request(`/api/cvs/${r1.id}/revisions/${r2.revision.id}/pdf`, { headers: { cookie: session } })
    const restored = await app.request(`/api/cvs/${r1.id}/revisions/${r1.revision.id}/restore`, {
      method: 'POST',
      headers: { cookie: session, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: r2.revision.id })
    })
    const restoredBody = await restored.json()
    const list = await app.request(`/api/cvs/${r1.id}/revisions`, { headers: { cookie: session } })
    const listBody = await list.json()
    const read = await app.request(`/api/cvs/${r1.id}/revisions/${r1.revision.id}`, { headers: { cookie: session } })

    expect(restored.status).toBe(201)
    expect(restoredBody.cv.revision.number).toBe(3)
    expect(restoredBody.cv.revision.label).toBe('Restauration de la révision 1')
    expect(restoredBody.cv.document).toEqual(r1.document)
    expect((await read.json()).revision.document).toEqual(r1.document)
    expect(listBody.revisions).toMatchObject([
      { number: 3, current: true, exported: false, restoredFromNumber: 1 },
      { number: 2, current: false, exported: true, restoredFromNumber: null },
      { number: 1, current: false, exported: true, restoredFromNumber: null }
    ])
    expect(Buffer.from(await (await app.request(`/api/cvs/${r1.id}/revisions/${r1.revision.id}/pdf`, { headers: { cookie: session } })).arrayBuffer())).toEqual(Buffer.from(await firstPdf.arrayBuffer()))
    expect(Buffer.from(await (await app.request(`/api/cvs/${r1.id}/revisions/${r2.revision.id}/pdf`, { headers: { cookie: session } })).arrayBuffer())).toEqual(Buffer.from(await secondPdf.arrayBuffer()))
    expect(firstExportBody.sha256).toBe(secondExportBody.sha256)
  })

  it('relit et exporte une révision v1 stockée avant la passe 6', async () => {
    const { app, database } = setup()
    const session = cookie(await signup(app, 'legacy@a.fr'))
    const created = (await (await app.request('/api/cvs', { method: 'POST', headers: { cookie: session } })).json()).cv
    const legacy = { schemaVersion: 1, header: { name: 'Camille Demo', role: 'Dev', contacts: '' }, layout: fixtureCvDocument.layout, sections: [] }
    database.$client.prepare('UPDATE revisions SET document = ? WHERE id = ?').run(JSON.stringify(legacy), created.revision.id)

    const read = (await (await app.request(`/api/cvs/${created.id}`, { headers: { cookie: session } })).json()).cv
    expect(read.document.schemaVersion).toBe(2)
    expect(read.document.header.name).toBe('Camille Demo')

    const stored = database.$client.prepare('SELECT document FROM revisions WHERE id = ?').get(created.revision.id) as { document: string }
    expect(JSON.parse(stored.document).schemaVersion).toBe(1)

    const exported = await app.request(`/api/cvs/${created.id}/revisions/${created.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    expect(exported.status).toBe(201)
  })

  it('rejects a stale restore base with the current CV', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'stale@a.fr'))
    const created = await app.request('/api/cvs', { method: 'POST', headers: { cookie: session } })
    const cv = (await created.json()).cv
    const response = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/restore`, {
      method: 'POST',
      headers: { cookie: session, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: 'stale' })
    })

    expect(response.status).toBe(409)
    expect((await response.json()).cv.revision.id).toBe(cv.revision.id)
  })

  it('hides history from another account', async () => {
    const { app } = setup()
    const owner = cookie(await signup(app, 'owner-history@a.fr'))
    const other = cookie(await signup(app, 'other-history@a.fr'))
    const created = await app.request('/api/cvs', { method: 'POST', headers: { cookie: owner } })
    const cv = (await created.json()).cv
    const list = await app.request(`/api/cvs/${cv.id}/revisions`, { headers: { cookie: other } })
    const read = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}`, { headers: { cookie: other } })
    const restore = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/restore`, {
      method: 'POST',
      headers: { cookie: other, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: cv.revision.id })
    })

    expect(list.status).toBe(404)
    expect(read.status).toBe(404)
    expect(restore.status).toBe(404)
  })
})
