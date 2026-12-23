import { createApp } from './app'
import { testPdf } from '../render/testPdf'
import { applyDataChanges, getData } from '../domain/data'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it, vi } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

async function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const render = vi.fn(async () => testPdf('Python, Rust'))
  const app = createApp(database, { render, dataDir: '/tmp/flowcv-checks-test' })
  const account = async (email: string) => {
    const signup = await app.request('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'abcde' }) })
    const headers = { cookie: signup.headers.get('set-cookie')?.split(';')[0] ?? '', 'content-type': 'application/json' }
    return async (path: string, method = 'GET', body?: unknown) => {
      const response = await app.request(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
      return { status: response.status, body: await response.json() }
    }
  }
  const request = await account('controle@exemple.fr')
  const { cv } = (await request('/cvs', 'POST')).body
  const { user } = (await request('/me')).body
  return { database, render, account, request, cv, user, path: `/cvs/${cv.id}/revisions/${cv.revision.id}/check` }
}

describe('GET /api/cvs/:id/revisions/:revisionId/check', () => {
  it('calcule une fois, puis relit la note stockée', async () => {
    const { render, request, cv, path } = await setup()
    expect((await request(`/cvs/${cv.id}/revisions`)).body.revisions[0].scores).toBeNull()
    const first = await request(path)
    expect(first.status).toBe(200)
    expect(first.body.check).toMatchObject({ pageCount: 1, text: 'Python, Rust', match: null })
    expect((await request(path)).body).toEqual(first.body)
    expect(render).toHaveBeenCalledTimes(1)
    expect((await request(`/cvs/${cv.id}/revisions`)).body.revisions[0].scores).toEqual({ readability: first.body.check.readability.score, match: null })
  })

  it('recalcule la correspondance quand les exigences ou la Data changent, sans nouveau rendu', async () => {
    const { database, render, request, cv, user, path } = await setup()
    const score = async () => (await request(path)).body.check.match?.score ?? null
    const need = (name: string) => ({ name, importance: 'required' })
    await request(`/cvs/${cv.id}/application`, 'PUT', { text: 'Offre fictive' })
    expect(await score()).toBeNull()
    await request(`/cvs/${cv.id}/application/requirements`, 'PUT', { requirements: [need('Python'), need('Rust')] })
    expect(await score()).toBe(0)
    applyDataChanges(database, user, {
      baseRevisionId: getData(database, user).revision.id,
      operations: [{ op: 'add_entry', entry: { section: 'experience', fields: { title: 'Atelier' }, facts: [{ type: 'skill', text: 'Python', sources: [{ type: 'manual', label: 'Saisie' }] }] } }],
      author: 'user', via: 'Essai', label: 'Python'
    } as never)
    expect((await request(`/cvs/${cv.id}/revisions`)).body.revisions[0].scores.match).toBe(50)
    expect(await score()).toBe(50)
    await request(`/cvs/${cv.id}/application/requirements`, 'PUT', { requirements: [need('Python')] })
    expect(await score()).toBe(100)
    expect(render).toHaveBeenCalledTimes(1)
  })

  it('reste privé', async () => {
    const { account, path } = await setup()
    const other = await account('autre@exemple.fr')
    expect((await other(path)).status).toBe(404)
  })
})
