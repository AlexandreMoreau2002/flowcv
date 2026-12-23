import { describe, expect, it } from 'vitest'
import { contactWarnings } from './review'
import { createBlankData } from '../data/schema'
import { createBlankDocument } from './document'

const infos = {
  ...createBlankData().infos,
  email: 'camille@exemple.fr',
  phone: '+33 6 12 34 56 78',
  links: [{ label: 'LinkedIn', url: 'https://www.linkedin.com/in/camille-demo/' }, { label: 'GitHub', url: 'https://github.com/camille-demo' }]
}

function cv(header: object, items: object[] = [], vis = true) {
  const blank = createBlankDocument()
  return { ...blank, header: { ...blank.header, ...header }, sections: [{ id: 'ref', title: 'Référence', col: 'side', vis, items }] }
}

const complete = {
  contacts: 'Lyon · camille@exemple.fr · 06 12 34 56 78',
  links: [{ url: 'linkedin.com/in/camille-demo' }, { label: 'GitHub', url: 'https://github.com/Camille-Demo' }]
}

describe('contactWarnings', () => {
  it('ne dit rien quand tout y est, même écrit autrement', () => {
    expect(contactWarnings(cv(complete, [{ h: 'Référence sur demande', d: '01.2023-02.2024' }]), infos)).toEqual([])
  })

  it('signale les coordonnées absentes et les liens en simple texte', () => {
    const warnings = contactWarnings(cv({ contacts: 'Lyon · github.com/camille-demo' }), infos)
    expect(warnings).toEqual([
      expect.stringContaining('l’e-mail'),
      expect.stringContaining('le téléphone'),
      expect.stringContaining('« LinkedIn » de la Data manque'),
      expect.stringContaining('« GitHub » est en simple texte')
    ])
  })

  it.each([
    [{ t: 'dominique@exemple.org' }],
    [{ b: ['Joignable au 06 98 76 54 32'] }],
    [{ t: '+33698765432' }],
    [{ t: '+32 470 12 34 56' }],
    [{ links: [{ label: 'Écrire', url: 'mailto:dominique@exemple.org' }] }]
  ])('signale les coordonnées d’un tiers sans les recopier : %j', (item) => {
    const warnings = contactWarnings(cv(complete, [item]), infos)
    expect(warnings).toEqual([expect.stringContaining('Référence, élément 1')])
    expect(warnings[0]).not.toMatch(/dominique|98/)
  })

  it('laisse passer ses propres coordonnées, les sections masquées et une Data vide', () => {
    expect(contactWarnings(cv(complete, [{ t: 'camille@exemple.fr, 0612345678' }]), infos)).toEqual([])
    expect(contactWarnings(cv(complete, [{ t: 'dominique@exemple.org' }], false), infos)).toEqual([])
    expect(contactWarnings(cv({}, [{ t: 'Plus de 300 tests, de 2023 à 2026' }]), createBlankData().infos)).toEqual([])
  })
})
