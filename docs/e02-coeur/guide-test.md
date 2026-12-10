# Guide de test · passe 2 (le cœur)

Ce guide se joue à la main, dans l’ordre, en une heure environ. Il couvre les quatre stories de la passe : la bibliothèque (scénarios 1 à 4), l’éditeur et ses révisions (5 à 8), l’export PDF (9 à 11), l’historique (12 à 14). Toutes les données sont fictives.

## Prérequis

- Le dépôt est sur la branche `feat/e02-coeur`.
- Dans le dossier du projet :

```bash
source ~/.nvm/nvm.sh && nvm use
```

```bash
npm install
```

```bash
npm run setup:chromium
```

- Pour partir d’une base propre, supprimer `apps/server/data/` (ignoré par git), puis remplir les comptes fictifs :

```bash
npm run seed
```

- Comptes : `camille.demo@exemple.fr` / `demo-camille` (un CV de base et une variante liée à « Atelier Exemple ») et `louis.demo@exemple.fr` / `demo-louis` (un CV de base).
- Navigateur : Chrome ou Safari, une fenêtre normale et une fenêtre privée.
- Optionnel : l’extension VS Code REST Client pour [http/e02-coeur.http](../../http/e02-coeur.http).

## Scénario 1 · Démarrage et bibliothèque

1. Lancer `npm run dev`, ouvrir http://localhost:5173, se connecter avec Camille.
2. Attendu : « Mes CV », deux cartes avec leur vignette A4 : « CV de base » (pilule « CV de base ») et « Front-end · Atelier Exemple » (pilule « Variante »). Chaque carte a trois icônes : Dupliquer, Renommer, Supprimer.

## Scénario 2 · Créer une variante liée à une offre

1. Sur la carte « CV de base », cliquer sur l’icône Dupliquer.
2. Attendu : fenêtre « Créer une variante », avec Entreprise, Poste, Lien de l’offre (facultatif), Texte de l’offre, Titre de la variante.
3. Saisir Entreprise `Studio Fictif`, Poste `Développeuse full-stack`, un texte d’offre de deux lignes ; laisser le titre proposé ou le changer.
4. Valider.
5. Attendu : toast « Variante indépendante créée », une troisième carte (pilule « Variante »).
6. L’ouvrir, onglet « Offre » : l’offre saisie apparaît sous « Offre liée ».

## Scénario 3 · Renommer

1. Revenir à la bibliothèque. Icône Renommer de la nouvelle variante.
2. Vider le titre et valider. Attendu : refus, la fenêtre reste ouverte.
3. Saisir `Full-stack · Studio Fictif`, valider. Attendu : toast « CV renommé », la carte change de titre.

## Scénario 4 · Supprimer

1. Icône Supprimer du « CV de base ».
2. Attendu : fenêtre « Garder le CV de base » qui explique qu’il sert de point de départ aux variantes. « Compris » ferme sans rien supprimer.
3. Icône Supprimer de « Full-stack · Studio Fictif ».
4. Attendu : « Supprimer « Full-stack · Studio Fictif » ? », avec le nombre de révisions et de PDF supprimés et « Le CV de base n’est pas touché. ». Confirmer.
5. Attendu : toast « CV supprimé », la carte disparaît.

## Scénario 5 · Retoucher le contenu avec l’aperçu A4

1. Ouvrir « CV de base ». Attendu : la barre du haut affiche Retour, le titre, `r1` (ou le numéro actuel), Historique, Enregistrer, PDF. À gauche les onglets Contenu, Mise en page, Offre ; à droite l’aperçu A4 avec la puce « A4 · 1 page ».
2. Dans « En-tête », changer le Nom. Attendu : l’aperçu suit à chaque frappe, « Modifications non enregistrées » apparaît.
3. Dans une section, ajouter une entrée, remplir Intitulé et Dates. Monter une section avec la flèche.
4. Cliquer sur « Enregistrer ». Attendu : toast « Révision 2 enregistrée » (ou le numéro suivant), le badge de révision change, l’alerte de modifications disparaît.

## Scénario 6 · Mise en page

1. Onglet « Mise en page » : passer en deux colonnes, changer la police, la couleur d’accent, les tailles (le curseur affiche `+N pt`), les marges.
2. Attendu : l’aperçu suit chaque réglage ; en deux colonnes, la note rappelle que l’ordre de lecture le plus sûr pour les ATS reste la colonne unique.
3. Enregistrer.

## Scénario 7 · Conflit entre deux onglets

1. Ouvrir le même CV dans un deuxième onglet.
2. Onglet A : changer l’intitulé du poste, Enregistrer.
3. Onglet B (resté sur l’ancienne révision) : changer autre chose, Enregistrer.
4. Attendu : bandeau « Une autre session a enregistré la révision n pendant que tu modifiais… » avec « Recharger » et « Enregistrer quand même ».
5. « Enregistrer quand même ». Attendu : une révision de plus, par-dessus, rien d’effacé.
6. Refaire le conflit, cette fois avec « Recharger » : l’éditeur reprend la version du serveur.

## Scénario 8 · Quitter sans enregistrer

1. Modifier un champ sans enregistrer, cliquer sur Retour.
2. Attendu : « Quitter sans enregistrer ? » avec « Rester » et « Quitter sans enregistrer ». Rester garde la saisie.
3. Même essai avec le bouton « Historique » : même fenêtre.

## Scénario 9 · Exporter un PDF

