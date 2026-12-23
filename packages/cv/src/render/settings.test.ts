import { shownDate } from './dates'
import { palette, contrast } from './colors'
import { describe, expect, it } from 'vitest'
import { contactKind, sectionKind } from './kinds'
import type { CvDocument } from '../schema/document'
import { sampleDocument } from '../template/models'
import { orderedSections, renderCvHtml, renderCvSheet, extractCvText, managesPages, usedFonts } from './index'

function sample(layout: Partial<CvDocument['layout']>, tweak: (section: CvDocument['sections'][number]) => object = () => ({})): CvDocument {
  const document = sampleDocument()
  return { ...document, layout: { ...document.layout, ...layout }, sections: document.sections.map((section) => ({ ...section, ...tweak(section) })) }
}

const words = (html: string) => html.replace(/<style>.*?<\/style>|<script>.*?<\/script>/gs, '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('dates', () => {
  it.each([
    ['Janv. 2024 à aujourd’hui', { dateFmt: 'numeric' as const, lang: 'fr' as const }, '01/2024'],
    ['Janv. 2024', { dateFmt: 'long' as const, lang: 'en' as const }, 'January 2024'],
    ['Janv. 2024', { dateFmt: 'year' as const, lang: 'fr' as const }, '2024']
  ])('affiche %s selon %o', (value, layout, expected) => {
    expect(shownDate(value, layout)).toContain(expected)
  })

  it('laisse intacte une date qu’elle ne comprend pas, ou sans réglage', () => {
    expect(shownDate('Été 2019', { dateFmt: 'numeric', lang: 'fr' })).toBe('Été 2019')
    expect(shownDate('Janv. 2024', {})).toBe('Janv. 2024')
  })
})

describe('nature des rubriques et des contacts', () => {
  it('reconnaît les titres français et anglais', () => {
    expect(sectionKind('Expériences professionnelles')).toBe(sectionKind('Experience'))
    expect(sectionKind('Langues')).toBe(sectionKind('Languages'))
    expect(sectionKind('Divers')).toBe('other')
  })

  it('reconnaît les contacts', () => {
    expect(['camille.demo@exemple.fr', '06 00 00 00 01', 'github.com/camille-demo', 'Grenoble'].map((contact) => contactKind(contact))).toEqual(['email', 'phone', 'github', 'place'])
  })
})

describe('ordre et colonnes', () => {
  it('met la colonne latérale gauche avant le contenu principal', () => {
    const document = sample({ cols: 2, headPos: 'left' }, ({ id }) => ({ col: id === 'langues' ? 'side' : 'main' }))
    expect(orderedSections(document)[0]?.id).toBe('langues')
    expect(renderCvSheet(document)).toContain('cv-as left')
  })

  it('alterne pleine largeur et deux colonnes en mode mixte', () => {
    const html = renderCvSheet(sample({ cols: 2, mix: true }, ({ id }) => ({ col: id === 'profil' ? 'full' : id === 'langues' ? 'side' : 'main' })))
    expect(html.match(/class="cv-b/g)).toHaveLength(2)
  })
})

describe('aucun affichage ne perd de texte', () => {
  const views = [
    { as: 'grid' }, { as: 'rows' }, { as: 'compact' }, { as: 'chips' }, { as: 'levels' }, { group: true }, { order: 'employer' }, { head: true }
  ] as const
  it.each(views)('%o', (view) => {
    const shown = words(renderCvHtml(sample({}, () => ({ view })), { fontCss: '' }))
    for (const text of ['Développeuse full-stack', 'Atelier Fictif', 'aujourd', 'Grenoble', 'Refonte d’un portail', 'Temps de chargement', 'TypeScript', 'React', 'Playwright', 'exemple.fr/sentiers', 'Escalade', 'Anglais']) expect(shown).toContain(text)
  })
})

describe('niveaux', () => {
  const levels = (level: 'text' | 'dots' | 'bars') => sample({}, ({ id }) => (id === 'langues' ? { view: { as: 'levels', level } } : {}))
  it('les montre en texte, points ou barres', () => {
    expect(renderCvSheet(levels('text'))).toContain('<span>4/5</span>')
    expect(renderCvSheet(levels('dots')).match(/<i class="on">/g)).toHaveLength(9)
    expect(renderCvSheet(levels('bars'))).toContain('width:80%')
  })

  it('n’en montre aucun quand la Data n’en donne pas', () => {
    const document = levels('dots')
    for (const section of document.sections) for (const item of section.items) delete item.lv
    expect(renderCvSheet(document)).not.toContain('cv-dots')
  })
})

describe('couleurs, photo, liens et pied de page', () => {
  it('garde un texte lisible sur un en-tête coloré, clair ou foncé', () => {
    for (const accent of ['#1F4E79', '#F2D544', '#FFFFFF', '#000000']) {
      const { header } = palette({ ...sampleDocument().layout, zone: 'header', accent })
      expect(contrast(header.ink, header.bg)).toBeGreaterThan(4.5)
    }
  })

  it('ne met la photo que si le réglage le demande', () => {
    expect(renderCvSheet(sample({ photo: true }), { photoUrl: '/photo' })).toContain('<img src="/photo" alt="">')
    expect(renderCvSheet(sample({ photo: false }), { photoUrl: '/photo' })).not.toContain('<img')
  })

  it('transforme l’email en lien seulement si son réglage le demande', () => {
    expect(renderCvSheet(sample({ contact: 'plain' }))).not.toContain('mailto:')
    expect(renderCvSheet(sample({ linkFor: { email: { blue: true } } }))).toContain('class="blue" href="mailto:camille.demo@exemple.fr"')
  })

  it('écrit le pied de page et le compte dans le texte du CV', () => {
    const document = sample({ footer: { page: true, email: true, text: 'Références sur demande' } })
    expect(managesPages(document)).toBe(true)
    expect(words(renderCvSheet(document))).toContain('camille.demo@exemple.fr Références sur demande 1 / 1')
    expect(extractCvText(document)).toContain('Références sur demande')
  })

  it('échappe le texte libre', () => {
    expect(renderCvSheet(sample({ footer: { text: '<script>alert(1)</script>' } }))).not.toContain('<script>')
  })

  it('n’appelle aucune adresse extérieure et ne cite que les polices choisies', () => {
    const document = sample({ zone: 'border', colorMode: 'image', font: 'Roboto', nameFont: 'Montserrat' })
    expect(usedFonts(document)).toEqual(['Roboto', 'Montserrat'])
    expect(renderCvHtml(document, { fontCss: '' })).not.toMatch(/url\((?!&quot;data:|%23m)/)
  })
})
