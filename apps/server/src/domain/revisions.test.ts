import { createCv, getCv } from './cvs'
import { saveRevision } from './revisions'
import { applyDataChanges, getData } from './data'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }

function setup() {
  const db = createDatabase(':memory:')
  databases.push(db)
  db.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(camille.id, camille.email, null, 'unused', new Date().toISOString())
  const cv = createCv(db, camille)
  applyDataChanges(db, camille, {
    baseRevisionId: getData(db, camille).revision.id,
    author: 'agent',
    via: 'Codex',
    label: 'Import fictif',
    operations: [{ op: 'add_entry', entry: { id: 'e1', section: 'experience', fields: { title: 'Backend' }, facts: [
      { id: 'sure', type: 'skill', text: 'Python', sources: [{ type: 'chat', label: 'Entretien' }] },
      { id: 'doubt', type: 'skill', text: 'Kubernetes', sources: [{ type: 'github', label: 'norda-infra' }] }
    ] } }]
  })
  const save = (author: 'user' | 'agent', factIds: string[]) => {
    const { document, revision } = getCv(db, camille, cv.id)
    document.sections = [{ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Backend', factIds }] }]
    return saveRevision(db, camille, cv.id, { baseRevisionId: revision.id, document, author, via: 'Codex', label: 'Essai' })
  }
  return { db, cv, save }
}

describe('faits cités par une révision', () => {
  it('accepte un fait confirmé', () => {
    expect(setup().save('agent', ['sure']).revision.number).toBe(2)
  })

  it('refuse un fait à vérifier ou inconnu, sans rien écrire', () => {
    const { db, cv, save } = setup()
    expect(() => save('agent', ['sure', 'doubt'])).toThrow(expect.objectContaining({ reason: 'factsNotConfirmed', message: expect.stringContaining('doubt (à vérifier)') }))
    expect(() => save('agent', ['ghost'])).toThrow(expect.objectContaining({ message: expect.stringContaining('ghost (inconnu)') }))
    expect(getCv(db, camille, cv.id).revision.number).toBe(1)
  })

  it('ne bloque jamais le candidat dans son éditeur', () => {
    expect(setup().save('user', ['doubt']).revision.number).toBe(2)
  })
})
