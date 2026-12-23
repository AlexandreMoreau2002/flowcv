import type { AuthUser } from './auth'
import { DomainError } from './errors'
import { randomUUID } from 'node:crypto'
import { isDeepStrictEqual } from 'node:util'
import { and, desc, eq } from 'drizzle-orm'
import { ownedTemplate, templateContent } from './templates'
import { factLevels, factStatuses } from './data'
import { applyCvOperations, applyTemplate, citedFactIds, parseCvDocument, withDataLevels, type CvDocument, type CvOperation } from '@flowcv/cv'
import { getCv, getCvAtRevision } from './cvs'
import { storedScores } from './checks'
import type { AppDatabase } from '../db/database'
import { cvs, exports, revisions } from '../db/schema'

type SaveRevisionInput = {
  baseRevisionId: string
  idempotencyKey?: string
  author: 'user' | 'agent'
  via: string
  label: string
} & (
  // `template` : celui que le document vient de recevoir dans l'éditeur, avec la version appliquée.
  | { document: unknown; template?: { id: string; layoutAt: string } }
  | { operations: CvOperation[] }
  | { templateId: string }
)

const STALE_BASE_MESSAGE = 'Une autre session a enregistré une révision plus récente.'

function now() {
  return new Date().toISOString()
}

function parseDocument(document: unknown) {
  const parsed = parseCvDocument(document)
  if (!parsed.ok) throw new DomainError('VALIDATION', 'invalidCvDocument', 'Le document du CV est invalide')
  return parsed.data
}

function editedDocument(current: string, id: string, operations: CvOperation[]) {
  const stored = parseStoredDocument(current, id)
  const result = applyCvOperations(stored, operations, randomUUID)
  if (!result.ok) throw new DomainError('VALIDATION', 'invalidCvOperation', `Opération ${result.index + 1} refusée : ${result.message}. Rien n’a été enregistré.`)
  if (JSON.stringify(result.document) === JSON.stringify(stored)) throw new DomainError('VALIDATION', 'noCvChange', 'Ces opérations ne changent rien au CV. Rien n’a été enregistré.')
  return result.document
}

function parseStoredDocument(document: string, id: string) {
  const parsed = parseCvDocument(JSON.parse(document))
  if (!parsed.ok) throw new Error(`Stored revision ${id} does not match the CV schema`)
  return parsed.data
}

function ownedCv(db: AppDatabase, user: AuthUser, cvId: string) {
  const cv = db.select().from(cvs).where(and(eq(cvs.id, cvId), eq(cvs.ownerId, user.id))).get()
  if (!cv) throw new DomainError('NOT_FOUND', 'cvNotFound', 'Ce CV est introuvable')
  return cv
}

function ownedRevision(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string) {
  const cv = ownedCv(db, user, cvId)
  const revision = db.select().from(revisions).where(and(eq(revisions.id, revisionId), eq(revisions.cvId, cv.id))).get()
  if (!revision) throw new DomainError('NOT_FOUND', 'revisionNotFound', 'Cette révision est introuvable')
  return { cv, revision }
}

function assertConfirmedFacts(tx: Pick<AppDatabase, 'select' | 'insert'>, user: AuthUser, document: CvDocument) {
  const cited = citedFactIds(document)
  if (cited.length === 0) return
  const statuses = factStatuses(tx, user)
  const refused = cited.filter((id) => statuses.get(id) !== 'confirmed').map((id) => `${id} (${statuses.has(id) ? 'à vérifier' : 'inconnu'})`)
  if (refused.length) throw new DomainError('VALIDATION', 'factsNotConfirmed', `Ces faits ne peuvent pas entrer dans un CV : ${refused.join(', ')}. Rien n’a été enregistré.`)
}

function insertRevision(
  tx: Pick<AppDatabase, 'insert' | 'update'>,
  cv: typeof cvs.$inferSelect,
  currentRevision: typeof revisions.$inferSelect,
  input: {
    document: unknown
    author: 'user' | 'agent'
    via: string
    label: string
    baseRevisionId: string
    restoredFromId: string | null
    idempotencyKey: string | null
  }
) {
  const createdAt = now()
  const revision = {
    id: randomUUID(),
    cvId: cv.id,
    ownerId: cv.ownerId,
    number: currentRevision.number + 1,
    document: JSON.stringify(input.document),
    author: input.author,
    via: input.via,
    label: input.label,
    baseRevisionId: input.baseRevisionId,
    restoredFromId: input.restoredFromId,
    idempotencyKey: input.idempotencyKey,
    createdAt
  } as const

  tx.insert(revisions).values(revision).run()
  tx.update(cvs).set({ currentRevisionId: revision.id, updatedAt: createdAt }).where(eq(cvs.id, cv.id)).run()
  return revision
}

