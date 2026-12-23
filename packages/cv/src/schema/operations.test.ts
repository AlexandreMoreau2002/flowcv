import { describe, expect, it } from 'vitest'
import { createBlankDocument, type CvDocument } from './document'
import { applyCvOperations, cvOperationsSchema, type CvOperation } from './operations'

function document(): CvDocument {
  return {
    ...createBlankDocument(),
    header: { name: 'Camille Demo', role: 'Développeuse', contacts: 'Grenoble' },
    sections: [
      { id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'A', t: 'texte', factIds: ['f1'] }, { h: 'B' }, { h: 'C' }] },
      { id: 'comp', title: 'Compétences', col: 'side', vis: true, items: [] }
    ]
  }
}

const run = (operations: CvOperation[], input = document()) => applyCvOperations(input, operations, () => 'nouvel-id')

describe('opérations ciblées sur un CV', () => {
  it('change une seule ligne et laisse le reste intact', () => {
    const input = document()
    const result = run([{ op: 'update_item', sectionId: 'exp', itemIndex: 0, patch: { h: 'A2', t: null } }], input)
    const expected = document()
    expected.sections[0]!.items[0] = { h: 'A2', factIds: ['f1'] }
    expect(result).toEqual({ ok: true, document: expected })
    expect(input).toEqual(document())
  })

  it('garde les index du document lu pendant tout le lot', () => {
    const result = run([
      { op: 'remove_item', sectionId: 'exp', itemIndex: 0 },
      { op: 'add_item', sectionId: 'exp', item: { h: 'Nouveau' }, position: 0 },
      { op: 'update_item', sectionId: 'exp', itemIndex: 1, patch: { h: 'B2' } },
      { op: 'move_item', sectionId: 'exp', itemIndex: 2, position: 0 }
    ])
    expect(result.ok && result.document.sections[0]!.items.map((item) => item.h)).toEqual(['C', 'Nouveau', 'B2'])
  })

  it('modifie l’en-tête et les sections', () => {
    const result = run([
      { op: 'set_header', patch: { role: 'Backend', links: [{ url: 'https://exemple.fr' }] } },
      { op: 'add_section', section: { title: 'Projets', col: 'main', vis: true, items: [] }, position: 1 },
      { op: 'update_section', sectionId: 'comp', patch: { vis: false } },
      { op: 'move_section', sectionId: 'comp', position: 0 },
      { op: 'remove_section', sectionId: 'exp' }
    ])
    expect(result.ok && result.document.header).toEqual({ name: 'Camille Demo', role: 'Backend', contacts: 'Grenoble', links: [{ url: 'https://exemple.fr' }] })
    expect(result.ok && result.document.sections.map(({ id, vis }) => [id, vis])).toEqual([['comp', false], ['nouvel-id', true]])
  })

  it('refuse tout le lot et dit quelle opération échoue', () => {
    const remove: CvOperation = { op: 'remove_item', sectionId: 'exp', itemIndex: 0 }
    expect(run([remove, remove])).toMatchObject({ ok: false, index: 1, message: expect.stringContaining('déjà retiré') })
    expect(run([{ op: 'remove_section', sectionId: 'absente' }])).toMatchObject({ ok: false, index: 0 })
    expect(run([{ op: 'update_item', sectionId: 'exp', itemIndex: 9, patch: { h: 'x' } }])).toMatchObject({ ok: false })
    expect(run([{ op: 'move_item', sectionId: 'exp', itemIndex: 0, position: 3 }])).toMatchObject({ ok: false })
    expect(run([{ op: 'add_section', section: { id: 'exp', title: '', col: 'main', vis: true, items: [] } }])).toMatchObject({ ok: false })
    expect(run([{ op: 'set_header', patch: {} }])).toMatchObject({ ok: false })
  })

  it('refuse un champ inconnu au lieu de l’ignorer', () => {
    expect(cvOperationsSchema.safeParse([{ op: 'update_item', sectionId: 'exp', itemIndex: 0, patch: { titre: 'x' } }]).success).toBe(false)
  })
})
