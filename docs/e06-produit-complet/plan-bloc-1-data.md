# Passe 6 · Bloc 1 : la Data, plan d'implémentation

> **Pour les agents d'exécution :** sous-skill obligatoire : `superpowers:subagent-driven-development`. Les étapes utilisent des cases (`- [ ]`) pour le suivi. **Prérequis : le bloc 0 est terminé** (i18n, `reason` sur les erreurs, document v2).

**Objectif :** un profil complet par compte, versionné, avec la source et le statut de chaque fait, lisible et modifiable dans l'app et par l'agent (MCP), avec photo et zone Sources.

**Architecture :** le modèle et les opérations de la Data sont du code pur dans `packages/cv/src/data/` (partagé par le serveur et l'app). Le serveur stocke un document JSON par révision immuable (`data_revisions`, sur le modèle des révisions de CV) et les fichiers privés sur disque (`data_files` + `${dataDir}/files/<ownerId>/<id>`). L'agent écrit par lots d'opérations (`apply_data_changes`), jamais en envoyant le document entier. Le statut d'un fait est calculé par le serveur à partir de ses sources.

**Stack :** comme le bloc 0, plus `fflate` (lecture des ZIP pour `get_source_file`).

**Spec :** [design.md](design.md), section 1. **Maquettes validées :** [maquettes/Data.dc.html](maquettes/Data.dc.html), [maquettes/DataInfos.dc.html](maquettes/DataInfos.dc.html), [maquettes/PhoneData.dc.html](maquettes/PhoneData.dc.html). Ouvrir ces fichiers HTML pour reprendre textes, hiérarchie et couleurs.

**Règles pour tous les agents :**
- Pas de tiret cadratin ni demi-cadratin dans le code, les textes et les commits.
- Imports en escalier, du plus court au plus long.
- Données fictives uniquement (Camille Demo, Norda Énergie, Linea…).
- Tout texte d'interface passe par `t()` avec ses clés en `fr.ts` et `en.ts` (le lint échoue sinon).
- Chaque commit se termine par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Branche : `passe-6`.

---

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `packages/cv/src/data/schema.ts` | Schéma zod du document Data, constantes, `createBlankData` |
| `packages/cv/src/data/operations.ts` | Schéma des opérations, `applyDataOperations` (pur) |
| `packages/cv/src/data/text.ts` | `dataToText` : rendu texte pour comparer deux révisions |
| `packages/cv/src/data/*.test.ts` | Tests unitaires |
| `apps/server/src/db/schema.ts` + `drizzle/0006_*.sql` | Tables `data_revisions`, `data_files` |
| `apps/server/src/domain/data.ts` (+ test) | Lire, appliquer, historique, restaurer |
| `apps/server/src/domain/dataFiles.ts` (+ test) | Photo et fichiers Sources : contrôle, stockage, lecture |
| `apps/server/src/http/data.ts` (+ `data.test.ts`) | Routes `/api/data/*` |
| `apps/server/src/mcp/dataTools.ts` (+ test) | Outils MCP de la Data |
| `apps/server/src/seed/data.ts` | Data fictive des comptes de démonstration |
| `apps/web/src/features/data/*` | Pages Data, Informations et sources, Historique |
| `apps/web/src/components/Shell.tsx` | Lien « Data » (ordinateur et téléphone) |
| `e2e/data.spec.ts` | Parcours de bout en bout |

---

## Modèle (référence pour toutes les tâches)

```
DataDocument
├─ schemaVersion: 1
├─ infos   : name, title, email, phone, address, links[{label, url}]
└─ entries[]
    ├─ id, section, lastVerifiedAt (ISO ou null)
    ├─ fields : title, org, location, start, end, url, description (tous facultatifs)
    └─ facts[]
        ├─ id, type (achievement | skill | context), text, level (1 à 5, facultatif)
        ├─ status (confirmed | to_verify), calculé par le serveur
        └─ sources[] : type (cv | linkedin | github | chat | manual | research | file), label, ref?, date
```

Rubriques (`section`), dans l'ordre d'un CV : `profile`, `experience`, `skill`, `soft_skill`, `project`, `education`, `language`, `interest`, `reference`. Les informations sont dans `infos`, la photo est un fichier.

**Statut :** un fait est `confirmed` s'il a au moins une source de type `cv`, `linkedin`, `chat`, `manual` ou `file`, ou s'il a été confirmé (`confirm_fact`). Sinon (`github`, `research` seuls), il est `to_verify`. Un fait confirmé ne redevient jamais `to_verify`.

---

### Tâche 1 : schéma de la Data

**Fichiers :**
- Créer : `packages/cv/src/data/schema.ts`
- Test : `packages/cv/src/data/schema.test.ts`
- Modifier : `packages/cv/src/index.ts`

- [ ] **Étape 1 : test qui échoue**

```ts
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
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run packages/cv/src/data`. Attendu : FAIL, module absent.

- [ ] **Étape 3 : implémenter `schema.ts`**

```ts
import { z } from 'zod'

export const DATA_SECTIONS = ['profile', 'experience', 'skill', 'soft_skill', 'project', 'education', 'language', 'interest', 'reference'] as const
export const FACT_TYPES = ['achievement', 'skill', 'context'] as const
export const SOURCE_TYPES = ['cv', 'linkedin', 'github', 'chat', 'manual', 'research', 'file'] as const
export const FACT_STATUSES = ['confirmed', 'to_verify'] as const

const CONFIRMING: ReadonlySet<string> = new Set(['cv', 'linkedin', 'chat', 'manual', 'file'])

export const dataSourceSchema = z.object({
  type: z.enum(SOURCE_TYPES),
  label: z.string().trim().min(1),
  ref: z.string().optional(),
  date: z.string()
})

export const dataFactSchema = z.object({
  id: z.string().min(1),
  type: z.enum(FACT_TYPES),
  text: z.string().trim().min(1),
  level: z.number().int().min(1).max(5).optional(),
  status: z.enum(FACT_STATUSES),
  sources: z.array(dataSourceSchema).min(1)
})

export const dataFieldsSchema = z.object({
  title: z.string().optional(),
  org: z.string().optional(),
  location: z.string().optional(),
  start: z.string().optional(),
  end: z.string().optional(),
  url: z.string().optional(),
  description: z.string().optional()
})

export const dataEntrySchema = z.object({
  id: z.string().min(1),
  section: z.enum(DATA_SECTIONS),
  fields: dataFieldsSchema,
  lastVerifiedAt: z.string().nullable(),
  facts: z.array(dataFactSchema)
})

export const dataInfosSchema = z.object({
  name: z.string(),
  title: z.string(),
  email: z.string(),
  phone: z.string(),
  address: z.string(),
  links: z.array(z.object({ label: z.string().trim().min(1), url: z.string().trim().min(1) }))
})

export const dataDocumentSchema = z.object({
  schemaVersion: z.literal(1),
  infos: dataInfosSchema,
  entries: z.array(dataEntrySchema)
})

export type DataSection = (typeof DATA_SECTIONS)[number]
export type DataSource = z.infer<typeof dataSourceSchema>
export type DataFact = z.infer<typeof dataFactSchema>
export type DataEntry = z.infer<typeof dataEntrySchema>
export type DataInfos = z.infer<typeof dataInfosSchema>
export type DataDocument = z.infer<typeof dataDocumentSchema>
export type FactStatus = (typeof FACT_STATUSES)[number]

export function factStatus(sources: Pick<DataSource, 'type'>[], current?: FactStatus): FactStatus {
  if (current === 'confirmed') return 'confirmed'
  return sources.some((source) => CONFIRMING.has(source.type)) ? 'confirmed' : 'to_verify'
}

export function createBlankData(): DataDocument {
  return { schemaVersion: 1, infos: { name: '', title: '', email: '', phone: '', address: '', links: [] }, entries: [] }
}
```

`index.ts` : `export * from './data/schema'`.

- [ ] **Étape 4 : vérifier**

Lancer : `npx vitest run packages/cv/src/data` et `npx tsc -b`. Attendu : PASS.

- [ ] **Étape 5 : commit**

```bash
git add packages/cv
git commit -m "feat(data): schéma du document Data et statut des faits"
```

---

### Tâche 2 : opérations sur la Data

**Fichiers :**
- Créer : `packages/cv/src/data/operations.ts`
- Test : `packages/cv/src/data/operations.test.ts`
- Modifier : `packages/cv/src/index.ts`

- [ ] **Étape 1 : tests qui échouent**

```ts
import { createBlankData } from './schema'
import { describe, expect, it } from 'vitest'
import { applyDataOperations, type DataOperation } from './operations'

const now = '2026-12-15T10:00:00.000Z'
function context() {
  let next = 0
  return { now, newId: () => `id${++next}` }
}

function apply(operations: DataOperation[], data = createBlankData()) {
  return applyDataOperations(data, operations, context())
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
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run packages/cv/src/data/operations.test.ts`. Attendu : FAIL.

- [ ] **Étape 3 : implémenter `operations.ts`**

```ts
import { z } from 'zod'
import {
  DATA_SECTIONS,
  FACT_TYPES,
  dataFieldsSchema,
  dataInfosSchema,
  dataSourceSchema,
  factStatus,
  type DataDocument,
  type DataEntry,
  type DataFact,
  type DataSource
} from './schema'

const newSourceSchema = dataSourceSchema.extend({ date: z.string().optional() })

const newFactSchema = z.object({
  id: z.string().min(1).optional(),
  type: z.enum(FACT_TYPES),
  text: z.string().trim().min(1),
  level: z.number().int().min(1).max(5).optional(),
  sources: z.array(newSourceSchema).min(1)
})

export const dataOperationSchema = z.discriminatedUnion('op', [
  z.object({ op: z.literal('set_infos'), infos: dataInfosSchema.partial() }),
  z.object({
    op: z.literal('add_entry'),
    entry: z.object({ id: z.string().min(1).optional(), section: z.enum(DATA_SECTIONS), fields: dataFieldsSchema, facts: z.array(newFactSchema).optional() })
  }),
  z.object({ op: z.literal('update_entry'), entryId: z.string(), fields: dataFieldsSchema }),
  z.object({ op: z.literal('remove_entry'), entryId: z.string() }),
  z.object({ op: z.literal('mark_verified'), entryId: z.string() }),
  z.object({ op: z.literal('add_fact'), entryId: z.string(), fact: newFactSchema }),
  z.object({
    op: z.literal('update_fact'),
    entryId: z.string(),
    factId: z.string(),
    patch: z.object({ text: z.string().trim().min(1).optional(), type: z.enum(FACT_TYPES).optional(), level: z.number().int().min(1).max(5).nullable().optional() })
  }),
  z.object({ op: z.literal('remove_fact'), entryId: z.string(), factId: z.string() }),
  z.object({ op: z.literal('add_source'), entryId: z.string(), factId: z.string(), source: newSourceSchema }),
  z.object({ op: z.literal('confirm_fact'), entryId: z.string(), factId: z.string() }),
  z.object({ op: z.literal('merge_entries'), targetId: z.string(), sourceId: z.string() })
])

export const dataOperationsSchema = z.array(dataOperationSchema).min(1).max(200)

export type DataOperation = z.input<typeof dataOperationSchema>
export type DataOperationContext = { now: string; newId: () => string }
export type DataOperationsResult =
  | { ok: true; data: DataDocument; created: { entries: string[]; facts: string[] } }
  | { ok: false; index: number; reason: string; message: string }

class OperationError extends Error {
  constructor(public readonly reason: string, message: string) {
    super(message)
  }
}

const normalize = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')
const sourceKey = (source: DataSource) => `${source.type}|${source.label}|${source.ref ?? ''}`

function compactFields(fields: Record<string, string | undefined>) {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined && value !== ''))
}

export function applyDataOperations(input: DataDocument, operations: DataOperation[], context: DataOperationContext): DataOperationsResult {
  const data = structuredClone(input)
  const created = { entries: [] as string[], facts: [] as string[] }
  const ids = new Set(data.entries.flatMap((entry) => [entry.id, ...entry.facts.map((fact) => fact.id)]))

  const takeId = (wanted?: string) => {
    const id = wanted ?? context.newId()
    if (ids.has(id)) throw new OperationError('dataDuplicateId', `L'identifiant ${id} est déjà utilisé`)
    ids.add(id)
    return id
  }
  const entryOf = (entryId: string) => {
    const entry = data.entries.find((candidate) => candidate.id === entryId)
    if (!entry) throw new OperationError('dataEntryNotFound', `L'entrée ${entryId} est introuvable`)
    return entry
  }
  const factOf = (entry: DataEntry, factId: string) => {
    const fact = entry.facts.find((candidate) => candidate.id === factId)
    if (!fact) throw new OperationError('dataFactNotFound', `Le fait ${factId} est introuvable`)
    return fact
  }
  const withDates = (sources: z.input<typeof newSourceSchema>[]): DataSource[] =>
    sources.map((source) => ({ ...source, date: source.date ?? context.now }))
  const buildFact = (fact: z.input<typeof newFactSchema>): DataFact => {
    const sources = withDates(fact.sources)
    const built: DataFact = { id: takeId(fact.id), type: fact.type, text: fact.text.trim(), status: factStatus(sources), sources }
    if (fact.level !== undefined) built.level = fact.level
    created.facts.push(built.id)
    return built
  }

  for (const [index, raw] of operations.entries()) {
    try {
      const operation = dataOperationSchema.parse(raw)
      switch (operation.op) {
        case 'set_infos':
          data.infos = { ...data.infos, ...operation.infos }
          break
        case 'add_entry': {
          const id = takeId(operation.entry.id)
          created.entries.push(id)
          data.entries.push({
            id,
            section: operation.entry.section,
            fields: compactFields(operation.entry.fields),
            lastVerifiedAt: null,
            facts: (operation.entry.facts ?? []).map(buildFact)
          })
          break
        }
        case 'update_entry': {
          const entry = entryOf(operation.entryId)
          entry.fields = compactFields({ ...entry.fields, ...operation.fields })
          break
        }
        case 'remove_entry':
          entryOf(operation.entryId)
          data.entries = data.entries.filter((entry) => entry.id !== operation.entryId)
          break
        case 'mark_verified':
          entryOf(operation.entryId).lastVerifiedAt = context.now
          break
        case 'add_fact':
          entryOf(operation.entryId).facts.push(buildFact(operation.fact))
          break
        case 'update_fact': {
          const fact = factOf(entryOf(operation.entryId), operation.factId)
          if (operation.patch.text !== undefined) fact.text = operation.patch.text.trim()
          if (operation.patch.type !== undefined) fact.type = operation.patch.type
          if (operation.patch.level === null) delete fact.level
          else if (operation.patch.level !== undefined) fact.level = operation.patch.level
          break
        }
        case 'remove_fact': {
          const entry = entryOf(operation.entryId)
          factOf(entry, operation.factId)
          entry.facts = entry.facts.filter((fact) => fact.id !== operation.factId)
          break
        }
        case 'add_source': {
          const fact = factOf(entryOf(operation.entryId), operation.factId)
          const [source] = withDates([operation.source])
          if (!fact.sources.some((existing) => sourceKey(existing) === sourceKey(source!))) fact.sources.push(source!)
          fact.status = factStatus(fact.sources, fact.status)
          break
        }
        case 'confirm_fact':
          factOf(entryOf(operation.entryId), operation.factId).status = 'confirmed'
          break
        case 'merge_entries': {
          if (operation.targetId === operation.sourceId) throw new OperationError('dataMergeSameEntry', "Une entrée ne peut pas être fusionnée avec elle-même")
          const target = entryOf(operation.targetId)
          const source = entryOf(operation.sourceId)
          target.fields = compactFields({ ...source.fields, ...target.fields })
          for (const fact of source.facts) {
            const twin = target.facts.find((candidate) => normalize(candidate.text) === normalize(fact.text))
            if (!twin) {
              target.facts.push(fact)
              continue
            }
            for (const extra of fact.sources) if (!twin.sources.some((existing) => sourceKey(existing) === sourceKey(extra))) twin.sources.push(extra)
            twin.status = fact.status === 'confirmed' ? 'confirmed' : factStatus(twin.sources, twin.status)
          }
          const dates = [target.lastVerifiedAt, source.lastVerifiedAt].filter((date): date is string => Boolean(date)).sort()
          target.lastVerifiedAt = dates.at(-1) ?? null
          data.entries = data.entries.filter((entry) => entry.id !== source.id)
          break
        }
      }
    } catch (error) {
      if (error instanceof OperationError) return { ok: false, index, reason: error.reason, message: error.message }
      if (error instanceof z.ZodError) return { ok: false, index, reason: 'invalidInput', message: error.issues[0]?.message ?? 'Opération invalide' }
      throw error
    }
  }
  return { ok: true, data, created }
}
```

Attention au test de fusion : `merged.fields` garde le `title` et l'`org` de la cible et prend `location` de la source. Dans `update_entry`, une chaîne vide efface le champ (`compactFields`).

`index.ts` : `export * from './data/operations'`.

- [ ] **Étape 4 : vérifier**

Lancer : `npx vitest run packages/cv/src/data` et `npx tsc -b`. Attendu : PASS.

- [ ] **Étape 5 : commit**

```bash
git add packages/cv
git commit -m "feat(data): opérations par lot, fusion et statut calculé"
```

---

### Tâche 3 : rendu texte de la Data

**Fichiers :**
- Créer : `packages/cv/src/data/text.ts`, test `text.test.ts`

Sert à comparer deux révisions dans l'historique (avec `diffLines` de l'app) et à donner à l'agent une lecture compacte.

- [ ] **Étape 1 : test**

```ts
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
})
```

- [ ] **Étape 2 : implémenter**

```ts
import type { DataDocument } from './schema'

