# Passe 6 · Bloc 0 : socle i18n et document v2, plan d'implémentation

> **Pour les agents d'exécution :** sous-skill obligatoire : `superpowers:subagent-driven-development`. Les étapes utilisent des cases (`- [ ]`) pour le suivi.

**Objectif :** toute l'app est traduite (français par défaut, anglais) et le document de CV passe en version 2 sans casser les CV existants.

**Architecture :** i18n maison, sans dépendance, dans `apps/web/src/i18n/` : dictionnaires typés (l'anglais doit avoir toutes les clés du français), fonction `translate` pure et testée, `I18nProvider` qui garde la langue (compte, sinon `localStorage`, sinon navigateur). Le serveur renvoie un `reason` stable avec chaque erreur, que l'app traduit. Le document v2 ajoute `factIds` aux éléments ; un document v1 est mis à niveau à la lecture, les révisions stockées restent intactes.

**Stack :** TypeScript 7, React 19, react-router 8, react-query 5, Hono 5, Drizzle et SQLite, zod 4, Vitest 5, Playwright 1.65, oxlint.

**Spec :** [design.md](design.md), sections 4 (document v2) et 5 (i18n). Les templates eux-mêmes (table, écrans, outils MCP) sont au bloc 4 : ce bloc pose seulement le versionnement et la mise à niveau.

**Règles pour tous les agents :**
- Pas de tiret cadratin ni demi-cadratin dans le code, les textes et les commits.
- Imports en escalier, du plus court au plus long, comme dans le reste du dépôt.
- Données fictives uniquement (Camille Demo, Louis Demo, Norda Énergie…).
- Chaque commit se termine par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Branche : `passe-6`.

---

## Carte des fichiers

| Fichier | Rôle |
|---|---|
| `packages/cv/src/schema/document.ts` | Schémas v1 et v2, `parseCvDocument` qui met à niveau, `upgradeCvDocument` |
| `packages/cv/src/schema/document.test.ts` | Tests de la mise à niveau |
| `packages/cv/src/schema/fixture.ts`, `apps/server/src/seed/documents.ts` | Passent en `schemaVersion: 2` |
| `apps/server/src/domain/errors.ts` | `DomainError(code, reason, message, details?)` |
| `apps/server/src/domain/*.ts`, `apps/server/src/http/app.ts` | Chaque erreur reçoit son `reason` |
| `apps/server/src/db/schema.ts` + `drizzle/0005_*.sql` | Colonne `users.locale` |
| `apps/server/src/domain/auth.ts` | `locale` dans `AuthUser`, `setLocale` |
| `apps/web/src/i18n/fr.ts`, `en.ts` | Dictionnaires |
| `apps/web/src/i18n/translate.ts` | `translate`, `detectLocale`, types de clés (pur, testé) |
| `apps/web/src/i18n/I18nProvider.tsx` | Contexte React, `useI18n()` |
| `apps/web/src/i18n/translate.test.ts`, `keys.test.ts` | Tests unitaires et parité des clés |
| `scripts/check-i18n.mjs` | Détecteur de textes en dur, appelé par `npm run lint` |
| `apps/web/src/lib/format.ts`, `errors.ts`, `api.ts` | Dates par langue, message d'erreur traduit |
| `apps/web/src/features/**`, `components/**` | Tous les textes passent par `t()` |
| `apps/web/src/features/account/LanguageCard.tsx` | Réglage « Langue de l'interface » |
| `playwright.config.ts`, `e2e/i18n.spec.ts` | Locale `fr-FR` par défaut, passage en anglais |

---

### Tâche 1 : document de CV v2 et mise à niveau

**Fichiers :**
- Modifier : `packages/cv/src/schema/document.ts`
- Modifier : `packages/cv/src/index.ts`
- Test : `packages/cv/src/schema/document.test.ts`

- [ ] **Étape 1 : écrire les tests qui échouent**

Ajouter à la fin de `packages/cv/src/schema/document.test.ts` :

```ts
import { createBlankDocument, parseCvDocument, upgradeCvDocument } from './document'
import { fixtureCvDocument } from './fixture'

describe('document v2', () => {
  it('met à niveau un document v1 explicite ou sans version', () => {
    const v1 = { ...fixtureCvDocument, schemaVersion: 1 }
    const { schemaVersion: _ignored, ...unversioned } = v1

    for (const input of [v1, unversioned]) {
      const parsed = parseCvDocument(input)
      expect(parsed.ok).toBe(true)
      if (parsed.ok) {
        expect(parsed.data.schemaVersion).toBe(2)
        expect(parsed.data.sections).toEqual(fixtureCvDocument.sections)
      }
    }
  })

  it('accepte les factIds sur un élément v2', () => {
    const document = createBlankDocument()
    document.sections.push({ id: 'exp', title: 'Expériences', col: 'main', vis: true, items: [{ h: 'Dev', factIds: ['f1', 'f2'] }] })
    const parsed = parseCvDocument(document)
    expect(parsed.ok && parsed.data.sections[0]?.items[0]?.factIds).toEqual(['f1', 'f2'])
  })

  it('refuse une version inconnue', () => {
    expect(parseCvDocument({ ...fixtureCvDocument, schemaVersion: 3 }).ok).toBe(false)
  })

  it('upgradeCvDocument ne modifie pas son entrée', () => {
    const v1 = structuredClone({ ...fixtureCvDocument, schemaVersion: 1 })
    const upgraded = upgradeCvDocument(v1)
    expect(v1.schemaVersion).toBe(1)
    expect(upgraded.schemaVersion).toBe(2)
  })

  it('crée les documents vierges en v2', () => {
    expect(createBlankDocument().schemaVersion).toBe(2)
  })
})
```

Garder les imports existants du fichier en tête, fusionnés avec ceux-ci.

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run packages/cv/src/schema/document.test.ts`
Attendu : échec, `upgradeCvDocument` n'existe pas.

- [ ] **Étape 3 : implémenter**

Dans `document.ts`, remplacer `itemSchema`, `cvDocumentSchema`, `createBlankDocument` et `parseCvDocument` par :

```ts
const itemSchema = z.object({
  h: z.string().optional(),
  s: z.string().optional(),
  d: z.string().optional(),
  l: z.string().optional(),
  t: z.string().optional(),
  b: z.array(z.string()).optional(),
  k: z.string().optional(),
  factIds: z.array(z.string()).optional()
})

const sectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  col: z.string(),
  vis: z.boolean(),
  items: z.array(itemSchema)
})

