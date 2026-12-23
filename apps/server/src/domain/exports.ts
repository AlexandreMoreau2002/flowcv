import { join } from 'node:path'
import { and, eq, isNull } from 'drizzle-orm'
import { DomainError } from './errors'
import type { AuthUser } from './auth'
import { fontCss } from '../render/fonts'
import { printPdf } from '../render/pdf'
import { photoDataUrl } from './dataFiles'
import { extractPdf } from '../render/extract'
import { createHash, randomUUID } from 'node:crypto'
import type { AppDatabase } from '../db/database'
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { applications, cvs, exports, revisions } from '../db/schema'
import { parseCvDocument, renderCvHtml, exportFileName, usedFonts } from '@flowcv/cv'

type PdfRenderer = (html: string, format: string) => Promise<Buffer>

export type ExportDependencies = {
  render?: PdfRenderer
  dataDir?: string
}

function now() {
  return new Date().toISOString()
}

export function ownedRevision(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string) {
  const cv = db.select().from(cvs).where(and(eq(cvs.id, cvId), eq(cvs.ownerId, user.id))).get()
  const revision = cv
    ? db.select().from(revisions).where(and(eq(revisions.id, revisionId), eq(revisions.cvId, cv.id))).get()
    : undefined
  if (!cv || !revision) throw new DomainError('NOT_FOUND', 'revisionNotFound', 'Cette révision est introuvable')
  return { cv, revision }
}

export function parseDocument(document: string) {
  const parsed = parseCvDocument(JSON.parse(document))
  if (!parsed.ok) throw new Error('Stored revision does not match the CV schema')
  return parsed.data
}

function response(db: AppDatabase, cv: typeof cvs.$inferSelect, revision: typeof revisions.$inferSelect, row: typeof exports.$inferSelect, document: ReturnType<typeof parseDocument>) {
  const application = db.select().from(applications).where(eq(applications.cvId, cv.id)).get()
  return {
    revisionId: revision.id,
    revisionNumber: revision.number,
    fileName: exportFileName({ kind: cv.kind, title: cv.title, company: application?.company }, document.header.name),
    sha256: row.sha256,
    size: row.size,
    pageCount: row.pageCount,
    text: row.text,
    createdAt: row.createdAt
  }
}

export async function exportRevision(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string, deps: ExportDependencies = {}) {
  const { cv, revision } = ownedRevision(db, user, cvId, revisionId)
  const document = parseDocument(revision.document)
  const existing = db.select().from(exports).where(eq(exports.revisionId, revision.id)).get()
  if (existing) return { export: response(db, cv, revision, existing, document), created: false }

  const dataDir = deps.dataDir ?? './data'
  const html = renderCvHtml(document, {
    fontCss: fontCss(usedFonts(document)),
    photoUrl: document.layout.photo ? photoDataUrl(db, user, { dataDir }) : undefined
  })
  const render = deps.render ?? printPdf
  const pdf = await render(html, document.layout.fmt)
  const extracted = await extractPdf(pdf)
  const directory = join(dataDir, 'exports')
  const id = randomUUID()
  const path = join(directory, `${revision.id}-${id}.pdf`)
  await mkdir(directory, { recursive: true })
  await writeFile(path, pdf)
  const row = {
    id,
    revisionId: revision.id,
    cvId: cv.id,
    ownerId: user.id,
    path,
    sha256: createHash('sha256').update(pdf).digest('hex'),
    size: pdf.length,
    pageCount: extracted.pageCount,
    text: extracted.text,
    createdAt: now(),
    reviewedAt: null
  } as const
  // Two simultaneous first exports: the first stored row wins and is never replaced (AD-7).
  const inserted = db.insert(exports).values(row).onConflictDoNothing({ target: exports.revisionId }).run()
  if (inserted.changes === 0) {
    await rm(path, { force: true })
    const stored = db.select().from(exports).where(eq(exports.revisionId, revision.id)).get()
    if (!stored) throw new Error(`Export for revision ${revision.id} vanished`)
    return { export: response(db, cv, revision, stored, document), created: false }
  }
  return { export: response(db, cv, revision, row, document), created: true }
}

export function markReviewed(db: AppDatabase, revisionId: string) {
  db.update(exports).set({ reviewedAt: now() }).where(and(eq(exports.revisionId, revisionId), isNull(exports.reviewedAt))).run()
}

export function isReviewed(db: AppDatabase, revisionId: string) {
  return Boolean(db.select({ reviewedAt: exports.reviewedAt }).from(exports).where(eq(exports.revisionId, revisionId)).get()?.reviewedAt)
}

export async function readExportFile(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string, deps: ExportDependencies = {}) {
  const result = await exportRevision(db, user, cvId, revisionId, deps)
  const row = db.select().from(exports).where(eq(exports.revisionId, revisionId)).get()
  if (!row) throw new Error(`Export for revision ${revisionId} was not stored`)
  return { export: result.export, bytes: await readFile(row.path) }
}
