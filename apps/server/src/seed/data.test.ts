import { seed } from './seed'
import { getData, listDataHistory } from '../domain/data'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

const account = (id: string) => ({ id, email: `${id}@exemple.fr`, name: null, locale: null })
const camille = account('00000000-0000-4000-8000-00000000000a')
const louis = account('00000000-0000-4000-8000-00000000000b')

describe('Data des comptes de démonstration', () => {
  it('écrit une seule révision par compte, même après un second passage', () => {
    const db = createDatabase(':memory:')
    databases.push(db)
    seed(db)
    seed(db)

    expect(listDataHistory(db, camille)).toHaveLength(1)
    expect(listDataHistory(db, louis)).toHaveLength(1)
    expect(getData(db, louis).document.entries).toEqual([])

    const facts = getData(db, camille).document.entries.flatMap((entry) => entry.facts)
    expect(facts.find((fact) => fact.id === 'seed-camille-fact-kubernetes')?.status).toBe('to_verify')
    expect(facts.filter((fact) => fact.status === 'to_verify')).toHaveLength(1)
  })
})