const documentBody = {
  header: z.object({ name: z.string(), role: z.string(), contacts: z.string() }),
  layout: layoutSchema,
  sections: z.array(sectionSchema)
}

const cvDocumentV1Schema = z.object({ schemaVersion: z.literal(1).default(1), ...documentBody })

export const cvDocumentSchema = z.object({ schemaVersion: z.literal(2), ...documentBody })

export type CvDocument = z.infer<typeof cvDocumentSchema>

export type CvParseResult =
  | { ok: true; data: CvDocument }
  | { ok: false; issues: { path: (string | number)[]; message: string }[] }

export function createBlankDocument(): CvDocument {
  return {
    schemaVersion: 2,
    header: { name: '', role: '', contacts: '' },
    layout: { ...fixtureCvDocument.layout },
    sections: []
  }
}

type SafeResult = { success: true; data: unknown } | { success: false; error: z.ZodError }

function toResult(parsed: SafeResult): CvParseResult {
  if (parsed.success) return { ok: true, data: parsed.data as CvDocument }
  return {
    ok: false,
    issues: parsed.error.issues.map((issue) => ({
      path: issue.path.filter((part): part is string | number => typeof part !== 'symbol'),
      message: issue.message
    }))
  }
}

function versionOf(input: unknown) {
  return typeof input === 'object' && input !== null ? (input as { schemaVersion?: unknown }).schemaVersion : undefined
}

// v1 → v2 : seuls les factIds facultatifs apparaissent, le contenu ne change pas.
export function upgradeCvDocument(input: unknown): CvDocument {
  const parsed = parseCvDocument(input)
  if (!parsed.ok) throw new Error('Document de CV invalide')
  return parsed.data
}

export function parseCvDocument(input: unknown): CvParseResult {
  const version = versionOf(input)
  if (version === 2) return toResult(cvDocumentSchema.safeParse(input))
  if (version !== undefined && version !== 1) return toResult(cvDocumentSchema.safeParse(input))
  const v1 = cvDocumentV1Schema.safeParse(input)
  if (!v1.success) return toResult(v1)
  return { ok: true, data: { ...structuredClone(v1.data), schemaVersion: 2 } }
}
```

Dans `packages/cv/src/schema/fixture.ts`, passer `schemaVersion: 1` à `schemaVersion: 2`. Dans `packages/cv/src/index.ts`, exporter aussi `upgradeCvDocument`.

- [ ] **Étape 4 : vérifier**

Lancer : `npx vitest run packages/cv` puis `npx tsc -b`
Attendu : tout passe. Si `tsc` signale des documents littéraux en `schemaVersion: 1` (seed, tests), les passer à 2 sauf ceux qui testent volontairement la v1.

- [ ] **Étape 5 : commit**

```bash
git add packages/cv
git commit -m "feat(cv): document v2 avec factIds et mise à niveau des v1"
```

---

### Tâche 2 : serveur et seed en v2, lecture des anciennes révisions

**Fichiers :**
- Modifier : `apps/server/src/seed/documents.ts` (deux `schemaVersion: 1` → `2`)
- Test : `apps/server/src/http/history.test.ts`

`revisions.ts` passe déjà par `parseCvDocument` à l'écriture (`parseDocument`) et à la lecture (`parseStoredDocument`) : la mise à niveau est donc automatique. Cette tâche le prouve par un test.

- [ ] **Étape 1 : test qui échoue ou confirme**

Ajouter dans `history.test.ts`, dans le `describe` existant :

```ts
  it('relit et exporte une révision v1 stockée avant la passe 6', async () => {
    const { app, database } = setup()
    const session = cookie(await signup(app, 'legacy@a.fr'))
    const created = await (await app.request('/api/cvs', { method: 'POST', headers: { cookie: session } })).json() as { cv: { id: string; revision: { id: string } } }
    const legacy = { schemaVersion: 1, header: { name: 'Camille Demo', role: 'Dev', contacts: '' }, layout: (await import('@flowcv/cv')).fixtureCvDocument.layout, sections: [] }
    database.$client.prepare('UPDATE revisions SET document = ? WHERE id = ?').run(JSON.stringify(legacy), created.cv.revision.id)

    const read = await (await app.request(`/api/cvs/${created.cv.id}`, { headers: { cookie: session } })).json() as { cv: { document: { schemaVersion: number; header: { name: string } } } }
    expect(read.cv.document.schemaVersion).toBe(2)
    expect(read.cv.document.header.name).toBe('Camille Demo')

    const stored = database.$client.prepare('SELECT document FROM revisions WHERE id = ?').get(created.cv.revision.id) as { document: string }
    expect(JSON.parse(stored.document).schemaVersion).toBe(1)

    const exported = await app.request(`/api/cvs/${created.cv.id}/revisions/${created.cv.revision.id}/export`, { method: 'POST', headers: { cookie: session } })
    expect(exported.status).toBe(201)
  })
