import { describe, expect, it } from 'vitest'
import { createBlankData, dataDocumentSchema, factStatus } from './schema'

describe('document Data', () => {
  it('crée une Data vide valide', () => {
    const blank = createBlankData()
    expect(dataDocumentSchema.parse(blank)).toEqual(blank)
    expect(blank.entries).toEqual([])
  })

  it('refuse un fait sans source', () => {
    const data = createBlankData()
    data.entries.push({ id: 'e1', section: 'experience', fields: {}, lastVerifiedAt: null, facts: [{ id: 'f1', type: 'achievement', text: 'Migration', status: 'confirmed', sources: [] }] })
    expect(dataDocumentSchema.safeParse(data).success).toBe(false)
  })

  it('calcule le statut depuis les sources', () => {
    const date = '2026-12-15T10:00:00.000Z'
    expect(factStatus([{ type: 'github', label: 'norda-infra', date }])).toBe('to_verify')
    expect(factStatus([{ type: 'research', label: 'Site', date }, { type: 'chat', label: 'Chat', date }])).toBe('confirmed')
    expect(factStatus([{ type: 'github', label: 'norda-infra', date }], 'confirmed')).toBe('confirmed')
  })
})
