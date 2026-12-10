# Fonctionnement · le cœur (passe 2)

## L’idée, en une image

Un CV dans flowcv, c’est **un cahier dont on ne déchire jamais les pages**.

- **Une révision**, c’est une page du cahier. Chaque fois qu’Alexandre clique sur « Enregistrer », une nouvelle page s’écrit à la suite. Les anciennes restent là, intactes, numérotées r1, r2, r3…
- **Restaurer**, ce n’est pas revenir en arrière en arrachant des pages : c’est **recopier une vieille page sur une page neuve**. Restaurer r1 quand on est en r3 écrit r4, identique à r1. Rien n’est effacé.
- **Le PDF**, c’est **une photocopie tamponnée** d’une page. Une fois la photocopie faite, elle est rangée avec son empreinte (une sorte d’empreinte digitale du fichier). Si on redemande le PDF de r2 dans un mois, on récupère la même photocopie, octet pour octet, même si le CV a changé depuis.
- **Une variante**, c’est un nouveau cahier qui commence par une copie de la page actuelle d’un autre cahier, avec l’offre d’emploi agrafée sur la couverture.
- **Le conflit**, c’est quand deux personnes écrivent dans le même cahier en même temps. La deuxième ne peut pas écraser la page de la première : flowcv la prévient et lui laisse le choix.

## Les briques

```text
          Navigateur (React)                         Serveur Hono
 ┌────────────────────────────────┐         ┌──────────────────────────────┐
 │ Bibliothèque  Éditeur  Historique│  /api   │ domain/cvs.ts       CV, offre │
 │        │         │         │     │ ──────► │ domain/revisions.ts révisions │
 │        └── CvPreview ───────┘     │         │ domain/exports.ts   PDF figés │
 └──────────────┬─────────────────┘         └──────────┬───────────────────┘
                │                                       │
                ▼                                       ▼
        @flowcv/cv · render ◄──── le MÊME gabarit ────► Chromium (Playwright)
   renderCvSheet · cvSheetCss · extractCvText          imprime le HTML en PDF
                                                        │
                                       SQLite : cvs · revisions · applications · exports
                                       Disque : data/exports/<révision>-<export>.pdf
```

**Un seul gabarit (AD-3).** L’aperçu de l’éditeur et le PDF sortent de la même fonction, `renderCvSheet`. Ce qu’on voit à l’écran est ce qui sera imprimé : mêmes marges, mêmes polices, même ordre.

## Flux 1 · Gérer ses CV depuis la bibliothèque

```text
Bibliothèque vide ─ « Créer un CV vide » ─► POST /api/cvs
                                             │ 1er CV du compte → « CV de base », sinon variante
                                             ▼
                                           r1 « CV vide créé » ─► éditeur

Carte d’un CV ─┬─ Dupliquer ─► fenêtre « Créer une variante »
               │                entreprise, poste, lien, texte de l’offre, titre
               │                POST /api/cvs/:id/duplicate → nouveau CV r1 + offre liée
               ├─ Renommer ──► PATCH /api/cvs/:id   (titre vide refusé)
               └─ Supprimer ─► DELETE /api/cvs/:id
                                ├ CV de base avec variantes → « Garder le CV de base » (409)
                                └ sinon : CV, révisions, offre, exports ET fichiers PDF supprimés
```

## Flux 2 · Retoucher un CV, chaque sauvegarde devient une révision

```text
Éditeur : onglets Contenu · Mise en page · Offre       aperçu A4 à droite (puce « 1 page »)
  │ chaque frappe met l’aperçu à jour, rien n’est envoyé
  │ « Modifications non enregistrées » s’affiche
  ▼
Enregistrer ─► POST /api/cvs/:id/revisions
               { baseRevisionId: r2, document, idempotencyKey }
  │
  ├─ base = révision actuelle ────────► 201, r3 créée, toast « Révision 3 enregistrée »
  ├─ même idempotencyKey rejouée ─────► 200, la même r3 (double clic, réseau qui hoquette)
  └─ base périmée (autre onglet) ─────► 409 + le CV actuel
                                         bandeau « Une autre session a enregistré la révision n… »
                                         ├ Recharger : on reprend la version du serveur
                                         └ Enregistrer quand même : r(n+1) par-dessus, sans effacer
```

Quitter l’éditeur (Retour ou Historique) avec des modifications non enregistrées ouvre « Quitter sans enregistrer ? ».

L’onglet **Offre** enregistre l’offre liée (`PUT /api/cvs/:id/application`) sans créer de révision : l’offre décrit la candidature, pas le CV.

## Flux 3 · Exporter un PDF figé

