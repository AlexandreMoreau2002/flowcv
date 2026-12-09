import { DomainError } from './errors'
import { cvs } from '../db/schema'
import type { AuthUser } from './auth'
import { and, desc, eq } from 'drizzle-orm'
import type { Cv } from '../db/schema'
import { parseCvDocument } from '@flowcv/cv'
import type { AppDatabase } from '../db/database'

function toCvDto(cv: Cv) {
  const parsed = parseCvDocument(JSON.parse(cv.document))
  if (!parsed.ok) throw new Error(`Stored CV ${cv.id} does not match the CV schema`)
  return {
    id: cv.id,
    title: cv.title,
    kind: cv.kind,
    createdAt: cv.createdAt,
    document: parsed.data
  }
}

export function listCvs(db: AppDatabase, user: AuthUser) {
  const rows = db
    .select()
    .from(cvs)
    .where(eq(cvs.ownerId, user.id))
    .orderBy(desc(cvs.createdAt))
    .all()

  return rows.map(toCvDto)
}

// Another account's CV and an unknown id get the same answer (INV-1).
export function getCv(db: AppDatabase, user: AuthUser, id: string) {
  const row = db
    .select()
    .from(cvs)
    .where(and(eq(cvs.id, id), eq(cvs.ownerId, user.id)))
    .get()
  if (!row) throw new DomainError('NOT_FOUND', 'Ce CV est introuvable')
  return toCvDto(row)
}
