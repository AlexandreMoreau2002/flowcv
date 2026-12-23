import { eq } from 'drizzle-orm'
import { parseCvDocument, templateFromDocument } from '@flowcv/cv'
import { hashPassword } from '../domain/auth'
import { camilleData, seedData } from './data'
import type { AppDatabase } from '../db/database'
import type { CvDocument, DataOperation } from '@flowcv/cv'
import { applications, cvs, revisions, templates, users } from '../db/schema'
import { camilleBase, camilleVariant, louisBase } from './documents'

type SeedApplication = { company: string; role: string; link: string | null; text: string }
type SeedCv = { id: string; title: string; kind: 'base' | 'variant'; sourceCvId?: string; document: CvDocument; application?: SeedApplication }
type SeedAccount = { id: string; email: string; password: string; data: DataOperation[]; cvs: SeedCv[] }

// Fixed ids make the seed idempotent; demo passwords are fictitious and local-only.
export const seedAccounts: SeedAccount[] = [
  {
    id: '00000000-0000-4000-8000-00000000000a',
    email: 'camille.demo@exemple.fr',
    password: 'demo-camille',
    data: camilleData,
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
        sourceCvId: '00000000-0000-4000-8000-0000000000a1',
        document: camilleVariant,
        application: {
          company: 'Atelier Exemple',
          role: 'Développeuse front-end',
          link: null,
          text: 'Nous cherchons une développeuse front-end pour construire des interfaces accessibles dans une équipe fictive.'
        }
      }
    ]
  },
  {
    id: '00000000-0000-4000-8000-00000000000b',
    email: 'louis.demo@exemple.fr',
    password: 'demo-louis',
    data: [],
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

      seedData(tx, ownerId, account.data, createdAt)

      // Comme la migration : le CV de base donne le premier template du compte.
      const templateId = `${account.id}:template`
      const { layout, plan } = templateFromDocument(account.cvs[0]!.document)
      tx.insert(templates).values({ id: templateId, ownerId, name: 'Ancien CV de base', layout: JSON.stringify(layout), plan: JSON.stringify(plan), layoutAt: createdAt, createdAt, updatedAt: createdAt }).onConflictDoNothing().run()

      account.cvs.forEach((cv, index) => {
        const cvCreatedAt = new Date(Date.parse(createdAt) - index * 1000).toISOString()
        const revisionId = cv.id
        const parsed = parseCvDocument(cv.document)
        if (!parsed.ok) throw new Error(`Invalid seed document for CV ${cv.id}`)
        tx.insert(cvs).values({
          id: cv.id,
          ownerId,
          title: cv.title,
          kind: cv.kind,
          sourceCvId: cv.sourceCvId ?? null,
          currentRevisionId: revisionId,
          templateId,
          templateLayoutAt: createdAt,
          // Distinct timestamps keep the base CV first in the library.
          createdAt: cvCreatedAt,
          updatedAt: cvCreatedAt
        }).onConflictDoNothing().run()
        tx.insert(revisions).values({
          id: revisionId,
          cvId: cv.id,
          ownerId,
          number: 1,
          document: JSON.stringify(parsed.data),
          author: 'user',
          via: 'Bibliothèque',
          label: 'Version initiale',
          baseRevisionId: null,
          restoredFromId: null,
          idempotencyKey: null,
          createdAt: cvCreatedAt
        }).onConflictDoNothing().run()
        if (cv.application) {
          tx.insert(applications).values({
            id: `${cv.id}:application`,
            cvId: cv.id,
            ownerId,
            company: cv.application.company,
            role: cv.application.role,
            link: cv.application.link,
            text: cv.application.text,
            createdAt: cvCreatedAt
          }).onConflictDoNothing().run()
        }
      })
    }
  })

  return seedAccounts.map(({ email, password, cvs: owned }) => ({ email, password, cvs: owned.length }))
}
