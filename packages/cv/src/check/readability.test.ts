import { describe, expect, it } from 'vitest'
import type { CvDocument } from '../schema/document'
import { fixtureCvDocument } from '../schema/fixture'
import { scoreReadability, type PdfMeasure, type ReadabilityCheckId } from './readability'

const document: CvDocument = {
  ...fixtureCvDocument,
  header: { name: 'Camille Demo', role: 'Développeuse', contacts: 'Grenoble / camille.demo@exemple.fr / 06 00 00 00 01', links: [{ url: 'https://github.com/camille-demo' }] },
  sections: [
    { id: 'p', title: 'Profil', col: 'main', vis: true, items: [{ t: 'Applications web testées.' }] },
    { id: 'e', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Développeuse', s: 'Norda Énergie', d: '2022', b: ['API Python', 'Tests'] }] },
    { id: 'x', title: 'Cachée', col: 'main', vis: false, items: [{ t: 'Invisible' }] }
  ]
}

const text = `Camille Demo
Développeuse
Grenoble / camille.demo@exemple.fr / 06 00 00 00 01
github.com/camille-demo
Profil
Applications web testées.
Expériences
Développeuse
Norda Énergie
2022
• API Python
• Tests`

const pdf: PdfMeasure = { text, lines: text, pageCount: 1, lastPageFill: 80, minFontSize: 9, outsideCount: 0 }
const change = (patch: Partial<CvDocument>) => ({ ...document, ...patch })
const check = (id: ReadabilityCheckId, cv = document, measure: Partial<PdfMeasure> = {}) =>
  scoreReadability(cv, { ...pdf, ...measure }).checks.find((item) => item.id === id)!

describe('scoreReadability', () => {
  it('donne 100 à un CV lisible, et toujours la même note', () => {
    expect(scoreReadability(document, pdf)).toEqual(scoreReadability(document, pdf))
    expect(scoreReadability(document, pdf)).toMatchObject({ score: 100 })
  })

  it('repère des colonnes entremêlées à la lecture ligne par ligne', () => {
    const lines = text.replace('Profil\nApplications web testées.\nExpériences', 'Expériences\nProfil\nApplications web testées.')
    const [profile, experience] = document.sections
    const twoColumns = change({ layout: { ...document.layout, cols: 2 }, sections: [profile!, { ...experience!, col: 'side' }] })
    const order = check('order', twoColumns, { lines })
    expect(order.issues).toEqual([{ code: 'columns' }])
    expect(order.points).toBeLessThan(30)
    expect(check('order', document, { lines }).issues).toEqual([{ code: 'order' }])
  })

  it('signale un titre perdu ou inhabituel', () => {
    const sections = [{ ...document.sections[0]!, title: 'Mon univers' }, document.sections[1]!]
    expect(check('titles', change({ sections })).issues).toEqual([{ code: 'titleMissing', value: 'Mon univers' }])
    expect(check('titles', change({ sections }), { text: `${text}\nMon univers` }).issues).toEqual([{ code: 'titleUnusual', value: 'Mon univers' }])
  })

  it('demande e-mail, téléphone et adresses en texte', () => {
    const header = { ...document.header, contacts: 'Grenoble', links: [{ label: 'Mon code', url: 'https://github.com/camille-demo' }] }
    const result = check('contacts', change({ header }), { text: 'Grenoble Mon code' })
    expect(result).toMatchObject({ points: 0, issues: [{ code: 'emailMissing' }, { code: 'phoneMissing' }, { code: 'addressHidden', value: 'Mon code' }] })
  })

  it('signale icônes et caractères perdus', () => {
    const header = { ...document.header, role: 'Développeuse 🚀 Ω' }
    expect(check('characters', change({ header })).issues).toEqual([{ code: 'icons', value: '🚀' }, { code: 'charactersLost', value: 'ω' }])
  })

  it('signale texte trop petit, contraste faible, caractères invisibles et débordement', () => {
    const layout = { ...document.layout, accent: '#CCCCCC' }
    const header = { ...document.header, role: 'Dévelop\u200Bpeuse' }
    const result = check('visible', change({ layout, header }), { minFontSize: 6.5, outsideCount: 1 })
    expect(result.points).toBe(0)
    expect(result.issues.map(({ code }) => code)).toEqual(['smallText', 'lowContrast', 'hiddenCharacters', 'outside'])
  })

  it('accepte deux pages, pas trois', () => {
    expect(check('pages', document, { pageCount: 2 }).points).toBe(10)
    expect(check('pages', document, { pageCount: 3 })).toMatchObject({ points: 5, issues: [{ code: 'tooManyPages', value: '3' }] })
  })

  it('ne plante pas sur un CV vide', () => {
    expect(scoreReadability(change({ sections: [] }), { ...pdf, text: '', lines: '', minFontSize: null }).score).toBeLessThan(50)
  })
})

describe('scoreReadability avec les réglages de mise en page', () => {
  const layout = (patch: Partial<CvDocument['layout']>) => change({ layout: { ...document.layout, ...patch } })

  it('suit l’ordre du PDF quand l’en-tête est sur le côté', () => {
    const [profile, experience] = document.sections
    const aside = { ...layout({ headPos: 'left', cols: 2 }), sections: [{ ...experience! }, { ...profile!, col: 'side' }] }
    expect(check('order', aside).issues).toEqual([])
    const mixed = text.replace('Profil\nApplications web testées.\nExpériences', 'Expériences\nProfil\nApplications web testées.')
    expect(check('order', aside, { lines: mixed }).issues).toEqual([{ code: 'columns' }])
  })

  it('compte la date telle qu’elle est affichée', () => {
    const dated = { ...layout({ dateFmt: 'numeric' }), sections: [{ ...document.sections[1]!, items: [{ h: 'Développeuse', d: 'novembre 2024' }] }] }
    expect(check('characters', dated, { text: `${text}\n11/2024 2` }).issues).toEqual([])
  })

  it('accepte un profil sans titre, pas une expérience', () => {
    const [profile, experience] = document.sections
    expect(check('titles', change({ sections: [{ ...profile!, view: { title: false } }, experience!] })).issues).toEqual([])
    expect(check('titles', change({ sections: [profile!, { ...experience!, view: { title: false } }] })).issues).toEqual([{ code: 'titleHidden', value: 'Expériences' }])
  })

  it('mesure le contraste de chaque texte sur son vrai fond', () => {
    const issues = (patch: Partial<CvDocument['layout']>) => check('visible', layout(patch)).issues.map(({ code }) => code)
    expect(issues({ colorMode: 'multi', text: '#ffffff', bg: '#102030', accent: '#ffcc66' })).toEqual([])
    expect(issues({ colorMode: 'multi', text: '#777777', bg: '#555555' })).toEqual(['lowContrast'])
    // Un accent clair gêne sur du texte, pas sur des filets ni dans un bandeau dont l'encre s'adapte.
    expect(issues({ accent: '#ffd54a' })).toEqual(['lowContrast'])
    expect(issues({ accent: '#ffd54a', accentOn: ['rules', 'levels'] })).toEqual([])
    expect(issues({ accent: '#ffd54a', accentOn: ['rules'], hStyle: 'solid' })).toEqual([])
    expect(issues({ accent: '#ffd54a', accentOn: ['name'], zone: 'header' })).toEqual([])
    expect(issues({ accent: '#ffd54a', accentOn: ['dates'] })).toEqual(['lowContrast'])
  })
})