const INFO_LABELS = { name: 'Nom', title: 'Titre', email: 'E-mail', phone: 'Téléphone', address: 'Adresse' } as const

export function dataToText(data: DataDocument) {
  const lines = ['Informations']
  for (const [key, label] of Object.entries(INFO_LABELS)) {
    const value = data.infos[key as keyof typeof INFO_LABELS]
    if (value) lines.push(`  ${label} : ${value}`)
  }
  for (const link of data.infos.links) lines.push(`  Lien : ${link.label} ${link.url}`)
  for (const entry of data.entries) {
    const period = [entry.fields.start, entry.fields.end].filter(Boolean).join(' à ')
    const head = [entry.section, entry.fields.title, entry.fields.org, entry.fields.location, period].filter(Boolean).join(' · ')
    lines.push('', head)
    if (entry.fields.description) lines.push(`  ${entry.fields.description}`)
    for (const fact of entry.facts) {
      const status = fact.status === 'confirmed' ? 'confirmé' : 'à vérifier'
      const level = fact.level ? ` niveau ${fact.level}/5` : ''
      const sources = fact.sources.map((source) => `${source.type} : ${source.label}`).join(', ')
      lines.push(`  [${status}] ${fact.type} : ${fact.text}${level} (${sources})`)
    }
  }
  return lines.join('\n')
}
```

Ce texte est un format technique (journal, agent), pas un écran : il n'est pas traduit.

- [ ] **Étape 3 : vérifier puis commit**

Lancer : `npx vitest run packages/cv/src/data`. Exporter depuis `index.ts`. Commit : `feat(data): rendu texte pour comparer les révisions`.

---

### Tâche 4 : tables `data_revisions` et `data_files`

**Fichiers :**
- Modifier : `apps/server/src/db/schema.ts`
- Générer : `apps/server/drizzle/0006_*.sql`

- [ ] **Étape 1 : ajouter les tables**

```ts
export const dataRevisions = sqliteTable('data_revisions', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  number: integer('number').notNull(),
  document: text('document').notNull(),
  author: text('author').notNull(),
  via: text('via').notNull(),
  label: text('label').notNull(),
  baseRevisionId: text('base_revision_id'),
  restoredFromId: text('restored_from_id'),
  idempotencyKey: text('idempotency_key'),
  createdAt: text('created_at').notNull()
}, (table) => ({
  ownerNumberUnique: uniqueIndex('data_revisions_owner_number_unique').on(table.ownerId, table.number),
  ownerIdempotencyUnique: uniqueIndex('data_revisions_owner_idempotency_key_unique').on(table.ownerId, table.idempotencyKey)
}))

