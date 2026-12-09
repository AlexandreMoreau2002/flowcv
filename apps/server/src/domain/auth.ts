import { DomainError } from './errors'
import { and, eq, gt } from 'drizzle-orm'
import type { AppDatabase } from '../db/database'
import { sessions, users, type User } from '../db/schema'
import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto'

const SESSION_REQUIRED = 'Une session valide est requise'

export type AuthUser = Pick<User, 'id' | 'email'>

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  return `${salt}:${scryptSync(password, salt, 64).toString('hex')}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, value] = stored.split(':')
  if (!salt || !value) return false
  const expected = Buffer.from(value, 'hex')
  const actual = scryptSync(password, salt, 64)
  return expected.length === actual.length && timingSafeEqual(expected, actual)
}

export function signup(db: AppDatabase, email: string, password: string, sessionDays: number) {
  if (password.length < 5) {
    throw new DomainError('VALIDATION', 'Le mot de passe doit contenir au moins 5 caractères')
  }
  const normalizedEmail = email.toLowerCase()
  const existing = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .get()
  if (existing) {
    throw new DomainError('CONFLICT', 'Cette adresse e-mail est déjà utilisée')
  }
  const user = {
    id: randomUUID(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  }
  db.insert(users).values(user).run()
  return {
    user: { id: user.id, email: user.email },
    session: createSession(db, user.id, sessionDays)
  }
}

export function login(db: AppDatabase, email: string, password: string, sessionDays: number) {
  const user = db.select().from(users).where(eq(users.email, email.toLowerCase())).get()
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new DomainError('UNAUTHORIZED', 'E-mail ou mot de passe incorrect')
  }
  return {
    user: { id: user.id, email: user.email },
    session: createSession(db, user.id, sessionDays)
  }
}

export function logout(db: AppDatabase, sessionId: string | undefined): void {
  if (sessionId) db.delete(sessions).where(eq(sessions.id, sessionId)).run()
}

export function getSessionUser(db: AppDatabase, sessionId: string | undefined): AuthUser {
  if (!sessionId) throw new DomainError('UNAUTHORIZED', SESSION_REQUIRED)
  const user = db
    .select({ id: users.id, email: users.email })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date().toISOString())))
    .get()
  if (!user) throw new DomainError('UNAUTHORIZED', SESSION_REQUIRED)
  return user
}

function createSession(db: AppDatabase, userId: string, days: number) {
  const session = {
    id: randomUUID(),
    userId,
    expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
    createdAt: new Date().toISOString()
  }
  db.insert(sessions).values(session).run()
  return session
}
