import { createBlankData } from './schema'
import { describe, expect, it } from 'vitest'
import { applyDataOperations, type DataOperation } from './operations'

const now = '2026-12-15T10:00:00.000Z'
function context(author: 'user' | 'agent' = 'user') {
  let next = 0
  return { now, author, newId: () => `id${++next}` }
}

function apply(operations: DataOperation[], data = createBlankData(), author: 'user' | 'agent' = 'user') {
  return applyDataOperations(data, operations, context(author))
}

describe('applyDataOperations', () => {
  it('ajoute une entrée avec ses faits et renvoie les ids créés', () => {
    const result = apply([{ op: 'add_entry', entry: { section: 'experience', fields: { title: 'Dev backend', org: 'Norda Énergie', start: '2023' }, facts: [
      { type: 'achievement', text: 'Migration vers PostgreSQL', sources: [{ type: 'cv', label: 'CV 2025' }] },
      { type: 'skill', text: 'Kubernetes', sources: [{ type: 'github', label: 'norda-infra', ref: 'https://github.com/exemple/norda-infra' }] }
    ] } }])
    expect(result.ok).toBe(true)
    if (!result.ok) return
    const entry = result.data.entries[0]!
    expect(entry.id).toBe('id1')
    expect(entry.facts.map((fact) => [fact.id, fact.status])).toEqual([['id2', 'confirmed'], ['id3', 'to_verify']])
    expect(entry.facts[0]!.sources[0]!.date).toBe(now)
    expect(result.created).toEqual({ entries: ['id1'], facts: ['id2', 'id3'] })
  })

  it('confirme un fait à vérifier et un ajout de source confirmante le confirme aussi', () => {
    const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [
      { id: 'f1', type: 'skill', text: 'Kubernetes', sources: [{ type: 'github', label: 'repo' }] },
      { id: 'f2', type: 'skill', text: 'Terraform', sources: [{ type: 'research', label: 'site' }] }
    ] } }])
    if (!first.ok) throw new Error('setup')
    const result = apply([
      { op: 'confirm_fact', entryId: 'e1', factId: 'f1' },
      { op: 'add_source', entryId: 'e1', factId: 'f2', source: { type: 'chat', label: 'Réponse du 15/12' } }
    ], first.data)
    expect(result.ok && result.data.entries[0]!.facts.map((fact) => fact.status)).toEqual(['confirmed', 'confirmed'])
  })

  it('fusionne deux entrées sans dupliquer les faits identiques', () => {
    const first = apply([
      { op: 'add_entry', entry: { id: 'a', section: 'experience', fields: { title: 'Dev', org: 'Norda' }, facts: [{ id: 'fa', type: 'skill', text: 'Docker', sources: [{ type: 'cv', label: 'CV' }] }] } },
      { op: 'add_entry', entry: { id: 'b', section: 'experience', fields: { title: 'Dev', org: 'Norda', location: 'Lyon' }, facts: [
        { id: 'fb', type: 'skill', text: ' docker ', sources: [{ type: 'linkedin', label: 'Export' }] },
        { id: 'fc', type: 'achievement', text: 'Astreintes', sources: [{ type: 'linkedin', label: 'Export' }] }
      ] } }
    ])
    if (!first.ok) throw new Error('setup')
    const result = apply([{ op: 'merge_entries', targetId: 'a', sourceId: 'b' }], first.data)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.data.entries).toHaveLength(1)
    const merged = result.data.entries[0]!
    expect(merged.fields.location).toBe('Lyon')
    expect(merged.facts.map((fact) => fact.id)).toEqual(['fa', 'fc'])
    expect(merged.facts[0]!.sources.map((source) => source.type)).toEqual(['cv', 'linkedin'])
  })

  it("échoue sans rien changer quand une opération vise une entrée absente", () => {
    const data = createBlankData()
    const result = applyDataOperations(data, [
      { op: 'set_infos', infos: { name: 'Camille Demo' } },
      { op: 'remove_entry', entryId: 'absent' }
    ], context())
    expect(result).toEqual({ ok: false, index: 1, reason: 'dataEntryNotFound', message: "L'entrée absent est introuvable" })
    expect(data.infos.name).toBe('')
  })

  it('refuse un identifiant déjà pris et la fusion d’une entrée avec elle-même', () => {
    const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'project', fields: {} } }])
    if (!first.ok) throw new Error('setup')
    expect(apply([{ op: 'add_entry', entry: { id: 'e1', section: 'project', fields: {} } }], first.data)).toMatchObject({ ok: false, reason: 'dataDuplicateId' })
    expect(apply([{ op: 'merge_entries', targetId: 'e1', sourceId: 'e1' }], first.data)).toMatchObject({ ok: false, reason: 'dataMergeSameEntry' })
  })

  it('met à jour champs, fait, niveau et date de vérification', () => {
    const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: { title: 'Back' }, facts: [{ id: 'f1', type: 'skill', text: 'Python', sources: [{ type: 'manual', label: 'Saisie' }] }] } }])
    if (!first.ok) throw new Error('setup')
    const result = apply([
      { op: 'update_entry', entryId: 'e1', fields: { title: 'Backend', location: '' } },
      { op: 'update_fact', entryId: 'e1', factId: 'f1', patch: { text: 'Python 3', level: 4 } },
      { op: 'mark_verified', entryId: 'e1' }
    ], first.data)
    if (!result.ok) throw new Error(result.message)
    const entry = result.data.entries[0]!
    expect(entry.fields).toEqual({ title: 'Backend' })
    expect(entry.facts[0]).toMatchObject({ text: 'Python 3', level: 4 })
    expect(entry.lastVerifiedAt).toBe(now)
  })

  it("fait échouer tout le lot quand un fait est absent", () => {
    const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {} } }])
    if (!first.ok) throw new Error('setup')
    const result = apply([
      { op: 'set_infos', infos: { name: 'Camille Demo' } },
      { op: 'update_fact', entryId: 'e1', factId: 'absent', patch: { text: 'X' } }
    ], first.data)
    expect(result).toMatchObject({ ok: false, index: 1, reason: 'dataFactNotFound' })
    expect(first.data.infos.name).toBe('')
  })

  describe('unicité des ids', () => {
    const base = () => {
      const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [{ id: 'f1', type: 'skill', text: 'Python', sources: [{ type: 'manual', label: 'Saisie' }] }] } }])
      if (!first.ok) throw new Error('setup')
      return first.data
    }
    const fact = (id: string) => ({ id, type: 'skill' as const, text: `Fait ${id}`, sources: [{ type: 'manual' as const, label: 'Saisie' }] })

    it('refuse add_fact avec un id de fait déjà pris', () => {
      expect(apply([{ op: 'add_fact', entryId: 'e1', fact: fact('f1') }], base())).toMatchObject({ ok: false, reason: 'dataDuplicateId' })
    })

    it('refuse un id de fait égal à un id d’entrée', () => {
      expect(apply([{ op: 'add_fact', entryId: 'e1', fact: fact('e1') }], base())).toMatchObject({ ok: false, reason: 'dataDuplicateId' })
    })

    it('refuse un doublon dans le même lot', () => {
      const result = apply([
        { op: 'add_fact', entryId: 'e1', fact: fact('f2') },
        { op: 'add_fact', entryId: 'e1', fact: fact('f2') }
      ], base())
      expect(result).toMatchObject({ ok: false, index: 1, reason: 'dataDuplicateId' })
    })

    it('saute les ids générés déjà pris', () => {
      const result = applyDataOperations(base(), [{ op: 'add_entry', entry: { section: 'skill', fields: {} } }], { now, author: 'user', newId: ((ids) => () => ids.shift()!)(['f1', 'e1', 'libre']) })
      expect(result.ok && result.created.entries).toEqual(['libre'])
    })
  })

  it('applique set_infos, remove_fact et remove_entry', () => {
    const first = apply([
      { op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [
        { id: 'f1', type: 'skill', text: 'Python', sources: [{ type: 'manual', label: 'Saisie' }] },
        { id: 'f2', type: 'skill', text: 'Go', sources: [{ type: 'manual', label: 'Saisie' }] }
      ] } },
      { op: 'add_entry', entry: { id: 'e2', section: 'project', fields: {} } }
    ])
    if (!first.ok) throw new Error('setup')
    const result = apply([
      { op: 'set_infos', infos: { name: 'Camille Demo', email: 'camille@exemple.test' } },
      { op: 'remove_fact', entryId: 'e1', factId: 'f1' },
      { op: 'remove_entry', entryId: 'e2' }
    ], first.data)
    if (!result.ok) throw new Error(result.message)
    expect(result.data.infos).toMatchObject({ name: 'Camille Demo', email: 'camille@exemple.test', phone: '' })
    expect(result.data.entries.map((entry) => entry.id)).toEqual(['e1'])
    expect(result.data.entries[0]!.facts.map((fact) => fact.id)).toEqual(['f2'])
  })

  it('efface le niveau avec level: null', () => {
    const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [{ id: 'f1', type: 'skill', text: 'Python', level: 3, sources: [{ type: 'manual', label: 'Saisie' }] }] } }])
    if (!first.ok) throw new Error('setup')
    const result = apply([{ op: 'update_fact', entryId: 'e1', factId: 'f1', patch: { level: null } }], first.data)
    expect(result.ok && 'level' in result.data.entries[0]!.facts[0]!).toBe(false)
  })

  it('ne duplique pas une source identique avec add_source', () => {
    const first = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [{ id: 'f1', type: 'skill', text: 'Python', sources: [{ type: 'github', label: 'repo', ref: 'r' }] }] } }])
    if (!first.ok) throw new Error('setup')
    const result = apply([{ op: 'add_source', entryId: 'e1', factId: 'f1', source: { type: 'github', label: 'repo', ref: 'r' } }], first.data)
    expect(result.ok && result.data.entries[0]!.facts[0]!.sources).toHaveLength(1)
  })

  describe('fusion et statut', () => {
    const merge = (targetFact: { status: 'confirmed' | 'to_verify'; type: 'cv' | 'github' }, sourceFact: { type: 'cv' | 'github' | 'chat' }) => {
      const first = apply([
        { op: 'add_entry', entry: { id: 'a', section: 'skill', fields: {}, facts: [{ id: 'fa', type: 'skill', text: 'Docker', sources: [{ type: targetFact.type, label: 'A' }] }] } },
        { op: 'add_entry', entry: { id: 'b', section: 'skill', fields: {}, facts: [{ id: 'fb', type: 'skill', text: 'docker', sources: [{ type: sourceFact.type, label: 'B' }] }] } }
      ])
      if (!first.ok) throw new Error('setup')
      const result = apply([
        ...(targetFact.status === 'confirmed' && targetFact.type === 'github' ? [{ op: 'confirm_fact' as const, entryId: 'a', factId: 'fa' }] : []),
        { op: 'merge_entries', targetId: 'a', sourceId: 'b' }
      ], first.data)
      if (!result.ok) throw new Error(result.message)
      return result.data.entries[0]!.facts[0]!.status
    }

    it('confirme un jumeau à vérifier quand la source fusionnée est confirmante', () => {
      expect(merge({ status: 'to_verify', type: 'github' }, { type: 'chat' })).toBe('confirmed')
    })

    it('garde confirmé un fait confirmé fusionné avec un jumeau à vérifier', () => {
      expect(merge({ status: 'confirmed', type: 'github' }, { type: 'github' })).toBe('confirmed')
    })
  })

  it('refuse de fusionner deux entrées de rubriques différentes', () => {
    const first = apply([
      { op: 'add_entry', entry: { id: 'a', section: 'skill', fields: {} } },
      { op: 'add_entry', entry: { id: 'b', section: 'project', fields: {} } }
    ])
    if (!first.ok) throw new Error('setup')
    expect(apply([{ op: 'merge_entries', targetId: 'a', sourceId: 'b' }], first.data)).toMatchObject({ ok: false, reason: 'dataMergeSectionMismatch' })
  })

  describe("texte réécrit par l'agent", () => {
    const rewrite = { op: 'update_fact', entryId: 'e1', factId: 'f1', patch: { text: 'Python et Django' } } as const
    const base = () => {
      const result = apply([{ op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [{ id: 'f1', type: 'skill', text: 'Python', sources: [{ type: 'cv', label: 'CV' }] }] } }])
      if (!result.ok) throw new Error('setup')
      return result.data
    }
    const statusAfter = (operations: DataOperation[], author: 'user' | 'agent') => {
      const result = apply(operations, base(), author)
      if (!result.ok) throw new Error(result.message)
      return result.data.entries[0]!.facts[0]!.status
    }

    it('repasse à vérifier, mais reste confirmé si le candidat le réécrit', () => {
      expect(statusAfter([rewrite], 'agent')).toBe('to_verify')
      expect(statusAfter([rewrite], 'user')).toBe('confirmed')
    })

    it('reste confirmé si le texte ne change pas', () => {
      expect(statusAfter([{ op: 'update_fact', entryId: 'e1', factId: 'f1', patch: { text: ' Python ', type: 'context' } }], 'agent')).toBe('confirmed')
    })

    it('se reconfirme par une réponse du candidat, pas par une source déduite', () => {
      expect(statusAfter([rewrite, { op: 'add_source', entryId: 'e1', factId: 'f1', source: { type: 'github', label: 'repo' } }], 'agent')).toBe('to_verify')
      expect(statusAfter([rewrite, { op: 'add_source', entryId: 'e1', factId: 'f1', source: { type: 'chat', label: 'Réponse' } }], 'agent')).toBe('confirmed')
      expect(statusAfter([rewrite, { op: 'confirm_fact', entryId: 'e1', factId: 'f1' }], 'agent')).toBe('confirmed')
    })

    it("n'est pas reconfirmé par la fusion avec un fait à vérifier", () => {
      expect(statusAfter([
        rewrite,
        { op: 'add_entry', entry: { id: 'e2', section: 'skill', fields: {}, facts: [{ type: 'skill', text: 'Python et Django', sources: [{ type: 'github', label: 'repo' }] }] } },
        { op: 'merge_entries', targetId: 'e1', sourceId: 'e2' }
      ], 'agent')).toBe('to_verify')
    })
  })
})