export const dataFiles = sqliteTable('data_files', {
  id: text('id').primaryKey(),
  ownerId: text('owner_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  kind: text('kind').notNull(),
  name: text('name').notNull(),
  mime: text('mime').notNull(),
  size: integer('size').notNull(),
  sha256: text('sha256').notNull(),
  path: text('path').notNull(),
  readAt: text('read_at'),
  createdAt: text('created_at').notNull()
})
```

Ajouter `dataRevisions, dataFiles` à l'objet `schema` et les types `DataRevision`, `DataFile`.

- [ ] **Étape 2 : générer et vérifier**

```bash
npm run db:generate -w apps/server
npm test
```

Attendu : `0006_*.sql` crée les deux tables et index ; les tests existants passent (les migrations s'appliquent en mémoire).

- [ ] **Étape 3 : commit**

```bash
git add apps/server/src/db apps/server/drizzle
git commit -m "feat(server): tables des révisions de la Data et des fichiers"
```

---

### Tâche 5 : domaine Data (lire, appliquer, historique, restaurer)

**Fichiers :**
- Créer : `apps/server/src/domain/data.ts`
- Test : `apps/server/src/domain/data.test.ts`

- [ ] **Étape 1 : tests qui échouent**

```ts
import { createDatabase } from '../db/database'
import { DomainError } from './errors'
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

  it("isole la Data de chaque compte", () => {
    const db = setup()
    const camilleRevision = getData(db, camille).revision.id
    expect(() => getDataRevision(db, louis, camilleRevision)).toThrow(expect.objectContaining({ code: 'NOT_FOUND', reason: 'dataRevisionNotFound' }))
    expect(getData(db, louis).revision.id).not.toBe(camilleRevision)
  })
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/server/src/domain/data.test.ts`. Attendu : FAIL.

- [ ] **Étape 3 : implémenter `data.ts`**

```ts
import type { AuthUser } from './auth'
import { DomainError } from './errors'
import { randomUUID } from 'node:crypto'
import { and, desc, eq } from 'drizzle-orm'
import type { AppDatabase } from '../db/database'
import { dataRevisions } from '../db/schema'
import { applyDataOperations, createBlankData, dataDocumentSchema, type DataDocument, type DataOperation } from '@flowcv/cv'

type Author = 'user' | 'agent'
type Tx = Pick<AppDatabase, 'select' | 'insert'>

export type ApplyDataInput = {
  baseRevisionId: string
  operations: DataOperation[]
  author: Author
  via: string
  label: string
  idempotencyKey?: string
}

const now = () => new Date().toISOString()

function parseStored(row: typeof dataRevisions.$inferSelect): DataDocument {
  return dataDocumentSchema.parse(JSON.parse(row.document))
}

function present(row: typeof dataRevisions.$inferSelect) {
  return { revision: { id: row.id, number: row.number, author: row.author, via: row.via, label: row.label, createdAt: row.createdAt }, document: parseStored(row) }
}

function latest(tx: Tx, ownerId: string) {
  return tx.select().from(dataRevisions).where(eq(dataRevisions.ownerId, ownerId)).orderBy(desc(dataRevisions.number)).limit(1).get()
}

function insert(tx: Tx, ownerId: string, number: number, document: DataDocument, meta: { author: Author; via: string; label: string; baseRevisionId: string | null; restoredFromId: string | null; idempotencyKey: string | null }) {
  const row = { id: randomUUID(), ownerId, number, document: JSON.stringify(document), createdAt: now(), ...meta }
  tx.insert(dataRevisions).values(row).run()
  return row
}

function ensure(tx: Tx, user: AuthUser) {
  return latest(tx, user.id) ?? insert(tx, user.id, 1, createBlankData(), { author: 'user', via: 'flowcv', label: 'Data créée', baseRevisionId: null, restoredFromId: null, idempotencyKey: null })
}

function owned(db: AppDatabase, user: AuthUser, revisionId: string) {
  const row = db.select().from(dataRevisions).where(and(eq(dataRevisions.id, revisionId), eq(dataRevisions.ownerId, user.id))).get()
  if (!row) throw new DomainError('NOT_FOUND', 'dataRevisionNotFound', 'Cette révision de la Data est introuvable')
  return row
}

function stale(current: typeof dataRevisions.$inferSelect) {
  return new DomainError('CONFLICT', 'staleData', 'La Data a été modifiée entre-temps. Relis-la avant de réessayer.', { data: present(current) })
}

export function getData(db: AppDatabase, user: AuthUser) {
  return present(db.transaction((tx) => ensure(tx, user)))
}

export function applyDataChanges(db: AppDatabase, user: AuthUser, input: ApplyDataInput) {
  return db.transaction((tx) => {
    if (input.idempotencyKey) {
      const existing = tx.select().from(dataRevisions).where(and(eq(dataRevisions.ownerId, user.id), eq(dataRevisions.idempotencyKey, input.idempotencyKey))).get()
      if (existing) return { data: present(existing), created: { entries: [], facts: [] }, replayed: true }
    }
    const current = ensure(tx, user)
    if (current.id !== input.baseRevisionId) throw stale(current)
    const result = applyDataOperations(parseStored(current), input.operations, { now: now(), newId: randomUUID })
    if (!result.ok) throw new DomainError('VALIDATION', result.reason, `Opération ${result.index + 1} : ${result.message}`, { operationIndex: result.index })
    const row = insert(tx, user.id, current.number + 1, result.data, {
      author: input.author, via: input.via, label: input.label, baseRevisionId: current.id, restoredFromId: null, idempotencyKey: input.idempotencyKey ?? null
    })
    return { data: present(row), created: result.created, replayed: false }
  })
}

export function listDataHistory(db: AppDatabase, user: AuthUser) {
  const rows = db.transaction((tx) => {
    ensure(tx, user)
    return tx.select().from(dataRevisions).where(eq(dataRevisions.ownerId, user.id)).orderBy(desc(dataRevisions.number)).all()
  })
  const numbers = new Map(rows.map((row) => [row.id, row.number]))
  return rows.map((row, index) => ({
    id: row.id,
    number: row.number,
    author: row.author,
    via: row.via,
    label: row.label,
    createdAt: row.createdAt,
    restoredFromNumber: row.restoredFromId ? numbers.get(row.restoredFromId) ?? null : null,
    current: index === 0
  }))
}

export function getDataRevision(db: AppDatabase, user: AuthUser, revisionId: string) {
  return present(owned(db, user, revisionId))
}

export function restoreData(db: AppDatabase, user: AuthUser, revisionId: string, input: { baseRevisionId: string; author?: Author; via?: string }) {
  const target = owned(db, user, revisionId)
  return present(db.transaction((tx) => {
    const current = ensure(tx, user)
    if (current.id !== input.baseRevisionId) throw stale(current)
    return insert(tx, user.id, current.number + 1, parseStored(target), {
      author: input.author ?? 'user', via: input.via ?? 'Éditeur web', label: `Retour à la révision ${target.number}`, baseRevisionId: current.id, restoredFromId: target.id, idempotencyKey: null
    })
  }))
}
```

Ajouter à `fr.ts` et `en.ts` (espace `errors`) : `staleData`, `dataRevisionNotFound`, `dataEntryNotFound`, `dataFactNotFound`, `dataDuplicateId`, `dataMergeSameEntry`, avec le même texte que ci-dessus en français et une traduction anglaise.

- [ ] **Étape 4 : vérifier**

Lancer : `npx vitest run apps/server/src/domain/data.test.ts`, `npm test`, `npx tsc -b`. Attendu : PASS.

- [ ] **Étape 5 : commit**

```bash
git add apps/server/src/domain apps/web/src/i18n
git commit -m "feat(server): domaine Data versionné (lots, conflits, restauration)"
```

---

### Tâche 6 : photo et fichiers Sources

**Fichiers :**
- Créer : `apps/server/src/domain/dataFiles.ts`
- Test : `apps/server/src/domain/dataFiles.test.ts`

Règles : le type est reconnu par les premiers octets, jamais par le nom ou l'en-tête HTTP. Photo : PNG, JPEG ou WebP, 5 Mo au plus, une seule par compte (la nouvelle remplace l'ancienne). Sources : PNG, JPEG, WebP, PDF ou ZIP, 20 Mo au plus. Stockage sous `${dataDir}/files/<ownerId>/<id>`, jamais servi en statique.

- [ ] **Étape 1 : tests qui échouent**

```ts
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, existsSync } from 'node:fs'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'
import { addSourceFile, deletePhoto, deleteSourceFile, getPhoto, listSourceFiles, readSourceFile, setPhoto, sniffFile } from './dataFiles'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