```

Adapter les noms (`setup`, `signup`, `cookie`) à ceux du fichier, qui existent déjà en tête.

- [ ] **Étape 2 : lancer**

Lancer : `npx vitest run apps/server/src/http/history.test.ts`
Attendu : PASS. Si ça échoue, corriger le point de lecture concerné (`getCv`, `getCvAtRevision` dans `cvs.ts`, `exports.ts`) pour qu'il passe par `parseCvDocument`, jamais par `JSON.parse` seul.

- [ ] **Étape 3 : seed**

Passer les deux `schemaVersion: 1` de `apps/server/src/seed/documents.ts` à `2`. Lancer `npm test` : tout passe.

- [ ] **Étape 4 : commit**

```bash
git add apps/server
git commit -m "feat(server): les révisions v1 sont relues et exportées en v2"
```

---

### Tâche 3 : un `reason` stable sur chaque erreur du serveur

**Fichiers :**
- Modifier : `apps/server/src/domain/errors.ts`
- Modifier : tous les `new DomainError(` de `apps/server/src` (hors tests)
- Modifier : `apps/server/src/http/app.ts` (`parseCredentials`, `parseBody`, `onError`)
- Test : `apps/server/src/http/errors.test.ts` (nouveau)

- [ ] **Étape 1 : test qui échoue**

Créer `apps/server/src/http/errors.test.ts` :

```ts
import { createApp } from './app'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

function setup() {
  const database = createDatabase(':memory:')
  databases.push(database)
  return createApp(database, { dataDir: `/tmp/flowcv-errors-${Date.now()}`, render: async () => Buffer.from('') })
}

describe('erreurs HTTP', () => {
  it('renvoie code, reason et message', async () => {
    const app = setup()
    const response = await app.request('/api/me')
    expect(response.status).toBe(401)
    expect(await response.json()).toEqual({ error: { code: 'UNAUTHORIZED', reason: 'sessionRequired', message: 'Une session valide est requise' } })
  })

  it('donne le reason invalidInput aux corps invalides', async () => {
    const app = setup()
    const response = await app.request('/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
    expect(response.status).toBe(400)
    expect((await response.json()).error.reason).toBe('invalidInput')
  })
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/server/src/http/errors.test.ts`
Attendu : FAIL, `reason` absent.

- [ ] **Étape 3 : implémenter**

`errors.ts` :

```ts
export type DomainErrorCode = 'VALIDATION' | 'UNAUTHORIZED' | 'NOT_FOUND' | 'CONFLICT'

export class DomainError extends Error {
  constructor(
    public readonly code: DomainErrorCode,
    public readonly reason: string,
    message: string,
    public readonly details?: Record<string, unknown>
  ) {
    super(message)
    this.name = 'DomainError'
  }
}
```

Puis donner à chaque appel son `reason` selon ce tableau (le message français reste, il sert à l'agent MCP et de secours) :

| Message actuel | reason |
|---|---|
| Ce CV est introuvable | `cvNotFound` |
| Cette révision est introuvable | `revisionNotFound` |
| Le mot de passe doit contenir au moins 5 caractères | `passwordTooShort` |
| Le titre est obligatoire | `titleRequired` |
| Le texte de l'offre est obligatoire | `offerTextRequired` |
| Le document du CV est invalide | `invalidCvDocument` |
| Une session valide est requise | `sessionRequired` |
| Le jeton agent est invalide ou révoqué | `invalidAgentToken` |
| Une autre session a enregistré une révision plus récente. | `staleRevision` |
| Ce lien n'est plus valable… | `invalidResetLink` |
| Le mot de passe actuel est incorrect | `wrongCurrentPassword` |
| Le client agent est invalide | `invalidAgentClient` |
| E-mail ou mot de passe incorrect | `wrongCredentials` |
| Cet accès est introuvable | `accessNotFound` |
| Le CV de base sert de point de départ… | `baseCvHasVariants` |
| Cette adresse est déjà utilisée / Cette adresse e-mail est déjà utilisée | `emailTaken` |
| Validation zod dans `parseCredentials` et `parseBody` | `invalidInput` |

Exemple : `throw new DomainError('NOT_FOUND', 'cvNotFound', 'Ce CV est introuvable')`. Vérifier qu'il n'en reste aucun à trois arguments de l'ancienne forme : `grep -rn "new DomainError('[A-Z_]*', '[A-Z]" apps/server/src` ne doit rien trouver (un reason commence par une minuscule).

Dans `app.ts`, `onError` :

```ts
    if (error instanceof DomainError) {
      const body = { error: { code: error.code, reason: error.reason, message: error.message }, ...error.details }
      return c.json(body, errorStatuses[error.code])
    }
    const body = { error: { code: 'INTERNAL', reason: 'internal', message: 'Une erreur interne est survenue' } }
```

Dans `mcp/server.ts`, la réponse 401 `unauthorized()` ajoute `reason: 'agentTokenRequired'`. Mettre à jour l'attente du test MCP existant (`expect(missing.body).toEqual(...)`) en conséquence.

- [ ] **Étape 4 : vérifier**

Lancer : `npm test` et `npx tsc -b`
Attendu : tout passe. Les tests existants qui comparent `error` avec `toEqual` doivent inclure le `reason`.

- [ ] **Étape 5 : commit**

```bash
git add apps/server
git commit -m "feat(server): un reason stable sur chaque erreur pour la traduction"
```

---

### Tâche 4 : langue du compte

**Fichiers :**
- Modifier : `apps/server/src/db/schema.ts`, générer `apps/server/drizzle/0005_*.sql`
- Modifier : `apps/server/src/domain/auth.ts`, `apps/server/src/http/app.ts`
- Test : `apps/server/src/http/locale.test.ts` (nouveau)

- [ ] **Étape 1 : test qui échoue**

```ts
import { createApp } from './app'
import { createDatabase } from '../db/database'
import { afterEach, describe, expect, it } from 'vitest'

const databases: ReturnType<typeof createDatabase>[] = []
afterEach(() => databases.splice(0).forEach((database) => database.$client.close()))

async function session() {
  const database = createDatabase(':memory:')
  databases.push(database)
  const app = createApp(database, { dataDir: `/tmp/flowcv-locale-${Date.now()}`, render: async () => Buffer.from('') })
  const signup = await app.request('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'langue@a.fr', password: 'abcde' }) })
  return { app, cookie: signup.headers.get('set-cookie')?.split(';')[0] ?? '' }
}

describe('langue du compte', () => {
  it('suit le navigateur par défaut puis garde le choix', async () => {
    const { app, cookie } = await session()
    expect((await (await app.request('/api/me', { headers: { cookie } })).json()).user.locale).toBeNull()

    const saved = await app.request('/api/me/locale', { method: 'PUT', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ locale: 'en' }) })
    expect(saved.status).toBe(200)
    expect((await (await app.request('/api/me', { headers: { cookie } })).json()).user.locale).toBe('en')
  })

  it('refuse une langue inconnue', async () => {
    const { app, cookie } = await session()
    const response = await app.request('/api/me/locale', { method: 'PUT', headers: { cookie, 'content-type': 'application/json' }, body: JSON.stringify({ locale: 'de' }) })
    expect(response.status).toBe(400)
  })
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/server/src/http/locale.test.ts`. Attendu : FAIL.

- [ ] **Étape 3 : implémenter**

`schema.ts`, table `users` : ajouter `locale: text('locale'),`. Puis :

```bash
npm run db:generate -w apps/server
```

Attendu : un fichier `apps/server/drizzle/0005_*.sql` contenant `ALTER TABLE \`users\` ADD \`locale\` text;`.

`auth.ts` :

```ts
export type AuthUser = Pick<User, 'id' | 'email' | 'name' | 'locale'>
export const LOCALES = ['fr', 'en'] as const
export type Locale = (typeof LOCALES)[number]

export function setLocale(db: AppDatabase, user: AuthUser, locale: Locale | null) {
  db.update(users).set({ locale }).where(eq(users.id, user.id)).run()
  return { ...user, locale }
}
```

Ajouter `locale: users.locale` au `select` de `getSessionUser`, et `locale: null` (ou la valeur lue) partout où un `AuthUser` est construit (`signup`, `login`, `updateProfile`). Les tests qui construisent un `AuthUser` à la main (par exemple `mcp/server.test.ts`) ajoutent `locale: null`.

`app.ts` :

```ts
const localeInput = z.object({ locale: z.enum(LOCALES).nullable() })
// …
  app.put('/api/me/locale', async (c) => {
    const { locale } = await parseBody(c, localeInput)
    return c.json({ user: setLocale(database, c.get('user'), locale) })
  })
```

- [ ] **Étape 4 : vérifier**

Lancer : `npm test` et `npx tsc -b`. Attendu : tout passe.

- [ ] **Étape 5 : commit**

```bash
git add apps/server
git commit -m "feat(server): langue de l'interface rattachée au compte"
```

---

### Tâche 5 : noyau i18n de l'app

**Fichiers :**
- Créer : `apps/web/src/i18n/fr.ts`, `en.ts`, `translate.ts`, `I18nProvider.tsx`
- Test : `apps/web/src/i18n/translate.test.ts`, `apps/web/src/i18n/keys.test.ts`
- Modifier : `apps/web/src/main.tsx`, `apps/web/src/lib/types.ts`

- [ ] **Étape 1 : tests qui échouent**

`translate.test.ts` :

```ts
import { describe, expect, it } from 'vitest'
import { detectLocale, translate } from './translate'

const messages = {
  hello: 'Bonjour {name}',
  cvs: { one: '{count} CV', other: '{count} CV' },
  variants: { one: '{count} variante', other: '{count} variantes' }
}

describe('translate', () => {
  it('remplace les variables', () => {
    expect(translate(messages, 'fr', 'hello', { name: 'Camille' })).toBe('Bonjour Camille')
  })
  it('choisit la forme plurielle avec count', () => {
    expect(translate(messages, 'fr', 'variants', { count: 1 })).toBe('1 variante')
    expect(translate(messages, 'fr', 'variants', { count: 3 })).toBe('3 variantes')
  })
  it('rend la clé quand elle manque', () => {
    expect(translate(messages, 'fr', 'absent' as never)).toBe('absent')
  })
})

describe('detectLocale', () => {
  it('préfère le choix du compte, puis le stockage, puis le navigateur', () => {
    expect(detectLocale({ account: 'en', stored: 'fr', browser: ['fr-FR'] })).toBe('en')
    expect(detectLocale({ account: null, stored: 'en', browser: ['fr-FR'] })).toBe('en')
    expect(detectLocale({ account: null, stored: null, browser: ['en-GB', 'fr'] })).toBe('en')
    expect(detectLocale({ account: null, stored: null, browser: ['de-DE'] })).toBe('fr')
  })
})
```

`keys.test.ts` :

```ts
import { en } from './en'
import { fr } from './fr'
import { describe, expect, it } from 'vitest'

function keys(node: object, prefix = ''): string[] {
  return Object.entries(node).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${prefix}${key}`] : keys(value as object, `${prefix}${key}.`))
}

describe('dictionnaires', () => {
  it('ont exactement les mêmes clés en français et en anglais', () => {
    expect(keys(en).sort()).toEqual(keys(fr).sort())
  })
  it("n'ont aucune traduction vide", () => {
    for (const dictionary of [fr, en]) {
      const empty = keys(dictionary).filter((key) => !key.split('.').reduce<any>((node, part) => node[part], dictionary).trim())
      expect(empty).toEqual([])
    }
  })
})
```

- [ ] **Étape 2 : vérifier l'échec**

Lancer : `npx vitest run apps/web/src/i18n`. Attendu : FAIL, modules absents.

- [ ] **Étape 3 : implémenter**

`translate.ts` :

```ts
export type Locale = 'fr' | 'en'
export const LOCALES: Locale[] = ['fr', 'en']

type Plural = { one: string; other: string }
type Tree = { [key: string]: string | Plural | Tree }

export type Widen<T> = { [K in keyof T]: T[K] extends string ? string : Widen<T[K]> }

export type MessageKey<T, P extends string = ''> = {
  [K in keyof T & string]: T[K] extends string
    ? `${P}${K}`
    : T[K] extends Plural
      ? `${P}${K}`
      : MessageKey<T[K], `${P}${K}.`>
}[keyof T & string]

export type Vars = Record<string, string | number>

function lookup(messages: Tree, key: string) {
  return key.split('.').reduce<unknown>((node, part) => (node && typeof node === 'object' ? (node as Tree)[part] : undefined), messages)
}

function isPlural(node: unknown): node is Plural {
  return typeof node === 'object' && node !== null && 'one' in node && 'other' in node
}

export function translate(messages: Tree, locale: Locale, key: string, vars: Vars = {}) {
  const node = lookup(messages, key)
  let text: string
  if (typeof node === 'string') text = node
  else if (isPlural(node)) text = new Intl.PluralRules(locale).select(Number(vars.count ?? 0)) === 'one' ? node.one : node.other
  else return key
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match))
}