function saveRevisionTransaction(db: AppDatabase, user: AuthUser, cvId: string, input: SaveRevisionInput) {
  return db.transaction((tx) => {
    const cv = tx.select().from(cvs).where(and(eq(cvs.id, cvId), eq(cvs.ownerId, user.id))).get()
    if (!cv) throw new DomainError('NOT_FOUND', 'cvNotFound', 'Ce CV est introuvable')

    if (input.idempotencyKey) {
      const existing = tx.select().from(revisions).where(and(
        eq(revisions.cvId, cv.id),
        eq(revisions.idempotencyKey, input.idempotencyKey)
      )).get()
      if (existing) return { revisionId: existing.id, replayed: true }
    }

    const wholeDocument = 'document' in input ? parseDocument(input.document) : null
    const currentRevision = tx.select().from(revisions).where(eq(revisions.id, cv.currentRevisionId ?? '')).get()
    if (!currentRevision) throw new Error(`Current revision for CV ${cv.id} is missing`)
    if (currentRevision.id !== input.baseRevisionId) {
      throw new DomainError('CONFLICT', 'staleRevision', STALE_BASE_MESSAGE, { cv: getCv(db, user, cv.id) })
    }

    let edited: CvDocument
    if ('templateId' in input) {
      const template = ownedTemplate(tx, user, input.templateId)
      const current = parseStoredDocument(currentRevision.document, currentRevision.id)
      edited = applyTemplate(current, templateContent(template))
      tx.update(cvs).set({ templateId: template.id, templateLayoutAt: template.layoutAt }).where(eq(cvs.id, cv.id)).run()
      // Le CV a déjà cette mise en page : seul le lien change, sans révision en double.
      if (isDeepStrictEqual(edited, current)) return { revisionId: currentRevision.id, replayed: false }
    } else {
      edited = 'operations' in input ? editedDocument(currentRevision.document, currentRevision.id, input.operations) : wholeDocument!
    }
    const document = withDataLevels(edited, factLevels(tx, user))

    if ('document' in input && input.template) {
      const { id } = ownedTemplate(tx, user, input.template.id)
      tx.update(cvs).set({ templateId: id, templateLayoutAt: input.template.layoutAt }).where(eq(cvs.id, cv.id)).run()
    }
    if (input.author === 'agent') assertConfirmedFacts(tx, user, document)
    const revision = insertRevision(tx, cv, currentRevision, {
      document,
      author: input.author,
      via: input.via,
      label: input.label,
      baseRevisionId: input.baseRevisionId,
      restoredFromId: null,
      idempotencyKey: input.idempotencyKey ?? null
    })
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

export function listRevisions(db: AppDatabase, user: AuthUser, cvId: string) {
  const cv = ownedCv(db, user, cvId)
  const scores = storedScores(db, user, cv.id)
  return db.select().from(revisions).where(eq(revisions.cvId, cv.id)).orderBy(desc(revisions.number)).all().map((revision) => ({
    id: revision.id,
    number: revision.number,
    author: revision.author,
    via: revision.via,
    label: revision.label,
    createdAt: revision.createdAt,
    restoredFromNumber: revision.restoredFromId
      ? db.select({ number: revisions.number }).from(revisions).where(eq(revisions.id, revision.restoredFromId)).get()?.number ?? null
      : null,
    current: revision.id === cv.currentRevisionId,
    exported: Boolean(db.select({ id: exports.id }).from(exports).where(eq(exports.revisionId, revision.id)).get()),
    // null : jamais contrôlée. Le calcul demande un rendu, il se fait à la demande.
    scores: scores.get(revision.id) ?? null
  }))
}

export function getRevision(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string) {
  const { revision } = ownedRevision(db, user, cvId, revisionId)
  return {
    id: revision.id,
    number: revision.number,
    author: revision.author,
    via: revision.via,
    label: revision.label,
    createdAt: revision.createdAt,
    document: parseStoredDocument(revision.document, revision.id)
  }
}

export function restoreRevision(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string, input: { baseRevisionId: string }) {
  const newRevisionId = db.transaction((tx) => {
    const cv = tx.select().from(cvs).where(and(eq(cvs.id, cvId), eq(cvs.ownerId, user.id))).get()
    if (!cv) throw new DomainError('NOT_FOUND', 'cvNotFound', 'Ce CV est introuvable')
    const sourceRevision = tx.select().from(revisions).where(and(eq(revisions.id, revisionId), eq(revisions.cvId, cv.id))).get()
    if (!sourceRevision) throw new DomainError('NOT_FOUND', 'revisionNotFound', 'Cette révision est introuvable')
    const currentRevision = tx.select().from(revisions).where(eq(revisions.id, cv.currentRevisionId ?? '')).get()
    if (!currentRevision) throw new Error(`Current revision for CV ${cv.id} is missing`)
    if (currentRevision.id !== input.baseRevisionId) {
      throw new DomainError('CONFLICT', 'staleRevision', STALE_BASE_MESSAGE, { cv: getCv(db, user, cv.id) })
    }
    const revision = insertRevision(tx, cv, currentRevision, {
      document: parseStoredDocument(sourceRevision.document, sourceRevision.id),
      author: 'user',
      via: 'Historique',
      label: `Restauration de la révision ${sourceRevision.number}`,
      baseRevisionId: currentRevision.id,
      restoredFromId: sourceRevision.id,
      idempotencyKey: null
    })
    return revision.id
  })
  return getCvAtRevision(db, user, cvId, newRevisionId)
}