const camille = { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }
const louis = { id: 'louis', email: 'louis@exemple.fr', name: null, locale: null }
const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3])
const pdf = Buffer.from('%PDF-1.4\n%fin')
const zip = Buffer.from([0x50, 0x4b, 0x03, 0x04, 0, 0])

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const insert = database.$client.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)')
  for (const user of [camille, louis]) insert.run(user.id, user.email, null, 'unused', new Date().toISOString())
  return { db: database, deps: { dataDir: mkdtempSync(join(tmpdir(), 'flowcv-files-')) } }
}

describe('fichiers de la Data', () => {
  it('reconnaît les types par leurs octets', () => {
    expect(sniffFile(png)).toBe('image/png')
    expect(sniffFile(pdf)).toBe('application/pdf')
    expect(sniffFile(zip)).toBe('application/zip')
    expect(sniffFile(Buffer.from('bonjour'))).toBeNull()
  })

  it('remplace la photo et efface l’ancien fichier', () => {
    const { db, deps } = setup()
    const first = setPhoto(db, camille, deps, png)
    const second = setPhoto(db, camille, deps, png)
    expect(existsSync(join(deps.dataDir, first.path))).toBe(false)
    expect(getPhoto(db, camille, deps).bytes.equals(png)).toBe(true)
    expect(second.mime).toBe('image/png')
    deletePhoto(db, camille, deps)
    expect(() => getPhoto(db, camille, deps)).toThrow(expect.objectContaining({ reason: 'photoNotFound' }))
  })

  it('refuse un PDF en photo et un fichier trop lourd', () => {
    const { db, deps } = setup()
    expect(() => setPhoto(db, camille, deps, pdf)).toThrow(expect.objectContaining({ reason: 'fileTypeNotAllowed' }))
    const heavy = Buffer.concat([png, Buffer.alloc(5 * 1024 * 1024)])
    expect(() => setPhoto(db, camille, deps, heavy)).toThrow(expect.objectContaining({ reason: 'fileTooLarge' }))
  })

  it('stocke, liste, lit et supprime une source, sans fuite entre comptes', () => {
    const { db, deps } = setup()
    const file = addSourceFile(db, camille, deps, { name: 'Profile.zip', bytes: zip })
    expect(listSourceFiles(db, camille).map((item) => [item.name, item.mime, item.readAt])).toEqual([['Profile.zip', 'application/zip', null]])
    expect(() => readSourceFile(db, louis, deps, file.id, { markRead: false })).toThrow(expect.objectContaining({ reason: 'fileNotFound' }))
    readSourceFile(db, camille, deps, file.id, { markRead: true })
    expect(listSourceFiles(db, camille)[0]!.readAt).not.toBeNull()
    deleteSourceFile(db, camille, deps, file.id)
    expect(listSourceFiles(db, camille)).toEqual([])
  })
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/server/src/domain/dataFiles.test.ts`. Attendu : FAIL.

- [ ] **Étape 3 : implémenter `dataFiles.ts`**

```ts
import type { AuthUser } from './auth'
import { dirname, join } from 'node:path'
import { DomainError } from './errors'
import { and, desc, eq } from 'drizzle-orm'
import { createHash, randomUUID } from 'node:crypto'
import type { AppDatabase } from '../db/database'
import { dataFiles } from '../db/schema'
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'

export type FileDependencies = { dataDir: string }
type Kind = 'photo' | 'source'

const MB = 1024 * 1024
const IMAGES = ['image/png', 'image/jpeg', 'image/webp']
const RULES: Record<Kind, { maxSize: number; types: string[] }> = {
  photo: { maxSize: 5 * MB, types: IMAGES },
  source: { maxSize: 20 * MB, types: [...IMAGES, 'application/pdf', 'application/zip'] }
}

export function sniffFile(bytes: Buffer): string | null {
  const starts = (...values: number[]) => values.every((value, index) => bytes[index] === value)
  if (starts(0x89, 0x50, 0x4e, 0x47)) return 'image/png'
  if (starts(0xff, 0xd8, 0xff)) return 'image/jpeg'
  if (bytes.subarray(0, 4).toString('latin1') === 'RIFF' && bytes.subarray(8, 12).toString('latin1') === 'WEBP') return 'image/webp'
  if (bytes.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf'
  if (starts(0x50, 0x4b, 0x03, 0x04)) return 'application/zip'
  return null
}

function check(kind: Kind, bytes: Buffer) {
  const rule = RULES[kind]
  if (bytes.length > rule.maxSize) throw new DomainError('VALIDATION', 'fileTooLarge', `Le fichier dépasse ${rule.maxSize / MB} Mo`)
  const mime = sniffFile(bytes)
  if (!mime || !rule.types.includes(mime)) throw new DomainError('VALIDATION', 'fileTypeNotAllowed', "Ce type de fichier n'est pas accepté")
  return mime
}

function cleanName(name: string) {
  const base = name.split(/[\\/]/).pop()?.trim() ?? ''
  return base.replace(/[^\p{L}\p{N} ._()-]/gu, '_').slice(0, 120) || 'fichier'
}

function store(db: AppDatabase, user: AuthUser, deps: FileDependencies, kind: Kind, name: string, bytes: Buffer) {
  const mime = check(kind, bytes)
  const id = randomUUID()
  const path = join('files', user.id, id)
  mkdirSync(dirname(join(deps.dataDir, path)), { recursive: true })
  writeFileSync(join(deps.dataDir, path), bytes)
  const row = { id, ownerId: user.id, kind, name: cleanName(name), mime, size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), path, readAt: null, createdAt: new Date().toISOString() }
  db.insert(dataFiles).values(row).run()
  return row
}

function remove(db: AppDatabase, deps: FileDependencies, row: typeof dataFiles.$inferSelect) {
  db.delete(dataFiles).where(eq(dataFiles.id, row.id)).run()
  rmSync(join(deps.dataDir, row.path), { force: true })
}

function present(row: typeof dataFiles.$inferSelect) {
  return { id: row.id, name: row.name, mime: row.mime, size: row.size, readAt: row.readAt, createdAt: row.createdAt }
}

function photoRow(db: AppDatabase, user: AuthUser) {
  return db.select().from(dataFiles).where(and(eq(dataFiles.ownerId, user.id), eq(dataFiles.kind, 'photo'))).get()
}

function sourceRow(db: AppDatabase, user: AuthUser, id: string) {
  const row = db.select().from(dataFiles).where(and(eq(dataFiles.id, id), eq(dataFiles.ownerId, user.id), eq(dataFiles.kind, 'source'))).get()
  if (!row) throw new DomainError('NOT_FOUND', 'fileNotFound', 'Ce fichier est introuvable')
  return row
}

export function setPhoto(db: AppDatabase, user: AuthUser, deps: FileDependencies, bytes: Buffer) {
  const previous = photoRow(db, user)
  const row = store(db, user, deps, 'photo', 'photo', bytes)
  if (previous) remove(db, deps, previous)
  return row
}

export function getPhoto(db: AppDatabase, user: AuthUser, deps: FileDependencies) {
  const row = photoRow(db, user)
  if (!row) throw new DomainError('NOT_FOUND', 'photoNotFound', "Aucune photo n'est enregistrée")
  return { mime: row.mime, bytes: readFileSync(join(deps.dataDir, row.path)), updatedAt: row.createdAt }
}

export function photoInfo(db: AppDatabase, user: AuthUser) {
  const row = photoRow(db, user)
  return row ? { mime: row.mime, size: row.size, updatedAt: row.createdAt } : null
}

export function deletePhoto(db: AppDatabase, user: AuthUser, deps: FileDependencies) {
  const row = photoRow(db, user)
  if (row) remove(db, deps, row)
}

export function addSourceFile(db: AppDatabase, user: AuthUser, deps: FileDependencies, input: { name: string; bytes: Buffer }) {
  return present(store(db, user, deps, 'source', input.name, input.bytes))
}

export function listSourceFiles(db: AppDatabase, user: AuthUser) {
  return db.select().from(dataFiles).where(and(eq(dataFiles.ownerId, user.id), eq(dataFiles.kind, 'source'))).orderBy(desc(dataFiles.createdAt)).all().map(present)
}

export function readSourceFile(db: AppDatabase, user: AuthUser, deps: FileDependencies, id: string, options: { markRead: boolean }) {
  const row = sourceRow(db, user, id)
  if (options.markRead) db.update(dataFiles).set({ readAt: new Date().toISOString() }).where(eq(dataFiles.id, row.id)).run()
  return { file: present(row), bytes: readFileSync(join(deps.dataDir, row.path)) }
}

export function deleteSourceFile(db: AppDatabase, user: AuthUser, deps: FileDependencies, id: string) {
  remove(db, deps, sourceRow(db, user, id))
}
```

Ajouter dans `errors` de `fr.ts` et `en.ts` : `fileTooLarge`, `fileTypeNotAllowed`, `fileNotFound`, `photoNotFound`. Pour `fileTooLarge`, la traduction n'a pas besoin de la taille : « Ce fichier est trop lourd. » / “This file is too large.”

- [ ] **Étape 4 : vérifier puis commit**

Lancer : `npx vitest run apps/server/src/domain/dataFiles.test.ts`, `npx tsc -b`. Commit : `feat(server): photo et fichiers Sources privés, types contrôlés`.

---

### Tâche 7 : routes HTTP de la Data

**Fichiers :**
- Créer : `apps/server/src/http/data.ts`, test `apps/server/src/http/data.test.ts`
- Modifier : `apps/server/src/http/app.ts` (montage)

Routes (toutes derrière la session, comme `/api/cvs`) :

| Méthode et chemin | Corps | Réponse |
|---|---|---|
| `GET /api/data` | | `200 { data, photo, sourceCount }` |
| `POST /api/data/changes` | `{ baseRevisionId, operations, idempotencyKey? }` | `201 { data, created }` (200 si rejoué), `409` si périmé |
| `GET /api/data/revisions` | | `200 { revisions }` |
| `GET /api/data/revisions/:id` | | `200 { data }` |
| `POST /api/data/revisions/:id/restore` | `{ baseRevisionId }` | `201 { data }` |
| `PUT /api/data/photo` | octets bruts | `200 { photo }` |
| `GET /api/data/photo` | | octets, `Content-Type` du fichier, `Cache-Control: private, no-store` |
| `DELETE /api/data/photo` | | `204` |
| `GET /api/data/sources` | | `200 { files }` |
| `POST /api/data/sources` | octets bruts, en-tête `x-file-name` encodé en URI | `201 { file }` |
| `GET /api/data/sources/:id` | | octets, `Content-Disposition: attachment` |
| `DELETE /api/data/sources/:id` | | `204` |

L'app écrit avec `author: 'user'`, `via: 'Éditeur web'`, `label: 'Modifications dans la Data'`.

- [ ] **Étape 1 : tests qui échouent**

Reprendre en tête de `data.test.ts` les aides de `history.test.ts` (`setup`, `cookie`, `signup`), avec `dataDir: mkdtempSync(join(tmpdir(), 'flowcv-data-http-'))`. Puis :

```ts
describe('API Data', () => {
  it('lit, modifie, rejoue et signale un conflit', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'data@a.fr'))
    const json = { cookie: session, 'content-type': 'application/json' }
    const first = await (await app.request('/api/data', { headers: { cookie: session } })).json()
    expect(first).toMatchObject({ data: { revision: { number: 1 } }, photo: null, sourceCount: 0 })

    const body = JSON.stringify({ baseRevisionId: first.data.revision.id, idempotencyKey: 'k', operations: [{ op: 'set_infos', infos: { name: 'Camille Demo' } }] })
    const saved = await app.request('/api/data/changes', { method: 'POST', headers: json, body })
    expect(saved.status).toBe(201)
    expect((await app.request('/api/data/changes', { method: 'POST', headers: json, body })).status).toBe(200)

    const stale = await app.request('/api/data/changes', { method: 'POST', headers: json, body: JSON.stringify({ baseRevisionId: first.data.revision.id, operations: [{ op: 'set_infos', infos: { name: 'X' } }] }) })
    expect(stale.status).toBe(409)
    const conflict = await stale.json()
    expect(conflict.error.reason).toBe('staleData')
    expect(conflict.data.revision.number).toBe(2)
  })

  it('dépose, sert et supprime la photo, refuse un PDF', async () => {
    const { app } = setup()
    const session = cookie(await signup(app, 'photo@a.fr'))
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1])
    expect((await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session }, body: png })).status).toBe(200)
    const served = await app.request('/api/data/photo', { headers: { cookie: session } })
    expect(served.headers.get('content-type')).toBe('image/png')
    expect(served.headers.get('cache-control')).toBe('private, no-store')
    expect((await app.request('/api/data/photo', { method: 'PUT', headers: { cookie: session }, body: Buffer.from('%PDF-1.4') })).status).toBe(400)
    expect((await app.request('/api/data/photo', { method: 'DELETE', headers: { cookie: session } })).status).toBe(204)
    expect((await app.request('/api/data/photo', { headers: { cookie: session } })).status).toBe(404)
  })

  it('isole les fichiers Sources entre comptes', async () => {
    const { app } = setup()
    const camille = cookie(await signup(app, 'c@a.fr'))
    const louis = cookie(await signup(app, 'l@a.fr'))
    const created = await app.request('/api/data/sources', { method: 'POST', headers: { cookie: camille, 'x-file-name': encodeURIComponent('Export LinkedIn.zip') }, body: Buffer.from([0x50, 0x4b, 0x03, 0x04]) })
    expect(created.status).toBe(201)
    const { file } = await created.json()
    expect(file.name).toBe('Export LinkedIn.zip')
    expect((await app.request(`/api/data/sources/${file.id}`, { headers: { cookie: louis } })).status).toBe(404)
    expect((await (await app.request('/api/data/sources', { headers: { cookie: louis } })).json()).files).toEqual([])
    expect((await app.request('/api/data/photo', { headers: {} })).status).toBe(401)
  })
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/server/src/http/data.test.ts`. Attendu : FAIL (404 sur les routes).

- [ ] **Étape 3 : implémenter**

`apps/server/src/http/data.ts` :

```ts
import { z } from 'zod'
import type { Hono } from 'hono'
import type { AuthUser } from '../domain/auth'
import type { AppDatabase } from '../db/database'
import { dataOperationsSchema } from '@flowcv/cv'
import { applyDataChanges, getData, getDataRevision, listDataHistory, restoreData } from '../domain/data'
import { addSourceFile, deletePhoto, deleteSourceFile, getPhoto, listSourceFiles, photoInfo, readSourceFile, setPhoto, type FileDependencies } from '../domain/dataFiles'

