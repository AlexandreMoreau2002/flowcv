# Passe 6 · Le produit complet

## Bloc 0 · Le socle (langues et documents v2)

Le bloc 0 prépare le terrain pour la suite de la passe 6. Il pose trois fondations :

1. **Deux langues.** L'interface existe en français et en anglais. Chaque compte peut choisir sa langue.
2. **Des erreurs traduites.** Le serveur ne renvoie plus seulement une phrase en français : il ajoute une étiquette stable (`reason`) que l'app web traduit.
3. **Le CV passe en version 2.** Les anciens CV (v1) restent lisibles et exportables ; ils sont relus comme des v2 sans rien perdre.

### Comme si tu avais 8 ans

**La langue.** Imagine un restaurant qui a deux cartes, une en français et une en anglais. Au début, le serveur regarde ta façon de parler (la langue de ton navigateur) et te tend la bonne carte. Si tu dis « je préfère la carte anglaise », il le note sur ta fiche client (ton compte). La prochaine fois, même depuis un autre téléphone, il te tend directement la carte anglaise.

**Les erreurs.** Avant, quand quelque chose n'allait pas, la cuisine criait une phrase toute faite en français. Maintenant, elle tend un petit ticket avec un code (« mauvais mot de passe »). La salle lit le code et l'explique dans ta langue. Si le code est inconnu de la salle, elle lit la phrase française de la cuisine plutôt que de ne rien dire.

**La mise à niveau.** Un vieux CV, c'est un cahier avec l'ancienne couverture (v1). La nouvelle couverture (v2) a une petite poche en plus pour des étiquettes (`factIds`), vides pour l'instant. Quand on ouvre un vieux cahier, on change la couverture au vol : les pages, elles, ne bougent pas. Le cahier d'origine, rangé dans l'historique, n'est jamais réécrit.

### Flux 1 · Choisir la langue

Ordre de priorité, du plus fort au plus faible :

```text
[1. Langue du compte]   users.locale ('fr' ou 'en', null = pas de choix)
        │ vide ?
        ▼
[2. Dernier choix local] localStorage « flowcv.locale »
        │ vide ?
        ▼
[3. Langue du navigateur] navigator.languages (fr ou en, sinon suivant)
        │ rien de connu ?
        ▼
[4. Français]

Page Compte > carte « Langue » : clic sur English
   ├─ 1. le cache ['me'] est mis à jour tout de suite (sinon RequireSession
   │      ré-appliquerait l'ancienne langue du compte)
   ├─ 2. l'interface change et localStorage est écrit
   └─ 3. PUT /api/me/locale { "locale": "en" }  → users.locale = 'en'

Autre appareil, nouvelle session, pas de localStorage :
   GET /api/me → user.locale = 'en' → RequireSession applique l'anglais
```

Avant la connexion (pages de connexion, mot de passe oublié), seuls les niveaux 2 à 4 existent : le compte n'est pas encore connu.

### Flux 2 · Une erreur serveur traduite

```text
Action : connexion avec un mauvais mot de passe
   │
   ▼
POST /api/auth/login
   │  domaine : throw new DomainError('UNAUTHORIZED', 'wrongCredentials', 'E-mail ou mot de passe incorrect')
   ▼
Réponse 401
   { "error": { "code": "UNAUTHORIZED",
                "reason": "wrongCredentials",
                "message": "E-mail ou mot de passe incorrect" } }
   │
   ▼
apps/web/src/lib/errors.ts : errorMessage(error, t)
   ├─ coupure réseau            → t('errors.network')
   ├─ erreur API connue         → t('errors.wrongCredentials') dans la langue active
   ├─ reason inconnu du dico    → error.message (la phrase française du serveur)
   └─ autre erreur              → t('errors.unknown')
```

Une erreur imprévue côté serveur répond `reason: "internal"`. Ajouter une erreur à traduire, c'est : un nouveau `reason` dans le domaine, puis la clé `errors.<reason>` dans `fr.ts` et `en.ts`.

