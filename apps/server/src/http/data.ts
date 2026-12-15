import { z } from 'zod'
import type { Context, Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { DomainError } from '../domain/errors'
import type { AuthUser } from '../domain/auth'
import { dataOperationsSchema } from '@flowcv/cv'
import type { AppDatabase } from '../db/database'
import { applyDataChanges, getData, getDataRevision, listDataHistory, restoreData } from '../domain/data'
import { addSourceFile, deletePhoto, deleteSourceFile, getPhoto, listSourceFiles, photoInfo, readSourceFile, setPhoto, type FileDependencies } from '../domain/dataFiles'

type DataEnv = { Variables: { user: AuthUser } }
type ParseBody = <T extends z.ZodType>(c: Context, schema: T) => Promise<z.output<T>>

const MB = 1024 * 1024
const PHOTO_LIMIT = 5 * MB
const SOURCE_LIMIT = 20 * MB
const JSON_LIMIT = 2 * MB

const changesInput = z.object({ baseRevisionId: z.string().min(1), operations: dataOperationsSchema, idempotencyKey: z.string().min(1).max(100).optional() })
const restoreInput = z.object({ baseRevisionId: z.string().min(1) })

export function limitBody(maxSize: number, reason: string, message: string) {
  return bodyLimit({
    maxSize,
    onError: () => {
      throw new DomainError('VALIDATION', reason, message)
    }
  })
}

const limitFile = (maxSize: number) => limitBody(maxSize, 'fileTooLarge', `Le fichier dépasse ${maxSize / MB} Mo`)
const limitJson = limitBody(JSON_LIMIT, 'bodyTooLarge', 'Le contenu envoyé est trop volumineux')

async function bytesOf(request: Request) {
  return Buffer.from(await request.arrayBuffer())
}

function fileName(header: string | undefined) {
  try {
    return decodeURIComponent(header ?? '') || 'fichier'
  } catch {
    return 'fichier'
  }
}

function attachment(name: string) {
  const ascii = name.replace(/[^\x20-\x7e]/g, '_').replace(/["\\%]/g, '_')
  const encoded = encodeURIComponent(name).replace(/['()*]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
  return `attachment; filename="${ascii}"; filename*=UTF-8''${encoded}`
}

export function mountDataRoutes(app: Hono<DataEnv>, database: AppDatabase, deps: FileDependencies, parseBody: ParseBody) {
  app.get('/api/data', (c) => {
    const user = c.get('user')
    return c.json({ data: getData(database, user), photo: photoInfo(database, user), sourceCount: listSourceFiles(database, user).length })
  })
  app.post('/api/data/changes', limitJson, async (c) => {
    const input = await parseBody(c, changesInput)
    const result = applyDataChanges(database, c.get('user'), { ...input, author: 'user', via: 'Éditeur web', label: 'Modifications dans la Data' })
    return c.json({ data: result.data, created: result.created }, result.replayed ? 200 : 201)
  })
  app.get('/api/data/revisions', (c) => c.json({ revisions: listDataHistory(database, c.get('user')) }))
  app.get('/api/data/revisions/:id', (c) => c.json({ data: getDataRevision(database, c.get('user'), c.req.param('id')) }))
  app.post('/api/data/revisions/:id/restore', limitJson, async (c) => {
    const { baseRevisionId } = await parseBody(c, restoreInput)
    return c.json({ data: restoreData(database, c.get('user'), c.req.param('id'), { baseRevisionId }) }, 201)
  })
  app.put('/api/data/photo', limitFile(PHOTO_LIMIT), async (c) => {
    return c.json({ photo: setPhoto(database, c.get('user'), deps, await bytesOf(c.req.raw)) })
  })
  app.get('/api/data/photo', (c) => {
    const photo = getPhoto(database, c.get('user'), deps)
    c.header('Content-Type', photo.mime)
    c.header('Cache-Control', 'private, no-store')
    c.header('X-Content-Type-Options', 'nosniff')
    return c.body(photo.bytes)
  })
  app.delete('/api/data/photo', (c) => {
    deletePhoto(database, c.get('user'), deps)
    return c.body(null, 204)
  })
  app.get('/api/data/sources', (c) => c.json({ files: listSourceFiles(database, c.get('user')) }))
  app.post('/api/data/sources', limitFile(SOURCE_LIMIT), async (c) => {
    const name = fileName(c.req.header('x-file-name'))
    return c.json({ file: addSourceFile(database, c.get('user'), deps, { name, bytes: await bytesOf(c.req.raw) }) }, 201)
  })
  app.get('/api/data/sources/:id', (c) => {
    const { file, bytes } = readSourceFile(database, c.get('user'), deps, c.req.param('id'), { markRead: false })
    c.header('Content-Type', file.mime)
    c.header('Cache-Control', 'private, no-store')
    c.header('X-Content-Type-Options', 'nosniff')
    c.header('Content-Disposition', attachment(file.name))
    return c.body(bytes)
  })
  app.delete('/api/data/sources/:id', (c) => {
    deleteSourceFile(database, c.get('user'), deps, c.req.param('id'))
    return c.body(null, 204)
  })
}