1. Sur un CV enregistré, sans modification en cours, cliquer sur « PDF ».
2. Attendu : fenêtre « Télécharger le PDF » : nom du fichier (`CV_<Nom>_<titre>_r<n>.pdf`), « Révision n · Alexandre · date », « Génération sur le serveur… » puis la puce « A4 · 1 page », le début de l’empreinte et le bouton « Télécharger ».
3. Déplier « Texte extrait du PDF ». Attendu : le texte dans l’ordre en-tête, colonne principale, colonne latérale.
4. Télécharger et ouvrir le fichier : même rendu que l’aperçu (polices, marges, couleur).

## Scénario 10 · Modifications non enregistrées et débordement

1. Ajouter assez de puces pour dépasser une page. Attendu : la puce de l’aperçu passe à « Déborde sur 2 pages ».
2. Sans enregistrer, cliquer sur « PDF ». Attendu : « Tes modifications non enregistrées ne sont pas dans ce PDF. » et le bouton « Enregistrer d’abord ».
3. Cliquer sur « Enregistrer d’abord ». Attendu : la fenêtre passe à la nouvelle révision et annonce « Déborde sur 2 pages ».

## Scénario 11 · Texte extrait dans l’éditeur

1. Dans la barre au-dessus de l’aperçu, activer « Texte extrait ».
2. Attendu : l’aperçu laisse place au texte brut et la puce indique « Ordre de lecture du PDF : … ». Un second clic revient à l’aperçu.

## Scénario 12 · Historique

1. Cliquer sur « Historique ».
2. Attendu : titre « Historique », « <titre> · N révisions », la liste de la plus récente à la plus ancienne. Chaque carte : `rN`, la pilule « Actuelle » sur la plus récente, le libellé, « Alexandre · canal · date », une case « Comparer », « PDF », et « Restaurer » sauf sur l’actuelle.

## Scénario 13 · Comparer deux révisions

1. Cocher r1 puis la révision actuelle.
2. Attendu : les deux feuilles côte à côte (la plus ancienne à gauche), « Mise en page » avec les réglages modifiés (`Colonnes 1 → 2`, etc.) ou « Aucun réglage modifié. », et « Contenu · N lignes modifiées » : lignes ajoutées sur fond vert avec `+`, retirées barrées avec `−`, les lignes identiques regroupées.
3. Cocher une troisième révision. Attendu : elle remplace la plus ancienne des deux sélections.

## Scénario 14 · Restaurer, puis retrouver les anciens PDF

1. Ouvrir le PDF d’une ancienne révision (bouton « PDF » de sa carte), noter le début de l’empreinte.
2. « Restaurer » sur cette révision.
3. Attendu : toast « Révision n restaurée en révision m, rien n’est effacé », une nouvelle carte en tête « Restauration de la révision n » marquée « Actuelle », la comparaison ouverte sur n → m avec « Aucun réglage modifié. ».
4. Rouvrir le PDF de la révision n. Attendu : même empreinte qu’au point 1.
5. « Ouvrir dans l’éditeur ». Attendu : le contenu de la révision n, badge `rm`.

## Scénario 15 · Isolation entre comptes

1. Copier l’adresse de l’historique d’un CV de Camille (`/cv/…/historique`).
2. Fenêtre privée : se connecter avec Louis, coller l’adresse.
3. Attendu : « Ce CV est introuvable ». Même chose avec l’adresse de l’éditeur.

## Scénario 16 · Vérification automatique

1. Arrêter `npm run dev` (les ports 5173 et 8787 doivent être libres).
2. Lancer `npm run check`.
3. Attendu : typecheck, lint, Vitest puis Playwright passent ; code de sortie 0.
4. `git status` : ni `data/` ni PDF dans la liste.

## Cas limites

- Double clic rapide sur « Enregistrer » : une seule révision créée (clé d’idempotence, requête 9 du fichier HTTP).
- Exporter deux fois la même révision : même empreinte, même fichier (requête 12).
- Restaurer avec une base périmée : 409, aucune révision créée (requête 17).
- Historique, révision ou restauration d’un CV de Camille avec la session de Louis : 404 (requêtes 19 à 21).
- CV dont le nom est vide : fichier nommé `CV_<titre>_r<n>.pdf`.
- CV vide exporté : « Aucun texte : le CV est vide. » dans le texte extrait.
- Écran de téléphone : l’historique passe sur une colonne, les feuilles comparées l’une sous l’autre.
- Thème sombre du système : éditeur, fenêtre PDF et historique restent lisibles.

## Checklist finale

- [ ] Bibliothèque : variante avec offre, renommage, suppression, CV de base protégé
- [ ] Éditeur : l’aperçu suit chaque frappe et chaque réglage
- [ ] Chaque « Enregistrer » crée une révision numérotée
- [ ] Conflit : bandeau, « Recharger » et « Enregistrer quand même »
- [ ] « Quitter sans enregistrer ? » depuis Retour et Historique
- [ ] Offre liée enregistrée sans créer de révision
- [ ] PDF : nom, pages, texte extrait, empreinte, téléchargement fidèle à l’aperçu
- [ ] Modifications non enregistrées signalées, « Enregistrer d’abord » fonctionne
- [ ] Débordement annoncé dans l’aperçu et dans la fenêtre PDF
- [ ] Historique : liste, comparaison mise en page et contenu
- [ ] Restauration : nouvelle révision, rien d’effacé, anciens PDF identiques
- [ ] CV d’un autre compte : « Ce CV est introuvable »
- [ ] `npm run check` vert, `git status` propre
