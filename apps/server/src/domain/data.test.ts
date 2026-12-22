import { DomainError } from './errors'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'
import { applyDataChanges, getData, getDataRevision, listDataHistory, restoreData } from './data'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const insert = database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
  for (const user of [camille, louis]) insert.run(user.id, user.email, null, 'unused', new Date().toISOString())
  return database
}

const addEntry = { op: 'add_entry', entry: { section: 'experience', fields: { title: 'Dev', org: 'Norda Énergie' } } } as const

describe('domaine Data', () => {
  it('crée la révision 1 vide à la première lecture', () => {
    const db = setup()
    const data = getData(db, camille)
    expect(data.revision.number).toBe(1)
    expect(data.document.entries).toEqual([])
    expect(getData(db, camille).revision.id).toBe(data.revision.id)
  })

  it('applique un lot en une révision et refuse une base périmée', () => {
    const db = setup()
    const base = getData(db, camille).revision.id
    const saved = applyDataChanges(db, camille, { baseRevisionId: base, operations: [addEntry], author: 'agent', via: 'Claude Code', label: 'Import du CV' })
    expect(saved.data.revision.number).toBe(2)
    expect(saved.created.entries).toHaveLength(1)
    expect(() => applyDataChanges(db, camille, { baseRevisionId: base, operations: [addEntry], author: 'user', via: 'Éditeur web', label: 'x' }))
      .toThrow(expect.objectContaining({ code: 'CONFLICT', reason: 'staleData' }))
  })

  it("repasse à vérifier un fait confirmé réécrit par l'agent, pas par le candidat", () => {
    for (const [author, status] of [['agent', 'to_verify'], ['user', 'confirmed']] as const) {
      const db = setup()
      const saved = applyDataChanges(db, camille, {
        baseRevisionId: getData(db, camille).revision.id, author, via: 'Test', label: 'Réécriture', operations: [
          { op: 'add_entry', entry: { id: 'e1', section: 'skill', fields: {}, facts: [{ id: 'f1', type: 'skill', text: 'Python', sources: [{ type: 'cv', label: 'CV' }] }] } },
          { op: 'update_fact', entryId: 'e1', factId: 'f1', patch: { text: 'Python et Django' } }
        ]
      })
      expect(saved.data.document.entries[0]!.facts[0]!.status).toBe(status)
    }
  })

  it("rejoue une clé d'idempotence sans nouvelle révision", () => {
    const db = setup()
    const base = getData(db, camille).revision.id
    const input = { baseRevisionId: base, operations: [addEntry], author: 'agent' as const, via: 'Codex', label: 'Import', idempotencyKey: 'k1' }
    const first = applyDataChanges(db, camille, input)
    const again = applyDataChanges(db, camille, input)
    expect(again.replayed).toBe(true)
    expect(again.data.revision.id).toBe(first.data.revision.id)
  })

  it("traduit l'échec d'une opération en erreur de validation avec son index", () => {
    const db = setup()
    const base = getData(db, camille).revision.id
    try {
      applyDataChanges(db, camille, { baseRevisionId: base, operations: [{ op: 'remove_entry', entryId: 'absent' }], author: 'user', via: 'Éditeur web', label: 'x' })
      throw new Error('aurait dû échouer')
    } catch (error) {
      expect(error).toBeInstanceOf(DomainError)
      expect(error).toMatchObject({ code: 'VALIDATION', reason: 'dataEntryNotFound', details: { operationIndex: 0 } })
    }
    expect(getData(db, camille).revision.number).toBe(1)
  })

  it('restaure une révision en créant une nouvelle révision', () => {
    const db = setup()
    const first = getData(db, camille).revision
    const second = applyDataChanges(db, camille, { baseRevisionId: first.id, operations: [addEntry], author: 'user', via: 'Éditeur web', label: 'Ajout' })
    const restored = restoreData(db, camille, first.id, { baseRevisionId: second.data.revision.id })
    expect(restored.revision.number).toBe(3)
    expect(restored.document.entries).toEqual([])
    expect(listDataHistory(db, camille).map((revision) => [revision.number, revision.restoredFromNumber, revision.current])).toEqual([[3, 1, true], [2, null, false], [1, null, false]])
    expect(getDataRevision(db, camille, second.data.revision.id).document.entries).toHaveLength(1)
  })

  it('isole la Data de chaque compte', () => {
    const db = setup()
    const camilleRevision = getData(db, camille).revision.id
    expect(() => getDataRevision(db, louis, camilleRevision)).toThrow(expect.objectContaining({ code: 'NOT_FOUND', reason: 'dataRevisionNotFound' }))
    expect(getData(db, louis).revision.id).not.toBe(camilleRevision)
  })

  it('refuse une restauration sur une base périmée', () => {
    const db = setup()
    const first = getData(db, camille).revision
    applyDataChanges(db, camille, { baseRevisionId: first.id, operations: [addEntry], author: 'user', via: 'Éditeur web', label: 'Ajout' })
    expect(() => restoreData(db, camille, first.id, { baseRevisionId: first.id }))
      .toThrow(expect.objectContaining({ code: 'CONFLICT', reason: 'staleData' }))
    expect(getData(db, camille).revision.number).toBe(2)
  })

  it("refuse de restaurer la révision d'un autre compte", () => {
    const db = setup()
    const other = getData(db, camille).revision.id
    const mine = getData(db, louis).revision.id
    expect(() => restoreData(db, louis, other, { baseRevisionId: mine }))
      .toThrow(expect.objectContaining({ code: 'NOT_FOUND', reason: 'dataRevisionNotFound' }))
  })

  it("n'applique pas la clé d'idempotence d'un autre compte", () => {
    const db = setup()
    const key = 'meme-cle'
    const base = getData(db, camille).revision.id
    applyDataChanges(db, camille, { baseRevisionId: base, operations: [addEntry], author: 'agent', via: 'Codex', label: 'Import', idempotencyKey: key })
    const louisBase = getData(db, louis).revision.id
    const saved = applyDataChanges(db, louis, { baseRevisionId: louisBase, operations: [addEntry], author: 'agent', via: 'Codex', label: 'Import', idempotencyKey: key })
    expect(saved.replayed).toBe(false)
    expect(saved.data.revision.number).toBe(2)
  })

  it("utilise l'éditeur web comme auteur par défaut d'une restauration", () => {
    const db = setup()
    const first = getData(db, camille).revision
    const restored = restoreData(db, camille, first.id, { baseRevisionId: first.id })
    expect(restored.revision).toMatchObject({ author: 'user', via: 'Éditeur web', label: 'Retour à la révision 1' })
  })
})
