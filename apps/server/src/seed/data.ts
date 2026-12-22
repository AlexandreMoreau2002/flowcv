import { eq } from 'drizzle-orm'
import { dataRevisions } from '../db/schema'
import type { AppDatabase } from '../db/database'
import { applyDataOperations, createBlankData, type DataOperation } from '@flowcv/cv'

type Tx = Pick<AppDatabase, 'select' | 'insert'>

const cv = { type: 'cv' as const, label: 'CV de base' }

export const camilleData: DataOperation[] = [
  {
    op: 'set_infos',
    infos: { name: 'Camille Demo', title: 'Développeuse backend', email: 'camille.demo@exemple.fr', address: 'Lyon' }
  },
  {
    op: 'add_entry',
    entry: {
      id: 'seed-camille-experience',
      section: 'experience',
      fields: { title: 'Développeuse backend', org: 'Norda Énergie', location: 'Lyon', start: '2023', end: '2025' },
      facts: [
        { id: 'seed-camille-fact-api', type: 'achievement', text: 'Conception de l’API de suivi des consommations', sources: [cv] },
        { id: 'seed-camille-fact-tests', type: 'achievement', text: 'Mise en place des tests automatisés du service de facturation', sources: [cv] }
      ]
    }
  },
  {
    op: 'add_entry',
    entry: {
      id: 'seed-camille-skill',
      section: 'skill',
      fields: { title: 'Kubernetes' },
      facts: [{ id: 'seed-camille-fact-kubernetes', type: 'skill', text: 'Déploiement de services sur Kubernetes', sources: [{ type: 'github', label: 'norda-infra' }] }]
    }
  },
  {
    op: 'add_entry',
    entry: {
      id: 'seed-camille-education',
      section: 'education',
      fields: { title: 'Master informatique', org: 'Université Fictive', location: 'Lyon', start: '2018', end: '2020' }
    }
  },
  {
    op: 'add_entry',
    entry: {
      id: 'seed-camille-language',
      section: 'language',
      fields: { title: 'Anglais' },
      facts: [{ id: 'seed-camille-fact-anglais', type: 'skill', text: 'Anglais professionnel', level: 4, sources: [cv] }]
    }
  }
]

// Écrit la révision 1 seulement si le compte n'a pas encore de Data : rien n'est écrasé.
export function seedData(tx: Tx, ownerId: string, operations: DataOperation[], createdAt: string) {
  if (tx.select({ id: dataRevisions.id }).from(dataRevisions).where(eq(dataRevisions.ownerId, ownerId)).limit(1).get()) return
  const id = `seed-data-${ownerId}`
  const result = applyDataOperations(createBlankData(), operations, { now: createdAt, newId: () => id, author: 'user' })
  if (!result.ok) throw new Error(`Invalid seed Data for ${ownerId}: ${result.message}`)
  tx.insert(dataRevisions).values({
    id,
    ownerId,
    number: 1,
    document: JSON.stringify(result.data),
    author: 'user',
    via: 'flowcv',
    label: 'Version initiale',
    baseRevisionId: null,
    restoredFromId: null,
    idempotencyKey: null,
    createdAt
  }).run()
}