export function detectLocale(input: { account: Locale | null; stored: string | null; browser: readonly string[] }): Locale {
  if (input.account) return input.account
  if (input.stored === 'fr' || input.stored === 'en') return input.stored
  for (const language of input.browser) {
    const base = language.slice(0, 2).toLowerCase()
    if (base === 'fr' || base === 'en') return base
  }
  return 'fr'
}
```

Attention : la règle de pluriel du français met 0 et 1 au singulier, celle de l'anglais met 0 au pluriel. C'est voulu.

`fr.ts` (point de départ, enrichi à chaque tâche de conversion) :

```ts
export const fr = {
  common: {
    save: 'Enregistrer',
    cancel: 'Annuler',
    close: 'Fermer',
    delete: 'Supprimer',
    retry: 'Réessayer',
    loading: 'Chargement…'
  },
  nav: {
    library: 'Bibliothèque',
    data: 'Data',
    account: 'Compte',
    myAccount: 'Mon compte',
    logout: 'Se déconnecter'
  },
  errors: {
    network: 'Le serveur ne répond pas',
    unknown: 'Une erreur est survenue',
    internal: 'Une erreur interne est survenue',
    invalidInput: 'Données invalides',
    cvNotFound: 'Ce CV est introuvable',
    revisionNotFound: 'Cette révision est introuvable',
    passwordTooShort: 'Le mot de passe doit contenir au moins 5 caractères',
    titleRequired: 'Le titre est obligatoire',
    offerTextRequired: "Le texte de l'offre est obligatoire",
    invalidCvDocument: 'Le document du CV est invalide',
    sessionRequired: 'Une session valide est requise',
    invalidAgentToken: 'Le jeton agent est invalide ou révoqué',
    agentTokenRequired: 'Un jeton agent est requis',
    staleRevision: 'Une autre session a enregistré une révision plus récente.',
    invalidResetLink: "Ce lien n'est plus valable. Demande un nouveau lien.",
    wrongCurrentPassword: 'Le mot de passe actuel est incorrect',
    invalidAgentClient: 'Le client agent est invalide',
    wrongCredentials: 'E-mail ou mot de passe incorrect',
    accessNotFound: 'Cet accès est introuvable',
    baseCvHasVariants: "Le CV de base sert de point de départ à tes variantes. Supprime d'abord les variantes.",
    emailTaken: 'Cette adresse e-mail est déjà utilisée'
  },
  author: {
    me: 'Alexandre'
  }
}

