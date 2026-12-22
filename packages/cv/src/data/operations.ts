import { z } from 'zod'
import {
  DATA_SECTIONS,
  FACT_TYPES,
  dataFieldsSchema,
  dataInfosSchema,
  dataSourceSchema,
  factStatus,
  type DataDocument,
  type DataEntry,
  type DataFact,
  type DataSource
} from './schema'

const newSourceSchema = dataSourceSchema.extend({ date: z.string().optional() })

const newFactSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.enum(FACT_TYPES),
  text: z.string().trim().min(1),
  level: z.number().int().min(1).max(5).optional(),
  sources: z.array(newSourceSchema).min(1)
})

export const dataOperationSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('set_infos'), infos: dataInfosSchema.partial() }),
  z.object({
    op: z.literal('add_entry'),
    entry: z.object({ id: z.string().min(1).optional(), section: z.enum(DATA_SECTIONS), fields: dataFieldsSchema, facts: z.array(newFactSchema).optional() })
  }),
  z.object({ op: z.literal('update_entry'), entryId: z.string(), fields: dataFieldsSchema }),
  z.object({ op: z.literal('remove_entry'), entryId: z.string() }),
  z.object({ op: z.literal('mark_verified'), entryId: z.string() }),
  z.object({ op: z.literal('add_fact'), entryId: z.string(), fact: newFactSchema }),
  z.object({
    op: z.literal('update_fact'),
    entryId: z.string(),
    factId: z.string(),
    patch: z.object({ text: z.string().trim().min(1).optional(), type: z.enum(FACT_TYPES).optional(), level: z.number().int().min(1).max(5).nullable().optional() })
  }),
  z.object({ op: z.literal('remove_fact'), entryId: z.string(), factId: z.string() }),
  z.object({ op: z.literal('add_source'), entryId: z.string(), factId: z.string(), source: newSourceSchema }),
  z.object({ op: z.literal('confirm_fact'), entryId: z.string(), factId: z.string() }),
  z.object({ op: z.literal('merge_entries'), targetId: z.string(), sourceId: z.string() })
])

export const dataOperationsSchema = z.array(dataOperationSchema).min(1).max(200)

export type DataOperation = z.input<typeof dataOperationSchema>
export type DataOperationContext = { now: string; newId: () => string; author: 'user' | 'agent' }
export type DataOperationsResult =
  | { ok: true; data: DataDocument; created: { entries: string[]; facts: string[] } }
  | { ok: false; index: number; reason: string; message: string }

class OperationError extends Error {
  constructor(public readonly reason: string, message: string) {
    super(message)
  }
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
const sourceKey = (source: DataSource) => `${source.type}|${source.label}|${source.ref ?? ''}`

function compactFields(fields: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined && value !== ''))
}

