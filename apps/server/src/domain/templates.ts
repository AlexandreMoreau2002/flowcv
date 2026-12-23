import type { AuthUser } from './auth'
import { DomainError } from './errors'
import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import { isDeepStrictEqual } from 'node:util'
import type { AppDatabase } from '../db/database'
import { cvs, revisions, templates } from '../db/schema'
import {
  parseCvDocument, patchLayout, templateContentSchema, templateFromDocument, templateLayout, TEMPLATE_MODELS,
  type CvLayout, type LayoutPatch, type PlanRow, type TemplateContent
} from '@flowcv/cv'

type Reader = Pick<AppDatabase, 'select'>
type Row = typeof templates.$inferSelect

// Un nouveau template part d'un CV, d'un autre template ou d'un modèle de la galerie.
export type TemplateSource = { cvId: string } | { templateId: string } | { model: string }
export type TemplateChanges = { name?: string; layout?: CvLayout; patch?: LayoutPatch; plan?: PlanRow[] }

const now = () => new Date().toISOString()

export function templateContent(row: Row): TemplateContent {
  return templateContentSchema.parse({ layout: JSON.parse(row.layout), plan: JSON.parse(row.plan) })
}

export function ownedTemplate(db: Reader, user: AuthUser, id: string) {
  const row = db.select().from(templates).where(and(eq(templates.id, id), eq(templates.ownerId, user.id))).get()
  if (!row) throw new DomainError('NOT_FOUND', 'templateNotFound', 'Ce template est introuvable')
  return row
}

function present(db: Reader, row: Row) {
  const usedBy = db.select({ id: cvs.id }).from(cvs).where(eq(cvs.templateId, row.id)).all().length
  return { id: row.id, name: row.name, ...templateContent(row), usedBy, layoutAt: row.layoutAt, createdAt: row.createdAt, updatedAt: row.updatedAt }
}

export type TemplateDto = ReturnType<typeof present>

function validName(name: string) {
  const trimmed = name.trim()
  if (!trimmed) throw new DomainError('VALIDATION', 'templateNameRequired', 'Le nom du template est obligatoire')
  if (trimmed.length > 80) throw new DomainError('VALIDATION', 'templateNameTooLong', 'Le nom du template doit contenir au maximum 80 caractères')
  return trimmed
}

function sourceContent(db: Reader, user: AuthUser, source: TemplateSource): TemplateContent {
  if ('templateId' in source) return templateContent(ownedTemplate(db, user, source.templateId))
  if ('model' in source) {
    const model = TEMPLATE_MODELS.find(({ id }) => id === source.model)
    if (!model) throw new DomainError('VALIDATION', 'templateModelUnknown', `Modèle inconnu. Modèles disponibles : ${TEMPLATE_MODELS.map(({ id }) => id).join(', ')}`)
    return { layout: model.layout, plan: model.plan }
  }
  const cv = db.select({ document: revisions.document }).from(cvs).innerJoin(revisions, eq(revisions.id, cvs.currentRevisionId)).where(and(eq(cvs.id, source.cvId), eq(cvs.ownerId, user.id))).get()
  if (!cv) throw new DomainError('NOT_FOUND', 'cvNotFound', 'Ce CV est introuvable')
  const parsed = parseCvDocument(JSON.parse(cv.document))
  if (!parsed.ok) throw new Error(`Stored CV ${source.cvId} does not match the CV schema`)
  return templateFromDocument(parsed.data)
}

function changedContent(content: TemplateContent, { layout, patch, plan }: TemplateChanges): TemplateContent {
  const next = patch ? patchLayout(layout ?? content.layout, patch) : layout ?? content.layout
  return { layout: templateLayout(next), plan: plan ?? content.plan }
}

export function listTemplates(db: AppDatabase, user: AuthUser) {
  return db.select().from(templates).where(eq(templates.ownerId, user.id)).orderBy(desc(templates.updatedAt), desc(templates.id)).all().map((row) => present(db, row))
}

export function getTemplate(db: AppDatabase, user: AuthUser, id: string) {
  return present(db, ownedTemplate(db, user, id))
}

export function createTemplate(db: AppDatabase, user: AuthUser, input: { name: string; from: TemplateSource } & Omit<TemplateChanges, 'name'>) {
  const name = validName(input.name)
  return db.transaction((tx) => {
    const { layout, plan } = changedContent(sourceContent(tx, user, input.from), input)
    const createdAt = now()
    const row = { id: randomUUID(), ownerId: user.id, name, layout: JSON.stringify(layout), plan: JSON.stringify(plan), layoutAt: createdAt, createdAt, updatedAt: createdAt }
    tx.insert(templates).values(row).run()
    // Le CV dont il vient le suit, sauf si le template est déjà différent ou si le CV suit un autre template.
    if ('cvId' in input.from && !input.patch && !input.layout && !input.plan) {
      const cv = tx.select().from(cvs).where(eq(cvs.id, input.from.cvId)).get()
      if (cv && !cv.templateId) tx.update(cvs).set({ templateId: row.id, templateLayoutAt: createdAt }).where(eq(cvs.id, cv.id)).run()
    }
    return present(tx, row)
  })
}

// Les CV gardent leur copie : seule la ligne du template change.
export function updateTemplate(db: AppDatabase, user: AuthUser, id: string, changes: TemplateChanges) {
  return db.transaction((tx) => {
    const row = ownedTemplate(tx, user, id)
    const current = templateContent(row)
    const next = changedContent(current, changes)
    const updatedAt = now()
    // Un nouvel instant à chaque changement, même deux fois dans la même milliseconde.
    const layoutAt = isDeepStrictEqual(next, current) ? row.layoutAt : updatedAt > row.layoutAt ? updatedAt : new Date(Date.parse(row.layoutAt) + 1).toISOString()
    const values = {
      name: changes.name === undefined ? row.name : validName(changes.name),
      layout: JSON.stringify(next.layout),
      plan: JSON.stringify(next.plan),
      layoutAt,
      updatedAt
    }
    tx.update(templates).set(values).where(eq(templates.id, row.id)).run()
    return present(tx, { ...row, ...values })
  })
}

export function deleteTemplate(db: AppDatabase, user: AuthUser, id: string) {
  const row = ownedTemplate(db, user, id)
  db.transaction((tx) => {
    tx.update(cvs).set({ templateId: null, templateLayoutAt: null }).where(eq(cvs.templateId, row.id)).run()
    tx.delete(templates).where(eq(templates.id, row.id)).run()
  })
}

