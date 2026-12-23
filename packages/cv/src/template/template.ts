import { z } from 'zod'
import { fold } from '../check/text'
import { sectionKind } from '../render/kinds'
import type { CvDocument } from '../schema/document'
import { layoutSchema, sectionSettings, type CvLayout } from '../schema/layout'

export const planRowSchema = z.object({
  title: z.string().trim().min(1).max(80),
  col: z.enum(['main', 'side', 'full']),
  vis: z.boolean(),
  ...sectionSettings
})

export const templateContentSchema = z.object({ layout: layoutSchema, plan: z.array(planRowSchema).max(40) })

export type PlanRow = z.infer<typeof planRowSchema>
export type TemplateContent = z.infer<typeof templateContentSchema>

type Section = CvDocument['sections'][number]

// Le texte libre du pied de page appartient au CV : un template n'en garde pas.
export function templateLayout(layout: CvLayout): CvLayout {
  if (!layout.footer?.text) return structuredClone(layout)
  const { text: _text, ...footer } = layout.footer
  return structuredClone({ ...layout, footer })
}

const settings = ({ brk, icon, view }: Pick<Section, 'brk' | 'icon' | 'view'>) => ({
  ...(brk ? { brk } : {}),
  ...(icon ? { icon } : {}),
  ...(view && Object.keys(view).length ? { view: structuredClone(view) } : {})
})

export function templateFromDocument({ layout, sections }: CvDocument): TemplateContent {
  return {
    layout: templateLayout(layout),
    plan: sections.filter((section) => section.title.trim()).map((section) => ({
      title: section.title.trim().slice(0, 80),
      col: section.col === 'side' || section.col === 'full' ? section.col : 'main',
      vis: section.vis,
      ...settings(section)
    }))
  }
}

// Titre identique d'abord, puis rubrique de même nature : « Parcours » suit la place d'« Expériences ».
function matchSections(sections: Section[], plan: PlanRow[]) {
  const free = new Set(sections)
  const found = new Map<PlanRow, Section>()
  const take = (accepts: (row: PlanRow, section: Section) => boolean) => {
    for (const row of plan) {
      if (found.has(row)) continue
      const section = [...free].find((candidate) => accepts(row, candidate))
      if (!section) continue
      found.set(row, section)
      free.delete(section)
    }
  }
  take((row, section) => fold(row.title).trim() === fold(section.title).trim())
  take((row, section) => sectionKind(row.title) !== 'other' && sectionKind(row.title) === sectionKind(section.title))
  return { found, free }
}

// Remplace la mise en page et le plan. Le texte, les liens et les factIds ne changent jamais.
export function applyTemplate(document: CvDocument, { layout, plan }: TemplateContent): CvDocument {
  const { found, free } = matchSections(document.sections, plan)
  const planned = plan.flatMap((row) => {
    const section = found.get(row)
    if (!section) return []
    const { brk: _brk, icon: _icon, view: _view, ...content } = section
    return [{ ...content, col: row.col, vis: row.vis, ...settings(row) }]
  })
  const others = document.sections.filter((section) => free.has(section)).map(({ brk: _brk, ...section }) => section)
  const next = templateLayout(layout)
  const text = document.layout.footer?.text
  return structuredClone({
    ...document,
    layout: text ? { ...next, footer: { ...next.footer, text } } : next,
    sections: [...planned, ...others]
  })
}

// Niveau de la Data pour chaque élément : affiché seulement si les faits cités en donnent un, et un seul.
export function withDataLevels(document: CvDocument, levels: ReadonlyMap<string, number>): CvDocument {
  return {
    ...document,
    sections: document.sections.map((section) => ({
      ...section,
      items: section.items.map(({ lv: _lv, ...item }) => {
        const known = new Set((item.factIds ?? []).flatMap((id) => levels.get(id) ?? []))
        const [level] = known
        return known.size === 1 && level ? { ...item, lv: level } : item
      })
    }))
  }
}
