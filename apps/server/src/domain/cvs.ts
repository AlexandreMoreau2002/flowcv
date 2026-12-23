import { rmSync } from 'node:fs'
import { DomainError } from './errors'
import type { AuthUser } from './auth'
import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import type { AppDatabase } from '../db/database'
import { createBlankDocument, parseApplicationDetails, parseCvDocument } from '@flowcv/cv'
import { applications, cvs, exports, revisions, templates } from '../db/schema'

type ApplicationInput = {
  company?: string
  role?: string
  link?: string
  text: string
}

function now() {
  return new Date().toISOString()
}

function parseStoredDocument(document: string, id: string) {
  const parsed = parseCvDocument(JSON.parse(document))
  if (!parsed.ok) throw new Error(`Stored CV ${id} does not match the CV schema`)
  return parsed.data
}

function validateDocument(document: unknown) {
  const parsed = parseCvDocument(document)
  if (!parsed.ok) throw new DomainError('VALIDATION', 'invalidCvDocument', 'Le document du CV est invalide')
  return parsed.data
}

function findCv(db: AppDatabase, user: AuthUser, id: string) {
  const cv = db.select().from(cvs).where(and(eq(cvs.id, id), eq(cvs.ownerId, user.id))).get()
  if (!cv) throw new DomainError('NOT_FOUND', 'cvNotFound', 'Ce CV est introuvable')
  return cv
}

function toCvDto(db: AppDatabase, cv: typeof cvs.$inferSelect, revisionId = cv.currentRevisionId) {
  const revision = db.select().from(revisions).where(and(eq(revisions.id, revisionId ?? ''), eq(revisions.cvId, cv.id))).get()
  if (!revision) throw new Error(`Current revision for CV ${cv.id} is missing`)
  const application = db.select().from(applications).where(eq(applications.cvId, cv.id)).get()
  const template = cv.templateId ? db.select({ id: templates.id, name: templates.name, layoutAt: templates.layoutAt }).from(templates).where(eq(templates.id, cv.templateId)).get() : undefined

  return {
    id: cv.id,
    title: cv.title,
    kind: cv.kind,
    sourceCvId: cv.sourceCvId,
    createdAt: cv.createdAt,
    updatedAt: cv.updatedAt,
    document: parseStoredDocument(revision.document, cv.id),
    // `changed` : le template a été modifié depuis son application à ce CV.
    template: template ? { id: template.id, name: template.name, changed: template.layoutAt !== cv.templateLayoutAt } : null,
    revision: {
      id: revision.id,
      number: revision.number,
      author: revision.author,
      via: revision.via,
      label: revision.label,
      createdAt: revision.createdAt
    },
    application: application ? {
      company: application.company,
      role: application.role,
      link: application.link,
      text: application.text,
      createdAt: application.createdAt,
      ...parseApplicationDetails(application.details)
    } : null
  }
}

export function listCvs(db: AppDatabase, user: AuthUser) {
  return db
    .select()
    .from(cvs)
    .where(eq(cvs.ownerId, user.id))
    .orderBy(desc(cvs.createdAt))
    .all()
    .map((cv) => toCvDto(db, cv))
}

export function getCv(db: AppDatabase, user: AuthUser, id: string) {
  return toCvDto(db, findCv(db, user, id))
}

export function getCvAtRevision(db: AppDatabase, user: AuthUser, id: string, revisionId: string) {
  return toCvDto(db, findCv(db, user, id), revisionId)
}

export function setApplication(db: AppDatabase, user: AuthUser, id: string, input: ApplicationInput) {
  const cv = findCv(db, user, id)
  const text = input.text.trim()
  if (!text) throw new DomainError('VALIDATION', 'offerTextRequired', 'Le texte de l’offre est obligatoire')

  const createdAt = now()
  db.insert(applications).values({
    id: randomUUID(),
    cvId: cv.id,
    ownerId: user.id,
    company: input.company?.trim() || null,
    role: input.role?.trim() || null,
    link: input.link?.trim() || null,
    text,
    createdAt
  }).onConflictDoUpdate({
    target: applications.cvId,
    set: {
      company: input.company?.trim() || null,
      role: input.role?.trim() || null,
      link: input.link?.trim() || null,
      text
    }
  }).run()

  return getCv(db, user, cv.id)
}

