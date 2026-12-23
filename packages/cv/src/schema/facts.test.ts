import { createBlankDocument } from './document'
import { describe, expect, it } from 'vitest'
import { citedFactIds, itemsWithoutFacts } from './facts'

function sample() {
  const document = createBlankDocument()
  document.sections = [
    { id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Backend', factIds: ['f1', 'f2'] }, { h: 'Support' }, { t: 'Texte libre', factIds: [] }] },
    { id: 'old', title: 'Masquée', col: 'main', vis: false, items: [{ h: 'Ancien', factIds: ['f2', 'f3'] }] }
  ]
  return document
}

describe('faits cités par un CV', () => {
  it('liste chaque fait une fois, sections masquées comprises', () => {
    expect(citedFactIds(sample())).toEqual(['f1', 'f2', 'f3'])
  })

  it('nomme les éléments visibles sans fait', () => {
    expect(itemsWithoutFacts(sample())).toEqual(['Expériences : Support', 'Expériences : élément 3'])
  })
})
