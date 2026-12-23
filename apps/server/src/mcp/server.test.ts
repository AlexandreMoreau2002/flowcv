import { GUIDE } from './guide'
import { createApp } from '../http/app'
import { createCv } from '../domain/cvs'
import { testPdf } from '../render/testPdf'
import { createDatabase } from '../db/database'
import { createAgentToken } from '../domain/agentTokens'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }

afterEach(() => {
  databases.splice(0).forEach((database) => database.$client.close())
})

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const createdAt = new Date().toISOString()
  const insertUser = database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
  insertUser.run(camille.id, camille.email, camille.name, 'unused', createdAt)
  insertUser.run(louis.id, louis.email, louis.name, 'unused', createdAt)
  const camilleCv = createCv(database, camille)
  const louisCv = createCv(database, louis)
  const access = createAgentToken(database, camille, 'Claude Code')
  return { app: createApp(database, { dataDir: '/tmp/flowcv-mcp-test', render: async () => testPdf() }), database, access, camilleCv, louisCv }
}

async function mcp(app: ReturnType<typeof createApp>, token: string | undefined, message: unknown) {
  const headers: Record<string, string> = {
    accept: 'application/json, text/event-stream',
    'content-type': 'application/json'
  }
  if (token) headers.authorization = `Bearer ${token}`
  const response = await app.request('/mcp', { method: 'POST', headers, body: JSON.stringify(message) })
  return { response, body: await response.json() as Record<string, any> }
}

const initialize = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-11-25',
    capabilities: {},
    clientInfo: { name: 'test-client', version: '1.0.0' }
  }
}

