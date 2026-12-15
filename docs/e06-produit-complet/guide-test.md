# Passe 6 · Guide de test manuel

## Bloc 0 · Le socle (langues et documents v2)

### Prérequis

- Base de démonstration propre (`npm run seed`) et `npm run dev` lancé (web sur http://localhost:5173, serveur sur http://localhost:8787).
- Comptes fictifs : `camille.demo@exemple.fr` / `demo-camille` et `louis.demo@exemple.fr` / `demo-louis`.
- Un navigateur dont tu peux changer la langue préférée (Chrome : Réglages > Langues), ou une fenêtre privée pour repartir sans stockage local.
- Tu peux jouer `http/e06-produit-complet.http` (REST Client) pour vérifier l'API sans navigateur.

### Scénario 1 · Basculer la langue dans Compte

1. Connecte-toi en Camille, puis ouvre « Compte ».
2. Entre les cartes « Mot de passe » et « Accès agents », la carte « Langue » propose Français et English. Français est sélectionné.
3. Clique « English » : tout de suite, le menu devient « Library », « Account », « Log out ».
4. Recharge la page : l'interface reste en anglais.
5. Repasse en « Français » et recharge : retour en français.

### Scénario 2 · La langue suit le compte, pas seulement l'appareil

1. Mets Camille en anglais (scénario 1).
2. Ouvre une fenêtre privée (aucun stockage local), connecte-toi en Camille : l'interface s'affiche en anglais, même si ton navigateur est en français.
3. Dans la console du navigateur, `localStorage.getItem('flowcv.locale')` doit répondre `"en"` après la connexion.

### Scénario 3 · Navigateur en anglais, sans choix de compte

1. Crée un compte neuf (adresse jetable, par exemple `essai.langue@exemple.fr`) dans un navigateur dont la langue préférée est l'anglais, avec un stockage local vide.
2. La page de connexion s'affiche en anglais (`<html lang="en">`).
3. Une fois connecté, ouvre « Account » : English est sélectionné, alors que tu n'as encore rien choisi.
4. Avec un navigateur en allemand (langue inconnue), l'interface s'affiche en français.

### Scénario 4 · Une erreur serveur traduite

1. Déconnecte-toi, passe l'interface en anglais (navigateur en anglais).
2. Sur la page de connexion, saisis `camille.demo@exemple.fr` et un mauvais mot de passe : le message est « Wrong email or password », pas la phrase française.
3. Passe en français et refais la même chose : « E-mail ou mot de passe incorrect ».
4. Sur « Account » > « Change password », saisis un mauvais mot de passe actuel : le message suit aussi la langue active.
5. Coupe le serveur (Ctrl+C dans `npm run dev`) puis déclenche une action : le message de coupure réseau s'affiche dans la langue active, sans erreur technique.

### Scénario 5 · Un ancien CV (v1) s'ouvre et s'exporte

1. Les CV de démonstration créés avant la passe 6 ont des révisions en v1. Ouvre l'un d'eux depuis la bibliothèque : l'aperçu est complet, rien ne manque.
2. Ouvre « Historique » : les anciennes révisions s'ouvrent et se comparent.
3. Exporte le CV en PDF : l'export réussit et le PDF est identique à celui d'avant (même contenu, même ordre de lecture).
4. Fais une retouche : la nouvelle révision s'enregistre, et la révision courante est lue en `schemaVersion: 2`.
5. Restaure une ancienne révision v1 : elle revient comme nouvelle révision en v2, le contenu est identique.

### Cas limites

- `PUT /api/me/locale` avec `{ "locale": "de" }` : refusé en 400, `reason: "invalidInput"`, la langue du compte ne change pas.
- `PUT /api/me/locale` avec `{ "locale": null }` : le compte revient à « pas de choix », donc au navigateur. L'interface déjà ouverte ne bouge pas avant le prochain chargement.
- `localStorage` bloqué (navigation privée stricte) : la langue choisie reste valable pour la session, sans plantage.
- Une erreur dont le `reason` n'a pas de traduction : l'app affiche la phrase française du serveur plutôt qu'un texte vide.
- Les dates changent de format avec la langue (par exemple « 10 déc. » en français, « 10 Dec » en anglais).
- Le test e2e du conflit de l'éditeur est parfois instable sous charge : s'il échoue seul dans un lot, le relancer isolément (`npx playwright test e2e/editor.spec.ts`) avant d'y voir une régression.

### Checklist finale

- [ ] La carte « Langue » est entre « Mot de passe » et « Accès agents » et bascule l'interface immédiatement.
- [ ] Le choix survit au rechargement et à une session sans stockage local (langue du compte).
- [ ] Sans choix de compte, le navigateur décide (fr, en, sinon français).
- [ ] Une erreur de connexion s'affiche dans la langue active, en français comme en anglais.
- [ ] Une langue invalide est refusée en 400 sans modifier le compte.
- [ ] Un CV et ses révisions v1 s'ouvrent, se comparent et se restaurent.
- [ ] L'export PDF d'un ancien CV réussit.
- [ ] Une nouvelle révision est enregistrée en v2.
- [ ] `npm run check` passe (typecheck, lint avec détecteur de textes en dur, tests, e2e).
