import { describe, expect, it } from 'vitest'
import { parseCvDocument } from './document'
import { fixtureCvDocument } from './fixture'

describe('cv document schema', () => {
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
