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

## Bloc 1 · La Data

La **Data** est le profil complet du candidat : tout son parcours, rangé par rubrique, où chaque fait garde sa preuve. L'agent y pioche pour les CV et n'y reprend que ce qui est confirmé. Elle se lit et se modifie dans l'app (lien « Data », `/data`) et par l'agent (MCP).

### Comme si tu avais 8 ans

**La Data.** C'est un grand classeur. Il y a un intercalaire par sujet (expériences, compétences, langues...). Sur chaque fiche, tu écris des phrases (« j'ai construit un pont en Lego »), et à côté de chaque phrase tu colles une étiquette qui dit d'où elle vient : « c'est moi qui l'ai dit », « c'est écrit sur mon ancien CV », « un robot l'a deviné en regardant mes dessins ».

**Vert ou orange.** Si c'est toi qui l'as dit, ou si c'est écrit sur un de tes papiers, la phrase est **confirmée**. Si seul le robot l'a deviné (GitHub, recherche), elle est **à vérifier** : tu dois dire oui avant qu'elle puisse aller dans un CV.

**Les photocopies.** On ne gomme jamais le classeur : à chaque changement, on en fait une photocopie numérotée. Tu peux toujours reprendre une ancienne photocopie, qui devient alors la nouvelle.

### Le document Data

```text
DataDocument (schemaVersion: 1)
├─ infos   : name, title, email, phone, address, links[{ label, url }]
└─ entries[]
    ├─ id, section, lastVerifiedAt (date ou null)
    ├─ fields : title, org, location, start, end, url, description (tous facultatifs)
    └─ facts[]
        ├─ id, type (achievement | skill | context), text, level (1 à 5, facultatif)
        ├─ status (confirmed | to_verify), calculé par le serveur
        └─ sources[] : type, label, ref (facultatif), date
                       type = cv | linkedin | github | chat | manual | research | file
```

Les rubriques, dans l'ordre d'un CV : `profile`, `experience`, `skill`, `soft_skill`, `project`, `education`, `language`, `interest`, `reference`.

La photo et les fichiers Sources ne sont **pas** dans le document : ce sont des fichiers à part.

### Flux 4 · Une écriture par lot

Personne n'envoie le document entier. L'app comme l'agent envoient une liste d'opérations (200 au plus), appliquée en bloc : tout passe, ou rien ne passe.

```text
{ baseRevisionId: r3, operations: [ ... ], idempotencyKey? }
        │
        ▼
clé d'idempotence déjà vue ? ── oui ──► on renvoie la révision déjà écrite (rien de neuf)
        │ non
        ▼
r3 est-elle la révision courante ? ── non ──► conflit (flux 5)
        │ oui
        ▼
on applique les opérations une par une sur une copie
        ├─ une échoue ──► 400 « Opération 2 : ... », RIEN n'est enregistré
        └─ toutes réussissent ──► nouvelle révision r4 (auteur, outil, libellé, date)
```

Les opérations : `set_infos`, `add_entry`, `update_entry` (une chaîne vide efface le champ), `remove_entry`, `mark_verified`, `add_fact`, `update_fact`, `remove_fact`, `add_source`, `confirm_fact`, `merge_entries`.

`merge_entries` fusionne deux entrées de la même rubrique : les champs de la cible l'emportent, deux faits au même texte (sans tenir compte de la casse ni des espaces) n'en font qu'un qui cumule les sources.

### Flux 5 · Un conflit

```text
   Téléphone (app)                 Serveur                    Agent (MCP)
         │  lit r3                    │                  lit r3     │
         │                            │◄──── lot basé sur r3 ───────│
         │                            │───── r4 enregistrée ───────►│
         │── lot basé sur r3 ────────►│
         │◄─ 409 staleData + r4 ──────│   rien n'est écrasé
         │  l'app relit la Data, garde la saisie,
         │  et demande de vérifier puis d'enregistrer à nouveau
```

L'agent reçoit le même refus avec le numéro de la révision courante : il doit relire avec `get_data` puis rejouer son lot.

### Flux 6 · Le statut calculé

```text
sources du fait
   ├─ au moins une parmi cv, linkedin, chat, manual, file ──► confirmed
   └─ seulement github et/ou research ──────────────────────► to_verify
                                                                  │
                                    confirm_fact, ou ajout d'une source sûre
                                                                  ▼
                                                              confirmed
```

