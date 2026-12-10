# Passe 4 · Les finitions

La passe 4 ferme trois trous avant le premier vrai essai :

1. **Le compte.** Alexandre peut corriger son nom et son adresse, changer son mot de passe, et le récupérer s’il l’a oublié.
2. **Le téléphone.** Le lien qu’un agent renvoie ouvre une page faite pour un petit écran : l’aperçu, ce qui a changé, et le PDF à télécharger.
3. **L’essai de bout en bout.** Un test automatique joue tout le parcours comme le ferait un agent, et une checklist guide Alexandre pour la partie qui demande un œil humain.

## 1. Le compte

### Comme si tu avais 8 ans

Ton mot de passe, c’est la clé de ta chambre. Changer de clé, c’est facile si tu as encore l’ancienne : tu montres l’ancienne, on t’en donne une nouvelle, et toutes les autres copies arrêtent de marcher, sauf celle que tu tiens.

Si tu as perdu ta clé, tu demandes un **bon d’échange**. Le bon marche une seule fois et pendant une heure. Pour ne rien révéler, la réponse est la même que tu aies une chambre ici ou pas. Comme il n’y a pas encore de facteur (pas d’e-mail), le bon est imprimé dans la console du serveur, sur le Mac.

### Flux

```text
[Page Compte]
   ├─ Profil  → PATCH /api/me { name, email }
   │              └─ adresse déjà prise → 409 « Cette adresse est déjà utilisée »
   └─ Mot de passe → POST /api/me/password { currentPassword, newPassword }
                        ├─ ancien faux → 400 « Le mot de passe actuel est incorrect »
                        └─ 204 : les autres sessions sont fermées, celle-ci reste ouverte

[Connexion] → « Mot de passe oublié » → /mot-de-passe-oublie
   └─ POST /api/auth/password-reset { email } → toujours 202, même réponse
         └─ compte connu : jeton aléatoire, seule son empreinte SHA-256 est stockée
            console : « Lien de réinitialisation pour <email> : <web>/reinitialiser?jeton=… »

/reinitialiser?jeton=… → POST /api/auth/password-reset/confirm { token, password }
   ├─ jeton inconnu, expiré (1 h) ou déjà utilisé → 400 « Ce lien n’est plus valable. Demande un nouveau lien. »
   └─ 204 : nouveau mot de passe, toutes les sessions fermées
```

Une nouvelle demande annule les liens précédents encore inutilisés.

## 2. Le téléphone

### Comme si tu avais 8 ans

Avant, le lien de l’agent t’emmenait dans le grand classeur de l’historique et pointait du doigt une ligne. Sur un téléphone, c’est trop petit. Maintenant, le lien ouvre **une seule fiche** : l’image du CV, une phrase qui dit ce qui a changé, et un gros bouton pour emporter le PDF.

Si tu n’es pas connecté, la porte te demande d’abord ton nom, puis te ramène exactement à la fiche.

### Flux

```text
Agent (MCP save_revision / export_pdf)
   └─ links.revision = <web>/cv/<id>/revisions/<rid>

Téléphone ouvre le lien
   ├─ pas de session → /connexion?suite=/cv/<id>/revisions/<rid>
   │                      └─ après connexion : retour à la fiche (chemins internes uniquement)
   └─ RevisionPage
        ├─ aperçu A4 ajusté à la largeur
        ├─ « Voir le texte extrait » (ordre de lecture du PDF)
        ├─ « Ce qui a changé » : libellé, auteur, outil, date
        ├─ « Télécharger le PDF » → ExportDialog (PDF figé au premier export, INV-4)
        └─ « Ouvrir dans l’éditeur » / retour à l’historique
```

Les anciens liens `…/historique?revision=…` marchent toujours.

Pour tester depuis un vrai téléphone, `npm run dev:lan` lance l’environnement sur le Wi-Fi. Il affiche l’adresse à taper sur le téléphone (`http://<IP du Mac>:5173`). Les liens des agents utilisent cette adresse, et le MCP reste sur `localhost`.

## 3. L’essai de bout en bout

`e2e/journey.spec.ts` joue l’agent avec de vrais appels MCP et un jeton créé sur la page Compte. Il enchaîne : CV de base en deux colonnes, variante pour une offre Kubernetes, retouche, lien ouvert sur un écran de 375 px, PDF téléchargé, nouvel export avec le premier PDF identique octet pour octet, restauration, lien déconnecté, puis second compte refusé. La checklist [checklist-locale.md](checklist-locale.md) couvre ce que seul Alexandre peut juger, avec Claude puis avec Codex.

## Fichiers impactés

| Fichier | Rôle |
|---|---|
| `apps/server/src/domain/auth.ts` (+ test) | Profil, changement et récupération du mot de passe, jetons hachés |
| `apps/server/src/db/schema.ts`, `drizzle/0004_*` | `users.name` facultatif, table `password_resets` |
| `apps/server/src/http/app.ts` (+ test) | Routes `/api/me`, `/api/me/password`, `/api/auth/password-reset[/confirm]`, lien écrit dans la console |
| `apps/server/src/mcp/server.ts` | `links.revision` vers la page dédiée |
| `apps/web/src/features/account/ProfileCard.tsx`, `PasswordDialog.tsx` | Carte Profil et fenêtre « Changer le mot de passe » |
| `apps/web/src/features/auth/ForgotPasswordPage.tsx`, `ResetPasswordPage.tsx` | Demande de lien et nouveau mot de passe |
| `apps/web/src/features/auth/RequireSession.tsx`, `AuthPage.tsx` | Redirection `?suite=` et retour après connexion |
| `apps/web/src/features/revision/RevisionPage.tsx` | Fiche d’une révision, pensée pour le téléphone |
| `apps/web/src/styles.css` | Passe mobile à 375 px |
| `scripts/dev-lan.mjs`, `package.json` | `npm run dev:lan` |
| `e2e/account-profile.spec.ts`, `mobile-revision.spec.ts`, `journey.spec.ts` | Parcours navigateur |