```text
Bouton « PDF » ─► fenêtre « Télécharger le PDF » pour la révision ENREGISTRÉE
  │ modifications en cours ? → « Tes modifications non enregistrées ne sont pas dans ce PDF. »
  │                              + « Enregistrer d’abord »
  ▼
POST /api/cvs/:id/revisions/:revisionId/export
  ├─ déjà exportée ─► 200, la ligne existante (même empreinte, même fichier)
  └─ première fois ─► renderCvHtml (polices embarquées) → Chromium → PDF
                      → empreinte SHA-256, nombre de pages, texte extrait (pdf.js)
                      → fichier écrit, ligne `exports` (une seule par révision) → 201
  ▼
Fenêtre : nom du fichier (CV_Camille_Exemple_base_r2.pdf), « Format · 1 page » ou « Déborde sur 2 pages »,
          « Texte extrait du PDF » (ce que lira un ATS), début de l’empreinte, bouton Télécharger
  ▼
GET /api/cvs/:id/revisions/:revisionId/pdf ─► le fichier figé, en pièce jointe
```

Deux premiers exports simultanés : chacun écrit son propre fichier, le premier enregistré en base gagne, l’autre efface le sien et renvoie celui du gagnant.

Dans l’éditeur, la bascule **Texte extrait** remplace l’aperçu par le texte dans l’ordre où le PDF le donnera.

## Flux 4 · Parcourir l’historique, comparer, restaurer

```text
Éditeur ─ « Historique » ─► /cv/:id/historique
  │ GET /api/cvs/:id/revisions → r3 (Actuelle), r2, r1…  (libellé, auteur, canal, date)
  ▼
Cocher deux révisions (une troisième remplace la plus ancienne)
  │ GET /api/cvs/:id/revisions/:revisionId   × 2 (gardées en cache : une révision ne change jamais)
  ▼
Comparaison, toujours lue « plus ancienne → plus récente » :
  ├ les deux feuilles côte à côte
  ├ « Mise en page » : Colonnes 1 → 2, Police… ou « Aucun réglage modifié. »
  └ « Contenu · N lignes modifiées » : diff ligne à ligne du texte extrait (+ ajouté, − retiré)

« Restaurer » sur r1 ─► POST /api/cvs/:id/revisions/r1/restore { baseRevisionId: r3 }
  ├─ 201 : r4 « Restauration de la révision 1 », via Historique, document = celui de r1
  │        toast « Révision 1 restaurée en révision 4, rien n’est effacé »
  │        la comparaison s’ouvre sur r1 → r4 : « Aucun réglage modifié. »
  └─ 409 si quelqu’un a enregistré entre-temps : rien n’est créé, la liste se recharge
```

Chaque révision garde son bouton « PDF » : les photocopies déjà faites restent téléchargeables.

## Les règles qui ne bougent pas

| Règle | Où elle vit |
|---|---|
| Un CV d’un autre compte répond 404, jamais 403 (INV-1) | `findCv` / `ownedCv` dans `domain/` |
| Une révision ne se modifie ni ne se supprime (AD-4) | `domain/revisions.ts` n’a que des `insert` |
| Base périmée → 409 avec le CV actuel (AD-5) | `saveRevisionWithStatus`, `restoreRevision` |
| Clé d’idempotence vérifiée avant le conflit (AD-6) | `saveRevisionWithStatus` |
| Un PDF par révision, figé (AD-7) | contrainte unique `exports.revision_id` |

## Les fichiers

| Fichier | Rôle |
|---|---|
| `packages/cv/src/render/index.ts` | Gabarit partagé : feuille HTML, CSS, texte extrait, nom du PDF |
| `apps/server/src/domain/cvs.ts` | Créer, dupliquer, renommer, supprimer un CV ; offre liée |
| `apps/server/src/domain/revisions.ts` | Enregistrer, lister, lire, restaurer une révision |
| `apps/server/src/domain/exports.ts` | Exporter une révision, relire le fichier figé |
| `apps/server/src/render/` | Polices embarquées, Chromium partagé, extraction pdf.js |
| `apps/server/drizzle/0001_*`, `0002_*` | Tables `applications` et `exports` |
| `apps/server/src/http/app.ts` | Routes `/api/cvs…`, `/api/render/fonts.css` |
| `apps/web/src/features/library/` | Cartes, fenêtres Dupliquer, Renommer, Supprimer |
| `apps/web/src/features/editor/` | Éditeur, onglets, sauvegarde, conflit, fenêtre PDF |
| `apps/web/src/features/history/` | Historique, comparaison, diff ligne à ligne |
| `apps/web/src/components/CvPreview.tsx` | Aperçu A4 (gabarit partagé) et compteur de pages |
| `e2e/library`, `editor`, `export`, `history` `.spec.ts` | Parcours Playwright de la passe |

## Ce qui reste hors du dépôt

`data/` (base SQLite et PDF exportés) est ignoré par git. Les tests écrivent dans un dossier temporaire. Le Chromium de Playwright s’installe une fois avec `npm run setup:chromium`. Tous les CV de test sont fictifs.
