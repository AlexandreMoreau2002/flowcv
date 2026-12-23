import { z } from 'zod'
import { cvLinkSchema } from './links'
import { fixtureCvDocument } from './fixture'

const layoutSchema = z.object({
  fmt: z.string(),
  cols: z.number(),
  font: z.string(),
  base: z.number(),
  name: z.number(),
  head: z.number(),
  lh: z.number(),
  mx: z.number(),
  my: z.number(),
  gap: z.number(),
  datePos: z.string(),
  hStyle: z.string(),
  caps: z.boolean(),
  accent: z.string(),
  align: z.string(),
  photo: z.boolean()
})

export const itemSchema = z.object({
  h: z.string().optional(),
  s: z.string().optional(),
  d: z.string().optional(),
  l: z.string().optional(),
  t: z.string().optional(),
  b: z.array(z.string()).optional(),
  k: z.string().optional(),
  factIds: z.array(z.string()).optional(),
  links: z.array(cvLinkSchema).optional()
})

export const sectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  col: z.string(),
  vis: z.boolean(),
  items: z.array(itemSchema)
})

const documentBody = {
  header: z.object({ name: z.string(), role: z.string(), contacts: z.string(), links: z.array(cvLinkSchema).optional() }),
  layout: layoutSchema,
  sections: z.array(sectionSchema)
}

const cvDocumentV1Schema = z.object({ schemaVersion: z.literal(1).default(1), ...documentBody })

export const cvDocumentSchema = z.object({ schemaVersion: z.literal(2), ...documentBody })

export type CvDocument = z.infer<typeof cvDocumentSchema>

export type CvParseResult =
  | { ok: true; data: CvDocument }
  | { ok: false; issues: { path: (string | number)[]; message: string }[] }

export function createBlankDocument(): CvDocument {
  return {
    schemaVersion: 2,
    header: { name: '', role: '', contacts: '' },
    layout: { ...fixtureCvDocument.layout },
    sections: []
  }
}

type SafeResult = { success: true; data: unknown } | { success: false; error: z.ZodError }

function toResult(parsed: SafeResult): CvParseResult {
  if (parsed.success) return { ok: true, data: parsed.data as CvDocument }
  return {
    ok: false,
    issues: parsed.error.issues.map((issue) => ({
      path: issue.path.filter((part): part is string | number => typeof part !== 'symbol'),
      message: issue.message
    }))
  }
}

function versionOf(input: unknown) {
  return typeof input === 'object' && input !== null ? (input as { schemaVersion?: unknown }).schemaVersion : undefined
}

// v1 vers v2 : seuls les factIds facultatifs apparaissent, le contenu ne change pas.
export function upgradeCvDocument(input: unknown): CvDocument {
  const parsed = parseCvDocument(input)
  if (!parsed.ok) throw new Error('Document de CV invalide')
  return parsed.data
}

export function parseCvDocument(input: unknown): CvParseResult {
  const version = versionOf(input)
  if (version === 2) return toResult(cvDocumentSchema.safeParse(input))
  if (version !== undefined && version !== 1) return toResult(cvDocumentSchema.safeParse(input))
  const v1 = cvDocumentV1Schema.safeParse(input)
  if (!v1.success) return toResult(v1)
  return { ok: true, data: { ...structuredClone(v1.data), schemaVersion: 2 } }
}
