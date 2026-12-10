import { getCv, getCvAtRevision } from './cvs'
import { and, eq } from 'drizzle-orm'
import { DomainError } from './errors'
import type { AuthUser } from './auth'
import { randomUUID } from 'node:crypto'
import { parseCvDocument } from '@flowcv/cv'
import { cvs, revisions } from '../db/schema'
import type { AppDatabase } from '../db/database'

type SaveRevisionInput = {
  baseRevisionId: string
  document: unknown
  idempotencyKey?: string
  author: 'user' | 'agent'
  via: string
  label: string
}

const STALE_BASE_MESSAGE = 'Une autre session a enregistré une révision plus récente.'

function now() {
  return new Date().toISOString()
}

function parseDocument(document: unknown) {
  const parsed = parseCvDocument(document)
  if (!parsed.ok) throw new DomainError('VALIDATION', 'Le document du CV est invalide')
  return parsed.data
}

function saveRevisionTransaction(db: AppDatabase, user: AuthUser, cvId: string, input: SaveRevisionInput) {
  return db.transaction((tx) => {
    const cv = tx.select().from(cvs).where(and(eq(cvs.id, cvId), eq(cvs.ownerId, user.id))).get()
    if (!cv) throw new DomainError('NOT_FOUND', 'Ce CV est introuvable')

    if (input.idempotencyKey) {
      const existing = tx.select().from(revisions).where(and(
        eq(revisions.cvId, cv.id),
        eq(revisions.idempotencyKey, input.idempotencyKey)
      )).get()
      if (existing) return { revisionId: existing.id, replayed: true }
    }

    const document = parseDocument(input.document)
    const currentRevision = tx.select().from(revisions).where(eq(revisions.id, cv.currentRevisionId ?? '')).get()
    if (!currentRevision) throw new Error(`Current revision for CV ${cv.id} is missing`)
    if (currentRevision.id !== input.baseRevisionId) {
      throw new DomainError('CONFLICT', STALE_BASE_MESSAGE, { cv: getCv(db, user, cv.id) })
    }

    const createdAt = now()
    const revision = {
      id: randomUUID(),
      cvId: cv.id,
      ownerId: user.id,
      number: currentRevision.number + 1,
      document: JSON.stringify(document),
      author: input.author,
      via: input.via,
      label: input.label,
      baseRevisionId: input.baseRevisionId,
      restoredFromId: null,
      idempotencyKey: input.idempotencyKey ?? null,
      createdAt
    } as const

    tx.insert(revisions).values(revision).run()
    tx.update(cvs).set({ currentRevisionId: revision.id, updatedAt: createdAt }).where(eq(cvs.id, cv.id)).run()
    return { revisionId: revision.id, replayed: false }
  })
}

export function saveRevisionWithStatus(db: AppDatabase, user: AuthUser, cvId: string, input: SaveRevisionInput) {
  const result = saveRevisionTransaction(db, user, cvId, input)
  return { cv: getCvAtRevision(db, user, cvId, result.revisionId), replayed: result.replayed }
}

export function saveRevision(db: AppDatabase, user: AuthUser, cvId: string, input: SaveRevisionInput) {
  return saveRevisionWithStatus(db, user, cvId, input).cv
}
