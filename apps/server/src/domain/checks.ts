import { eq } from 'drizzle-orm'
import { currentData } from './data'
import type { AuthUser } from './auth'
import { createHash } from 'node:crypto'
import { measurePdf } from '../render/measure'
import type { AppDatabase } from '../db/database'
import { applications, revisionChecks, revisions, type RevisionCheck } from '../db/schema'
import { ownedRevision, parseDocument, readExportFile, type ExportDependencies } from './exports'
import {
  hasFooter, managesPages, parseApplicationDetails, scoreMatch, scoreReadability, MATCH_VERSION, READABILITY_VERSION,
  type CvMatch, type PdfMeasure, type Readability, type Requirement
} from '@flowcv/cv'

type MatchInputs = { key: string; requirements: Requirement[]; data: ReturnType<typeof currentData> }

// L'empreinte de tout ce qui change la note de correspondance sans changer la révision.
function matchInputs(db: AppDatabase, user: AuthUser, cvId: string): MatchInputs {
  const application = db.select({ details: applications.details }).from(applications).where(eq(applications.cvId, cvId)).get()
  const { requirements } = parseApplicationDetails(application?.details ?? null)
  const data = currentData(db, user)
  const key = createHash('sha256').update(JSON.stringify([MATCH_VERSION, requirements, data?.revisionId ?? null])).digest('hex')
  return { key, requirements, data }
}

// La note stockée si elle est à jour, sinon un nouveau calcul, conservé à son tour.
function freshMatch(db: AppDatabase, row: RevisionCheck, inputs: MatchInputs) {
  if (row.matchKey === inputs.key) return row.match ? JSON.parse(row.match) as CvMatch : null
  const measure = JSON.parse(row.measure) as PdfMeasure
  const match = scoreMatch(inputs.requirements, measure.text, inputs.data?.document ?? null)
  db.update(revisionChecks).set({ match: match && JSON.stringify(match), matchKey: inputs.key }).where(eq(revisionChecks.revisionId, row.revisionId)).run()
  return match
}

export async function checkRevision(db: AppDatabase, user: AuthUser, cvId: string, revisionId: string, deps: ExportDependencies = {}) {
  const { cv, revision } = ownedRevision(db, user, cvId, revisionId)
  const stored = () => db.select().from(revisionChecks).where(eq(revisionChecks.revisionId, revision.id)).get()
  let row = stored()
  if (row?.version !== READABILITY_VERSION) {
    const document = parseDocument(revision.document)
    const { bytes } = await readExportFile(db, user, cv.id, revision.id, deps)
    const measure = await measurePdf(bytes, { marginY: document.layout.my, everyPage: managesPages(document), footer: hasFooter(document.layout) })
    const values = {
      version: READABILITY_VERSION,
      measure: JSON.stringify(measure),
      readability: JSON.stringify(scoreReadability(document, measure)),
      match: null,
      matchKey: null,
      createdAt: new Date().toISOString()
    }
    db.insert(revisionChecks).values({ revisionId: revision.id, ...values }).onConflictDoUpdate({ target: revisionChecks.revisionId, set: values }).run()
    row = stored()
    if (!row) throw new Error(`Check for revision ${revision.id} vanished`)
  }
  const { text, pageCount, lastPageFill } = JSON.parse(row.measure) as PdfMeasure
  return {
    revisionId: revision.id,
    pageCount,
    lastPageFill,
    text,
    readability: JSON.parse(row.readability) as Readability,
    match: freshMatch(db, row, matchInputs(db, user, cv.id))
  }
}

export type RevisionCheckResult = Awaited<ReturnType<typeof checkRevision>>

// Les notes déjà calculées d'un CV, sans lancer de rendu.
export function storedScores(db: AppDatabase, user: AuthUser, cvId: string) {
  const rows = db.select({ check: revisionChecks }).from(revisionChecks).innerJoin(revisions, eq(revisions.id, revisionChecks.revisionId)).where(eq(revisions.cvId, cvId)).all()
  const current = rows.map(({ check }) => check).filter((check) => check.version === READABILITY_VERSION)
  if (current.length === 0) return new Map<string, { readability: number; match: number | null }>()
  const inputs = matchInputs(db, user, cvId)
  return new Map(current.map((check) => [check.revisionId, {
    readability: (JSON.parse(check.readability) as Readability).score,
    match: freshMatch(db, check, inputs)?.score ?? null
  }]))
}