export function applyDataOperations(input: DataDocument, operations: DataOperation[], context: DataOperationContext): DataOperationsResult {
  const data = structuredClone(input)
  const created = { entries: [] as string[], facts: [] as string[] }
  const ids = new Set(data.entries.flatMap((entry) => [entry.id, ...entry.facts.map((fact) => fact.id)]))

  const takeId = (wanted?: string) => {
    let id = wanted ?? context.newId()
    while (wanted === undefined && ids.has(id)) id = context.newId()
    if (ids.has(id)) throw new OperationError('dataDuplicateId', `L'identifiant ${id} est déjà utilisé`)
    ids.add(id)
    return id
  }
  const entryOf = (entryId: string) => {
    const entry = data.entries.find((candidate) => candidate.id === entryId)
    if (!entry) throw new OperationError('dataEntryNotFound', `L'entrée ${entryId} est introuvable`)
    return entry
  }
  const factOf = (entry: DataEntry, factId: string) => {
    const fact = entry.facts.find((candidate) => candidate.id === factId)
    if (!fact) throw new OperationError('dataFactNotFound', `Le fait ${factId} est introuvable`)
    return fact
  }
  const withDates = (sources: z.input<typeof newSourceSchema>[]): DataSource[] =>
    sources.map((source) => ({ ...source, date: source.date ?? context.now }))
  const buildFact = (fact: z.input<typeof newFactSchema>): DataFact => {
    const sources = withDates(fact.sources)
    const built: DataFact = { id: takeId(fact.id), type: fact.type, text: fact.text.trim(), status: factStatus(sources), sources }
    if (fact.level !== undefined) built.level = fact.level
    created.facts.push(built.id)
    return built
  }

  for (const [index, raw] of operations.entries()) {
    try {
      const operation = dataOperationSchema.parse(raw)
      switch (operation.op) {
        case 'set_infos':
          data.infos = { ...data.infos, ...operation.infos }
          break
        case 'add_entry': {
          const id = takeId(operation.entry.id)
          created.entries.push(id)
          data.entries.push({
            id,
            section: operation.entry.section,
            fields: compactFields(operation.entry.fields),
            lastVerifiedAt: null,
            facts: (operation.entry.facts ?? []).map(buildFact)
          })
          break
        }
        case 'update_entry': {
          const entry = entryOf(operation.entryId)
          entry.fields = compactFields({ ...entry.fields, ...operation.fields })
          break
        }
        case 'remove_entry':
          entryOf(operation.entryId)
          data.entries = data.entries.filter((entry) => entry.id !== operation.entryId)
          break
        case 'mark_verified':
          entryOf(operation.entryId).lastVerifiedAt = context.now
          break
        case 'add_fact':
          entryOf(operation.entryId).facts.push(buildFact(operation.fact))
          break
        case 'update_fact': {
          const fact = factOf(entryOf(operation.entryId), operation.factId)
          const text = operation.patch.text?.trim()
          if (text !== undefined && text !== fact.text) {
            fact.text = text
            // Les anciennes sources ne prouvent pas un texte réécrit par l'agent : le candidat doit le revalider.
            if (context.author === 'agent') fact.status = 'to_verify'
          }
          if (operation.patch.type !== undefined) fact.type = operation.patch.type
          if (operation.patch.level === null) delete fact.level
          else if (operation.patch.level !== undefined) fact.level = operation.patch.level
          break
        }
        case 'remove_fact': {
          const entry = entryOf(operation.entryId)
          factOf(entry, operation.factId)
          entry.facts = entry.facts.filter((fact) => fact.id !== operation.factId)
          break
        }
        case 'add_source': {
          const fact = factOf(entryOf(operation.entryId), operation.factId)
          const [source] = withDates([operation.source])
          if (!fact.sources.some((existing) => sourceKey(existing) === sourceKey(source!))) fact.sources.push(source!)
          fact.status = factStatus([source!], fact.status)
          break
        }
        case 'confirm_fact':
          factOf(entryOf(operation.entryId), operation.factId).status = 'confirmed'
          break
        case 'merge_entries': {
          if (operation.targetId === operation.sourceId) throw new OperationError('dataMergeSameEntry', "Une entrée ne peut pas être fusionnée avec elle-même")
          const target = entryOf(operation.targetId)
          const source = entryOf(operation.sourceId)
          if (target.section !== source.section) throw new OperationError('dataMergeSectionMismatch', 'Deux entrées de rubriques différentes ne peuvent pas être fusionnées')
          target.fields = compactFields({ ...source.fields, ...target.fields })
          for (const fact of source.facts) {
            const twin = target.facts.find((candidate) => normalize(candidate.text) === normalize(fact.text))
            if (!twin) {
              target.facts.push(fact)
              continue
            }
            for (const extra of fact.sources) if (!twin.sources.some((existing) => sourceKey(existing) === sourceKey(extra))) twin.sources.push(extra)
            if (fact.status === 'confirmed') twin.status = 'confirmed'
          }
          const dates = [target.lastVerifiedAt, source.lastVerifiedAt].filter((date): date is string => Boolean(date)).sort()
          target.lastVerifiedAt = dates.at(-1) ?? null
          data.entries = data.entries.filter((entry) => entry.id !== source.id)
          break
        }
      }
    } catch (error) {
      if (error instanceof OperationError) return { ok: false, index, reason: error.reason, message: error.message }
      if (error instanceof z.ZodError) return { ok: false, index, reason: 'invalidInput', message: error.issues[0]?.message ?? 'Opération invalide' }
      throw error
    }
  }
  return { ok: true, data, created }
}
