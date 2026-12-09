import { eq, desc } from 'drizzle-orm'
import { cvs } from '../db/schema'
import type { AuthUser } from './auth'
import { parseCvDocument } from '@flowcv/cv'
import type { AppDatabase } from '../db/database'

export function listCvs(db: AppDatabase, user: AuthUser) {
  const rows = db
    .select()
    .from(cvs)
    .where(eq(cvs.ownerId, user.id))
    .orderBy(desc(cvs.createdAt))
    .all()

  return rows.map((cv) => ({
    id: cv.id,
    title: cv.title,
    kind: cv.kind,
    createdAt: cv.createdAt,
    document: parseCvDocument(JSON.parse(cv.document))
  }))
}
