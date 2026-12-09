import { z } from 'zod'
import { Hono } from 'hono'
import { config } from '../config'
import { getCv, listCvs } from '../domain/cvs'
import type { Context } from 'hono'
import { DomainError } from '../domain/errors'
import { createDatabase } from '../db/database'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { getSessionUser, login, logout, signup } from '../domain/auth'

const SESSION_COOKIE = 'flowcv_session'
const PUBLIC_PATHS = new Set(['/api/auth/signup', '/api/auth/login'])

const credentials = z.object({
  email: z.string().email('Adresse e-mail invalide'),
  password: z.string()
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

function openSession(c: Context, sessionId: string) {
  setCookie(c, SESSION_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: config.sessionDays * 86_400
  })
}

export function createApp(database = createDatabase(`${config.dataDir}/flowcv.sqlite`)) {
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

  app.get('/api/me', (c) => c.json({ user: c.get('user') }))
  app.get('/api/cvs', (c) => c.json({ cvs: listCvs(database, c.get('user')) }))
  app.get('/api/cvs/:id', (c) => c.json({ cv: getCv(database, c.get('user'), c.req.param('id')) }))

  app.onError((error, c) => {
    if (error instanceof DomainError) {
      const body = { error: { code: error.code, message: error.message } }
      return c.json(body, errorStatuses[error.code])
    }
    const body = { error: { code: 'INTERNAL', message: 'Une erreur interne est survenue' } }
    return c.json(body, 500)
  })

  return app
}

export type FlowcvApp = ReturnType<typeof createApp>
