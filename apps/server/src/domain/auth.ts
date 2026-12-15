import { DomainError } from './errors'
import type { AppDatabase } from '../db/database'
import { and, eq, gt, isNull, ne } from 'drizzle-orm'
import { passwordResets, sessions, users, type User } from '../db/schema'
import { randomBytes, randomUUID, scryptSync, timingSafeEqual, createHash } from 'node:crypto'

const SESSION_REQUIRED = 'Une session valide est requise'

export const LOCALES = ['fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]
export type AuthUser = Pick<User, 'id' | 'email' | 'name' | 'locale'>

const INVALID_RESET = 'Ce lien n’est plus valable. Demande un nouveau lien.'
const MIN_PASSWORD_LENGTH = 5
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000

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
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new DomainError('VALIDATION', 'passwordTooShort', 'Le mot de passe doit contenir au moins 5 caractères')
  }
  const normalizedEmail = email.toLowerCase()
  const existing = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .get()
  if (existing) {
    throw new DomainError('CONFLICT', 'emailTaken', 'Cette adresse e-mail est déjà utilisée')
  }
  const user = {
    id: randomUUID(),
    email: normalizedEmail,
    name: null,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString()
  }
  db.insert(users).values(user).run()
  return {
    user: { id: user.id, email: user.email, name: user.name },
    session: createSession(db, user.id, sessionDays)
  }
}

export function login(db: AppDatabase, email: string, password: string, sessionDays: number) {
  const user = db.select().from(users).where(eq(users.email, email.toLowerCase())).get()
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new DomainError('UNAUTHORIZED', 'wrongCredentials', 'E-mail ou mot de passe incorrect')
  }
  return {
    user: { id: user.id, email: user.email, name: user.name },
    session: createSession(db, user.id, sessionDays)
  }
}

export function logout(db: AppDatabase, sessionId: string | undefined): void {
  if (sessionId) db.delete(sessions).where(eq(sessions.id, sessionId)).run()
}

export function getSessionUser(db: AppDatabase, sessionId: string | undefined): AuthUser {
  if (!sessionId) throw new DomainError('UNAUTHORIZED', 'sessionRequired', SESSION_REQUIRED)
  const user = db
    .select({ id: users.id, email: users.email, name: users.name, locale: users.locale })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, new Date().toISOString())))
    .get()
  if (!user) throw new DomainError('UNAUTHORIZED', 'sessionRequired', SESSION_REQUIRED)
  return user
}

export function updateProfile(db: AppDatabase, user: AuthUser, name: string, email: string) {
  const normalizedEmail = email.toLowerCase()
  const existing = db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .get()
  if (existing && existing.id !== user.id) {
    throw new DomainError('CONFLICT', 'emailTaken', 'Cette adresse est déjà utilisée')
  }
  const next = { name: name.trim() || null, email: normalizedEmail }
  db.update(users).set(next).where(eq(users.id, user.id)).run()
  return { id: user.id, locale: user.locale, ...next }
}

export function setLocale(db: AppDatabase, user: AuthUser, locale: Locale | null) {
  db.update(users).set({ locale }).where(eq(users.id, user.id)).run()
  return { ...user, locale }
}

export function changePassword(db: AppDatabase, user: AuthUser, sessionId: string, currentPassword: string, newPassword: string) {
  const account = db.select({ passwordHash: users.passwordHash }).from(users).where(eq(users.id, user.id)).get()
  if (!account || !verifyPassword(currentPassword, account.passwordHash)) {
    throw new DomainError('VALIDATION', 'wrongCurrentPassword', 'Le mot de passe actuel est incorrect')
  }
  if (newPassword.length < MIN_PASSWORD_LENGTH) {
    throw new DomainError('VALIDATION', 'passwordTooShort', 'Le mot de passe doit contenir au moins 5 caractères')
  }
  db.update(users).set({ passwordHash: hashPassword(newPassword) }).where(eq(users.id, user.id)).run()
  db.delete(sessions).where(and(eq(sessions.userId, user.id), ne(sessions.id, sessionId))).run()
}

export function requestPasswordReset(db: AppDatabase, email: string) {
  const normalizedEmail = email.toLowerCase()
  const account = db.select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).get()
  if (!account) return null
  const now = new Date().toISOString()
  db.update(passwordResets).set({ usedAt: now }).where(and(eq(passwordResets.userId, account.id), isNull(passwordResets.usedAt))).run()
  const token = randomBytes(32).toString('base64url')
  db.insert(passwordResets).values({
    id: randomUUID(),
    userId: account.id,
    tokenHash: hashToken(token),
    expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS).toISOString(),
    usedAt: null,
    createdAt: now
  }).run()
  return token
}

export function resetPassword(db: AppDatabase, token: string, password: string) {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new DomainError('VALIDATION', 'passwordTooShort', 'Le mot de passe doit contenir au moins 5 caractères')
  }
  const reset = db.select().from(passwordResets).where(eq(passwordResets.tokenHash, hashToken(token))).get()
  if (!reset || reset.usedAt || reset.expiresAt <= new Date().toISOString()) {
    throw new DomainError('VALIDATION', 'invalidResetLink', INVALID_RESET)
  }
  db.update(users).set({ passwordHash: hashPassword(password) }).where(eq(users.id, reset.userId)).run()
  db.update(passwordResets).set({ usedAt: new Date().toISOString() }).where(eq(passwordResets.id, reset.id)).run()
  db.delete(sessions).where(eq(sessions.userId, reset.userId)).run()
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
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