type DataEnv = { Variables: { user: AuthUser } }
type ParseBody = <T extends z.ZodType>(c: any, schema: T) => Promise<z.output<T>>

const changesInput = z.object({ baseRevisionId: z.string().min(1), operations: dataOperationsSchema, idempotencyKey: z.string().min(1).optional() })
const restoreInput = z.object({ baseRevisionId: z.string().min(1) })

async function bytesOf(request: Request) {
  return Buffer.from(await request.arrayBuffer())
}

export function mountDataRoutes(app: Hono<DataEnv>, database: AppDatabase, deps: FileDependencies, parseBody: ParseBody) {
  app.get('/api/data', (c) => {
    const user = c.get('user')
    return c.json({ data: getData(database, user), photo: photoInfo(database, user), sourceCount: listSourceFiles(database, user).length })
  })
  app.post('/api/data/changes', async (c) => {
    const input = await parseBody(c, changesInput)
    const result = applyDataChanges(database, c.get('user'), { ...input, author: 'user', via: 'Éditeur web', label: 'Modifications dans la Data' })
    return c.json({ data: result.data, created: result.created }, result.replayed ? 200 : 201)
  })
  app.get('/api/data/revisions', (c) => c.json({ revisions: listDataHistory(database, c.get('user')) }))
  app.get('/api/data/revisions/:id', (c) => c.json({ data: getDataRevision(database, c.get('user'), c.req.param('id')) }))
  app.post('/api/data/revisions/:id/restore', async (c) => {
    const { baseRevisionId } = await parseBody(c, restoreInput)
    return c.json({ data: restoreData(database, c.get('user'), c.req.param('id'), { baseRevisionId }) }, 201)
  })
  app.put('/api/data/photo', async (c) => {
    const row = setPhoto(database, c.get('user'), deps, await bytesOf(c.req.raw))
    return c.json({ photo: { mime: row.mime, size: row.size, updatedAt: row.createdAt } })
  })
  app.get('/api/data/photo', (c) => {
    const photo = getPhoto(database, c.get('user'), deps)
    c.header('Content-Type', photo.mime)
    c.header('Cache-Control', 'private, no-store')
    return c.body(photo.bytes)
  })
  app.delete('/api/data/photo', (c) => {
    deletePhoto(database, c.get('user'), deps)
    return c.body(null, 204)
  })
  app.get('/api/data/sources', (c) => c.json({ files: listSourceFiles(database, c.get('user')) }))
  app.post('/api/data/sources', async (c) => {
    const name = decodeURIComponent(c.req.header('x-file-name') ?? 'fichier')
    return c.json({ file: addSourceFile(database, c.get('user'), deps, { name, bytes: await bytesOf(c.req.raw) }) }, 201)
  })
  app.get('/api/data/sources/:id', (c) => {
    const { file, bytes } = readSourceFile(database, c.get('user'), deps, c.req.param('id'), { markRead: false })
    c.header('Content-Type', file.mime)
    c.header('Cache-Control', 'private, no-store')
    c.header('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`)
    return c.body(bytes)
  })
  app.delete('/api/data/sources/:id', (c) => {
    deleteSourceFile(database, c.get('user'), deps, c.req.param('id'))
    return c.body(null, 204)
  })
}
```

Dans `app.ts`, appeler `mountDataRoutes(app as any, database, exportDependencies, parseBody)` juste avant `app.all('/mcp', …)`. Si le typage de `Hono<Env>` passe sans `as any` (le `user` de `Env` est `AuthUser`), retirer le cast. Un `decodeURIComponent` sur un en-tête mal formé lève une `URIError` : l'entourer d'un `try` qui retombe sur `'fichier'`.

Vérifier la limite de taille du corps : Hono ne limite pas par défaut, et la vérification de taille du domaine suffit (20 Mo). Si le serveur Node (`@hono/node-server`) impose une limite plus basse, l'augmenter à 21 Mo dans `src/index.ts`.

- [ ] **Étape 4 : vérifier puis commit**

Lancer : `npx vitest run apps/server/src/http/data.test.ts`, `npm test`, `npx tsc -b`. Commit : `feat(server): routes HTTP de la Data, de la photo et des sources`.

---

### Tâche 8 : outils MCP de la Data

**Fichiers :**
- Créer : `apps/server/src/mcp/dataTools.ts`, test `apps/server/src/mcp/dataTools.test.ts`
- Modifier : `apps/server/src/mcp/server.ts` (appel de `registerDataTools`), `apps/server/src/mcp/server.test.ts` (liste des outils)
- Dépendance : `npm install fflate@0.8.4 -w apps/server`

| Outil | Entrée | Sortie (texte JSON, sauf image) |
|---|---|---|
| `get_data` | `section?` | `{ revision, infos, entries, photo, sources, link }`, entrées filtrées par rubrique si demandé |
| `apply_data_changes` | `baseRevisionId`, `operations`, `label`, `idempotencyKey?` | `{ revision, created, link }` ; conflit : message + révision courante |
| `set_photo` | `base64` | `{ photo }` |
| `list_data_history` | | `{ revisions }` |
| `restore_data` | `revisionId`, `baseRevisionId` | `{ revision }` |
| `list_source_files` | | `{ files }` |
| `get_source_file` | `fileId`, `entry?` | image : contenu `image` ; PDF : texte extrait ; ZIP sans `entry` : liste des fichiers ; ZIP avec `entry` : contenu texte de ce fichier |

L'agent écrit avec `author: 'agent'` et `via: client` (comme `save_revision`). `get_source_file` marque le fichier comme lu.

- [ ] **Étape 1 : tests qui échouent**

Copier en tête de `dataTools.test.ts` les aides de `server.test.ts` (`setup`, `mcp`, `initialize`, utilisateurs `camille` et `louis` avec `locale: null`), en passant `dataDir: mkdtempSync(join(tmpdir(), 'flowcv-mcp-data-'))`. Ajouter :

```ts
import { zipSync, strToU8 } from 'fflate'

const call = (id: number, name: string, args: Record<string, unknown>) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } })
const text = (body: Record<string, any>) => JSON.parse(body.result.content[0].text)

