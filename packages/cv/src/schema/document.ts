import { z } from 'zod'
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

const itemSchema = z.object({
  h: z.string().optional(),
  s: z.string().optional(),
  d: z.string().optional(),
  l: z.string().optional(),
  t: z.string().optional(),
  b: z.array(z.string()).optional(),
  k: z.string().optional()
})

const sectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  col: z.string(),
  vis: z.boolean(),
  items: z.array(itemSchema)
})

export const cvDocumentSchema = z.object({
  schemaVersion: z.literal(1).default(1),
  header: z.object({ name: z.string(), role: z.string(), contacts: z.string() }),
  layout: layoutSchema,
  sections: z.array(sectionSchema)
})

export type CvDocument = z.infer<typeof cvDocumentSchema>

export type CvParseResult =
  | { ok: true; data: CvDocument }
  | { ok: false; issues: { path: (string | number)[]; message: string }[] }

export function createBlankDocument(): CvDocument {
  return {
    schemaVersion: 1,
    header: { name: '', role: '', contacts: '' },
    layout: { ...fixtureCvDocument.layout },
    sections: []
  }
}

export function parseCvDocument(input: unknown): CvParseResult {
  const parsed = cvDocumentSchema.safeParse(input)
  if (parsed.success) return { ok: true, data: parsed.data }
  return {
    ok: false,
    issues: parsed.error.issues.map((issue) => ({
      path: issue.path.filter((part): part is string | number => typeof part !== 'symbol'),
      message: issue.message
    }))
  }
}
