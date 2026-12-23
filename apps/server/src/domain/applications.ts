import { getCv } from './cvs'
import { DomainError } from './errors'
import { eq } from 'drizzle-orm'
import type { AuthUser } from './auth'
import { applications } from '../db/schema'
import type { AppDatabase } from '../db/database'
import { parseApplicationDetails, type ApplicationDetails, type Requirement, type Research } from '@flowcv/cv'

type DetailsInput = {
  requirements?: Requirement[]
  research?: Research
  author: 'user' | 'agent'
  via: string
}

export function setApplicationDetails(db: AppDatabase, user: AuthUser, cvId: string, input: DetailsInput) {
  const cv = getCv(db, user, cvId)
  db.transaction((tx) => {
    const row = tx.select({ details: applications.details }).from(applications).where(eq(applications.cvId, cv.id)).get()
    if (!row) throw new DomainError('NOT_FOUND', 'applicationNotFound', 'Aucune offre n’est liée à ce CV')
    const next: ApplicationDetails = parseApplicationDetails(row.details)
    if (input.requirements) {
      next.requirements = input.requirements
      next.requirementsBy = input.author === 'agent' ? input.via : null
    }
    if (input.research) next.research = { ...input.research, by: input.via, date: new Date().toISOString() }
    tx.update(applications).set({ details: JSON.stringify(next) }).where(eq(applications.cvId, cv.id)).run()
  })
  return getCv(db, user, cv.id)
}
