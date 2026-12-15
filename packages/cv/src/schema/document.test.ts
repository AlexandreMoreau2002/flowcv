import { describe, expect, it } from 'vitest'
import { createBlankDocument } from '../index'
import { parseCvDocument, upgradeCvDocument } from './document'
import { fixtureCvDocument } from './fixture'

describe('cv document schema', () => {
  it('creates a blank document with the fixture layout and empty content', () => {
    const document = createBlankDocument()

    expect(document.layout).toEqual(fixtureCvDocument.layout)
    expect(document.header).toEqual({ name: '', role: '', contacts: '' })
    expect(document.sections).toEqual([])
  })

  it('accepts the maquette-shaped fixture and infers schemaVersion', () => {
    const input = { ...fixtureCvDocument }
    delete (input as Partial<typeof input>).schemaVersion
    const result = parseCvDocument(input)
    expect(result.ok).toBe(true)
    if (result.ok) expect(result.data.schemaVersion).toBe(2)
  })

  it('reports a missing sections path', () => {
    const input = { ...fixtureCvDocument, sections: undefined }
    const result = parseCvDocument(input)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.some((issue) => issue.path.includes('sections'))).toBe(true)
  })
})

describe('document v2', () => {
  it('met à niveau un document v1 explicite ou sans version', () => {
    const v1 = { ...fixtureCvDocument, schemaVersion: 1 }
    const { schemaVersion: _ignored, ...unversioned } = v1

    for (const input of [v1, unversioned]) {
      const parsed = parseCvDocument(input)
      expect(parsed.ok).toBe(true)
      if (parsed.ok) {
        expect(parsed.data.schemaVersion).toBe(2)
        expect(parsed.data.sections).toEqual(fixtureCvDocument.sections)
      }
    }
  })

  it('accepte les factIds sur un élément v2', () => {
    const document = createBlankDocument()
    document.sections.push({ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Dev', factIds: ['f1', 'f2'] }] })
    const parsed = parseCvDocument(document)
    expect(parsed.ok && parsed.data.sections[0]?.items[0]?.factIds).toEqual(['f1', 'f2'])
  })

  it('refuse une version inconnue', () => {
    expect(parseCvDocument({ ...fixtureCvDocument, schemaVersion: 3 }).ok).toBe(false)
  })

  it("upgradeCvDocument ne modifie pas son entrée", () => {
    const v1 = structuredClone({ ...fixtureCvDocument, schemaVersion: 1 })
    const upgraded = upgradeCvDocument(v1)
    expect(v1.schemaVersion).toBe(1)
    expect(upgraded.schemaVersion).toBe(2)
  })

  it('crée les documents vierges en v2', () => {
    expect(createBlankDocument().schemaVersion).toBe(2)
  })
})
