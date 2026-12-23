import { termMatcher } from './text'
import { scoreMatch } from './match'
import { describe, expect, it } from 'vitest'
import type { DataDocument } from '../data/schema'
import { requirementsSchema, type Requirement } from '../application/schema'

const fact = (id: string, text: string, status: 'confirmed' | 'to_verify' = 'confirmed') => ({ id, type: 'skill', text, status, sources: [] })

const data = {
  schemaVersion: 1,
  infos: { name: 'Camille Demo', title: '', email: '', phone: '', address: '', links: [] },
  entries: [{
    id: 'norda',
    section: 'experiences',
    fields: { title: 'API de facturation', org: 'Norda Énergie', description: 'Terraform' },
    lastVerifiedAt: null,
    facts: [fact('python', 'API en Python'), fact('ci', 'GitHub Actions'), fact('k8s', 'Kubernetes', 'to_verify')]
  }]
} as unknown as DataDocument

const need = (name: string, extra: Partial<Requirement> = {}): Requirement => ({ name, variants: [], importance: 'required', ...extra })

describe('termMatcher', () => {
  it.each([
    ['Java', 'JavaScript', false],
    ['C', 'C++ et C#', false],
    ['C++', 'Moteur en C++, Qt', true],
    ['.NET', 'Applications .NET', true],
    ['Node.js', 'API node.js', true],
    ['Énergie', 'secteur de l’energie', true],
    ['test unitaire', 'Tests unitaires', true],
    ['Go', 'go to market', false],
    ['Go', 'Services en Go', true],
    ['', 'tout', false]
  ])('%s dans « %s » : %s', (term, text, expected) => {
    expect(termMatcher(term)(text)).toBe(expected)
  })
})

describe('scoreMatch', () => {
  it('n’a pas de note sans exigence', () => {
    expect(scoreMatch([], 'Python', data)).toBeNull()
  })

  it('demande une exigence visible et prouvée, et distingue les raisons', () => {
    const result = scoreMatch([need('Python'), need('GitHub Actions'), need('Kubernetes'), need('Rust'), need('Terraform')], 'Python Rust', data)!
    expect(result.requirements.map(({ status, reason }) => [status, reason])).toEqual([
      ['covered', null],
      ['toAdd', 'missingFromCv'],
      ['unproven', 'toVerify'],
      ['unproven', 'visibleUnproven'],
      ['unproven', 'noFact']
    ])
    expect(result.score).toBe(20)
    expect(result.requirements[0]!.fact).toEqual({ id: 'python', text: 'API en Python', entry: 'API de facturation, Norda Énergie' })
    expect(result.requirements[1]!.gain).toBe(20)
  })

  it('pèse trois fois plus une exigence obligatoire', () => {
    expect(scoreMatch([need('Python'), need('Rust', { importance: 'preferred' })], 'Python', data)!.score).toBe(75)
  })

  it('trouve une exigence par une variante', () => {
    expect(scoreMatch([need('Intégration continue', { variants: ['GitHub Actions'] })], 'GitHub Actions', data)!.score).toBe(100)
  })

  it('ne prouve rien sans Data', () => {
    expect(scoreMatch([need('Python')], 'Python', null)!.score).toBe(0)
  })

  it('compte « 2 parmi 3 » comme deux exigences', () => {
    const group = { name: 'Compétences clés', min: 2 }
    const requirements = [need('Python', { group }), need('GitHub Actions', { group }), need('Rust', { group })]
    const partial = scoreMatch(requirements, 'Python', data)!
    expect(partial.score).toBe(50)
    expect(partial.requirements[2]).toMatchObject({ needed: true, gain: 50 })
    const full = scoreMatch(requirements, 'Python, GitHub Actions', data)!
    expect(full.score).toBe(100)
    expect(full.requirements[2]).toMatchObject({ status: 'unproven', needed: false, gain: 0 })
  })
})

describe('requirementsSchema', () => {
  const group = (min: number) => ({ name: 'Clés', min })

  it('garde les anciennes exigences telles quelles', () => {
    expect(requirementsSchema.parse([need('Python')])).toEqual([need('Python')])
  })

  it('accepte un groupe cohérent et refuse les autres', () => {
    expect(requirementsSchema.safeParse([need('A', { group: group(1) }), need('B', { group: group(1) })]).success).toBe(true)
    expect(requirementsSchema.safeParse([need('A', { group: group(1) }), need('B', { group: group(2) })]).success).toBe(false)
    expect(requirementsSchema.safeParse([need('A', { group: group(2) })]).success).toBe(false)
  })
})
