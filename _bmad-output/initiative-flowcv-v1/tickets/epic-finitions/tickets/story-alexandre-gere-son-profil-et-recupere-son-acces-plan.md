---
title: 'Alexandre gère son profil et récupère son accès'
type: feature
ticket: '1'
created: '2026-12-10'
status: built
baseline_revision: '50bb9abaa8f3065ff1ead9fa331fecd50a60dc76'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [codex-review]
review_loop_iteration: 0
context:
  - _bmad-output/initiative-flowcv-v1/arch-spine-flowcv/arch-spine-flowcv.md
  - docs/DESIGN.md
  - maquette/index.html
---

# Alexandre gère son profil et récupère son accès

## Intent

Sur la page Compte, Alexandre modifie son nom et son adresse e-mail, et change son mot de passe. S’il l’a oublié, il demande un lien depuis la connexion : en local, le serveur l’affiche dans sa console (pas d’e-mail, arch-spine § hors périmètre). Le lien sert une seule fois et expire après une heure (F9).

## Boundaries & Constraints

- Toujours : couches HTTP minces au-dessus de `domain/auth.ts` (AD-8) ; mots de passe hachés en scrypt ; seule l’empreinte SHA-256 du jeton de récupération est stockée ; demande de récupération toujours répondue par le même message, que le compte existe ou non (pas d’énumération des comptes) ; textes en français, code en anglais.
- Toujours : changer de mot de passe ferme les autres sessions du compte (garde la session courante) ; une réinitialisation ferme toutes les sessions du compte.
- Jamais : d’envoi d’e-mail, de jeton en clair en base, de jeton dans le dépôt ou le seed (INV-5) ; aucune route de profil ne touche un autre compte (INV-1).
- Hors périmètre : suppression du compte, sources autorisées, export des données.

## I/O & Edge-Case Matrix

| Cas | Entrée | Attendu |
|---|---|---|
| Profil | PATCH /api/me {name, email} | 200 { user } ; l’en-tête montre le nouveau nom |
| E-mail déjà pris | email d’un autre compte | 409 CONFLICT « Cette adresse est déjà utilisée » |
| E-mail invalide / nom > 80 | | 400 VALIDATION |
| Mot de passe | POST /api/me/password {currentPassword, newPassword} | 204 ; reconnexion avec le nouveau, l’ancien refusé |
| Mot de passe actuel faux | | 400 « Le mot de passe actuel est incorrect » |
| Nouveau < 5 caractères | | 400 VALIDATION |
| Demande de récupération | POST /api/auth/password-reset {email} | 202, même réponse si le compte n’existe pas ; si le compte existe, une ligne console « Lien de réinitialisation pour <email> : <webUrl>/reinitialiser?jeton=<jeton> » |
| Réinitialisation | POST /api/auth/password-reset/confirm {token, password} | 204 ; jeton marqué utilisé ; sessions du compte supprimées |
| Lien déjà utilisé, expiré ou inconnu | | 400 « Ce lien n’est plus valable. Demande un nouveau lien. » |
| Nouvelle demande | | les jetons non utilisés précédents du compte sont invalidés |

## Code Map

- `apps/server/src/db/schema.ts` + migration drizzle : colonne `users.name` (texte, nullable) ; table `password_resets` (id, userId cascade, tokenHash unique, expiresAt, usedAt, createdAt).
- `apps/server/src/domain/auth.ts` : `updateProfile`, `changePassword`, `requestPasswordReset` (renvoie le jeton ou null), `resetPassword` ; `AuthUser` inclut `name`.
- `apps/server/src/http/app.ts` : routes ci-dessus ; les deux routes de récupération hors garde de session ; l’affichage du lien passe par une dépendance `log` injectable (défaut `console.info`) pour les tests.
- `apps/web/src/features/account/ProfileCard.tsx`, `PasswordDialog.tsx` (indicateur de robustesse existant), `AccountPage.tsx`.
- `apps/web/src/features/auth/ForgotPasswordPage.tsx` (`/mot-de-passe-oublie`), `ResetPasswordPage.tsx` (`/reinitialiser`) ; lien « Mot de passe oublié » de `AuthPage.tsx`.
- Tests : `domain/auth.test.ts`, `http/app.test.ts`, `e2e/account-profile.spec.ts`.

## Tasks & Acceptance

- [x] Schéma, migration, domaine et routes, avec tests Vitest (matrice ci-dessus, dont lien à usage unique, expiration, non-énumération, autres sessions fermées).
- [x] Carte Profil et fenêtre « Changer le mot de passe » sur la page Compte, états de chargement et d’erreur (INV-6).
- [x] Pages « Mot de passe oublié » et « Nouveau mot de passe », lien depuis la connexion.
- [x] e2e : changer le mot de passe puis se reconnecter ; profil modifié visible ; récupération : demande, puis lien invalide refusé.
- Acceptation : verify du ticket — changer le mot de passe puis se reconnecter ; demander une récupération, suivre le lien de la console, définir un nouveau mot de passe ; le lien ne sert qu’une fois.

## Implementation Notes

- Exécuté par Codex ; imports remis en escalier à la relecture.
- e2e corrigé : la page « Nouveau mot de passe » ne peut juger un jeton qu’à l’envoi ; le test soumet d’abord, puis vérifie le cas sans jeton (bouton désactivé).
- Le lien n’est affiché que par une dépendance `log` injectable, ce qui permet aux tests HTTP de jouer la récupération complète (lien à usage unique, expiration, non-énumération).

## Plan Change Log

## Review Triage Log

- Revue Codex (`review --base 50bb9ab --scope branch`) : aucun constat. Les échecs de tests signalés venaient de l’environnement de Codex (workers Vitest sous Node 22), pas du code ; la suite passe sous Node 26 (66 tests) et les e2e du compte passent.

## Design Notes

Écrans d’après la maquette (carte Profil : Nom, Adresse e-mail, Enregistrer ; ligne Mot de passe avec bouton Changer), mais le changement de mot de passe se fait dans une fenêtre avec mot de passe actuel et nouveau (pas d’e-mail en local). Pages de récupération dans la mise en page de `AuthPage`.

## Verification

`npm run typecheck && npm run lint && npm run test && npm run e2e`.
