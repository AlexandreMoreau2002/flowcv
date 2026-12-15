import { dataToText } from './text'
import { createBlankData } from './schema'
import { describe, expect, it } from 'vitest'

describe('dataToText', () => {
  it('écrit une ligne par fait avec son statut et ses sources', () => {
    const data = createBlankData()
    data.infos.name = 'Camille Demo'
    data.entries.push({ id: 'e1', section: 'experience', fields: { title: 'Dev backend', org: 'Norda Énergie', start: '2023', end: '2025' }, lastVerifiedAt: null, facts: [
      { id: 'f1', type: 'achievement', text: 'Migration vers PostgreSQL', status: 'confirmed', sources: [{ type: 'cv', label: 'CV 2025', date: '2026-12-15' }] },
      { id: 'f2', type: 'skill', text: 'Kubernetes', status: 'to_verify', sources: [{ type: 'github', label: 'norda-infra', date: '2026-12-15' }] }
    ] })
    expect(dataToText(data)).toBe([
      'Informations',
      '  Nom : Camille Demo',
      '',
      'experience · Dev backend · Norda Énergie · 2023 à 2025',
      '  [confirmé] achievement : Migration vers PostgreSQL (cv : CV 2025)',
      '  [à vérifier] skill : Kubernetes (github : norda-infra)'
    ].join('\n'))
  })

  it('rend une Data vide', () => {
    expect(dataToText(createBlankData())).toBe('Informations')
  })

  it("inclut l'adresse web de l'entrée et la référence des sources", () => {
    const data = createBlankData()
    data.entries.push({ id: 'e1', section: 'project', fields: { title: 'Linea', url: 'https://exemple.test/linea' }, lastVerifiedAt: null, facts: [
      { id: 'f1', type: 'context', text: 'Outil interne', status: 'to_verify', sources: [{ type: 'github', label: 'linea', ref: 'https://github.com/exemple/linea', date: '2026-12-15' }] }
    ] })
    expect(dataToText(data)).toBe([
      'Informations',
      '',
      'project · Linea · https://exemple.test/linea',
      '  [à vérifier] context : Outil interne (github : linea https://github.com/exemple/linea)'
    ].join('\n'))
  })
})