Le statut envoyé par un client est ignoré : le serveur le calcule. Un fait confirmé ne redevient « à vérifier » que dans un cas : quand l'agent en change le texte (`update_fact`). Il est de nouveau confirmé quand le candidat le confirme ou répond dans le chat. Changer seulement le type ou le niveau garde le statut, et une modification faite dans l'app reste confirmée. Règle d'or : **un fait à vérifier n'entre jamais dans un CV**. L'agent n'appelle `confirm_fact` (ou n'ajoute une source `chat`) qu'après une réponse explicite du candidat.

### Historique et restauration

Chaque écriture crée une révision immuable. La révision 1 est la Data vide, créée à la première lecture (dans les comptes de démonstration, `npm run seed` écrit une révision 1 déjà remplie pour Camille). `/data/historique` compare le texte d'une révision avec la version actuelle. « Revenir à cette révision » crée une **nouvelle** révision (« Retour à la révision N ») : rien n'est effacé. La photo et les fichiers Sources ne bougent pas.

### La photo et la zone Sources

```text
PUT  /api/data/photo     image PNG, JPEG ou WebP, 5 Mo au plus (une seule, remplacée)
POST /api/data/sources   PNG, JPEG, WebP, PDF ou ZIP, 20 Mo au plus par fichier
        │
        ▼
le type est lu dans les premiers octets (le nom et l'extension ne comptent pas)
        │
        ▼
disque : <dossier de données>/files/<compte>/<id>   +   ligne dans data_files
```

Tout est privé : chaque route filtre par compte, un fichier d'un autre compte répond « introuvable ». La photo est enregistrée mais aucun rendu de CV ne l'affiche encore.

Une source affiche « Pas encore lu » tant que l'agent ne l'a pas lue. Elle n'est marquée lue qu'après une lecture réussie par `get_source_file` (lister le contenu d'un ZIP compte). La télécharger depuis l'API web ne la marque pas.

### Les outils de l'agent

| Outil | Usage |
| --- | --- |
| `get_data` | Lire la Data (toute, ou une rubrique) et l'identifiant de la révision courante |
| `apply_data_changes` | Écrire un lot d'opérations basé sur cette révision, avec un libellé |
| `set_photo` | Déposer la photo en base64, 5 Mo au plus |
| `list_data_history` | Lister les révisions |
| `restore_data` | Revenir à une révision antérieure |
| `list_source_files` | Lister les fichiers déposés et leur date de lecture |
| `get_source_file` | Lire un fichier : image telle quelle, texte d'un PDF, liste puis contenu d'un ZIP |

Détails de `get_source_file` :

- un texte long est coupé à 200 000 caractères. La réponse donne `totalLength` et `nextOffset` ; tant que `nextOffset` n'est pas nul, on rappelle l'outil avec `offset` ;
- dans un ZIP, seuls les fichiers CSV, TXT, JSON, MD, HTML et XML sont lisibles, un à la fois (`entry`) ;
- limites : image de 5 Mo au plus, archive de 1000 fichiers et 200 Mo décompressés au plus, 5 Mo par fichier extrait.

Le corps d'une requête `/mcp` est limité à 8 Mo (assez pour une photo de 5 Mo en base64). Les corps JSON de `/api/data/*` sont limités à 2 Mo.

### Limites connues

- La comparaison de l'historique est en français, même quand l'interface est en anglais.
- Une différence qui porte seulement sur une vérification (`mark_verified`) affiche « Aucune différence de texte avec la version actuelle. ».
- « Seulement après une réponse explicite du candidat » est une consigne donnée à l'agent dans la description de l'outil ; le serveur ne peut pas la vérifier.

### Fichiers impactés

| Fichier | Rôle |
| --- | --- |
| `packages/cv/src/data/schema.ts` | Schéma du document, statut calculé, `createBlankData` |
| `packages/cv/src/data/operations.ts` | Les opérations et leur application (code pur) |
| `packages/cv/src/data/text.ts` | `dataToText`, pour comparer deux révisions |
| `apps/server/src/db/schema.ts`, `apps/server/drizzle/` | Tables `data_revisions` et `data_files` |
| `apps/server/src/domain/data.ts` | Lire, appliquer, historique, restaurer |
| `apps/server/src/domain/dataFiles.ts` | Photo et Sources : contrôle, stockage, lecture |
| `apps/server/src/http/data.ts`, `app.ts` | Routes `/api/data/*`, limites de taille |
| `apps/server/src/mcp/dataTools.ts`, `server.ts` | Outils MCP de la Data |
| `apps/server/src/seed/data.ts`, `seed.ts` | Data fictive des comptes de démonstration |
| `apps/web/src/features/data/*` | Pages Data, Informations et sources, Historique, vue téléphone |
| `apps/web/src/components/Shell.tsx`, `apps/web/src/routes/App.tsx` | Lien « Data » et adresses `/data` |
| `apps/web/src/lib/api.ts`, `apps/web/src/i18n/fr.ts`, `en.ts` | Envoi de fichiers, textes |
| `e2e/data.spec.ts` | Parcours de bout en bout |
| `http/e06-produit-complet.http`, `http/e06-fixtures/` | Requêtes de l'API et fichiers fictifs |

## Bloc 2 · La candidature

L'agent prépare une candidature entière à partir d'une offre. flowcv range ce qu'il trouve, et refuse ce qui n'est pas prouvé.

### Comme si tu avais 8 ans

Tu veux entrer dans une équipe de foot. L'affiche dit : « Il faut savoir tirer et courir vite. »

Ton ami robot lit l'affiche et fait la liste de ce qu'il faut. Il se renseigne aussi sur l'équipe : est-ce que les joueurs sont contents, ou est-ce qu'ils partent tous ? Ensuite il ouvre ton classeur (la Data) et cherche tes médailles. Une médaille de tir : il la met sur ta carte. Rien sur la course : il te demande. Si tu n'as jamais couru, il ne l'écrit pas, et il te le dit.

Et le robot n'a pas besoin d'apprendre les règles par cœur : elles sont affichées à l'entrée du club (`get_guide`), toujours à jour.

### Flux 7 · De l'offre au PDF

```text
 Offre collée
     |
     v
 get_guide            le mode d'emploi, à jour
     |
     v
 create_variant       copie du CV de base + texte de l'offre
     |
     v
 set_application_details
     |-- exigences (obligatoire ou souhaitée, synonymes)
     '-- entreprise (résumé, avis, points de vigilance, questions)
     |
     v
 get_data             une preuve pour chaque exigence ?
     |            \
     | oui         \ non : 3 à 5 questions, réponses rangées dans la Data
     v              v
 save_revision        chaque élément cite ses faits (factIds)
     |
     v
 export_pdf           PDF, exigences sans preuve, points de vigilance
```

### Flux 8 · Un fait non confirmé est refusé

```text
 Agent                         Serveur
   |  save_revision               |
   |  factIds: python, k8s        |
   |----------------------------->|  python : confirmé
   |                              |  k8s    : à vérifier
   |  erreur : k8s (à vérifier)   |
   |<-----------------------------|  rien n'est enregistré
   |                              |
   |  save_revision               |
   |  factIds: python             |
   |----------------------------->|  révision enregistrée
   |  itemsWithoutFacts: [...]    |
   |<-----------------------------|  éléments sans fait, signalés
```

### Flux 9 · Le skill vient du serveur

```text
 .agents/skills/flowcv-candidature/SKILL.md   (source unique)
     |
     |  lu une fois au démarrage, en-tête YAML retiré
     v
 serveur flowcv ---- fichier absent ou mal formé : il ne démarre pas
     |
     |-- instructions de connexion : « appelle get_guide »
     '-- get_guide : le texte complet
           |
           v
 Claude ou Codex, sans rien installer
```

En local, redémarre le serveur après une modification du skill. En production, la version servie est celle du dernier déploiement.

Le branchement depuis une session cloud est décrit dans [agents-cloud.md](agents-cloud.md).

### Où est rangée chaque information

| Information | Rangée dans | Peut entrer dans un CV ? |
| --- | --- | --- |
| Parcours, compétences, chiffres | La Data | Oui, si le fait est confirmé |
| Texte de l'offre, exigences | La candidature liée au CV | Non |
| Entreprise, avis, questions | La candidature liée au CV | Non |
| Texte du CV et faits cités | La révision du CV | C'est le CV |

### Limites connues

- Le serveur contrôle les faits cités, pas la façon dont la phrase est tournée. Relis chaque CV avant de l'envoyer.
- Un élément sans fait lié est accepté, mais signalé à l'agent dans `itemsWithoutFacts`.
- Suivre `get_guide` et rapporter honnêtement les avis sont des consignes : le serveur ne peut pas les vérifier.
- Pas encore de choix de template (bloc 4) : le CV de base sert de modèle.

### Fichiers impactés

| Fichier | Rôle |
| --- | --- |
| `.agents/skills/flowcv-candidature/SKILL.md` | Le skill, source unique de `get_guide` |
| `packages/cv/src/application/schema.ts` | Format des exigences et de la recherche |
| `packages/cv/src/schema/facts.ts` | Faits cités, éléments sans fait |
| `apps/server/src/db/schema.ts`, `apps/server/drizzle/0007_application_details.sql` | Colonne `applications.details` |
| `apps/server/src/domain/applications.ts` | Ranger exigences et recherche |
| `apps/server/src/domain/data.ts`, `revisions.ts` | Refus des faits non confirmés |
| `apps/server/src/http/app.ts` | `PUT /api/cvs/:id/application/requirements` |
| `apps/server/src/mcp/guide.ts`, `instructions.ts`, `server.ts`, `dataTools.ts` | `get_guide`, consignes de connexion, outils |
| `apps/web/src/features/editor/RequirementsCard.tsx`, `ResearchCard.tsx`, `OfferPanel.tsx` | Onglet Offre |
| `deploy/Dockerfile.server`, `scripts/deploy-prod.sh` | Le skill dans l'image de production |
| `e2e/application.spec.ts` | Parcours de bout en bout |

## Bloc 3 · Retour visuel et notes ATS

Chaque révision reçoit un contrôle : nombre de pages, remplissage, texte lu dans le PDF, et deux notes sur 100. L'agent s'en sert pour corriger avant de rendre le CV, et tu les vois dans l'app.

### Comme si tu avais 8 ans

Avant de donner ta carte de joueur au club, tu la montres à deux personnes.

La première porte des lunettes bizarres : elle lit la carte comme une machine. Elle te dit « je n'arrive pas à lire ton numéro » ou « tes deux colonnes se mélangent ». C'est la **lisibilité**.

La seconde tient l'affiche du club et ton classeur de médailles. Pour chaque chose demandée, elle regarde si c'est écrit sur la carte **et** s'il y a une médaille dans le classeur. Écrit sans médaille : ça ne compte pas. Médaille oubliée sur la carte : « ajoute-la ! ». C'est la **correspondance**.

Et si l'affiche dit « trois qualités sur ces quatre », il en suffit de trois.

### Les deux notes

| Lisibilité ATS | Points | Correspondance avec l'offre | Poids |
| --- | --- | --- | --- |
| Ordre de lecture | 30 | Exigence obligatoire | 3 |
| Coordonnées en texte | 20 | Exigence souhaitée | 1 |
| Titres de section courants | 15 | Groupe « N parmi M » | N exigences |
| Caractères lisibles, sans icône | 15 | | |
| Texte visible (taille, contraste) | 10 | | |
| Deux pages au plus | 10 | | |

La lisibilité dépend seulement du PDF : même révision, même note. La correspondance dépend aussi des exigences et de la Data. Un CV sans exigences n'a que la première.

| État d'une exigence | Dans le CV | Fait confirmé | Compte |
| --- | --- | --- | --- |
| Couverte | Oui | Oui | Oui |
| À ajouter | Non | Oui | Non |
| Sans preuve | Oui ou non | Non | Non |
| Pas nécessaire | | | Le groupe a déjà son nombre |

### Flux 9 · Du CV enregistré aux deux notes

```text
 save_revision / edit_cv / check_revision / onglet Contrôle
     |
     v
 PDF figé de la révision       un seul rendu, celui qui est téléchargé
     |
     v
 Mesure du PDF                 pages, remplissage, texte, positions, tailles
     |
     |----> Lisibilité         calculée une fois, puis rangée
     |
     '----> Correspondance     texte du PDF + exigences + faits confirmés
     |
     v
 revision_checks               une ligne par révision
```

### Flux 10 · Une note qui reste vraie

```text
 Lecture d'une note
     |
     v
 Les exigences ou la Data ont-elles changé depuis le calcul ?
     | non                  | oui
     v                      v
 note rangée            nouveau calcul (sans refaire le PDF), puis rangée
```

Retirer une exigence, confirmer un fait ou revenir à une ancienne Data change donc la note à la lecture suivante, même pour une vieille révision.

### Où voir les notes

| Écran | Ce qu'il montre |
| --- | --- |
| Éditeur | Deux pastilles en haut, le détail dans l'onglet « Contrôle » |
| Historique | Les pastilles de chaque révision, ou « Contrôler » si elle ne l'a jamais été |
| Comparaison | « avant → après » pour chaque note et chaque point qui change |
| Page de révision | Le détail complet, au-dessus de l'aperçu |

Dans l'onglet « Offre », chaque exigence peut compter seule ou dans un groupe, avec son nombre demandé.

### Limites connues

- La correspondance compare des mots, pas du sens. « Bonne maîtrise de Python » a besoin de la variante « Python ». Un niveau (« 5 ans », « courant ») n'est pas jugé.
- La lisibilité suit des règles connues, pas le comportement d'un logiciel de tri précis.
- Les notes portent sur la dernière version enregistrée, pas sur le brouillon ouvert.
- Si le PDF ne peut pas être généré, la révision est gardée et le contrôle est annoncé comme absent.

### Fichiers impactés

| Fichier | Rôle |
| --- | --- |
| `packages/cv/src/check/readability.ts`, `match.ts`, `text.ts` | Les deux notes, sans accès au réseau ni à la base |
| `packages/cv/src/application/schema.ts` | Groupe « N parmi M » sur une exigence |
| `apps/server/src/render/measure.ts` | Lire le PDF : pages, remplissage, texte, positions |
| `apps/server/src/domain/checks.ts` | Calculer, ranger et rafraîchir |
| `apps/server/src/db/schema.ts`, `apps/server/drizzle/0008_revision_checks.sql` | Table `revision_checks`, colonne `exports.reviewed_at` |
| `apps/server/src/http/app.ts` | `GET /api/cvs/:id/revisions/:revisionId/check` |
| `apps/server/src/mcp/server.ts`, `checkText.ts` | `check_revision`, contrôle joint aux enregistrements |
| `apps/web/src/features/check/` | Pastilles, panneau, comparaison |
| `apps/web/src/features/editor/RequirementsCard.tsx` | Groupes d'exigences |
| `e2e/check.spec.ts` | Parcours de bout en bout |

## Bloc 4 · Templates et mise en page

Un template est un habit réutilisable : une mise en page et un plan de sections, sans aucun texte. Chaque CV garde sa propre copie.

### Comme si tu avais 8 ans

Ton CV est une poupée, le template est son costume.

- Tu changes de costume quand tu veux : la poupée reste la même.
- Tu recouds le costume dans l'armoire : la poupée habillée hier garde le sien. Si tu veux le nouveau, tu le demandes.
- Tu jettes un costume de l'armoire : personne ne se retrouve tout nu.

### Flux 11 · Appliquer un template

```
 Template                        CV
 ┌───────────────┐               ┌───────────────────┐
 │ mise en page  │ ───────────>  │ mise en page      │  remplacée
 │ plan          │ ───────────>  │ ordre, colonnes,  │  remplacés
 │ (aucun texte) │               │ sections visibles │
 └───────────────┘               │ texte, preuves    │  jamais touchés
                                 └───────────────────┘
                                          │
                                          v
                                 nouvelle révision datée
```

Le plan retrouve une section par sa nature (« Expériences » et « Work experience » se correspondent), sinon par son titre exact. Une section inconnue du plan reste à la fin : rien ne se perd. Le texte libre du pied de page est du contenu, il reste aussi.

### Flux 12 · Le template change après coup

```
 Template modifié ──> CV : rien ne bouge
                      │
                      └─> l'éditeur dit « le template a changé »
                              │
                              └─> « Reprendre la dernière version » (à la demande)
                                      └─> nouvelle révision, même texte
```

Renommer un template ne déclenche pas ce message. Supprimer un template retire seulement le lien.

### Flux 13 · La migration

```
 Avant                       Après la migration 0009
 CV de base    ───────────>  CV de base (intact)
                      └───>  Template « Ancien CV de base »
 Variantes     ───────────>  Variantes (intactes), rattachées à ce template
 Révisions, PDF ─────────>   Inchangés
```

Un compte sans CV de base n'a pas de template au départ : il en crée un depuis la galerie ou depuis un CV.

### Pourquoi l'aperçu et le PDF sont identiques

```
              document du CV
                    │
        renderCvSheet + cvSheetCss + paginateSheet
             │                          │
        aperçu (navigateur)        Chromium du serveur
             │                          │
             └── mêmes polices, servies par flowcv ──┘
```

- Tous les nouveaux réglages sont facultatifs. Absents, le HTML produit est le même qu'avant, au caractère près : `unchanged.test.ts` le compare à une copie prise avant le bloc.
- Les 12 polices sont sous licence libre (OFL 1.1), servies par `/api/render/fonts.css`. Le PDF embarque seulement celles du CV.
- Les pages sont gérées par flowcv seulement si un réglage le demande : saut de page, pied de page, couleur de zone, en-tête sur le côté.

### Les niveaux

Un niveau (points, barres ou texte) vient d'un fait confirmé de la Data, cité par l'élément. Le serveur le recalcule à chaque enregistrement et écrase toute valeur envoyée. Pas de fait confirmé, pas de niveau.

### Les notes ATS avec les nouveaux réglages

La lisibilité passe à la version 2 de ses règles. Elle suit l'ordre réel des colonnes, y compris en mode mixte ou avec un en-tête sur le côté, lit le contraste le plus faible du CV, zone colorée comprise, et signale un titre de section masqué. Si les colonnes mélangent la lecture, la correction propose un template à une colonne. Une note calculée avec les anciennes règles se recalcule.

### Les outils de l'agent

| Outil | Effet |
| --- | --- |
| `list_templates` | Lister : colonnes, police, photo, sections, nombre de CV |
| `get_template` | Lire la mise en page et le plan |
| `save_template` | Créer depuis un CV, un template ou un modèle, ou modifier |
| `apply_template` | Appliquer à un CV, sans toucher au texte |

Chaque outil vérifie que le template et le CV appartiennent au compte. Le skill explique comment choisir selon l'offre et décrit chaque réglage. Il n'y a pas d'outil de suppression : elle se fait dans l'app.

### Où régler quoi

| Écran | Ce qu'il permet |
| --- | --- |
| Templates | Voir, créer, dupliquer, renommer, supprimer |
| Un template | Tous les réglages, sur un CV fictif |
| Éditeur, onglet « Mise en page » | Choisir un template, puis régler ce CV seulement |
| Téléphone | Gérer la liste et changer de template, sans les réglages fins |

### Limites connues

- Un CV sans nouveau réglage garde l'ancien découpage des pages, sans marge en haut de la page 2.
- Une date écrite librement que flowcv ne comprend pas reste telle quelle.
- La langue du document change les mois, pas le texte du CV.
- Le mode de couleur « Motif » propose quatre motifs dessinés, pas d'image importée.
- Dans la comparaison de deux révisions, un changement d'ordre ou d'affichage des sections est signalé sans détail.

### Fichiers impactés

| Fichier | Rôle |
| --- | --- |
| `packages/cv/src/schema/layout.ts` | Tous les réglages et leurs bornes |
| `packages/cv/src/render/` | Rendu, couleurs, icônes, dates, découpage des pages |
| `packages/cv/src/template/` | Appliquer, extraire, galerie de six modèles |
| `packages/cv/src/check/readability.ts` | Lisibilité, version 2 |
| `apps/server/drizzle/0009_templates.sql` | Table `templates`, lien des CV, migration |
| `apps/server/src/domain/templates.ts`, `http/templates.ts` | Règles et routes |
| `apps/server/src/render/fonts.ts` | Polices servies et embarquées |
| `apps/server/src/mcp/templateTools.ts` | Les quatre outils |
| `apps/web/src/features/templates/` | Pages, fenêtres et choix du template |
| `apps/web/src/features/editor/LayoutPanel.tsx`, `SectionOrder.tsx`, `SectionSettings.tsx` | Panneau par groupes |
| `e2e/templates.spec.ts` | Parcours de bout en bout |
