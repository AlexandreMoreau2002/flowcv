import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createApp } from './app'
import { mkdtempSync, readdirSync } from 'node:fs'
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
  const dataDir = mkdtempSync(join(tmpdir(), 'flowcv-exports-'))
  return { database, dataDir, app: createApp(database, { dataDir, render: async () => testPdf() }) }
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

async function createFixture(app: ReturnType<typeof createApp>, session: string) {
  const response = await app.request('/api/cvs', { method: 'POST', headers: { cookie: session } })
  const body = await response.json() as { cv: { id: string; revision: { id: string }; document: typeof fixtureCvDocument } }
  return body.cv
}

describe('PDF exports', () => {
  it('stores metadata, keeps the first bytes, extracts order, and serves fonts publicly', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'export@a.fr'))
    const cv = await createFixture(app, session)
    const first = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    const firstBody = await first.json() as { export: { sha256: string; size: number; pageCount: number; text: string }; created: boolean }
    const pdf = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/pdf`, { headers: { cookie: session } })
    const firstBytes = Buffer.from(await pdf.arrayBuffer())

    expect(first.status).toBe(201)
    expect(firstBody.created).toBe(true)
    expect(firstBody.export.size).toBe(firstBytes.length)
    expect(firstBody.export.pageCount).toBe(1)
    expect(firstBody.export.text).toContain('Camille Exemple')
    expect(firstBody.export.text.indexOf('Camille Exemple')).toBeLessThan(firstBody.export.text.indexOf('Developpeuse web'))
    expect(firstBody.export.text.indexOf('Developpeuse web')).toBeLessThan(firstBody.export.text.indexOf('Grenoble'))
    expect(pdf.headers.get('content-disposition')).toContain('.pdf')

    const revised = { ...cv.document, header: { ...cv.document.header, role: 'Nouvelle fonction' } }
    const save = await app.request(`/api/cvs/${cv.id}/revisions`, {
      method: 'POST',
      headers: { cookie: session, 'content-type': 'application/json' },
      body: JSON.stringify({ baseRevisionId: cv.revision.id, document: revised })
    })
    expect(save.status).toBe(201)
    const replay = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    const replayBody = await replay.json() as { export: { sha256: string }; created: boolean }
    const replayPdf = await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/pdf`, { headers: { cookie: session } })
    expect(replay.status).toBe(200)
    expect(replayBody.created).toBe(false)
    expect(replayBody.export.sha256).toBe(firstBody.export.sha256)
    expect(Buffer.from(await replayPdf.arrayBuffer())).toEqual(firstBytes)

    const fonts = await app.request('/api/render/fonts.css')
    expect(fonts.status).toBe(200)
    expect(fonts.headers.get('content-type')).toContain('text/css')
    expect(fonts.headers.get('cache-control')).toBe('public, max-age=86400')
    expect((await fonts.text())).toContain("font-family:'Inter'")
  })

  it('returns 404 for another account', async () => {
    const { app } = setup()
    const owner = cookie(await signup(app, 'owner@a.fr'))
    const other = cookie(await signup(app, 'other@a.fr'))
    const cv = await createFixture(app, owner)
    expect((await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/export`, { method: 'POST', headers: { cookie: other } })).status).toBe(404)
    expect((await app.request(`/api/cvs/${cv.id}/revisions/${cv.revision.id}/pdf`, { headers: { cookie: other } })).status).toBe(404)
  })

  it('keeps one export when two first exports race', async () => {
    const { app, dataDir } = setup()
    const session = cookie(await signup(app, 'race@a.fr'))
    const cv = await createFixture(app, session)
    const url = `/api/cvs/${cv.id}/revisions/${cv.revision.id}/export`
    const responses = await Promise.all([1, 2].map(() => app.request(url, { method: 'POST', headers: { cookie: session } })))
    const bodies = await Promise.all(responses.map((response) => response.json() as Promise<{ export: { sha256: string } }>))
    expect(responses.map((response) => response.status).sort()).toEqual([200, 201])
    expect(bodies[0].export.sha256).toBe(bodies[1].export.sha256)
    expect(readdirSync(join(dataDir, 'exports'))).toHaveLength(1)
  })

  it('removes the PDF files of a deleted CV', async () => {
    const { app, dataDir } = setup()
    const session = cookie(await signup(app, 'delete@a.fr'))
    const base = await createFixture(app, session)
    const variant = await createFixture(app, session)
    await app.request(`/api/cvs/${variant.id}/revisions/${variant.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    await app.request(`/api/cvs/${base.id}/revisions/${base.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    expect(readdirSync(join(dataDir, 'exports'))).toHaveLength(2)
    const removed = await app.request(`/api/cvs/${variant.id}`, { method: 'DELETE', headers: { cookie: session } })
    expect(removed.status).toBe(204)
    expect(readdirSync(join(dataDir, 'exports'))).toEqual([expect.stringContaining(base.revision.id)])
  })
})