export type Messages = import('./translate').Widen<typeof fr>
```

Note : `author.me` reprend le comportement actuel de `authorName` (le nom affiché pour les révisions faites dans l'éditeur). Ne pas le transformer en nom du compte dans ce bloc.

`en.ts` : même arbre, typé `Messages`, en anglais :

```ts
import type { Messages } from './fr'

export const en: Messages = {
  common: { save: 'Save', cancel: 'Cancel', close: 'Close', delete: 'Delete', retry: 'Try again', loading: 'Loading…' },
  nav: { library: 'Library', data: 'Data', account: 'Account', myAccount: 'My account', logout: 'Log out' },
  errors: {
    network: 'The server is not responding',
    unknown: 'Something went wrong',
    internal: 'An internal error occurred',
    invalidInput: 'Invalid data',
    cvNotFound: 'This CV cannot be found',
    revisionNotFound: 'This revision cannot be found',
    passwordTooShort: 'The password must be at least 5 characters long',
    titleRequired: 'The title is required',
    offerTextRequired: 'The job offer text is required',
    invalidCvDocument: 'The CV document is invalid',
    sessionRequired: 'Please log in again',
    invalidAgentToken: 'The agent token is invalid or revoked',
    agentTokenRequired: 'An agent token is required',
    staleRevision: 'Another session saved a newer revision.',
    invalidResetLink: 'This link is no longer valid. Ask for a new one.',
    wrongCurrentPassword: 'The current password is incorrect',
    invalidAgentClient: 'The agent client is invalid',
    wrongCredentials: 'Wrong email or password',
    accessNotFound: 'This access cannot be found',
    baseCvHasVariants: 'The base CV is the starting point of your variants. Delete the variants first.',
    emailTaken: 'This email address is already in use'
  },
  author: { me: 'Alexandre' }
}
```

`I18nProvider.tsx` :

```tsx
import { en } from './en'
import { fr, type Messages } from './fr'
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { detectLocale, translate, type Locale, type MessageKey, type Vars } from './translate'

