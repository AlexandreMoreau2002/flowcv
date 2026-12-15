import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync } from 'node:fs'
import { createApp } from '../http/app'
import { strToU8, zipSync } from 'fflate'
import { createDatabase } from '../db/database'
import { addSourceFile } from '../domain/dataFiles'
import { createAgentToken } from '../domain/agentTokens'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }
const png = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex')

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
  const dataDir = mkdtempSync(join(tmpdir(), 'flowcv-mcp-data-'))
  const access = createAgentToken(database, camille, 'Claude Code')
  const louisAccess = createAgentToken(database, louis, 'Claude Code')
  return { app: createApp(database, { dataDir }), database, dataDir, access, louisAccess }
}

async function mcp(app: ReturnType<typeof createApp>, token: string | undefined, message: unknown) {
  const response = await app.request('/mcp', {
    method: 'POST',
    headers: { accept: 'application/json, text/event-stream', 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify(message)
  })
  return { response, body: await response.json() as Record<string, any> }
}

const call = (id: number, name: string, args: Record<string, unknown>) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })
const text = (body: Record<string, any>) => JSON.parse(body.result.content[0].text)

describe('outils MCP de la Data', () => {
  it('lit puis écrit la Data par lot, avec l auteur agent', async () => {
    const { app, access } = setup()
    const read = text((await mcp(app, access.token, call(1, 'get_data', {}))).body)
    const written = await mcp(app, access.token, call(2, 'apply_data_changes', {
      baseRevisionId: read.revision.id,
      label: 'Import du CV',
      operations: [{ op: 'add_entry', entry: { section: 'experience', fields: { title: 'Dev backend', org: 'Norda Énergie' }, facts: [{ type: 'skill', text: 'Kubernetes', sources: [{ type: 'github', label: 'norda-infra' }] }] } }]
    }))
    const result = text(written.body)
    expect(result.revision.number).toBe(2)
    expect(result.revision.author).toBe('agent')
    expect(result.revision.via).toBe('Claude Code')
    expect(result.created.facts).toHaveLength(1)
    const section = text((await mcp(app, access.token, call(3, 'get_data', { section: 'experience' }))).body)
    expect(section.entries[0].facts[0].status).toBe('to_verify')
    const other = text((await mcp(app, access.token, call(4, 'get_data', { section: 'education' }))).body)
    expect(other.entries).toEqual([])
    const history = text((await mcp(app, access.token, call(5, 'list_data_history', {}))).body)
    expect(history.revisions).toHaveLength(2)
    const restored = text((await mcp(app, access.token, call(6, 'restore_data', { revisionId: read.revision.id, baseRevisionId: result.revision.id }))).body)
    expect(restored.revision.number).toBe(3)
  })

  it('renvoie une erreur lisible sur une base périmée', async () => {
    const { app, access } = setup()
    const response = await mcp(app, access.token, call(1, 'apply_data_changes', { baseRevisionId: 'ancienne', label: 'x', operations: [{ op: 'set_infos', infos: { name: 'Camille' } }] }))
    expect(response.body.result.isError).toBe(true)
    expect(response.body.result.content[0].text).toContain('Révision courante')
  })

  it('dépose une photo en base64', async () => {
    const { app, access } = setup()
    const result = text((await mcp(app, access.token, call(1, 'set_photo', { base64: png.toString('base64') }))).body)
    expect(result.photo.mime).toBe('image/png')
    const refused = await mcp(app, access.token, call(2, 'set_photo', { base64: Buffer.from('pas une image').toString('base64') }))
    expect(refused.body.result.isError).toBe(true)
  })

  it('lit un fichier du ZIP déposé et le marque comme lu', async () => {
    const { app, access, database, dataDir } = setup()
    const zip = Buffer.from(zipSync({ 'Positions.csv': strToU8('Company Name,Title\nNorda Énergie,Dev backend\n'), 'logo.bin': new Uint8Array([1, 2, 3]) }))
    const file = addSourceFile(database, camille, { dataDir }, { name: 'Profile.zip', bytes: zip })
    const listing = text((await mcp(app, access.token, call(1, 'get_source_file', { fileId: file.id }))).body)
    expect(listing.entries.map((entry: { name: string }) => entry.name)).toEqual(['Positions.csv', 'logo.bin'])
    const content = await mcp(app, access.token, call(2, 'get_source_file', { fileId: file.id, entry: 'Positions.csv' }))
    expect(content.body.result.content[0].text).toContain('Norda Énergie,Dev backend')
    const binary = await mcp(app, access.token, call(3, 'get_source_file', { fileId: file.id, entry: 'logo.bin' }))
    expect(binary.body.result.isError).toBe(true)
    const missing = await mcp(app, access.token, call(4, 'get_source_file', { fileId: file.id, entry: 'absent.csv' }))
    expect(missing.body.result.isError).toBe(true)
    expect(text((await mcp(app, access.token, call(5, 'list_source_files', {}))).body).files[0].readAt).not.toBeNull()
  })

  it('renvoie une image telle quelle', async () => {
    const { app, access, database, dataDir } = setup()
    const file = addSourceFile(database, camille, { dataDir }, { name: 'capture.png', bytes: png })
    const result = await mcp(app, access.token, call(1, 'get_source_file', { fileId: file.id }))
    expect(result.body.result.content[0]).toMatchObject({ type: 'image', mimeType: 'image/png', data: png.toString('base64') })
  })

  it('borne la lecture d une archive (bombe ZIP et trop d entrées)', async () => {
    const { app, access, database, dataDir } = setup()
    const bomb = Buffer.from(zipSync({ 'gros.csv': new Uint8Array(30 * 1024 * 1024) }))
    const bombFile = addSourceFile(database, camille, { dataDir }, { name: 'bombe.zip', bytes: bomb })
    const refused = await mcp(app, access.token, call(1, 'get_source_file', { fileId: bombFile.id, entry: 'gros.csv' }))
    expect(refused.body.result.isError).toBe(true)
    const many = Object.fromEntries(Array.from({ length: 1001 }, (_, index) => [`f${index}.txt`, new Uint8Array(1)]))
    const manyFile = addSourceFile(database, camille, { dataDir }, { name: 'many.zip', bytes: Buffer.from(zipSync(many)) })
    const tooMany = await mcp(app, access.token, call(2, 'get_source_file', { fileId: manyFile.id }))
    expect(tooMany.body.result.isError).toBe(true)
  })

  it('signale un fichier illisible sans le marquer comme lu', async () => {
    const { app, access, database, dataDir } = setup()
    const zip = addSourceFile(database, camille, { dataDir }, { name: 'casse.zip', bytes: Buffer.from('504b0304ffff', 'hex') })
    const pdf = addSourceFile(database, camille, { dataDir }, { name: 'casse.pdf', bytes: Buffer.from('%PDF-1.7 rien') })
    const brokenZip = await mcp(app, access.token, call(1, 'get_source_file', { fileId: zip.id }))
    const brokenPdf = await mcp(app, access.token, call(2, 'get_source_file', { fileId: pdf.id }))
    expect(brokenZip.body.result).toMatchObject({ isError: true, content: [{ text: 'Cette archive est illisible' }] })
    expect(brokenPdf.body.result).toMatchObject({ isError: true, content: [{ text: 'Ce PDF est illisible' }] })
    const files = text((await mcp(app, access.token, call(3, 'list_source_files', {}))).body).files
    expect(files.map((file: { readAt: string | null }) => file.readAt)).toEqual([null, null])
  })

  it('lit un texte long en plusieurs fois', async () => {
    const { app, access, database, dataDir } = setup()
    const zip = Buffer.from(zipSync({ 'long.txt': strToU8('a'.repeat(200_000) + 'fin') }))
    const file = addSourceFile(database, camille, { dataDir }, { name: 'long.zip', bytes: zip })
    const first = text((await mcp(app, access.token, call(1, 'get_source_file', { fileId: file.id, entry: 'long.txt' }))).body)
    expect(first).toMatchObject({ totalLength: 200_003, nextOffset: 200_000 })
    const second = text((await mcp(app, access.token, call(2, 'get_source_file', { fileId: file.id, entry: 'long.txt', offset: first.nextOffset }))).body)
    expect(second).toMatchObject({ text: 'fin', nextOffset: null })
  })

  it('refuse un base64 invalide et un corps trop gros', async () => {
    const { app, access } = setup()
    const invalid = await mcp(app, access.token, call(1, 'set_photo', { base64: `${png.toString('base64')}*` }))
    expect(invalid.body.result?.isError ?? Boolean(invalid.body.error)).toBe(true)
    const huge = await mcp(app, access.token, call(2, 'set_photo', { base64: 'A'.repeat(9 * 1024 * 1024) }))
    expect(huge.response.status).toBe(400)
    expect(huge.body.error.reason).toBe('bodyTooLarge')
  })

  it('isole les comptes', async () => {
    const { app, access, louisAccess, database, dataDir } = setup()
    const file = addSourceFile(database, camille, { dataDir }, { name: 'capture.png', bytes: png })
    const camilleData = text((await mcp(app, access.token, call(1, 'get_data', {}))).body)
    await mcp(app, access.token, call(2, 'apply_data_changes', { baseRevisionId: camilleData.revision.id, label: 'Infos', operations: [{ op: 'set_infos', infos: { name: 'Camille Demo' } }] }))
    const louisData = text((await mcp(app, louisAccess.token, call(3, 'get_data', {}))).body)
    expect(louisData.infos.name).toBe('')
    expect(louisData.sources).toBe(0)
    expect(text((await mcp(app, louisAccess.token, call(4, 'list_source_files', {}))).body).files).toEqual([])
    expect((await mcp(app, louisAccess.token, call(5, 'get_source_file', { fileId: file.id }))).body.result.isError).toBe(true)
    expect(text((await mcp(app, louisAccess.token, call(6, 'list_data_history', {}))).body).revisions).toHaveLength(1)
    const camilleHistory = text((await mcp(app, access.token, call(7, 'list_data_history', {}))).body)
    const refused = await mcp(app, louisAccess.token, call(8, 'restore_data', { revisionId: camilleHistory.revisions[1].id, baseRevisionId: louisData.revision.id }))
    expect(refused.body.result.isError).toBe(true)
  })
})
