import { describe, expect, it } from 'vitest'
import { createBlankDocument } from '../index'
import { parseCvDocument } from './document'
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
    if (result.ok) expect(result.data.schemaVersion).toBe(1)
  })

  it('reports a missing sections path', () => {
    const input = { ...fixtureCvDocument, sections: undefined }
    const result = parseCvDocument(input)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.issues.some((issue) => issue.path.includes('sections'))).toBe(true)
  })
})