describe('MCP server', () => {
  it('rejects missing and unknown bearer tokens before MCP processing', async () => {
    const { app } = setup()

    const missing = await mcp(app, undefined, initialize)
    const unknown = await mcp(app, 'fcv_unknown', initialize)

    expect(missing.response.status).toBe(401)
    expect(missing.body).toEqual({ error: { code: 'UNAUTHORIZED', reason: 'agentTokenRequired', message: 'Un jeton agent est requis' } })
    expect(unknown.response.status).toBe(401)
    expect(unknown.body.error.code).toBe('UNAUTHORIZED')
  })

  it('initialise et expose les outils CV et Data', async () => {
    const { app, access } = setup()
    const initialized = await mcp(app, access.token, initialize)
    const tools = await mcp(app, access.token, { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} })

    expect(initialized.response.status).toBe(200)
    expect(tools.response.status).toBe(200)
    expect(tools.body.result.tools.map((tool: { name: string }) => tool.name)).toEqual(['get_guide', 'list_cvs', 'get_cv', 'create_cv', 'create_variant', 'set_application_details', 'save_revision', 'edit_cv', 'export_pdf', 'check_revision', 'review_pdf', 'get_data', 'apply_data_changes', 'set_photo', 'list_data_history', 'restore_data', 'list_source_files', 'get_source_file', 'list_templates', 'get_template', 'save_template', 'apply_template'])
    const { instructions } = initialized.body.result
    expect(instructions.slice(0, 512)).toContain('appelle get_guide')
    expect(instructions.slice(0, 512)).toContain('à vérifier')
  })

  it('sert le guide et demande de le lire avant d’agir', async () => {
    const { app, access } = setup()
    const guide = await mcp(app, access.token, { jsonrpc: '2.0', id: 91, method: 'tools/call', params: { name: 'get_guide', arguments: {} } })
    const tools = await mcp(app, access.token, { jsonrpc: '2.0', id: 92, method: 'tools/list', params: {} })
    const listed = tools.body.result.tools as { name: string; description: string }[]

    expect(guide.body.result.content).toEqual([{ type: 'text', text: GUIDE }])
    for (const name of ['get_data', 'apply_data_changes', 'create_variant', 'save_revision', 'edit_cv']) {
      expect(listed.find((tool) => tool.name === name)?.description).toMatch(/^Appelle get_guide d'abord/)
    }
  })

  it('lists owned CVs and reads a current CV as JSON text', async () => {
    const { app, access, camilleCv } = setup()
    const list = await mcp(app, access.token, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'list_cvs', arguments: {} } })
    const read = await mcp(app, access.token, { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: camilleCv.id } } })
    const listed = JSON.parse(list.body.result.content[0].text) as Array<Record<string, unknown>>
    const document = JSON.parse(read.body.result.content[0].text) as Record<string, any>

    expect(listed).toHaveLength(1)
    expect(listed[0]).toMatchObject({ id: camilleCv.id, title: 'CV de base', type: 'base', currentRevision: 1 })
    expect(listed[0].link).toBe(`http://localhost:5173/cv/${camilleCv.id}`)
    expect(document).toMatchObject({ id: camilleCv.id, revision: { number: 1 }, link: `http://localhost:5173/cv/${camilleCv.id}` })
    expect(document.document).toBeTruthy()
  })

  it('returns the same not-found tool error for another owner CV and an unknown CV', async () => {
    const { app, access, louisCv } = setup()
    const other = await mcp(app, access.token, { jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: louisCv.id } } })
    const unknown = await mcp(app, access.token, { jsonrpc: '2.0', id: 6, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: 'unknown' } } })

    expect(other.body.result).toMatchObject({ isError: true, content: [{ text: 'Ce CV est introuvable' }] })
    expect(unknown.body.result).toEqual(other.body.result)
  })

  it('creates a CV and a variant with links and revision summaries', async () => {
    const { app, access, camilleCv } = setup()
    const created = await mcp(app, access.token, { jsonrpc: '2.0', id: 8, method: 'tools/call', params: { name: 'create_cv', arguments: { title: 'CV fictif agent' } } })
    const createdPayload = JSON.parse(created.body.result.content[0].text) as { cv: { id: string; title: string }; revision: { id: string; number: number }; links: { revision: string } }
    const variant = await mcp(app, access.token, { jsonrpc: '2.0', id: 9, method: 'tools/call', params: { name: 'create_variant', arguments: { sourceCvId: camilleCv.id, title: 'Variante fictive', application: { company: 'Entreprise exemple', role: 'Développeur', text: 'Offre fictive' } } } })
    const variantPayload = JSON.parse(variant.body.result.content[0].text) as { cv: { kind: string; title: string }; revision: { number: number } }

    expect(createdPayload).toMatchObject({ cv: { title: 'CV fictif agent' }, revision: { number: 1 } })
    expect(createdPayload.links.revision).toBe(`http://localhost:5173/cv/${createdPayload.cv.id}/revisions/${createdPayload.revision.id}`)
    expect(variantPayload).toMatchObject({ cv: { kind: 'variant', title: 'Variante fictive' }, revision: { number: 1 } })
  })

  it('saves an agent revision, rejects invalid and stale writes, and does not create revisions on failure', async () => {
    const { app, access, database, camilleCv } = setup()
    const current = await mcp(app, access.token, { jsonrpc: '2.0', id: 10, method: 'tools/call', params: { name: 'get_cv', arguments: { cvId: camilleCv.id } } })
    const payload = JSON.parse(current.body.result.content[0].text) as { document: Record<string, unknown>; revision: { id: string } }
    const document = { ...payload.document, header: { ...(payload.document.header as Record<string, string>), role: 'Rôle fictif déplacé' } }
    const saved = await mcp(app, access.token, { jsonrpc: '2.0', id: 11, method: 'tools/call', params: { name: 'save_revision', arguments: { cvId: camilleCv.id, baseRevisionId: payload.revision.id, document, label: 'Section déplacée' } } })
    const savedPayload = JSON.parse(saved.body.result.content[0].text) as { revision: { id: string; number: number; author: string; via: string; label: string }; links: { revision: string } }
    const invalid = await mcp(app, access.token, { jsonrpc: '2.0', id: 12, method: 'tools/call', params: { name: 'save_revision', arguments: { cvId: camilleCv.id, baseRevisionId: savedPayload.revision.number.toString(), document: {}, label: 'Document invalide' } } })
    const stale = await mcp(app, access.token, { jsonrpc: '2.0', id: 13, method: 'tools/call', params: { name: 'save_revision', arguments: { cvId: camilleCv.id, baseRevisionId: payload.revision.id, document, label: 'Base périmée' } } })
    const revisions = database.$client.prepare('SELECT id, number FROM revisions WHERE cv_id = ? ORDER BY number').all(camilleCv.id) as Array<{ id: string; number: number }>

    expect(savedPayload).toMatchObject({ revision: { number: 2, author: 'agent', via: 'Claude Code', label: 'Section déplacée' } })
    expect(savedPayload.links.revision).toBe(`http://localhost:5173/cv/${camilleCv.id}/revisions/${savedPayload.revision.id}`)
    expect(invalid.body.result).toMatchObject({ isError: true, content: [{ text: 'Le document du CV est invalide' }] })
    expect(stale.body.result).toMatchObject({ isError: true, content: [{ text: expect.stringContaining('Une autre session a enregistré une révision plus récente.') }] })
    expect(stale.body.result.content[0].text).toContain('Révision courante :')
    expect(revisions).toHaveLength(2)
  })

  it('exports the current revision and returns stable links without PDF bytes', async () => {
    const { app, access, camilleCv } = setup()
    const result = await mcp(app, access.token, { jsonrpc: '2.0', id: 14, method: 'tools/call', params: { name: 'export_pdf', arguments: { cvId: camilleCv.id } } })
    const payload = JSON.parse(result.body.result.content[0].text) as { revision: { number: number }; links: { pdf: string; revision: string } }

    expect(payload.revision.number).toBe(1)
    expect(payload.links.pdf).toContain(`/api/cvs/${camilleCv.id}/revisions/${camilleCv.revision.id}/pdf`)
    expect(payload.links.revision).toBe(`http://localhost:5173/cv/${camilleCv.id}/revisions/${camilleCv.revision.id}`)
  })

  it('rejects the next call after revocation', async () => {
    const { app, access, database } = setup()
    const user = { id: camille.id, email: camille.email, name: camille.name }
    const initialized = await mcp(app, access.token, initialize)
    const revoke = database.$client.prepare('UPDATE agent_tokens SET revoked_at = ? WHERE id = ?').run(new Date().toISOString(), access.access.id)
    const call = await mcp(app, access.token, { jsonrpc: '2.0', id: 7, method: 'tools/call', params: { name: 'list_cvs', arguments: {} } })

    expect(initialized.response.status).toBe(200)
    expect(revoke.changes).toBe(1)
    expect(user.email).toBe('camille@exemple.fr')
    expect(call.response.status).toBe(401)
    expect(call.body.error.code).toBe('UNAUTHORIZED')
  })

  it('range exigences et recherche avec l’offre, et signale les éléments sans fait', async () => {
    const { app, access, camilleCv, louisCv } = setup()
    const call = async (name: string, args: Record<string, unknown>) => (await mcp(app, access.token, { jsonrpc: '2.0', id: 90, method: 'tools/call', params: { name, arguments: args } })).body.result
    const read = (result: { content: { text: string }[] }) => JSON.parse(result.content[0]!.text)
    const variant = read(await call('create_variant', { sourceCvId: camilleCv.id, title: 'Backend · Norda Énergie', application: { text: 'Offre fictive' } }))
    const requirements = [{ name: 'Python', variants: ['FastAPI'], importance: 'required' }]

    const saved = await call('set_application_details', { cvId: variant.cv.id, requirements })
    expect(saved.isError).toBeUndefined()
    const cv = read(await call('get_cv', { cvId: variant.cv.id }))
    expect(cv.application).toMatchObject({ requirements, requirementsBy: 'Claude Code', research: null })

    expect((await call('set_application_details', { cvId: variant.cv.id })).isError).toBe(true)
    expect((await call('set_application_details', { cvId: louisCv.id, requirements })).content[0].text).toBe('Ce CV est introuvable')

    cv.document.sections = [{ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Backend' }] }]
    const revision = read(await call('save_revision', { cvId: variant.cv.id, baseRevisionId: cv.revision.id, document: cv.document, label: 'Essai' }))
    expect(revision.itemsWithoutFacts).toEqual(['Expériences : Backend'])
  })

  function caller(app: ReturnType<typeof createApp>, token: string) {
    return async (name: string, args: Record<string, unknown>) => (await mcp(app, token, { jsonrpc: '2.0', id: 95, method: 'tools/call', params: { name, arguments: args } })).body.result
  }

  it('corrige une ligne avec edit_cv, une révision par lot', async () => {
    const { app, access, database, camilleCv, louisCv } = setup()
    const call = caller(app, access.token)
    const document = { ...camilleCv.document, sections: [{ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Backend', t: 'Avant' }, { h: 'Support' }] }] }
    const base = JSON.parse((await call('save_revision', { cvId: camilleCv.id, baseRevisionId: camilleCv.revision.id, document, label: 'Base' })).content[0].text)
    const edit = {
      cvId: camilleCv.id,
      baseRevisionId: base.revision.id,
      label: 'Une ligne',
      idempotencyKey: 'lot-1',
      operations: [
        { op: 'update_item', sectionId: 'exp', itemIndex: 0, patch: { t: 'Après' } },
        { op: 'set_header', patch: { links: [{ label: 'gitlab.com/camille', url: 'https://github.com/camille-demo' }] } }
      ]
    }
    const saved = JSON.parse((await call('edit_cv', edit)).content[0].text)
    const replayed = JSON.parse((await call('edit_cv', edit)).content[0].text)
    const current = JSON.parse((await call('get_cv', { cvId: camilleCv.id })).content[0].text)

    expect(saved).toMatchObject({ revision: { number: 3, author: 'agent', label: 'Une ligne' }, linkWarnings: [expect.stringContaining('gitlab.com/camille')] })
    expect(replayed.revision.id).toBe(saved.revision.id)
    expect(current.document.sections[0].items).toEqual([{ h: 'Backend', t: 'Après' }, { h: 'Support' }])

    const next = { ...edit, baseRevisionId: saved.revision.id, idempotencyKey: undefined }
    const refusals = [
      [{ ...edit, idempotencyKey: undefined }, 'Révision courante :'],
      [next, 'ne changent rien'],
      [{ ...next, operations: [edit.operations[1], { op: 'remove_section', sectionId: 'absente' }] }, 'Opération 2 refusée'],
      [{ ...next, operations: [{ op: 'update_item', sectionId: 'exp', itemIndex: 0, patch: { factIds: ['invente'] } }] }, 'invente (inconnu)'],
      [{ ...next, cvId: louisCv.id }, 'Ce CV est introuvable']
    ] as const
    for (const [args, message] of refusals) expect(await call('edit_cv', args)).toMatchObject({ isError: true, content: [{ text: expect.stringContaining(message) }] })
    expect(database.$client.prepare('SELECT count(*) AS total FROM revisions WHERE cv_id = ?').get(camilleCv.id)).toEqual({ total: 3 })
  })

  it('relit le PDF avec son texte et une image par page, pour son propriétaire seulement', async () => {
    const { app, access, camilleCv, louisCv } = setup()
    const call = caller(app, access.token)
    const { content } = await call('review_pdf', { cvId: camilleCv.id })

    expect(JSON.parse(content[0].text)).toEqual({ revision: { id: camilleCv.revision.id, number: 1 }, warnings: [], pageCount: 1, imagesShown: 1, links: [], text: 'Camille Exemple' })
    expect(content).toHaveLength(2)
    expect(content[1]).toMatchObject({ type: 'image', mimeType: 'image/png' })
    expect(Buffer.from(content[1].data, 'base64').subarray(1, 4).toString()).toBe('PNG')
    expect((await call('review_pdf', { cvId: louisCv.id })).content[0].text).toBe('Ce CV est introuvable')
    expect((await call('review_pdf', { cvId: camilleCv.id, revisionId: louisCv.revision.id })).isError).toBe(true)
  })
  it('signale les oublis à la création, à l’enregistrement et à l’export', async () => {
    const { app, access, camilleCv } = setup()
    const call = caller(app, access.token)
    const read = async (name: string, args: Record<string, unknown>) => JSON.parse((await call(name, args)).content[0].text)
    const data = await read('get_data', {})
    const infos = { email: 'camille@exemple.fr', links: [{ label: 'LinkedIn', url: 'https://linkedin.com/in/camille-demo' }] }
    expect((await call('apply_data_changes', { baseRevisionId: data.revision.id, label: 'Infos', operations: [{ op: 'set_infos', infos }] })).isError).toBeUndefined()
    const application = { text: 'Offre fictive' }
    const first = await read('create_variant', { sourceCvId: camilleCv.id, title: 'Offre A', application })
    const second = await read('create_variant', { sourceCvId: first.cv.id, title: 'Offre B', application })
    const cvId = second.cv.id

    expect(first.warnings.join()).not.toContain('Départ')
    expect(second.warnings.join()).toMatch(/Départ : « Offre A ».*aucune exigence.*reconnecter flowcv.*aucune recherche.*LinkedIn/)

    const { document } = await read('get_cv', { cvId })
    document.header.contacts = 'camille@exemple.fr'
    document.sections = [{ id: 'ref', title: 'Référence', col: 'side', vis: true, items: [{ t: 'dominique@exemple.org' }] }]
    const saved = await read('save_revision', { cvId, baseRevisionId: second.revision.id, document, label: 'Essai' })
    expect(saved.warnings).toHaveLength(4)
    expect((await read('export_pdf', { cvId })).warnings).toEqual([expect.stringContaining('sans relecture'), ...saved.warnings])

    const requirements = [{ name: 'Python', importance: 'required' }]
    const research = { summary: 'Entreprise fictive', sources: [{ label: 'Site' }], reviews: null, alerts: [], questions: [] }
    expect((await call('set_application_details', { cvId, requirements, research })).isError).toBeUndefined()
    const fixed = await read('edit_cv', { cvId, baseRevisionId: saved.revision.id, label: 'Oublis corrigés', operations: [
      { op: 'set_header', patch: { links: [{ url: 'https://linkedin.com/in/camille-demo' }] } },
      { op: 'update_item', sectionId: 'ref', itemIndex: 0, patch: { t: 'Référence sur demande' } }
    ] })
    expect(fixed.warnings).toEqual([])
    expect((await read('review_pdf', { cvId })).warnings).toEqual([])
    expect((await read('export_pdf', { cvId })).warnings).toEqual([])
  })

  it('contrôle chaque révision enregistrée, puis la rend avec ses images', async () => {
    const { app, access, camilleCv } = setup()
    const call = caller(app, access.token)
    const read = async (name: string, args: Record<string, unknown>) => JSON.parse((await call(name, args)).content[0].text)
    const document = { ...camilleCv.document, sections: [{ id: 'p', title: 'Mon univers', col: 'main', vis: true, items: [{ t: 'Camille' }] }] }
    const saved = await read('save_revision', { cvId: camilleCv.id, baseRevisionId: camilleCv.revision.id, document, label: 'Essai' })
    expect(saved.check).toMatchObject({ pageCount: 1, match: null, readability: { score: expect.any(Number) } })
    expect(saved.check.readability.problems).toContainEqual({ check: 'Titres de section', gain: '+15 points', issues: [{ problem: expect.stringContaining('Mon univers'), fix: expect.any(String) }] })
    expect(saved.check).not.toHaveProperty('text')
    // Le contrôle automatique n'est pas une relecture.
    expect((await read('export_pdf', { cvId: camilleCv.id })).warnings[0]).toContain('sans relecture')
    const result = await call('check_revision', { cvId: camilleCv.id })
    expect(result.content[1]).toMatchObject({ type: 'image', mimeType: 'image/png' })
    expect(JSON.parse(result.content[0].text)).toMatchObject({ text: 'Camille Exemple', imagesShown: 1, readability: saved.check.readability })
    expect((await read('export_pdf', { cvId: camilleCv.id })).warnings.join()).not.toContain('sans relecture')
  })

  it('garde la révision quand le rendu échoue', async () => {
    const { database, access, camilleCv } = setup()
    const app = createApp(database, { dataDir: '/tmp/flowcv-mcp-test', render: async () => { throw new Error('Chromium absent') } })
    const call = caller(app, access.token)
    const read = async (name: string, args: Record<string, unknown>) => JSON.parse((await call(name, args)).content[0].text)
    const saved = await read('save_revision', { cvId: camilleCv.id, baseRevisionId: camilleCv.revision.id, document: camilleCv.document, label: 'Essai' })
    expect(saved).toMatchObject({ check: null, warnings: [expect.stringContaining('elle est bien enregistrée')] })
    expect((await read('get_cv', { cvId: camilleCv.id })).revision.id).toBe(saved.revision.id)
  })

  it('refuse de contrôler le CV d’un autre compte', async () => {
    const { app, access, louisCv } = setup()
    expect((await caller(app, access.token)('check_revision', { cvId: louisCv.id, revisionId: louisCv.revision.id })).isError).toBe(true)
  })
})
