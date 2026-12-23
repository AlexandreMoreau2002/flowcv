import { describe, expect, it } from 'vitest'
import { parseApplicationDetails, requirementsSchema, researchSchema } from './schema'

const research = {
  summary: 'Fournisseur fictif d’électricité.',
  sources: [{ label: 'Site de Norda Énergie', url: 'https://norda.exemple.fr' }],
  reviews: { count: 23, since: '2024' },
  alerts: [{ title: 'Turnover élevé', mentions: 7, sources: ['Avis en ligne'] }],
  questions: ['Combien de personnes ont quitté l’équipe cette année ?']
}

describe('exigences', () => {
  it('nettoie les textes et complète les variantes', () => {
    expect(requirementsSchema.parse([{ name: ' Python ', importance: 'required' }])).toEqual([{ name: 'Python', variants: [], importance: 'required' }])
  })

  it('refuse un nom vide et une importance inconnue', () => {
    expect(requirementsSchema.safeParse([{ name: ' ', importance: 'required' }]).success).toBe(false)
    expect(requirementsSchema.safeParse([{ name: 'Python', importance: 'vital' }]).success).toBe(false)
  })
})

describe('recherche sur l’entreprise', () => {
  it('accepte une recherche complète, ou sans aucun avis', () => {
    expect(researchSchema.safeParse(research).success).toBe(true)
    expect(researchSchema.safeParse({ ...research, reviews: null, alerts: [] }).success).toBe(true)
  })

  it('refuse un avis isolé', () => {
    expect(researchSchema.safeParse({ ...research, alerts: [{ title: 'Ambiance', mentions: 1, sources: ['Avis'] }] }).success).toBe(false)
  })

  it('refuse des critiques sans avis comptés, ou plus nombreuses que les avis', () => {
    expect(researchSchema.safeParse({ ...research, reviews: null }).success).toBe(false)
    expect(researchSchema.safeParse({ ...research, reviews: { count: 3 } }).success).toBe(false)
  })

  it('refuse un lien qui n’est pas http', () => {
    expect(researchSchema.safeParse({ ...research, sources: [{ label: 'x', url: 'javascript:alert(1)' }] }).success).toBe(false)
  })
})

describe('parseApplicationDetails', () => {
  it('rend des détails vides pour une offre ancienne', () => {
    expect(parseApplicationDetails(null)).toEqual({ requirements: [], requirementsBy: null, research: null })
  })

  it('relit ce qui a été enregistré', () => {
    const stored = { requirements: [], requirementsBy: 'Codex', research: { ...research, by: 'Codex', date: '2026-12-23T10:00:00.000Z' } }
    expect(parseApplicationDetails(JSON.stringify(stored))).toEqual(stored)
  })
})