const STORAGE_KEY = 'flowcv.locale'
const dictionaries: Record<Locale, Messages> = { fr, en }

export type TranslationKey = MessageKey<Messages>

type I18nValue = {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: TranslationKey, vars?: Vars) => string
  formatDate: (iso: string, style: 'short' | 'long') => string
}

const I18nContext = createContext<I18nValue | null>(null)

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    detectLocale({ account: null, stored: readStored(), browser: navigator.languages ?? [navigator.language] }))

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // stockage indisponible : la langue reste valable pour la session
    }
  }, [])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const value = useMemo<I18nValue>(() => {
    const tag = locale === 'fr' ? 'fr-FR' : 'en-GB'
    const short = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'short' })
    const long = new Intl.DateTimeFormat(tag, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })
    return {
      locale,
      setLocale,
      t: (key, vars) => translate(dictionaries[locale], locale, key, vars),
      formatDate: (iso, style) => (style === 'short' ? short : long).format(new Date(iso))
    }
  }, [locale, setLocale])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n doit être utilisé sous I18nProvider')
  return value
}
```

`main.tsx` : envelopper par `I18nProvider`, à l'extérieur de `QueryClientProvider`.

`lib/types.ts` : `export type User = { id: string; email: string; name: string | null; locale: 'fr' | 'en' | null }`.

Si un fichier `.tsx` d'un test `vitest` n'est pas pris en charge par la configuration actuelle, garder les tests sur `translate.ts` et les dictionnaires uniquement (pas de rendu React en test unitaire).

- [ ] **Étape 4 : vérifier**

Lancer : `npx vitest run apps/web/src/i18n` puis `npx tsc -b`. Attendu : PASS.

- [ ] **Étape 5 : commit**

```bash
git add apps/web/src/i18n apps/web/src/main.tsx apps/web/src/lib/types.ts
git commit -m "feat(web): noyau i18n (dictionnaires fr et en, provider, pluriels)"
```

---

### Tâche 6 : détecteur de textes en dur

**Fichiers :**
- Créer : `scripts/check-i18n.mjs`
- Test : `scripts/check-i18n.test.mjs` n'est pas nécessaire ; le script se vérifie sur un fichier d'exemple à l'étape 2.

oxlint 1.97 n'a pas de règle `jsx-no-literals`. Ce script la remplace et sera branché sur `npm run lint` à la tâche 12.

- [ ] **Étape 1 : écrire le script**

```js
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'

const roots = process.argv.slice(2).length ? process.argv.slice(2) : ['apps/web/src']
const LETTER = /[A-Za-zÀ-ÿ]/
// Texte entre deux balises JSX : >Bonjour<, en ignorant les expressions {…}.
const JSX_TEXT = />([^<>{}]*[A-Za-zÀ-ÿ][^<>{}]*)</g
// Attributs lus par l'utilisateur ou un lecteur d'écran.
const ATTRIBUTE = /\b(aria-label|placeholder|title|alt|label)="([^"]*)"/g
// Ligne explicitement exemptée (noms propres, marque).
const ALLOW = 'i18n-ignore'

function files(path) {
  if (statSync(path).isDirectory()) return readdirSync(path).flatMap((name) => files(join(path, name)))
  return path.endsWith('.tsx') && !path.endsWith('.test.tsx') ? [path] : []
}

const problems = []
for (const file of roots.flatMap(files)) {
  readFileSync(file, 'utf8').split('\n').forEach((line, index) => {
    if (line.includes(ALLOW)) return
    for (const match of line.matchAll(JSX_TEXT)) {
      const text = match[1].trim()
      if (text && LETTER.test(text) && !text.startsWith('//')) problems.push(`${relative('.', file)}:${index + 1} texte « ${text} »`)
    }
    for (const match of line.matchAll(ATTRIBUTE)) {
      if (LETTER.test(match[2])) problems.push(`${relative('.', file)}:${index + 1} ${match[1]}="${match[2]}"`)
    }
  })
}

