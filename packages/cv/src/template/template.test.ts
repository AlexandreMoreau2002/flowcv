import { describe, expect, it } from 'vitest'
import { extractCvText } from '../render/index'
import { cvDocumentSchema } from '../schema/document'
import { sampleDocument, templatePreview, TEMPLATE_MODELS } from './models'
import { applyTemplate, templateContentSchema, templateFromDocument, withDataLevels } from './template'

const lines = (document: ReturnType<typeof sampleDocument>) => extractCvText(document).filter(Boolean).sort()
const model = (id: string) => TEMPLATE_MODELS.find((candidate) => candidate.id === id)!

describe('templates', () => {
  it.each(TEMPLATE_MODELS)('$id est valide et garde tout le texte', (template) => {
    expect(() => templateContentSchema.parse(template)).not.toThrow()
    const result = templatePreview(template)
    expect(() => cvDocumentSchema.parse(result)).not.toThrow()
    const upper = (list: string[]) => list.map((line) => line.toUpperCase()).sort()
    expect(upper(lines(result))).toEqual(upper(lines(sampleDocument())))
  })

  it('ne garde aucun contenu du CV d’origine', () => {
    const document = sampleDocument()
    document.layout = { ...document.layout, footer: { page: true, text: 'Texte personnel' } }
    const template = JSON.stringify(templateFromDocument(document))
    for (const text of ['Texte personnel', 'Camille', 'Atelier Fictif', 'exemple.fr']) expect(template).not.toContain(text)
  })

  it('reprend l’ordre, les colonnes et la visibilité, et laisse les autres rubriques à la fin', () => {
    const document = sampleDocument()
    document.sections.push({ id: 'divers', title: 'Divers', col: 'main', vis: true, items: [{ t: 'À garder' }] })
    const result = applyTemplate(document, { ...model('columns'), plan: [{ title: 'Langues', col: 'side', vis: false }, { title: 'Parcours professionnel', col: 'full', vis: true }, { title: 'Prix', col: 'main', vis: true }] })
    expect(result.sections[0]).toMatchObject({ id: 'langues', col: 'side', vis: false })
    expect(result.sections[1]).toMatchObject({ id: 'experiences', title: 'Expériences', col: 'full' })
    expect(result.sections.at(-1)?.id).toBe('divers')
    expect(result.sections).toHaveLength(document.sections.length)
  })

  it('garde le texte de pied de page du CV', () => {
    const document = sampleDocument()
    document.layout = { ...document.layout, footer: { text: 'Mon texte' } }
    expect(applyTemplate(document, model('simple')).layout.footer?.text).toBe('Mon texte')
  })

  it('applique deux fois sans rien changer de plus', () => {
    const once = applyTemplate(sampleDocument(), model('mixed'))
    expect(applyTemplate(once, model('mixed'))).toEqual(once)
  })
})

describe('niveaux de la Data', () => {
  it('ne garde que le niveau unique des faits cités, jamais un niveau écrit à la main', () => {
    const document = sampleDocument()
    document.sections = [{ id: 's', title: 'Compétences', col: 'main', vis: true, items: [{ h: 'A', lv: 5 }, { h: 'B', factIds: ['b'] }, { h: 'C', factIds: ['b', 'c'], lv: 1 }] }]
    const { items } = withDataLevels(document, new Map([['b', 3], ['c', 4]])).sections[0]!
    expect(items.map((item) => item.lv)).toEqual([undefined, 3, undefined])
  })
})
