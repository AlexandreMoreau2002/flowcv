import { fontCss } from './fonts'
import { measurePdf } from './measure'
import { camilleData } from '../seed/data'
import { closeBrowser, printPdf } from './pdf'
import { camilleBase } from '../seed/documents'
import { afterAll, describe, expect, it } from 'vitest'
import { applyDataOperations, createBlankData, hasFooter, managesPages, renderCvHtml, scoreMatch, scoreReadability, TEMPLATE_MODELS, templatePreview, usedFonts, type CvDocument } from '@flowcv/cv'

let chromiumReady = true
try {
  await printPdf('<!doctype html><html><body>probe</body></html>', 'A4')
} catch {
  chromiumReady = false
  await closeBrowser()
}

const measure = async (document: CvDocument) => measurePdf(await printPdf(renderCvHtml(document, { fontCss: fontCss(usedFonts(document)) }), document.layout.fmt), { marginY: document.layout.my, everyPage: managesPages(document), footer: hasFooter(document.layout) })
const base: CvDocument = { ...camilleBase, header: { ...camilleBase.header, contacts: 'Grenoble / camille.demo@exemple.fr / 06 00 00 00 01' } }

describe.skipIf(!chromiumReady)('les notes sur un vrai PDF', () => {
  afterAll(() => closeBrowser())

  it('donne 100 au CV sur une colonne, avec une page en partie remplie', async () => {
    const pdf = await measure(base)
    expect(scoreReadability(base, pdf)).toMatchObject({ score: 100 })
    expect(pdf).toMatchObject({ pageCount: 1, outsideCount: 0 })
    expect(pdf.lastPageFill).toBeGreaterThan(10)
    expect(pdf.lastPageFill).toBeLessThan(90)
  })

  it('dégrade la note de deux colonnes entremêlées', async () => {
    const long = 'Conception et maintenance de services internes, avec des tests automatisés et une documentation tenue à jour pour toute l’équipe.'
    const sections = base.sections.map((section, index) => ({ ...section, col: index === 0 ? 'side' : 'main', items: [...section.items, { t: long }] }))
    const document: CvDocument = { ...base, layout: { ...base.layout, cols: 2 }, sections }
    const order = scoreReadability(document, await measure(document)).checks[0]!
    expect(order.issues).toEqual([{ code: 'columns' }])
  })

  it.each(TEMPLATE_MODELS.map((model) => [model.id, model] as const))('garde le texte lisible et dans la page avec le modèle %s', async (_, model) => {
    const document = templatePreview(model)
    const pdf = await measure(document)
    const { checks } = scoreReadability(document, pdf)
    const issues = checks.flatMap((check) => check.issues.map((issue) => issue.code))
    // Seules des colonnes peuvent coûter des points, jamais une couleur, une icône ou un caractère perdu.
    expect(issues.filter((code) => code !== 'columns' && code !== 'order')).toEqual([])
    if (document.layout.cols === 1) expect(issues).toEqual([])
    expect(pdf.outsideCount).toBe(0)
  })

  it('note la correspondance avec une offre fictive', async () => {
    const profile = { ...base.sections[0]!, items: [{ t: 'Conception d’une API et de ses tests.' }] }
    const { text } = await measure({ ...base, sections: [profile, ...base.sections.slice(1)] })
    let id = 0
    const data = applyDataOperations(createBlankData(), camilleData, { now: '2026-01-01T00:00:00.000Z', newId: () => `id-${id += 1}`, author: 'user' })
    if (!data.ok) throw new Error(data.message)
    const group = { name: 'Compétences clés', min: 1 }
    const match = scoreMatch([
      { name: 'Tests automatisés', variants: ['tests'], importance: 'required' },
      { name: 'Kubernetes', variants: [], importance: 'preferred' },
      { name: 'API', variants: ['API REST'], importance: 'required', group },
      { name: 'Rust', variants: [], importance: 'required', group }
    ], text, data.data)
    expect(match!.requirements.map(({ status }) => status)).toEqual(['covered', 'unproven', 'covered', 'unproven'])
    expect(match!.score).toBe(86)
  })
})
