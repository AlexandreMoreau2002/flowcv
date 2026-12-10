# Fonctionnement · socle et comptes (passe 1)

## L’idée, en une image

flowcv, c’est une armoire à CV. Chaque personne a **son tiroir**, fermé à clé.

- **Créer un compte**, c’est recevoir un tiroir vide et une clé.
- **La clé**, c’est un petit ticket que le navigateur garde dans sa poche (un cookie). Il le montre à chaque visite, et le serveur ouvre le bon tiroir. Le ticket reste valable 30 jours.
- **Se déconnecter**, c’est déchirer le ticket : le serveur l’oublie, même si quelqu’un en a gardé une photocopie.
- **Un autre compte**, c’est un autre tiroir. Si quelqu’un demande un CV qui n’est pas dans son tiroir, le serveur répond « je ne vois rien ici », exactement comme si le CV n’existait pas. Il ne dit jamais « ce CV existe, mais il n’est pas à toi ».

## Les trois briques

```text
            Navigateur (React, http://localhost:5173)
                 │  cookie HttpOnly « flowcv_session »
                 ▼
        Vite ── relaie /api ──► Serveur Hono (127.0.0.1:8787)
                                    │
                         ┌──────────┼───────────┐
                         ▼          ▼           ▼
                     domain/     http/      @flowcv/cv
                  (les règles) (les routes) (le contrat du CV)
                         │
                         ▼
               SQLite via Drizzle : data/flowcv.sqlite
               tables users · sessions · cvs (ownerId)
```

- **`packages/cv`** décrit à quoi ressemble un CV (en-tête, mise en page, sections). Le serveur refuse tout document qui ne respecte pas ce contrat.
- **`apps/server`** garde les comptes, les sessions et les CV. Les règles vivent dans `domain/`, les routes dans `http/` ne font que traduire.
- **`apps/web`** affiche les écrans de la maquette : connexion, inscription, bibliothèque, page d’un CV.

## Flux 1 · S’inscrire

```text
Écran « Créer un compte »
  │ e-mail + mot de passe (5 caractères minimum, l’indicateur de robustesse ne bloque jamais)
  ▼
POST /api/auth/signup
  │ e-mail mis en minuscules ; déjà pris → 409 CONFLICT
  │ mot de passe < 5 → 400 VALIDATION
  │ mot de passe haché avec scrypt (jamais stocké en clair)
  │ session créée en base, valable 30 jours
  ▼
201 + cookie flowcv_session (HttpOnly, SameSite=Lax)
  ▼
Bibliothèque vide : « Commence par ton CV de base »
```

## Flux 2 · Revenir, se déconnecter, se reconnecter

```text
Ouverture de /bibliotheque
  │ GET /api/me avec le cookie
  ├── session valide ─────────► bibliothèque
  ├── pas de session (401) ───► /connexion
  └── serveur muet ───────────► « Le serveur ne répond pas » + Réessayer (+ essai auto à 30 s)

Se déconnecter
  │ POST /api/auth/logout → la ligne de session est supprimée, cookie effacé (204)
  ▼
Ancien cookie rejoué → 401

Se connecter
  │ POST /api/auth/login
  ├── mauvais mot de passe ┐
  └── e-mail inconnu ──────┴─► même 401 « E-mail ou mot de passe incorrect »
  │ double clic → un seul envoi (bouton désactivé + verrou)
```

## Flux 3 · Lister et ouvrir ses CV (story 2)

```text
npm run seed ──► Camille (2 CV) et Louis (1 CV), identifiants fixes, sans doublon

Camille ouvre la bibliothèque
  │ GET /api/cvs → SELECT … WHERE owner_id = Camille
  ▼
Cartes : vignette A4, pilule « CV de base » / « Variante », titre, bouton Ouvrir
  │ clic
  ▼
/cv/:id ── GET /api/cvs/:id ── WHERE id = :id AND owner_id = Camille
  ▼
Titre + aperçu A4 en lecture seule

Louis colle l’adresse d’un CV de Camille
  │ GET /api/cvs/:id ── WHERE id = :id AND owner_id = Louis → aucune ligne
  ▼
404 NOT_FOUND « Ce CV est introuvable »   (même réponse qu’un identifiant inventé)
  ▼
Page « CV introuvable » (feuille 404 en pointillé, « Retour à la bibliothèque »)
```

## Les états d’attente et d’erreur

```text
Requête lancée
  │ < 300 ms → rien ne s’affiche (pas de clignotement)
  │ ≥ 300 ms → loader de l’application, cartes squelettes ou feuille A4 grise
  │            affichés au moins 400 ms, puis le vrai contenu à la même place
  └ échec réseau → erreur de page, sans rouge, avec l’heure de l’échec
```

Toutes les erreurs de l’API ont la même forme : `{ "error": { "code": "…", "message": "…" } }`.

## Les fichiers

| Fichier | Rôle |
|---|---|
| `packages/cv/src/schema/document.ts` | Contrat Zod du CV et `parseCvDocument` |
| `apps/server/src/config.ts` | Seul endroit qui lit l’environnement (`FLOWCV_PORT`, `FLOWCV_DATA_DIR`, `FLOWCV_SESSION_DAYS`) |
| `apps/server/src/db/schema.ts`, `drizzle/` | Tables et migrations Drizzle, appliquées au démarrage |
| `apps/server/src/domain/auth.ts` | Inscription, connexion, déconnexion, lecture de session, scrypt |
| `apps/server/src/domain/cvs.ts` | `listCvs`, `getCv` filtrés par propriétaire |
| `apps/server/src/domain/errors.ts` | `DomainError` (VALIDATION, UNAUTHORIZED, NOT_FOUND, CONFLICT) |
| `apps/server/src/http/app.ts` | Routes, garde de session, traduction des erreurs en statuts HTTP |
| `apps/server/src/seed/` | Comptes et CV fictifs, commande `npm run seed` |
| `apps/web/src/routes/App.tsx` | Routes `/connexion`, `/inscription`, `/bibliotheque`, `/cv/:id` |
| `apps/web/src/features/auth/` | Formulaire de connexion et d’inscription, garde de session |
| `apps/web/src/features/library/` | Bibliothèque vide, cartes, squelettes |
| `apps/web/src/features/cv/` | Page CV en lecture seule, page « CV introuvable » |
| `apps/web/src/components/` | Loader, erreur de page, robustesse du mot de passe, en-tête, rendu A4 |
| `e2e/` | Parcours Playwright (compte, isolation) sur un dossier de données temporaire |

## Ce qui reste hors du dépôt

`data/` (la base SQLite) et `.env` sont ignorés par git. Les tests de bout en bout écrivent dans un dossier temporaire supprimé à la fin. Les comptes du seed sont fictifs et leurs mots de passe ne servent qu’en local.
