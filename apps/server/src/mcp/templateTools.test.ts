import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync } from 'node:fs'
import { createApp } from '../http/app'
import { testPdf } from '../render/testPdf'
import { createDatabase } from '../db/database'
import { createCv } from '../domain/cvs'
import { createAgentToken } from '../domain/agentTokens'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }

afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const insertUser = database.$client.prepare("INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, 'unused', '2026-12-01T08:00:00.000Z')")
  for (const user of [camille, louis]) insertUser.run(user.id, user.email)
  const app = createApp(database, { render: async () => testPdf('Camille'), dataDir: mkdtempSync(join(tmpdir(), 'flowcv-mcp-templates-')) })
  const agent = (token: string) => async (name: string, args: Record<string, unknown> = {}) => {
    const response = await app.request('/mcp', {
      method: 'POST',
      headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
    })
    const { result } = await response.json() as { result: { isError?: boolean; content: { text: string }[] } }
    const text = result.content[0]!.text
    return result.isError ? { error: text } : JSON.parse(text)
  }
  return {
    cv: createCv(database, camille),
    call: agent(createAgentToken(database, camille, 'Claude Code').token),
    other: agent(createAgentToken(database, louis, 'Claude Code').token)
  }
}

describe('outils MCP des templates', () => {
  it('crée, liste, lit et modifie un template', async () => {
    const { call, cv } = setup()
    const created = await call('save_template', { name: 'Une colonne', from: { model: 'simple' }, layout: { accent: '#224466' } })
    expect(created).toMatchObject({ name: 'Une colonne', columns: 1, usedBy: 0, layout: { accent: '#224466' } })
    expect(created.link).toMatch(/\/templates\//)
    const [listed] = await call('list_templates')
    expect(listed).toMatchObject({ id: created.id, columns: 1 })
    expect(listed.layout).toBeUndefined()

    await call('apply_template', { cvId: cv.id, templateId: created.id })
    const updated = await call('save_template', { id: created.id, layout: { cols: 2, hIcon: 'outline' } })
    expect(updated).toMatchObject({ columns: 2, layout: { accent: '#224466', hIcon: 'outline' } })
    expect((await call('save_template', { id: created.id, layout: { hIcon: null } })).layout.hIcon).toBeUndefined()
    expect((await call('get_template', { templateId: created.id })).cvs).toEqual([{ id: cv.id, title: cv.title, changed: true }])
    expect((await call('get_cv', { cvId: cv.id })).document.layout.cols).toBe(1)
  })

  it('applique un template dans une révision de l’agent, avec les notes, une seule fois par clé', async () => {
    const { call, cv } = setup()
    const template = await call('save_template', { name: 'Colonnes', from: { model: 'columns' } })
    const input = { cvId: cv.id, templateId: template.id, baseRevisionId: cv.revision.id, idempotencyKey: 'essai' }
    const applied = await call('apply_template', input)
    expect(applied.revision).toMatchObject({ number: 2, author: 'agent', label: 'Template « Colonnes » appliqué' })
    expect(applied.check.readability.score).toEqual(expect.any(Number))
    expect((await call('apply_template', input)).revision.id).toBe(applied.revision.id)
    expect((await call('apply_template', { ...input, idempotencyKey: 'autre' })).error).toContain('Révision courante')
    expect((await call('get_cv', { cvId: cv.id })).template).toEqual({ id: template.id, name: 'Colonnes', changed: false })
  })

  it('explique une demande incomplète', async () => {
    const { call, cv } = setup()
    expect((await call('save_template', { name: 'Sans origine' })).error).toContain('from')
    expect((await call('save_template', { name: 'Deux origines', from: { cvId: cv.id, model: 'simple' } })).error).toContain('une seule origine')
    expect((await call('save_template', { id: 'x', from: { cvId: cv.id } })).error).toContain('from')
  })

  it('ne montre et ne change rien d’un autre compte', async () => {
    const { call, other, cv } = setup()
    const template = await call('save_template', { name: 'Privé', from: { cvId: cv.id } })
    expect(await other('list_templates')).toEqual([])
    expect((await other('get_template', { templateId: template.id })).error).toContain('introuvable')
    expect((await other('save_template', { id: template.id, name: 'Volé' })).error).toContain('introuvable')
    expect((await other('save_template', { name: 'Volé', from: { cvId: cv.id } })).error).toContain('introuvable')
    expect((await other('apply_template', { cvId: cv.id, templateId: template.id })).error).toContain('introuvable')
    expect(await call('list_templates')).toHaveLength(1)
  })
})
