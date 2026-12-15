import { z } from 'zod'

export const DATA_SECTIONS = ['profile', 'experience', 'skill', 'soft_skill', 'project', 'education', 'language', 'interest', 'reference'] as const
export const FACT_TYPES = ['achievement', 'skill', 'context'] as const
export const SOURCE_TYPES = ['cv', 'linkedin', 'github', 'chat', 'manual', 'research', 'file'] as const
export const FACT_STATUSES = ['confirmed', 'to_verify'] as const

const CONFIRMING: ReadonlySet<string> = new Set(['cv', 'linkedin', 'chat', 'manual', 'file'])

export const dataSourceSchema = z.object({
  type: z.enum(SOURCE_TYPES),
  label: z.string().trim().min(1),
  ref: z.string().optional(),
  date: z.string()
})

export const dataFactSchema = z.object({
  id: z.string().min(1),
  type: z.enum(FACT_TYPES),
  text: z.string().trim().min(1),
  level: z.number().int().min(1).max(5).optional(),
  status: z.enum(FACT_STATUSES),
  sources: z.array(dataSourceSchema).min(1)
})

export const dataFieldsSchema = z.object({
  title: z.string().optional(),
  org: z.string().optional(),
  location: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  url: z.string().optional(),
  description: z.string().optional()
})

export const dataEntrySchema = z.object({
  id: z.string().min(1),
  section: z.enum(DATA_SECTIONS),
  fields: dataFieldsSchema,
  lastVerifiedAt: z.string().nullable(),
  facts: z.array(dataFactSchema)
})

export const dataInfosSchema = z.object({
  name: z.string(),
  title: z.string(),
  email: z.string(),
  phone: z.string(),
  address: z.string(),
  links: z.array(z.object({ label: z.string().trim().min(1), url: z.string().trim().min(1) }))
})

export const dataDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  infos: dataInfosSchema,
  entries: z.array(dataEntrySchema)
})

export type DataSection = (typeof DATA_SECTIONS)[number]
export type DataSource = z.infer<typeof dataSourceSchema>
export type DataFact = z.infer<typeof dataFactSchema>
export type DataEntry = z.infer<typeof dataEntrySchema>
export type DataInfos = z.infer<typeof dataInfosSchema>
export type DataDocument = z.infer<typeof dataDocumentSchema>
export type FactStatus = (typeof FACT_STATUSES)[number]

export function factStatus<S extends Pick<DataSource, 'type'>>(sources: S[], current?: FactStatus): FactStatus {
  if (current === 'confirmed') return 'confirmed'
  return sources.some((source) => CONFIRMING.has(source.type)) ? 'confirmed' : 'to_verify'
}

export function createBlankData(): DataDocument {
  return { schemaVersion: 1, infos: { name: '', title: '', email: '', phone: '', address: '', links: [] }, entries: [] }
}
