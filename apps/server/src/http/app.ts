import { z } from 'zod'
import { Hono } from 'hono'
import { config } from '../config'
import type { Context } from 'hono'
import { fontCss } from '../render/fonts'
import { DomainError } from '../domain/errors'
import { createDatabase } from '../db/database'
import { createMcpHandler } from '../mcp/server'
import type { AppDatabase } from '../db/database'
import type { ExportDependencies } from '../domain/exports'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { exportRevision, readExportFile } from '../domain/exports'
import { getSessionUser, login, logout, signup } from '../domain/auth'
import { createAgentToken, listAgentTokens, revokeAgentToken } from '../domain/agentTokens'
import { createCv, deleteCv, duplicateCv, getCv, listCvs, renameCv, setApplication } from '../domain/cvs'
import { getRevision, listRevisions, restoreRevision, saveRevisionWithStatus } from '../domain/revisions'

const SESSION_COOKIE = 'flowcv_session'
const PUBLIC_PATHS = new Set(['/api/auth/signup', '/api/auth/login', '/api/render/fonts.css'])

const credentials = z.object({
  email: z.string().email('Adresse e-mail invalide'),
  password: z.string()
})

const titleInput = z.object({
  title: z.string().trim().min(1, 'Le titre est obligatoire')
})

const duplicateInput = z.object({
  title: z.string().trim().min(1, 'Le titre est obligatoire'),
  application: z.object({
    company: z.string().optional(),
    role: z.string().optional(),
    link: z.string().optional(),
    text: z.string().trim().min(1, 'Le texte de l’offre est obligatoire')
  }).optional()
})

const revisionInput = z.object({
  baseRevisionId: z.string().min(1),
  document: z.unknown(),
  idempotencyKey: z.string().min(1).max(100).optional()
})

const restoreRevisionInput = z.object({
  baseRevisionId: z.string().min(1)
})

const applicationInput = z.object({
  company: z.string().optional(),
  role: z.string().optional(),
  link: z.string().optional(),
  text: z.string().trim().min(1, 'Le texte de l’offre est obligatoire')
})

const agentTokenInput = z.object({
  client: z.enum(['Claude Code', 'Codex'], { error: 'Choisis Claude Code ou Codex' })
})

const errorStatuses = {
  VALIDATION: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  CONFLICT: 409
} as const

type Env = { Variables: { user: ReturnType<typeof getSessionUser> } }

async function parseCredentials(c: Context) {
  const parsed = credentials.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Données invalides'
    throw new DomainError('VALIDATION', message)
  }
  return parsed.data
}

async function parseBody<T extends z.ZodType>(c: Context, schema: T): Promise<z.output<T>> {
  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Données invalides'
    throw new DomainError('VALIDATION', message)
  }
  return parsed.data
}

function openSession(c: Context, sessionId: string) {
  setCookie(c, SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: config.sessionDays * 86_400
  })
}