### Flux 3 · Mise à niveau v1 vers v2

```text
Révision stockée (JSON en base)
   │ { schemaVersion: 1, header, layout, sections }       ← jamais réécrite
   ▼
parseCvDocument(input)
   ├─ schemaVersion = 2          → validé tel quel
   ├─ schemaVersion absent ou 1  → validé en v1, puis copie en v2 (schemaVersion: 2)
   └─ autre valeur               → refusé (document invalide)
   │
   ▼
upgradeCvDocument(input) → document v2 en mémoire

Lectures (CV courant, révision, comparaison) et export PDF
   → passent par la mise à niveau : le PDF d'un vieux CV sort comme avant
Écritures (nouvelle révision, restauration)
   → enregistrent du v2

Différence entre v1 et v2 : seul le champ facultatif factIds apparaît
sur les éléments. Le contenu ne change pas.
```

### Les détecteurs de textes en dur

`npm run lint` lance aussi `scripts/check-i18n.mjs`. Il lit les `.tsx` de `apps/web/src` et signale tout texte écrit en dur entre deux balises ou dans `aria-label`, `placeholder`, `title`, `alt`, `label`. Une ligne qui doit rester brute (nom de langue, marque) porte le commentaire `i18n-ignore`. Un test (`keys.test.ts`) vérifie aussi que `fr.ts` et `en.ts` ont exactement les mêmes clés.

### Écarts connus

- `formatDate` accepte un troisième style, `medium` (date seule), en plus de `short` et `long`.
- La carte « Langue » se trouve entre « Mot de passe » et « Accès agents » sur la page Compte.
- Le texte d'aide de la carte Langue renvoie au template, pas à une phrase propre à la carte.
- Le test e2e du conflit de l'éditeur est parfois instable sous charge : le relancer seul avant de soupçonner une régression.

### Fichiers impactés

| Fichier | Rôle |
| --- | --- |
| `packages/cv/src/schema/document.ts`, `packages/cv/src/index.ts` | Schéma v2, `parseCvDocument`, `upgradeCvDocument` |
| `apps/server/src/domain/errors.ts` | `DomainError` porte maintenant un `reason` |
| `apps/server/src/http/app.ts` | `reason` dans toutes les réponses d'erreur, route `PUT /api/me/locale` |
| `apps/server/src/domain/auth.ts` | `setLocale`, `LOCALES`, `locale` dans l'utilisateur de session |
| `apps/server/src/domain/revisions.ts`, `cvs.ts`, `exports.ts`, `agentTokens.ts` | Relecture en v2 et `reason` des erreurs |
| `apps/server/src/mcp/server.ts` | Les agents reçoivent des documents v2 |
| `apps/server/src/db/schema.ts`, `apps/server/drizzle/0005_fast_vanisher.sql` | Colonne `users.locale` |
| `apps/web/src/i18n/translate.ts`, `I18nProvider.tsx` | Détection, traduction, pluriels, `formatDate` |
| `apps/web/src/i18n/fr.ts`, `en.ts`, `keys.test.ts`, `translate.test.ts` | Dictionnaires et tests |
| `apps/web/src/lib/errors.ts`, `format.ts`, `api.ts` | `errorMessage`, dates localisées, `reason` côté client |
| `apps/web/src/features/account/LanguageCard.tsx`, `AccountPage.tsx` | Carte « Langue » |
| `apps/web/src/features/auth/RequireSession.tsx` | Applique la langue du compte à l'ouverture |
| `apps/web/src/features/**`, `components/**` | Tous les textes passent par `t()` |
| `scripts/check-i18n.mjs`, `package.json` | Détecteur de textes en dur dans `npm run lint` |
| `e2e/i18n.spec.ts`, `e2e/helpers.ts`, `playwright.config.ts` | Parcours en anglais |
| `http/e06-produit-complet.http` | Requêtes de l'API pour le bloc 0 |
