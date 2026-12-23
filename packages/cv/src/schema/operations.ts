import { z } from 'zod'
import { cvLinkSchema } from './links'
import { itemSchema, sectionSchema, type CvDocument } from './document'
import { layoutPatchSchema, patchLayout, sectionSettings } from './layout'

type Section = CvDocument['sections'][number]
type Item = Section['items'][number]

const position = z.number().int().min(0)
const text = z.string().nullable().optional()

const itemPatchSchema = z.strictObject({
  h: text,
  s: text,
  d: text,
  l: text,
  t: text,
  k: text,
  b: z.array(z.string()).nullable().optional(),
  factIds: z.array(z.string()).nullable().optional(),
  links: z.array(cvLinkSchema).nullable().optional()
})

export const cvOperationSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('set_layout'), patch: layoutPatchSchema }),
  z.strictObject({
    op: z.literal('set_header'),
    patch: z.strictObject({ name: z.string().optional(), role: z.string().optional(), contacts: z.string().optional(), links: z.array(cvLinkSchema).nullable().optional() })
  }),
  z.strictObject({ op: z.literal('add_section'), section: sectionSchema.extend({ id: z.string().min(1).optional() }).strict(), position: position.optional() }),
  z.strictObject({
    op: z.literal('update_section'),
    sectionId: z.string(),
    patch: z.strictObject({
      title: z.string().optional(),
      col: z.enum(['main', 'side', 'full']).optional(),
      vis: z.boolean().optional(),
      brk: sectionSettings.brk.nullable(),
      icon: sectionSettings.icon.nullable(),
      view: sectionSettings.view.nullable()
    })
  }),
  z.strictObject({ op: z.literal('remove_section'), sectionId: z.string() }),
  z.strictObject({ op: z.literal('move_section'), sectionId: z.string(), position }),
  z.strictObject({ op: z.literal('add_item'), sectionId: z.string(), item: itemSchema.strict(), position: position.optional() }),
  z.strictObject({ op: z.literal('update_item'), sectionId: z.string(), itemIndex: position, patch: itemPatchSchema }),
  z.strictObject({ op: z.literal('remove_item'), sectionId: z.string(), itemIndex: position }),
  z.strictObject({ op: z.literal('move_item'), sectionId: z.string(), itemIndex: position, position })
])

export const cvOperationsSchema = z.array(cvOperationSchema).min(1).max(100)

export type CvOperation = z.infer<typeof cvOperationSchema>
export type CvOperationsResult = { ok: true; document: CvDocument } | { ok: false; index: number; message: string }

class OperationError extends Error {}

function insert<T>(list: T[], value: T, at = list.length) {
  if (at > list.length) throw new OperationError(`position ${at} hors limites, maximum ${list.length}`)
  list.splice(at, 0, value)
}

function move<T>(list: T[], value: T, at: number) {
  if (at >= list.length) throw new OperationError(`position ${at} hors limites, maximum ${list.length - 1}`)
  list.splice(list.indexOf(value), 1)
  list.splice(at, 0, value)
}

function patchObject(target: object, patch: Record<string, unknown>) {
  const entries = Object.entries(patch).filter(([, value]) => value !== undefined)
  if (!entries.length) throw new OperationError('patch est vide')
  for (const [key, value] of entries) {
    if (value === null) delete (target as Record<string, unknown>)[key]
    else (target as Record<string, unknown>)[key] = value
  }
}

export function applyCvOperations(input: CvDocument, operations: CvOperation[], newId: () => string): CvOperationsResult {
  const document = structuredClone(input)
  // itemIndex vise la position dans le document lu : on garde les éléments d'origine pour que le lot ne les décale pas.
  const originals = new Map<Section, Item[]>(document.sections.map((section) => [section, [...section.items]]))

  const findSection = (id: string) => {
    const found = document.sections.filter((section) => section.id === id)
    if (found.length !== 1) throw new OperationError(found.length ? `plusieurs sections portent l’identifiant ${id}` : `section ${id} introuvable`)
    return found[0]!
  }
  const findItem = (sectionId: string, index: number) => {
    const section = findSection(sectionId)
    const item = originals.get(section)?.[index]
    if (!item) throw new OperationError(`élément ${index} introuvable dans « ${section.title} »`)
    if (!section.items.includes(item)) throw new OperationError(`élément ${index} de « ${section.title} » déjà retiré par ce lot`)
    return { section, item }
  }

  for (const [index, operation] of operations.entries()) {
    try {
      switch (operation.op) {
        case 'set_header':
          patchObject(document.header, operation.patch)
          break
        case 'set_layout':
          if (!Object.values(operation.patch).some((value) => value !== undefined)) throw new OperationError('patch est vide')
          document.layout = patchLayout(document.layout, operation.patch)
          break
        case 'add_section': {
          const id = operation.section.id ?? newId()
          if (document.sections.some((section) => section.id === id)) throw new OperationError(`la section ${id} existe déjà`)
          insert(document.sections, structuredClone({ ...operation.section, id }), operation.position)
          break
        }
        case 'update_section':
          patchObject(findSection(operation.sectionId), operation.patch)
          break
        case 'remove_section': {
          const section = findSection(operation.sectionId)
          document.sections.splice(document.sections.indexOf(section), 1)
          break
        }
        case 'move_section':
          move(document.sections, findSection(operation.sectionId), operation.position)
          break
        case 'add_item':
          insert(findSection(operation.sectionId).items, structuredClone(operation.item), operation.position)
          break
        case 'update_item':
          patchObject(findItem(operation.sectionId, operation.itemIndex).item, operation.patch)
          break
        case 'remove_item': {
          const { section, item } = findItem(operation.sectionId, operation.itemIndex)
          section.items.splice(section.items.indexOf(item), 1)
          break
        }
        case 'move_item': {
          const { section, item } = findItem(operation.sectionId, operation.itemIndex)
          move(section.items, item, operation.position)
          break
        }
      }
    } catch (error) {
      if (error instanceof OperationError) return { ok: false, index, message: error.message }
      throw error
    }
  }
  return { ok: true, document }
}
