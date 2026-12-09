import { eq } from 'drizzle-orm'
import { cvs, users } from '../db/schema'
import type { CvDocument } from '@flowcv/cv'
import { hashPassword } from '../domain/auth'
import type { AppDatabase } from '../db/database'
import { camilleBase, camilleVariant, louisBase } from './documents'

type SeedCv = { id: string; title: string; kind: 'base' | 'variant'; document: CvDocument }
type SeedAccount = { id: string; email: string; password: string; cvs: SeedCv[] }

// Fixed ids make the seed idempotent; demo passwords are fictitious and local-only.
export const seedAccounts: SeedAccount[] = [
  {
    id: '00000000-0000-4000-8000-00000000000a',
    email: 'camille.demo@exemple.fr',
    password: 'demo-camille',
    cvs: [
      {
        id: '00000000-0000-4000-8000-0000000000a1',
        title: 'CV de base',
        kind: 'base',
        document: camilleBase
      },
      {
        id: '00000000-0000-4000-8000-0000000000a2',
        title: 'Front-end · Atelier Exemple',
        kind: 'variant',
        document: camilleVariant
      }
    ]
  },
  {
    id: '00000000-0000-4000-8000-00000000000b',
    email: 'louis.demo@exemple.fr',
    password: 'demo-louis',
    cvs: [
      {
        id: '00000000-0000-4000-8000-0000000000b1',
        title: 'CV de base',
        kind: 'base',
        document: louisBase
      }
    ]
  }
]

export function seed(db: AppDatabase) {
  const createdAt = new Date().toISOString()

  db.transaction((tx) => {
    for (const account of seedAccounts) {
      const existing = tx
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, account.email))
        .get()
      const ownerId = existing?.id ?? account.id
      if (!existing) {
        tx.insert(users).values({
          id: account.id,
          email: account.email,
          passwordHash: hashPassword(account.password),
          createdAt
        }).run()
      }

      account.cvs.forEach((cv, index) => {
        tx.insert(cvs).values({
          id: cv.id,
          ownerId,
          title: cv.title,
          kind: cv.kind,
          document: JSON.stringify(cv.document),
          // Distinct timestamps keep the base CV first in the library.
          createdAt: new Date(Date.parse(createdAt) - index * 1000).toISOString()
        }).onConflictDoNothing().run()
      })
    }
  })

  return seedAccounts.map(({ email, password, cvs: owned }) => ({ email, password, cvs: owned.length }))
}