export function createCv(db: AppDatabase, user: AuthUser) {
  const id = db.transaction((tx) => {
    const count = tx.select({ id: cvs.id }).from(cvs).where(eq(cvs.ownerId, user.id)).all().length
    const createdAt = now()
    const cv = {
      id: randomUUID(),
      ownerId: user.id,
      title: count === 0 ? 'CV de base' : 'Nouveau CV',
      kind: count === 0 ? 'base' : 'variant',
      sourceCvId: null,
      currentRevisionId: null,
      createdAt,
      updatedAt: createdAt
    } as const
    const document = validateDocument(createBlankDocument())
    const revision = {
      id: randomUUID(),
      cvId: cv.id,
      ownerId: user.id,
      number: 1,
      document: JSON.stringify(document),
      author: 'user',
      via: 'Bibliothèque',
      label: 'CV vide créé',
      baseRevisionId: null,
      restoredFromId: null,
      idempotencyKey: null,
      createdAt
    } as const
    tx.insert(cvs).values({ ...cv, currentRevisionId: revision.id }).run()
    tx.insert(revisions).values(revision).run()
    return cv.id
  })
  return getCv(db, user, id)
}

export function duplicateCv(db: AppDatabase, user: AuthUser, sourceId: string, input: { title: string; application?: ApplicationInput }) {
  const source = findCv(db, user, sourceId)
  const title = input.title.trim()
  if (!title) throw new DomainError('VALIDATION', 'titleRequired', 'Le titre est obligatoire')
  if (input.application && !input.application.text.trim()) {
    throw new DomainError('VALIDATION', 'offerTextRequired', 'Le texte de l’offre est obligatoire')
  }

  const id = db.transaction((tx) => {
    const sourceRevision = tx.select().from(revisions).where(eq(revisions.id, source.currentRevisionId ?? '')).get()
    if (!sourceRevision) throw new Error(`Current revision for CV ${source.id} is missing`)
    const document = validateDocument(parseStoredDocument(sourceRevision.document, source.id))
    const createdAt = now()
    const cvId = randomUUID()
    const revisionId = randomUUID()
    tx.insert(cvs).values({
      id: cvId,
      ownerId: user.id,
      title,
      kind: 'variant',
      sourceCvId: source.id,
      currentRevisionId: revisionId,
      templateId: source.templateId,
      templateLayoutAt: source.templateLayoutAt,
      createdAt,
      updatedAt: createdAt
    }).run()
    tx.insert(revisions).values({
      id: revisionId,
      cvId,
      ownerId: user.id,
      number: 1,
      document: JSON.stringify(document),
      author: 'user',
      via: 'Bibliothèque',
      label: `Dupliqué depuis « ${source.title} »`,
      baseRevisionId: sourceRevision.id,
      restoredFromId: null,
      idempotencyKey: null,
      createdAt
    }).run()
    if (input.application) {
      tx.insert(applications).values({
        id: randomUUID(),
        cvId,
        ownerId: user.id,
        company: input.application.company?.trim() || null,
        role: input.application.role?.trim() || null,
        link: input.application.link?.trim() || null,
        text: input.application.text.trim(),
        createdAt
      }).run()
    }
    return cvId
  })
  return getCv(db, user, id)
}

export function renameCv(db: AppDatabase, user: AuthUser, id: string, title: string) {
  const cv = findCv(db, user, id)
  const trimmedTitle = title.trim()
  if (!trimmedTitle) throw new DomainError('VALIDATION', 'titleRequired', 'Le titre est obligatoire')
  db.update(cvs).set({ title: trimmedTitle, updatedAt: now() }).where(eq(cvs.id, cv.id)).run()
  return getCv(db, user, cv.id)
}

export function deleteCv(db: AppDatabase, user: AuthUser, id: string) {
  const cv = findCv(db, user, id)
  if (cv.kind === 'base') {
    const variant = db.select({ id: cvs.id }).from(cvs).where(and(eq(cvs.ownerId, user.id), eq(cvs.kind, 'variant'))).get()
    if (variant) throw new DomainError('CONFLICT', 'baseCvHasVariants', 'Le CV de base sert de point de départ à tes variantes. Supprime d’abord les variantes.')
  }
  const files = db.select({ path: exports.path }).from(exports).where(eq(exports.cvId, cv.id)).all()
  db.transaction((tx) => {
    // A variant duplicated from this one keeps its content; only the link goes.
    tx.update(cvs).set({ sourceCvId: null }).where(eq(cvs.sourceCvId, cv.id)).run()
    tx.delete(cvs).where(eq(cvs.id, cv.id)).run()
  })
  // The export rows go with the CV (cascade); their PDF files go once the deletion is committed.
  for (const file of files) rmSync(file.path, { force: true })
}
