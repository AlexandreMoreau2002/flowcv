import type { AuthUser } from './auth'
import { DomainError } from './errors'
import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { dataRevisions } from '../db/schema'
import type { AppDatabase } from '../db/database'
import { applyDataOperations, createBlankData, dataDocumentSchema, type DataDocument, type DataOperation } from '@flowcv/cv'

type Author = 'user' | 'agent'
type Tx = Pick<AppDatabase, 'select' | 'insert'>
type Row = typeof dataRevisions.$inferSelect

export type ApplyDataInput = {
  baseRevisionId: string
  operations: DataOperation[]
  author: Author
  via: string
  label: string
  idempotencyKey?: string
}

type InsertMeta = {
  author: Author
  via: string
  label: string
  baseRevisionId: string | null
  restoredFromId: string | null
  idempotencyKey: string | null
}

const now = () => new Date().toISOString()

function parseStored(row: Row): DataDocument {
  return dataDocumentSchema.parse(JSON.parse(row.document))
}

function present(row: Row) {
  return { revision: { id: row.id, number: row.number, author: row.author, via: row.via, label: row.label, createdAt: row.createdAt }, document: parseStored(row) }
}

function latest(tx: Tx, ownerId: string) {
  return tx.select().from(dataRevisions).where(eq(dataRevisions.ownerId, ownerId)).orderBy(desc(dataRevisions.number)).limit(1).get()
}

function insert(tx: Tx, ownerId: string, number: number, document: DataDocument, meta: InsertMeta): Row {
  const row = { id: randomUUID(), ownerId, number, document: JSON.stringify(document), createdAt: now(), ...meta }
  tx.insert(dataRevisions).values(row).run()
  return row
}

function ensure(tx: Tx, user: AuthUser): Row {
  return latest(tx, user.id) ?? insert(tx, user.id, 1, createBlankData(), { author: 'user', via: 'flowcv', label: 'Data créée', baseRevisionId: null, restoredFromId: null, idempotencyKey: null })
}

function owned(db: Tx, user: AuthUser, revisionId: string) {
  const row = db.select().from(dataRevisions).where(and(eq(dataRevisions.id, revisionId), eq(dataRevisions.ownerId, user.id))).get()
  if (!row) throw new DomainError('NOT_FOUND', 'dataRevisionNotFound', 'Cette révision de la Data est introuvable')
  return row
}

function stale(current: Row) {
  return new DomainError('CONFLICT', 'staleData', 'La Data a été modifiée entre-temps. Relis-la avant de réessayer.', { data: present(current) })
}

export function getData(db: AppDatabase, user: AuthUser) {
  return present(db.transaction((tx) => ensure(tx, user)))
}

// Lecture seule : null si la Data n'existe pas encore.
export function dataInfos(db: Tx, user: AuthUser) {
  const row = latest(db, user.id)
  return row ? parseStored(row).infos : null
}

// La Data et sa révision, pour savoir si un calcul fait avec elle est encore à jour.
export function currentData(db: Tx, user: AuthUser) {
  const row = latest(db, user.id)
  return row ? { revisionId: row.id, document: parseStored(row) } : null
}

// Lecture seule, utilisable dans une transaction : ne crée pas la Data si elle n'existe pas.
export function factStatuses(db: Tx, user: AuthUser) {
  const row = latest(db, user.id)
  const entries = row ? parseStored(row).entries : []
  return new Map(entries.flatMap((entry) => entry.facts.map((fact) => [fact.id, fact.status] as const)))
}

// Le niveau des seuls faits confirmés : un niveau à vérifier ne s'affiche pas dans un CV.
export function factLevels(db: Tx, user: AuthUser) {
  const row = latest(db, user.id)
  const entries = row ? parseStored(row).entries : []
  return new Map(entries.flatMap((entry) => entry.facts.flatMap((fact) => (fact.level && fact.status === 'confirmed' ? [[fact.id, fact.level] as const] : []))))
}

export function applyDataChanges(db: AppDatabase, user: AuthUser, input: ApplyDataInput) {
  return db.transaction((tx) => {
    if (input.idempotencyKey) {
      const existing = tx.select().from(dataRevisions).where(and(eq(dataRevisions.ownerId, user.id), eq(dataRevisions.idempotencyKey, input.idempotencyKey))).get()
      if (existing) return { data: present(existing), created: { entries: [] as string[], facts: [] as string[] }, replayed: true }
    }
    const current = ensure(tx, user)
    if (current.id !== input.baseRevisionId) throw stale(current)
    const result = applyDataOperations(parseStored(current), input.operations, { now: now(), newId: randomUUID, author: input.author })
    if (!result.ok) throw new DomainError('VALIDATION', result.reason, `Opération ${result.index + 1} : ${result.message}`, { operationIndex: result.index })
    const row = insert(tx, user.id, current.number + 1, result.data, {
      author: input.author, via: input.via, label: input.label, baseRevisionId: current.id, restoredFromId: null, idempotencyKey: input.idempotencyKey ?? null
    })
    return { data: present(row), created: result.created, replayed: false }
  })
}

export function listDataHistory(db: AppDatabase, user: AuthUser) {
  const rows = db.transaction((tx) => {
    ensure(tx, user)
    return tx.select().from(dataRevisions).where(eq(dataRevisions.ownerId, user.id)).orderBy(desc(dataRevisions.number)).all()
  })
  const numbers = new Map(rows.map((row) => [row.id, row.number]))
  return rows.map((row, index) => ({
    id: row.id,
    number: row.number,
    author: row.author,
    via: row.via,
    label: row.label,
    createdAt: row.createdAt,
    restoredFromNumber: row.restoredFromId ? numbers.get(row.restoredFromId) ?? null : null,
    current: index === 0
  }))
}

export function getDataRevision(db: AppDatabase, user: AuthUser, revisionId: string) {
  return present(owned(db, user, revisionId))
}

export function restoreData(db: AppDatabase, user: AuthUser, revisionId: string, input: { baseRevisionId: string; author?: Author; via?: string }) {
  return present(db.transaction((tx) => {
    const target = owned(tx, user, revisionId)
    const current = ensure(tx, user)
    if (current.id !== input.baseRevisionId) throw stale(current)
    return insert(tx, user.id, current.number + 1, parseStored(target), {
      author: input.author ?? 'user', via: input.via ?? 'Éditeur web', label: `Retour à la révision ${target.number}`, baseRevisionId: current.id, restoredFromId: target.id, idempotencyKey: null
    })
  }))
}
