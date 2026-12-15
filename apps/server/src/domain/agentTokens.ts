import type { AuthUser } from './auth'
import { DomainError } from './errors'
import { and, eq, isNull } from 'drizzle-orm'
import type { AppDatabase } from '../db/database'
import { agentTokens, users } from '../db/schema'
import { createHash, randomBytes, randomUUID } from 'node:crypto'

export const AGENT_CLIENTS = ['Claude Code', 'Codex'] as const

export type AgentClient = (typeof AGENT_CLIENTS)[number]

export type AgentAccess = {
  id: string
  client: AgentClient
  createdAt: string
  lastUsedAt: string | null
  revokedAt: string | null
}

function now() {
  return new Date().toISOString()
}

function hashToken(token: string) {
  return createHash('sha256').update(token).digest('hex')
}

function toAccess(row: typeof agentTokens.$inferSelect): AgentAccess {
  return {
    id: row.id,
    client: row.client as AgentClient,
    createdAt: row.createdAt,
    lastUsedAt: row.lastUsedAt,
    revokedAt: row.revokedAt
  }
}

function findOwnedAccess(db: AppDatabase, user: AuthUser, id: string) {
  const access = db
    .select()
    .from(agentTokens)
    .where(and(eq(agentTokens.id, id), eq(agentTokens.ownerId, user.id)))
    .get()
  if (!access) throw new DomainError('NOT_FOUND', 'accessNotFound', 'Cet accès est introuvable')
  return access
}

export function createAgentToken(db: AppDatabase, user: AuthUser, client: AgentClient) {
  if (!AGENT_CLIENTS.includes(client)) {
    throw new DomainError('VALIDATION', 'invalidAgentClient', 'Le client agent est invalide')
  }
  const token = `fcv_${randomBytes(32).toString('base64url')}`
  const access = {
    id: randomUUID(),
    ownerId: user.id,
    client,
    tokenHash: hashToken(token),
    createdAt: now(),
    lastUsedAt: null,
    revokedAt: null
  } as const
  db.insert(agentTokens).values(access).run()
  return { token, access: toAccess(access) }
}

export function listAgentTokens(db: AppDatabase, user: AuthUser) {
  return db
    .select()
    .from(agentTokens)
    .where(eq(agentTokens.ownerId, user.id))
    .all()
    .map(toAccess)
}

export function revokeAgentToken(db: AppDatabase, user: AuthUser, id: string) {
  const access = findOwnedAccess(db, user, id)
  if (!access.revokedAt) {
    const revokedAt = now()
    db.update(agentTokens).set({ revokedAt }).where(eq(agentTokens.id, id)).run()
    return toAccess({ ...access, revokedAt })
  }
  return toAccess(access)
}

export function authenticateAgentToken(db: AppDatabase, bearer: string) {
  const access = db
    .select()
    .from(agentTokens)
    .where(and(eq(agentTokens.tokenHash, hashToken(bearer)), isNull(agentTokens.revokedAt)))
    .get()
  if (!access) throw new DomainError('UNAUTHORIZED', 'invalidAgentToken', 'Le jeton agent est invalide ou révoqué')

  const user = db.select({ id: users.id, email: users.email, name: users.name, locale: users.locale }).from(users).where(eq(users.id, access.ownerId)).get()
  if (!user) throw new DomainError('UNAUTHORIZED', 'invalidAgentToken', 'Le jeton agent est invalide ou révoqué')
  const lastUsedAt = now()
  db.update(agentTokens).set({ lastUsedAt }).where(eq(agentTokens.id, access.id)).run()
  return { user: { id: user.id, email: user.email, name: user.name, locale: user.locale }, access: toAccess({ ...access, lastUsedAt }) }
}