describe('outils MCP de la Data', () => {
  it('lit puis écrit la Data par lot', async () => {
    const { app, access } = setup()
    const read = text((await mcp(app, access.token, call(1, 'get_data', {}))).body)
    const written = await mcp(app, access.token, call(2, 'apply_data_changes', {
      baseRevisionId: read.revision.id,
      label: 'Import du CV',
      operations: [{ op: 'add_entry', entry: { section: 'experience', fields: { title: 'Dev backend', org: 'Norda Énergie' }, facts: [{ type: 'skill', text: 'Kubernetes', sources: [{ type: 'github', label: 'norda-infra' }] }] } }]
    }))
    const result = text(written.body)
    expect(result.revision.number).toBe(2)
    expect(result.created.facts).toHaveLength(1)
    const section = text((await mcp(app, access.token, call(3, 'get_data', { section: 'experience' }))).body)
    expect(section.entries[0].facts[0].status).toBe('to_verify')
  })

  it('renvoie une erreur lisible sur une base périmée', async () => {
    const { app, access } = setup()
    const response = await mcp(app, access.token, call(1, 'apply_data_changes', { baseRevisionId: 'ancienne', label: 'x', operations: [{ op: 'set_infos', infos: { name: 'Camille' } }] }))
    expect(response.body.result.isError).toBe(true)
    expect(response.body.result.content[0].text).toContain('Révision courante')
  })

  it('lit un fichier du ZIP déposé et le marque comme lu', async () => {
    const { app, access, database } = setup()
    const zip = Buffer.from(zipSync({ 'Positions.csv': strToU8('Company Name,Title\nNorda Énergie,Dev backend\n') }))
    const { addSourceFile } = await import('../domain/dataFiles')
    const file = addSourceFile(database, { id: 'camille', email: 'camille@exemple.fr', name: null, locale: null }, { dataDir: (app as any).__dataDir ?? '' }, { name: 'Profile.zip', bytes: zip })
    const listing = text((await mcp(app, access.token, call(1, 'get_source_file', { fileId: file.id }))).body)
    expect(listing.entries.map((entry: { name: string }) => entry.name)).toEqual(['Positions.csv'])
    const content = await mcp(app, access.token, call(2, 'get_source_file', { fileId: file.id, entry: 'Positions.csv' }))
    expect(content.body.result.content[0].text).toContain('Norda Énergie,Dev backend')
    expect(text((await mcp(app, access.token, call(3, 'list_source_files', {}))).body).files[0].readAt).not.toBeNull()
  })
})
```

Pour le troisième test, ne pas utiliser `(app as any).__dataDir` : faire retourner le `dataDir` par `setup()` et le passer directement à `addSourceFile`.

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/server/src/mcp/dataTools.test.ts`. Attendu : FAIL (outil inconnu).

- [ ] **Étape 3 : implémenter `dataTools.ts`**

```ts
import { z } from 'zod'
import { unzipSync } from 'fflate'
import type { AuthUser } from '../domain/auth'
import { DomainError } from '../domain/errors'
import { extractPdf } from '../render/extract'
import type { AppDatabase } from '../db/database'
import { DATA_SECTIONS, dataOperationsSchema } from '@flowcv/cv'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { applyDataChanges, getData, listDataHistory, restoreData } from '../domain/data'
import { listSourceFiles, photoInfo, readSourceFile, setPhoto, type FileDependencies } from '../domain/dataFiles'

const TEXT_ENTRY = /\.(csv|txt|json|md|html?|xml)$/i
const MAX_TEXT = 200_000

type Context = { database: AppDatabase; user: AuthUser; client: string; webUrl: string; deps: FileDependencies }

const json = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] })

function failure(error: unknown) {
  if (!(error instanceof DomainError)) throw error
  const current = error.details?.data as { revision?: { id: string; number: number } } | undefined
  const suffix = error.code === 'CONFLICT' && current?.revision ? ` Révision courante : ${current.revision.id} (n° ${current.revision.number}). Relis la Data avec get_data.` : ''
  return { content: [{ type: 'text' as const, text: `${error.message}${suffix}` }], isError: true }
}

export function registerDataTools(server: McpServer, context: Context) {
  const { database, user, client, deps } = context
  const link = `${context.webUrl.replace(/\/$/, '')}/data`

  server.registerTool('get_data', {
    description: "Lit la Data du candidat (profil complet, faits avec sources et statut). Un fait to_verify ne doit jamais entrer dans un CV. Facultatif : section pour une seule rubrique.",
    inputSchema: { section: z.enum(DATA_SECTIONS).optional() }
  }, async ({ section }) => {
    try {
      const data = getData(database, user)
      const entries = section ? data.document.entries.filter((entry) => entry.section === section) : data.document.entries
      return json({ revision: data.revision, infos: data.document.infos, entries, photo: photoInfo(database, user), sources: listSourceFiles(database, user).length, link })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('apply_data_changes', {
    description: "Applique un lot d'opérations à la Data en une révision. baseRevisionId vient de get_data. Le statut des faits est calculé par le serveur : sources cv, linkedin, chat, manual, file = confirmé ; github, research = à vérifier. Ne tranche jamais deux sources contradictoires : pose la question.",
    inputSchema: { baseRevisionId: z.string().min(1), label: z.string().trim().min(1), operations: dataOperationsSchema, idempotencyKey: z.string().min(1).optional() }
  }, async ({ baseRevisionId, label, operations, idempotencyKey }) => {
    try {
      const result = applyDataChanges(database, user, { baseRevisionId, label, operations, idempotencyKey, author: 'agent', via: client })
      return json({ revision: result.data.revision, created: result.created, replayed: result.replayed, link })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('set_photo', {
    description: 'Dépose ou remplace la photo du candidat (PNG, JPEG ou WebP, 5 Mo au plus), encodée en base64.',
    inputSchema: { base64: z.string().min(1) }
  }, async ({ base64 }) => {
    try {
      const row = setPhoto(database, user, deps, Buffer.from(base64, 'base64'))
      return json({ photo: { mime: row.mime, size: row.size, updatedAt: row.createdAt } })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('list_data_history', {
    description: 'Liste les révisions de la Data, de la plus récente à la plus ancienne.',
    inputSchema: {}
  }, async () => json({ revisions: listDataHistory(database, user) }))

  server.registerTool('restore_data', {
    description: 'Revient à une révision antérieure de la Data, en créant une nouvelle révision.',
    inputSchema: { revisionId: z.string().min(1), baseRevisionId: z.string().min(1) }
  }, async ({ revisionId, baseRevisionId }) => {
    try {
      return json({ revision: restoreData(database, user, revisionId, { baseRevisionId, author: 'agent', via: client }).revision })
    } catch (error) {
      return failure(error)
    }
  })

  server.registerTool('list_source_files', {
    description: 'Liste les fichiers déposés par le candidat dans la zone Sources (export LinkedIn, PDF, captures), avec la date de dernière lecture.',
    inputSchema: {}
  }, async () => json({ files: listSourceFiles(database, user) }))

  server.registerTool('get_source_file', {
    description: "Lit un fichier de la zone Sources. Image : renvoyée telle quelle. PDF : texte extrait. ZIP : liste des fichiers, puis le contenu texte de celui nommé dans entry (CSV, JSON, TXT…).",
    inputSchema: { fileId: z.string().min(1), entry: z.string().min(1).optional() }
  }, async ({ fileId, entry }) => {
    try {
      const { file, bytes } = readSourceFile(database, user, deps, fileId, { markRead: true })
      if (file.mime.startsWith('image/')) return { content: [{ type: 'image' as const, data: bytes.toString('base64'), mimeType: file.mime }] }
      if (file.mime === 'application/pdf') {
        const { text, pageCount } = await extractPdf(bytes)
        return json({ file, pageCount, text: text.slice(0, MAX_TEXT) })
      }
      const archive = unzipSync(new Uint8Array(bytes))
      if (!entry) return json({ file, entries: Object.entries(archive).filter(([name]) => !name.endsWith('/')).map(([name, content]) => ({ name, size: content.length })) })
      const content = archive[entry]
      if (!content) throw new DomainError('NOT_FOUND', 'fileNotFound', `Le fichier ${entry} est absent de l'archive`)
      if (!TEXT_ENTRY.test(entry)) throw new DomainError('VALIDATION', 'fileTypeNotAllowed', 'Seuls les fichiers texte (CSV, JSON, TXT, MD, HTML, XML) sont lisibles dans une archive')
      return json({ file, entry, text: new TextDecoder().decode(content).slice(0, MAX_TEXT) })
    } catch (error) {
      return failure(error)
    }
  })
}
```

Dans `server.ts`, `createServer` reçoit déjà `database`, `user`, `client`, `webUrl` et `exportDependencies` : ajouter avant `return server` :

```ts
  registerDataTools(server, { database, user, client, webUrl, deps: exportDependencies })