if (problems.length) {
  console.error(`Textes en dur à passer par t() (${problems.length}) :\n${problems.join('\n')}`)
  process.exit(1)
}
```

Limite connue et acceptée : un texte JSX réparti sur plusieurs lignes n'est vu que si une ligne contient `>texte<`. Les tâches de conversion relisent donc aussi les composants à l'œil.

- [ ] **Étape 2 : vérifier qu'il détecte**

Lancer : `node scripts/check-i18n.mjs apps/web/src/components`
Attendu : code de sortie 1 et une liste (par exemple `Shell.tsx` avec « Bibliothèque », « Se déconnecter »). C'est le point de départ des tâches suivantes.

- [ ] **Étape 3 : commit**

```bash
git add scripts/check-i18n.mjs
git commit -m "chore(i18n): détecteur de textes en dur dans les composants"
```

---

### Tâches 7 à 11 : convertir les écrans

Chaque tâche suit la même méthode, sur son périmètre :

1. Lancer `node scripts/check-i18n.mjs <dossiers>` pour lister les textes.
2. Relire aussi chaque fichier du périmètre : textes sur plusieurs lignes, chaînes dans le code (`toast('…')`, `throw`, titres de page, `confirm`), textes d'accessibilité.
3. Ajouter les clés dans `fr.ts` sous un espace de noms propre à la fonctionnalité (`auth`, `library`, `editor`, `history`, `revision`, `account`, `shell`), puis la traduction dans `en.ts`. Le texte français est repris **à l'identique**, pour que les tests e2e existants en français passent sans retouche.
4. Remplacer dans les composants par `const { t } = useI18n()` et `t('library.title')`. Pour les dates, utiliser `formatDate` de `useI18n()` au lieu de `formatShortDate` et `formatLongDate`.
5. Les noms propres et la marque restent en dur avec un commentaire `{/* i18n-ignore */}` ou `// i18n-ignore` sur la ligne (par exemple « flowcv », « Claude Code », « Codex »).
6. Vérifier : `node scripts/check-i18n.mjs <dossiers>` sort en 0, `npx vitest run apps/web/src/i18n` passe (parité des clés), `npx tsc -b` passe.
7. Lancer les e2e du périmètre (`npx playwright test e2e/<spec>`), qui doivent passer sans modification. Avant la tâche 12, la locale des tests n'est pas forcée : ajouter dès la tâche 7 `locale: 'fr-FR'` dans `use` de `playwright.config.ts` (voir tâche 12, étape 1) pour que le navigateur de test soit en français.
8. Commit : `feat(i18n): traduire <périmètre>`.

Exemple de conversion (`Shell.tsx`) :

```tsx
import { api } from '../lib/api'
import type { User } from '../lib/types'
import { useI18n } from '../i18n/I18nProvider'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'

export function Shell({ children, user }: { children: React.ReactNode; user: User }) {
  const { t } = useI18n()
  // …
          <Link aria-current={inLibrary ? 'page' : undefined} className={inLibrary ? 'on' : undefined} to="/bibliotheque">{t('nav.library')}</Link>
          <NavLink className={({ isActive }) => (isActive ? 'on' : undefined)} to="/compte">{t('nav.account')}</NavLink>
  // …
          {t('nav.logout')}
```

Ne pas ajouter le lien « Data » dans la nav : il arrive au bloc 1, tâche 11.

| Tâche | Périmètre |
|---|---|
| 7 | `apps/web/src/components`, `apps/web/src/lib` (format, errors, api) |
| 8 | `features/auth` |
| 9 | `features/library`, `features/cv` |
| 10 | `features/editor` |
| 11 | `features/history`, `features/revision`, `features/account` (+ réglage de langue) |

**Précisions pour la tâche 7 (`lib`) :**

`lib/api.ts` : `NetworkError` et le message de secours ne doivent plus contenir de français codé en dur visible : garder `new NetworkError('network')`, et `ApiError` reçoit un champ `reason` :

```ts
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    public readonly reason: string,
    message: string,
    public readonly body?: unknown
  ) {
    super(message)
  }
}
// dans api() :
    const reason = body?.error?.reason ?? 'unknown'
    throw new ApiError(response.status, code, reason, message, body)
```

`lib/errors.ts` ajoute :

```ts
import { ApiError, NetworkError } from './api'
import type { TranslationKey } from '../i18n/I18nProvider'

export function errorMessage(error: unknown, t: (key: TranslationKey) => string) {
  if (error instanceof NetworkError) return t('errors.network')
  if (error instanceof ApiError) {
    const key = `errors.${error.reason}` as TranslationKey
    const text = t(key)
    return text === key ? error.message : text
  }
  return t('errors.unknown')
}
```

Puis remplacer tous les affichages de `error.message` dans l'app par `errorMessage(error, t)` (rechercher `\.message` dans `apps/web/src/features` et `components`).

`lib/format.ts` : supprimer `formatShortDate` et `formatLongDate` une fois leurs usages remplacés par `formatDate` ; `authorName` prend `t` : `(revision, t) => revision.author === 'agent' ? revision.via : t('author.me')`.

**Précisions pour la tâche 11 (réglage de langue) :**

Créer `apps/web/src/features/account/LanguageCard.tsx`, placé dans `AccountPage` entre la carte mot de passe et `AgentAccess`, conforme à la maquette [maquettes/Account.dc.html](maquettes/Account.dc.html) (section « Langue de l'interface », deux options Français et English, phrase « La langue d'un CV se règle dans son template. ») :

