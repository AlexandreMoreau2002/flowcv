import { z } from 'zod'
import { Hono } from 'hono'
import { config } from '../config'
import type { Context } from 'hono'
import { fontFile, fontLinksCss } from '../render/fonts'
import { limitBody, mountDataRoutes } from './data'
import { mountTemplateRoutes } from './templates'
import { DomainError } from '../domain/errors'
import { createDatabase } from '../db/database'
import { requirementsSchema } from '@flowcv/cv'
import { createMcpHandler } from '../mcp/server'
import type { AppDatabase } from '../db/database'
import type { ExportDependencies } from '../domain/exports'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { exportRevision, readExportFile } from '../domain/exports'
import { setApplicationDetails } from '../domain/applications'
import { createAgentToken, listAgentTokens, revokeAgentToken } from '../domain/agentTokens'
import { createCv, deleteCv, duplicateCv, getCv, listCvs, renameCv, setApplication } from '../domain/cvs'
import { checkRevision } from '../domain/checks'
import { getRevision, listRevisions, restoreRevision, saveRevisionWithStatus } from '../domain/revisions'
import { getSessionUser, login, logout, requestPasswordReset, resetPassword, signup, updateProfile, changePassword, setLocale, LOCALES } from '../domain/auth'

// Une photo de 5 Mo pèse environ 7 Mo en base64.
const MCP_LIMIT = 8 * 1024 * 1024
const SESSION_COOKIE = 'flowcv_session'
const PUBLIC_PATHS = new Set(['/api/auth/signup', '/api/auth/login', '/api/auth/password-reset', '/api/auth/password-reset/confirm', '/api/render/fonts.css'])

const credentials = z.object({
  email: z.string().email('Adresse e-mail invalide'),
  password: z.string()
})

const localeInput = z.object({ locale: z.enum(LOCALES).nullable() })

const profileInput = z.object({
  name: z.string().trim().max(80, 'Le nom doit contenir au maximum 80 caractères'),
  email: z.string().email('Adresse e-mail invalide')
})

const passwordInput = z.object({
  currentPassword: z.string(),
  newPassword: z.string()
})

const passwordResetRequestInput = z.object({
  email: z.string().email('Adresse e-mail invalide')
})

const passwordResetConfirmInput = z.object({
  token: z.string().min(1),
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
  template: z.object({ id: z.string().min(1), layoutAt: z.string().min(1) }).optional(),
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

const requirementsInput = z.object({ requirements: requirementsSchema })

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
type AppOptions = ExportDependencies & { log?: (message: string) => void }

async function parseCredentials(c: Context) {
  const parsed = credentials.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Données invalides'
    throw new DomainError('VALIDATION', 'invalidInput', message)
  }
  return parsed.data
}

async function parseBody<T extends z.ZodType>(c: Context, schema: T): Promise<z.output<T>> {
  const parsed = schema.safeParse(await c.req.json().catch(() => null))
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? 'Données invalides'
    throw new DomainError('VALIDATION', 'invalidInput', message)
  }
  return parsed.data
}

function openSession(c: Context, sessionId: string) {
  setCookie(c, SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'Lax',
    secure: config.webUrl.startsWith('https://'),
    path: '/',
    maxAge: config.sessionDays * 86_400
  })
}

export function createApp(database: AppDatabase = createDatabase(`${config.dataDir}/flowcv.sqlite`), options: AppOptions = {}) {
  const { log = console.info, ...dependencies } = options
  const exportDependencies = { dataDir: config.dataDir, ...dependencies }
  const app = new Hono<Env>()

  app.use('/api/*', async (c, next) => {
    if (PUBLIC_PATHS.has(c.req.path) || c.req.path.startsWith('/api/render/fonts/')) return next()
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

  app.post('/api/auth/password-reset', async (c) => {
    const { email } = await parseBody(c, passwordResetRequestInput)
    const token = requestPasswordReset(database, email)
    if (token) log(`Lien de réinitialisation pour ${email.toLowerCase()} : ${config.webUrl}/reinitialiser?jeton=${token}`)
    return c.json({ message: 'Si un compte correspond à cette adresse, un lien de réinitialisation a été créé.' }, 202)
  })

  app.post('/api/auth/password-reset/confirm', async (c) => {
    const { token, password } = await parseBody(c, passwordResetConfirmInput)
    resetPassword(database, token, password)
    return c.body(null, 204)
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
    return c.body(fontLinksCss())
  })
  app.get('/api/render/fonts/:file', (c) => {
    const file = fontFile(c.req.param('file'))
    if (!file) throw new DomainError('NOT_FOUND', 'fontNotFound', 'Cette police est introuvable')
    c.header('Content-Type', 'font/woff2')
    c.header('Cache-Control', 'public, max-age=31536000, immutable')
    return c.body(new Uint8Array(file))
  })

  app.get('/api/me', (c) => c.json({ user: c.get('user') }))
  app.patch('/api/me', async (c) => {
    const { name, email } = await parseBody(c, profileInput)
    return c.json({ user: updateProfile(database, c.get('user'), name, email) })
  })
  app.put('/api/me/locale', async (c) => {
    const { locale } = await parseBody(c, localeInput)
    return c.json({ user: setLocale(database, c.get('user'), locale) })
  })
  app.post('/api/me/password', async (c) => {
    const { currentPassword, newPassword } = await parseBody(c, passwordInput)
    changePassword(database, c.get('user'), getCookie(c, SESSION_COOKIE) ?? '', currentPassword, newPassword)
    return c.body(null, 204)
  })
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
  app.get('/api/cvs/:id/revisions/:revisionId/check', async (c) => c.json({ check: await checkRevision(database, c.get('user'), c.req.param('id'), c.req.param('revisionId'), exportDependencies) }))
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

  app.put('/api/cvs/:id/application/requirements', async (c) => {
    const { requirements } = await parseBody(c, requirementsInput)
    return c.json({ cv: setApplicationDetails(database, c.get('user'), c.req.param('id'), { requirements, author: 'user', via: 'Éditeur web' }) })
  })
  app.delete('/api/cvs/:id', (c) => {
    deleteCv(database, c.get('user'), c.req.param('id'))
    return c.body(null, 204)
  })

  mountDataRoutes(app, database, exportDependencies, parseBody)
  mountTemplateRoutes(app, database, parseBody)

  app.all('/mcp', limitBody(MCP_LIMIT, 'bodyTooLarge', 'Le contenu envoyé est trop volumineux'), async (c) => createMcpHandler(database, config.webUrl, exportDependencies)(c.req.raw))

  app.onError((error, c) => {
    if (error instanceof DomainError) {
      const body = { error: { code: error.code, reason: error.reason, message: error.message }, ...error.details }
      return c.json(body, errorStatuses[error.code])
    }
    const body = { error: { code: 'INTERNAL', reason: 'internal', message: 'Une erreur interne est survenue' } }
    return c.json(body, 500)
  })

  return app
}

export type FlowcvApp = ReturnType<typeof createApp>