```

Mettre à jour l'attente de `server.test.ts` (« exposes only… ») avec la liste complète, dans l'ordre d'enregistrement : `list_cvs`, `get_cv`, `create_cv`, `create_variant`, `save_revision`, `export_pdf`, `get_data`, `apply_data_changes`, `set_photo`, `list_data_history`, `restore_data`, `list_source_files`, `get_source_file`. Renommer ce test « expose les outils CV et Data ».

- [ ] **Étape 4 : vérifier puis commit**

Lancer : `npx vitest run apps/server/src/mcp`, `npm test`, `npx tsc -b`. Commit : `feat(mcp): outils de lecture et d'écriture de la Data et des sources`.

---

### Tâche 9 : accès à la Data dans l'app (données et requêtes)

**Fichiers :**
- Créer : `apps/web/src/features/data/api.ts`, `apps/web/src/features/data/useData.ts`
- Modifier : `apps/web/src/lib/api.ts` (fonction `upload`)

- [ ] **Étape 1 : `upload` dans `lib/api.ts`**

```ts
export async function upload<T>(path: string, file: Blob, init: { method?: 'POST' | 'PUT'; name?: string } = {}): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/octet-stream' }
  if (init.name) headers['x-file-name'] = encodeURIComponent(init.name)
  return api<T>(path, { method: init.method ?? 'POST', body: file, headers })
}
```

`api()` fusionne déjà `init.headers` après `content-type: application/json`, donc l'en-tête octet-stream l'emporte.

- [ ] **Étape 2 : types et requêtes**

`features/data/api.ts` :

```ts
import type { DataDocument, DataOperation } from '@flowcv/cv'

export type DataRevisionSummary = { id: string; number: number; author: 'user' | 'agent'; via: string; label: string; createdAt: string }
export type DataState = { data: { revision: DataRevisionSummary; document: DataDocument }; photo: { mime: string; size: number; updatedAt: string } | null; sourceCount: number }
export type SourceFile = { id: string; name: string; mime: string; size: number; readAt: string | null; createdAt: string }
export type DataHistoryItem = DataRevisionSummary & { restoredFromNumber: number | null; current: boolean }
export type { DataOperation }
```

`features/data/useData.ts` :

```ts
import { api } from '../../lib/api'
import { ApiError } from '../../lib/api'
import type { DataOperation, DataState } from './api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

export const DATA_KEY = ['data'] as const

export function useData() {
  return useQuery({ queryKey: DATA_KEY, queryFn: () => api<DataState>('/api/data') })
}

export function useDataChanges() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (operations: DataOperation[]) => {
      const current = queryClient.getQueryData<DataState>(DATA_KEY)
      if (!current) throw new Error('Data non chargée')
      return api<{ data: DataState['data'] }>('/api/data/changes', {
        method: 'POST',
        body: JSON.stringify({ baseRevisionId: current.data.revision.id, operations, idempotencyKey: crypto.randomUUID() })
      })
    },
    onSuccess: ({ data }) => queryClient.setQueryData<DataState>(DATA_KEY, (previous) => (previous ? { ...previous, data } : previous)),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) void queryClient.invalidateQueries({ queryKey: DATA_KEY })
    }
  })
}
```

Fusionner les deux imports de `lib/api` en un seul. Les composants affichent l'erreur avec `errorMessage(error, t)` (bloc 0) : le conflit donne « La Data a été modifiée entre-temps… », puis la Data se recharge.

- [ ] **Étape 3 : vérifier puis commit**

`npx tsc -b`. Commit : `feat(web): requêtes de la Data`.

---

### Tâche 10 : page Data (rubriques, entrées, faits)

**Fichiers :**
- Créer : `apps/web/src/features/data/DataPage.tsx`, `SectionNav.tsx`, `EntryCard.tsx`, `FactRow.tsx`, `EntryDialog.tsx`, `FactDialog.tsx`, `sections.ts`
- Modifier : `apps/web/src/routes/App.tsx`, `apps/web/src/styles.css`, `apps/web/src/i18n/fr.ts`, `en.ts`

**Référence visuelle :** [maquettes/Data.dc.html](maquettes/Data.dc.html) (ordinateur) et [maquettes/PhoneData.dc.html](maquettes/PhoneData.dc.html) (téléphone). Reprendre les couleurs du site (`styles.css`) : le fond teinté des faits à vérifier est `#F1E4D2` avec le texte `#6B4A33`, le bouton « Retirer » est en `#8A2F24`.

**Comportement :**

- Routes : `/data` redirige vers `/data/experience` ; `/data/:section` affiche une rubrique ; `/data/a-verifier` affiche tous les faits à vérifier, regroupés par entrée. `/data/informations` et `/data/historique` sont aux tâches 11 et 12.
- Colonne de gauche (`SectionNav`) : « Informations et sources », puis chaque rubrique avec son nombre d'entrées, puis le raccourci « À vérifier · n » (masqué si n = 0), puis « Historique ». Sous 720 px, la colonne devient la liste de la maquette téléphone, affichée seule sur `/data` ; une rubrique ouverte a un lien retour.
- `sections.ts` : l'ordre `DATA_SECTIONS` et, pour chaque rubrique, les champs à afficher dans le formulaire :

```ts
import type { DataSection } from '@flowcv/cv'

type Field = 'title' | 'org' | 'location' | 'start' | 'end' | 'url' | 'description'

export const SECTION_FIELDS: Record<DataSection, Field[]> = {
  profile: ['title', 'description'],
  experience: ['title', 'org', 'location', 'start', 'end', 'description'],
  skill: ['title'],
  soft_skill: ['title'],
  project: ['title', 'url', 'start', 'end', 'description'],
  education: ['title', 'org', 'location', 'start', 'end'],
  language: ['title'],
  interest: ['title'],
  reference: ['title', 'org', 'url', 'description']
}

export const SECTION_SLUGS: Record<DataSection, string> = {
  profile: 'profil', experience: 'experiences', skill: 'competences', soft_skill: 'soft-skills', project: 'projets',
  education: 'formations', language: 'langues', interest: 'centres-interet', reference: 'references'
}
```

  Les URL utilisent les slugs français (comme `/bibliotheque`) ; adapter la redirection de `/data` vers `/data/experiences`.
- `EntryCard` : en-tête (intitulé, organisation, période), date de dernière vérification (« Vérifiée le 12 déc. » ou « Jamais vérifiée »), boutons Modifier, Marquer comme vérifiée, Supprimer (confirmation par la `Modal` existante). Corps repliable avec les faits.
- `FactRow` : pastille de type (Réalisation, Compétence, Contexte), texte, niveau s'il existe (« 4/5 »), statut, pastilles de sources (type traduit + libellé ; lien si `ref` est une URL). Si `to_verify` : fond teinté et boutons « Confirmer » (`confirm_fact`) et « Retirer » (`remove_fact`). Sinon, menu Modifier et Supprimer.
- `EntryDialog` : création ou modification d'une entrée, champs selon `SECTION_FIELDS`. Création : `add_entry` avec `section` courante. Modification : `update_entry`.
- `FactDialog` : type, texte, niveau facultatif. Création : `add_fact` avec la source `{ type: 'manual', label: t('data.source.manualLabel') }` (« Saisie dans flowcv »), donc confirmé. Modification : `update_fact`.
- Chaque action appelle `useDataChanges().mutate([...])` et affiche un toast de succès ou l'erreur traduite.
- Rubrique vide : message « Aucune entrée pour l'instant » et bouton « Ajouter ».

**Clés i18n** (espace `data`), au minimum : titre de page, nom de chaque rubrique, libellés des champs, types de faits, types de sources, statuts, boutons, messages vides, dates de vérification, confirmations, toasts. Chaque clé existe en `fr.ts` et `en.ts`.

- [ ] **Étape 1 : écrire les composants et les routes** selon le comportement ci-dessus.
- [ ] **Étape 2 : vérifier** : `npx tsc -b`, `npm run lint` (aucun texte en dur), `npx vitest run apps/web` (parité des clés). Lancer l'app (`npm run dev` dans `apps/server` et `apps/web`, ou la configuration `run` du projet) avec le compte de démonstration et parcourir les rubriques en 1280 px et 375 px.
- [ ] **Étape 3 : commit** : `feat(web): page Data par rubrique avec faits, sources et statut`.

---

### Tâche 11 : informations, photo et zone Sources