```tsx
import { api } from '../../lib/api'
import type { User } from '../../lib/types'
import { useI18n } from '../../i18n/I18nProvider'
import type { Locale } from '../../i18n/translate'
import { useMutation, useQueryClient } from '@tanstack/react-query'

const OPTIONS: { value: Locale; label: string }[] = [
  { value: 'fr', label: 'Français' }, // i18n-ignore
  { value: 'en', label: 'English' } // i18n-ignore
]

export function LanguageCard() {
  const { locale, setLocale, t } = useI18n()
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (next: Locale) => api<{ user: User }>('/api/me/locale', { method: 'PUT', body: JSON.stringify({ locale: next }) }),
    onSuccess: ({ user }) => queryClient.setQueryData(['me'], { user })
  })

  return (
    <section className="card language-card">
      <div>
        <h2>{t('account.language.title')}</h2>
        <p className="mut">{t('account.language.hint')}</p>
      </div>
      <div className="seg" role="radiogroup" aria-label={t('account.language.title')}>
        {OPTIONS.map((option) => (
          <button
            aria-checked={locale === option.value}
            className={locale === option.value ? 'on' : undefined}
            key={option.value}
            onClick={() => {
              setLocale(option.value)
              save.mutate(option.value)
            }}
            role="radio"
            type="button"
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  )
}
```

Le libellé `aria-label={t(…)}` n'est pas un littéral : le détecteur l'ignore. Si une classe `seg` n'existe pas dans `styles.css`, reprendre le style du sélecteur segmenté de l'éditeur (`LayoutPanel`) et l'ajouter.

Enfin, dans `RequireSession.tsx`, appliquer la langue du compte dès qu'elle est connue :

```tsx
  const { locale, setLocale } = useI18n()
  const accountLocale = query.data?.user.locale ?? null
  useEffect(() => {
    if (accountLocale && accountLocale !== locale) setLocale(accountLocale)
  }, [accountLocale, locale, setLocale])
```

---

### Tâche 12 : e2e en anglais et branchement du lint

**Fichiers :**
- Modifier : `playwright.config.ts`, `package.json` (racine)
- Créer : `e2e/i18n.spec.ts`

- [ ] **Étape 1 : locale française par défaut dans les e2e**

Dans `playwright.config.ts`, `use: { baseURL: 'http://127.0.0.1:5173', ...devices['Desktop Chrome'], locale: 'fr-FR' }`. Si une tâche précédente l'a déjà fait, ne rien changer.

- [ ] **Étape 2 : écrire le test**

```ts
import { expect, test } from '@playwright/test'
import { createAccount } from './helpers'

test.describe('interface en anglais', () => {
  test.use({ locale: 'en-US' })

  test("suit la langue du navigateur et traduit les parcours principaux", async ({ page }) => {
    await page.goto('/connexion')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await createAccount(page)
    await expect(page.getByRole('link', { name: 'Library' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible()
    await page.getByRole('link', { name: 'Account' }).click()
    await expect(page.getByRole('radio', { name: 'English' })).toHaveAttribute('aria-checked', 'true')
  })

  test('garde le français choisi dans Compte après rechargement', async ({ page }) => {
    await createAccount(page)
    await page.goto('/compte')
    await page.getByRole('radio', { name: 'Français' }).click()
    await expect(page.getByRole('link', { name: 'Bibliothèque' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('link', { name: 'Bibliothèque' })).toBeVisible()
  })
})
```

Vérifier la signature de `createAccount` dans `e2e/helpers.ts` : si elle attend des libellés français (bouton « Créer mon compte »), lui faire utiliser des sélecteurs indépendants de la langue (`page.locator('form button[type=submit]')`, champs par `name` ou `type`).

Ajouter dans ce fichier un parcours anglais plus complet si les tests précédents laissent un écran principal non couvert : créer un CV depuis la bibliothèque, ouvrir l'éditeur, ouvrir l'historique, en vérifiant un titre anglais sur chaque écran.

- [ ] **Étape 3 : brancher le détecteur sur le lint**

Dans le `package.json` racine : `"lint": "oxlint apps packages e2e playwright.config.ts && node scripts/check-i18n.mjs"`.

- [ ] **Étape 4 : tout vérifier**

Lancer : `npm run check` puis `npm run e2e`
Attendu : tout passe, y compris `e2e/i18n.spec.ts` et l'e2e mobile de la nav.

- [ ] **Étape 5 : commit**

```bash
git add playwright.config.ts package.json e2e
git commit -m "test(i18n): parcours en anglais et lint des textes en dur"
```

---

### Tâche 13 : livrables du bloc

- [ ] Créer `docs/e06-produit-complet/fonctionnement.md` (section « Bloc 0 ») : comment une langue est choisie (schéma ASCII compte → stockage → navigateur), comment ajouter un texte, comment marche le détecteur, la mise à niveau v1 → v2. Style simple, comme les `fonctionnement.md` des passes précédentes.
- [ ] Créer `docs/e06-produit-complet/guide-test.md` (section « Bloc 0 ») : prérequis, scénarios (bascule de langue dans Compte, navigateur en anglais, erreur traduite en anglais avec un mauvais mot de passe, CV ancien qui s'ouvre et s'exporte), checklist.
- [ ] Créer `http/e06-produit-complet.http` : `PUT /api/me/locale` (fr, en, null, valeur invalide), `GET /api/me`, une erreur pour voir le `reason`. Reprendre la structure (variables, connexion et cookie chaîné) de `http/` existants.
- [ ] Ajouter une entrée « Bloc 0 » au `CHANGELOG.md` sous une section passe 6.
- [ ] Commit : `docs(e06): fonctionnement, guide de test et requêtes du bloc 0`.
