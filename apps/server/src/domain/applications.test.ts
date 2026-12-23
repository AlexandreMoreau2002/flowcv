import { createDatabase } from '../db/database'
import { setApplicationDetails } from './applications'
import { afterEach, describe, expect, it } from 'vitest'
import { createCv, duplicateCv, getCv, setApplication } from './cvs'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }

const requirements = [{ name: 'Python', variants: ['FastAPI'], importance: 'required' as const }]
const research = { summary: 'Fournisseur fictif.', sources: [{ label: 'Site' }], reviews: null, alerts: [], questions: [] }

function setup() {
  const db = createDatabase(':memory:')
  databases.push(db)
  const insert = db.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
  for (const user of [camille, louis]) insert.run(user.id, user.email, null, 'unused', new Date().toISOString())
  const base = createCv(db, camille)
  const variant = duplicateCv(db, camille, base.id, { title: 'Backend · Norda Énergie', application: { company: 'Norda Énergie', text: 'Offre fictive' } })
  return { db, base, variant }
}

describe('détails de candidature', () => {
  it('part vide, puis garde la partie qui n’est pas envoyée', () => {
    const { db, variant } = setup()
    expect(variant.application).toMatchObject({ requirements: [], requirementsBy: null, research: null })
    setApplicationDetails(db, camille, variant.id, { requirements, author: 'agent', via: 'Claude Code' })
    const saved = setApplicationDetails(db, camille, variant.id, { research, author: 'agent', via: 'Codex' })
    expect(saved.application).toMatchObject({ requirements, requirementsBy: 'Claude Code', research: { ...research, by: 'Codex', date: expect.any(String) } })
  })

  it('note que la liste vient de l’app après une correction du candidat', () => {
    const { db, variant } = setup()
    setApplicationDetails(db, camille, variant.id, { requirements, author: 'agent', via: 'Codex' })
    expect(setApplicationDetails(db, camille, variant.id, { requirements: [], author: 'user', via: 'Éditeur web' }).application?.requirementsBy).toBeNull()
  })

  it('survit à une correction du texte de l’offre, sans passer à une autre variante', () => {
    const { db, variant } = setup()
    setApplicationDetails(db, camille, variant.id, { requirements, author: 'agent', via: 'Codex' })
    setApplication(db, camille, variant.id, { text: 'Offre corrigée' })
    expect(getCv(db, camille, variant.id).application).toMatchObject({ text: 'Offre corrigée', requirements })
    const other = duplicateCv(db, camille, variant.id, { title: 'Autre', application: { text: 'Autre offre' } })
    expect(other.application?.requirements).toEqual([])
  })

  it('refuse un CV sans offre et le CV d’un autre compte', () => {
    const { db, base, variant } = setup()
    expect(() => setApplicationDetails(db, camille, base.id, { requirements, author: 'agent', via: 'Codex' })).toThrow(expect.objectContaining({ code: 'NOT_FOUND', reason: 'applicationNotFound' }))
    expect(() => setApplicationDetails(db, louis, variant.id, { requirements, author: 'agent', via: 'Codex' })).toThrow(expect.objectContaining({ reason: 'cvNotFound' }))
  })
})