export function createApp(database: AppDatabase = createDatabase(`${config.dataDir}/flowcv.sqlite`), options: ExportDependencies = {}) {
  const exportDependencies = { dataDir: config.dataDir, ...options }
  const app = new Hono<Env>()

  app.use('/api/*', async (c, next) => {
    if (PUBLIC_PATHS.has(c.req.path)) return next()
    c.set('user', getSessionUser(database, getCookie(c, SESSION_COOKIE)))
    return next()
  })

  app.post('/api/auth/signup', async (c) => {
    const { email, password } = await parseCredentials(c)
    const result = signup(database, email, password, config.sessionDays)
    openSession(c, result.session.id)
    return c.json({ user: result.user }, 201)
  })

  app.post('/api/auth/login', async (c) => {
    const { email, password } = await parseCredentials(c)
    const result = login(database, email, password, config.sessionDays)
    openSession(c, result.session.id)
    return c.json({ user: result.user })
  })

  app.post('/api/auth/logout', (c) => {
    logout(database, getCookie(c, SESSION_COOKIE))
    deleteCookie(c, SESSION_COOKIE, { path: '/', httpOnly: true, sameSite: 'Lax' })
    return c.body(null, 204)
  })

  app.get('/api/agent-tokens', (c) => c.json({ accesses: listAgentTokens(database, c.get('user')) }))
  app.post('/api/agent-tokens', async (c) => {
    const { client } = await parseBody(c, agentTokenInput)
    return c.json({ ...createAgentToken(database, c.get('user'), client), mcpUrl: config.mcpUrl }, 201)
  })
  app.post('/api/agent-tokens/:id/revoke', (c) => {
    const access = revokeAgentToken(database, c.get('user'), c.req.param('id'))
    return c.json({ access })
  })

  app.get('/api/render/fonts.css', (c) => {
    c.header('Content-Type', 'text/css; charset=UTF-8')
    c.header('Cache-Control', 'public, max-age=86400')
    return c.body(fontCss())
  })

  app.get('/api/me', (c) => c.json({ user: c.get('user') }))
  app.get('/api/cvs', (c) => c.json({ cvs: listCvs(database, c.get('user')) }))
  app.get('/api/cvs/:id', (c) => c.json({ cv: getCv(database, c.get('user'), c.req.param('id')) }))
  app.post('/api/cvs', (c) => c.json({ cv: createCv(database, c.get('user')) }, 201))
  app.post('/api/cvs/:id/duplicate', async (c) => {
    const input = await parseBody(c, duplicateInput)
    return c.json({ cv: duplicateCv(database, c.get('user'), c.req.param('id'), input) }, 201)
  })
  app.patch('/api/cvs/:id', async (c) => {
    const { title } = await parseBody(c, titleInput)
    return c.json({ cv: renameCv(database, c.get('user'), c.req.param('id'), title) })
  })
  app.post('/api/cvs/:id/revisions', async (c) => {
    const input = await parseBody(c, revisionInput)
    const result = saveRevisionWithStatus(database, c.get('user'), c.req.param('id'), {
      ...input,
      author: 'user',
      via: 'Éditeur web',
      label: 'Modifications dans l’éditeur'
    })
    return c.json({ cv: result.cv }, result.replayed ? 200 : 201)
  })
  app.get('/api/cvs/:id/revisions', (c) => c.json({ revisions: listRevisions(database, c.get('user'), c.req.param('id')) }))
  app.get('/api/cvs/:id/revisions/:revisionId', (c) => c.json({ revision: getRevision(database, c.get('user'), c.req.param('id'), c.req.param('revisionId')) }))
  app.post('/api/cvs/:id/revisions/:revisionId/restore', async (c) => {
    const input = await parseBody(c, restoreRevisionInput)
    const cv = restoreRevision(database, c.get('user'), c.req.param('id'), c.req.param('revisionId'), input)
    return c.json({ cv }, 201)
  })
  app.post('/api/cvs/:id/revisions/:revisionId/export', async (c) => {
    const result = await exportRevision(database, c.get('user'), c.req.param('id'), c.req.param('revisionId'), exportDependencies)
    return c.json(result, result.created ? 201 : 200)
  })
  app.get('/api/cvs/:id/revisions/:revisionId/pdf', async (c) => {
    const result = await readExportFile(database, c.get('user'), c.req.param('id'), c.req.param('revisionId'), exportDependencies)
    c.header('Content-Type', 'application/pdf')
    c.header('Content-Disposition', `attachment; filename="${result.export.fileName}"`)
    return c.body(result.bytes)
  })
  app.put('/api/cvs/:id/application', async (c) => {
    const input = await parseBody(c, applicationInput)
    return c.json({ cv: setApplication(database, c.get('user'), c.req.param('id'), input) })
  })
  app.delete('/api/cvs/:id', (c) => {
    deleteCv(database, c.get('user'), c.req.param('id'))
    return c.body(null, 204)
  })

  app.all('/mcp', async (c) => createMcpHandler(database, config.webUrl, exportDependencies)(c.req.raw))

  app.onError((error, c) => {
    if (error instanceof DomainError) {
      const body = { error: { code: error.code, message: error.message }, ...error.details }
      return c.json(body, errorStatuses[error.code])
    }
    const body = { error: { code: 'INTERNAL', message: 'Une erreur interne est survenue' } }
    return c.json(body, 500)
  })

  return app
}

export type FlowcvApp = ReturnType<typeof createApp>