**Fichiers :**
- Créer : `apps/web/src/features/data/DataInfosPage.tsx`, `PhotoCard.tsx`, `SourcesCard.tsx`
- Modifier : `apps/web/src/routes/App.tsx`, `styles.css`, `fr.ts`, `en.ts`

**Référence visuelle :** [maquettes/DataInfos.dc.html](maquettes/DataInfos.dc.html).

**Comportement :**

- Route `/data/informations`.
- `PhotoCard` : aperçu rond de `/api/data/photo?v=<updatedAt>` (le paramètre évite le cache du navigateur), sinon les initiales. Boutons « Ajouter une photo » ou « Remplacer », et « Supprimer ». Champ `input type=file accept="image/png,image/jpeg,image/webp"` caché, envoi par `upload('/api/data/photo', file, { method: 'PUT' })`, puis invalidation de `['data']`.
- Formulaire des informations : nom, titre, e-mail, téléphone, adresse, liens (libellé + URL, ajout et suppression de ligne). Enregistrement par `set_infos` avec tous les champs.
- `SourcesCard` : zone de dépôt (glisser-déposer et bouton « Choisir des fichiers », plusieurs fichiers, `accept=".zip,.pdf,image/png,image/jpeg,image/webp"`), texte d'aide « Export LinkedIn (ZIP), CV en PDF, captures. 20 Mo par fichier. » Chaque fichier est envoyé par `upload('/api/data/sources', file, { name: file.name })`. Liste : nom, taille lisible, date de dépôt, état « Lu par l'agent le … » ou « Pas encore lu », bouton « Supprimer ». Requête `['data', 'sources']` sur `/api/data/sources`.
- Un fichier refusé (type ou taille) affiche l'erreur traduite sous la zone de dépôt, sans bloquer les autres fichiers du lot.

- [ ] **Étape 1 : écrire les composants et la route.**
- [ ] **Étape 2 : vérifier** : `npx tsc -b`, `npm run lint`, parcours manuel en 1280 px et 375 px (dépôt d'une image et d'un ZIP fictif, remplacement de la photo).
- [ ] **Étape 3 : commit** : `feat(web): informations, photo et zone Sources de la Data`.

---

### Tâche 12 : historique de la Data

**Fichiers :**
- Créer : `apps/web/src/features/data/DataHistoryPage.tsx`
- Modifier : `apps/web/src/routes/App.tsx`, `fr.ts`, `en.ts`

**Comportement :**

- Route `/data/historique`. Liste `GET /api/data/revisions` : numéro, auteur (`authorName` du bloc 0 : « Alexandre » ou le client agent), libellé, date longue, mention « Retour à la révision n » si `restoredFromNumber`, badge « Actuelle ».
- Sélectionner une révision affiche sa comparaison avec la révision actuelle : `diffLines(dataToText(ancienne), dataToText(actuelle))` (réutiliser `features/history/diffLines.ts` et la présentation des lignes ajoutées et retirées de `RevisionCompare`, en extrayant un petit composant partagé `DiffView` si la présentation est copiée).
- Bouton « Revenir à cette révision » (confirmation par `Modal`), qui appelle `POST /api/data/revisions/:id/restore` avec la révision actuelle comme base, puis invalide `['data']` et la liste.

- [ ] **Étape 1 : écrire la page et la route.**
- [ ] **Étape 2 : vérifier** : `npx tsc -b`, `npm run lint`, restauration manuelle d'une révision.
- [ ] **Étape 3 : commit** : `feat(web): historique et restauration de la Data`.

---

### Tâche 13 : lien Data dans la navigation

**Fichiers :**
- Modifier : `apps/web/src/components/Shell.tsx`, `styles.css`
- Test : `e2e/account.spec.ts` (test mobile existant de la nav)

- Ordinateur : `Bibliothèque`, `Data`, `Compte`, dans cet ordre. `Data` est actif sur tout chemin qui commence par `/data`.
- Téléphone (moins de 720 px) : l'en-tête garde le logo, la pastille du compte et la déconnexion ; ajouter avant la pastille un bouton rond « Data » (icône de fiches, `aria-label={t('nav.data')}`), de la même taille que la pastille. C'est un ajout à la maquette téléphone, à reporter dans la planche après validation.
- Étendre le test e2e mobile de la nav (375 px) : le lien Data est visible et mène à `/data`.

- [ ] **Étape 1 : implémenter, puis** `npx playwright test e2e/account.spec.ts`.
- [ ] **Étape 2 : commit** : `feat(web): accès à la Data depuis la navigation`.

---

### Tâche 14 : Data fictive des comptes de démonstration

**Fichiers :**
- Créer : `apps/server/src/seed/data.ts`
- Modifier : `apps/server/src/seed/seed.ts`

- Pour Camille Demo : infos (Camille Demo, Développeuse backend, e-mail fictif, Lyon), une expérience « Développeuse backend · Norda Énergie · 2023 à 2025 » avec deux réalisations confirmées (source `cv`), une compétence `Kubernetes` à vérifier (source `github`, `norda-infra`), une formation, une langue avec niveau. Pour Louis Demo : une Data vide.
- `seed()` écrit la révision 1 de la Data seulement si le compte n'en a pas encore (idempotent, comme les CV), en passant par `applyDataOperations` sur `createBlankData()` avec des ids fixes (`seed-camille-…`).
- Test : ajouter dans le test du seed existant (ou créer `seed/data.test.ts`) qu'un double `seed()` laisse une seule révision de Data et que le fait Kubernetes est `to_verify`.

- [ ] **Étape 1 : test, implémentation, `npm test`.**
- [ ] **Étape 2 : commit** : `feat(seed): Data fictive pour le compte de démonstration`.

---

### Tâche 15 : e2e de la Data

**Fichiers :**
- Créer : `e2e/data.spec.ts`

Scénarios (avec `createAccount` et `callMcp` de `e2e/helpers.ts`, données fictives) :

1. **Saisie dans l'app** : ouvrir `/data`, rubrique Expériences, ajouter « Développeuse backend · Norda Énergie », ajouter le fait « Migration vers PostgreSQL » : il apparaît confirmé avec la source « Saisie dans flowcv ».
2. **Écriture par l'agent puis confirmation** : créer un accès agent (comme `agents.spec.ts`), appeler `get_data` puis `apply_data_changes` avec un fait `github`. Dans l'app, le raccourci « À vérifier · 1 » apparaît ; « Confirmer » le fait disparaître du filtre.
3. **Conflit** : `apply_data_changes` avec une base ancienne renvoie `isError` (appel MCP brut, sans `callMcp` qui attend un succès).
4. **Historique** : revenir à la révision 1 vide ; la rubrique Expériences est vide, l'historique montre « Retour à la révision 1 ».
5. **Photo et sources** : déposer une image PNG générée dans le test (`Buffer` d'un PNG 1×1 valide) puis un ZIP créé avec `fflate` ; la source apparaît « Pas encore lue », puis « Lue par l'agent » après `get_source_file`.
6. **Isolation** : un second compte ne voit ni la Data, ni la photo (`GET /api/data/photo` en 404), ni les sources du premier.
7. **Téléphone** : en 375×812, `/data` affiche la liste des rubriques, une rubrique s'ouvre, un fait à vérifier se confirme.
8. **Anglais** : avec `test.use({ locale: 'en-US' })`, `/data` affiche « Experience » et « To verify ».

- [ ] **Étape 1 : écrire les scénarios**, `npx playwright test e2e/data.spec.ts`.
- [ ] **Étape 2 : tout vérifier** : `npm run check` et `npm run e2e`.
- [ ] **Étape 3 : commit** : `test(e2e): parcours complets de la Data`.

---

### Tâche 16 : livrables du bloc et mise en ligne

- [ ] `docs/e06-produit-complet/fonctionnement.md`, section « Bloc 1 » : la Data expliquée simplement (schéma ASCII du document, d'une écriture par lot, d'un conflit, du statut calculé), la photo et la zone Sources, la liste des fichiers impactés.
- [ ] `docs/e06-produit-complet/guide-test.md`, section « Bloc 1 » : prérequis (compte de démonstration, accès agent), scénarios pas à pas (saisie, agent, confirmation, conflit, historique, photo, sources, téléphone, anglais), cas limites (fichier de 21 Mo, PDF en photo, ZIP sans CSV, opération sur une entrée supprimée), checklist.
- [ ] `http/e06-produit-complet.http` : ajouter toutes les routes `/api/data/*` (lecture, lot d'opérations complet avec chaque type d'opération, conflit, historique, restauration, photo, sources), avec variables et cookie chaîné.
- [ ] `CHANGELOG.md` : entrée « Bloc 1 ».
- [ ] Mettre à jour la section MCP du skill `.agents/skills/flowcv-candidature/SKILL.md` : liste des nouveaux outils et règle « un fait à vérifier n'entre jamais dans un CV ». La réécriture complète du skill est le bloc 2.
- [ ] Commit : `docs(e06): fonctionnement, guide de test et requêtes du bloc 1`.
- [ ] **Mise en ligne** (blocs 0 et 1 ensemble) : lire **en entier** `~/.claude/docs/vps-ovh.md` avant toute action sur le serveur. Vérifier que la sauvegarde nocturne copie tout le dossier de données de flowcv, y compris `files/` (photos et sources), et pas seulement la base et les PDF ; sinon l'ajouter dans le dépôt cloudbreak selon la procédure du document. Puis déployer selon ce même document (Dokploy par API, pas de build en parallèle) et vérifier en production : connexion, `/data`, dépôt d'une photo, bascule en anglais, outil `get_data` depuis un agent.
