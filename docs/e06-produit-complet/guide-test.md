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

## Bloc 1 · La Data

### Prérequis

- `npm run seed` puis `npm run dev` (web sur http://localhost:5173, serveur sur http://localhost:8787).
- Compte de démonstration : `camille.demo@exemple.fr` / `demo-camille`. Le seed remplit sa Data seulement si elle n'existe pas encore : pour repartir d'une Data fraîche, utilise un dossier de données neuf.
- Un accès agent : page « Compte », « Accès des agents », « Créer un accès », puis colle le message dans une nouvelle conversation de l'agent.
- Fichiers d'essai **fictifs** : une petite image PNG, un PDF, un ZIP avec un CSV (`http/e06-fixtures/` en contient), un ZIP sans CSV, un fichier de 21 Mo.

### Scénario 6 · Saisir dans l'app

1. Connecte-toi en Camille et ouvre « Data » : la page arrive sur « Expériences », avec « Développeuse backend », Norda Énergie et deux réalisations « Confirmé ».
2. « Ajouter une expérience » : saisis un intitulé et une organisation fictifs, « Enregistrer ».
3. « Ajouter un fait » : saisis « Migration vers PostgreSQL ». Il apparaît « Confirmé », avec « Saisie · Saisie dans flowcv ».
4. Modifie le fait, puis supprime-le : une confirmation est demandée.
5. « Marquer comme vérifiée » : la date de vérification s'affiche sur l'entrée.
6. Ouvre « Informations et sources », change le titre visé, ajoute un lien, « Enregistrer ».

### Scénario 7 · L'agent écrit

1. Demande à l'agent : « Lis ma Data puis ajoute à l'expérience Norda Énergie le fait fictif "Automatisation des déploiements", source GitHub. »
2. Dans l'app (recharge la page) : le fait est « À vérifier », l'historique montre la révision signée par l'agent.
3. Demande à l'agent de l'utiliser dans un CV : il doit refuser tant qu'il n'est pas confirmé.
4. Demande à l'agent de reformuler un fait confirmé : après rechargement, ce fait est « À vérifier ».

### Scénario 8 · Confirmer ou retirer

1. Le raccourci « À vérifier · N » apparaît sous les rubriques.
2. « Confirmer » le fait Kubernetes : il passe « Confirmé » et sort de la liste.
3. Sur un autre fait à vérifier, « Retirer » : il disparaît. Quand il n'en reste plus, la vue affiche « Rien à vérifier pour l’instant » et le raccourci disparaît.

### Scénario 9 · Un conflit

1. Ouvre « Ajouter un fait » et saisis un texte sans enregistrer.
2. Sans masquer cette fenêtre (place-la à côté d’une seconde fenêtre ou de l’agent, sinon l’app relit la Data au retour sur l’onglet), fais un petit changement dans la Data par l’agent ou par la seconde fenêtre.
3. « Enregistrer » : la fenêtre reste ouverte, le message dit que la Data a été modifiée entre-temps et que ta saisie est conservée.
4. « Enregistrer » à nouveau : le fait est ajouté, le changement de l'agent est toujours là.

### Scénario 10 · Historique

1. « Historique » : les révisions sont listées, la plus récente en haut.
2. Choisis une ancienne révision : la différence avec la version actuelle s'affiche.
3. « Revenir à cette révision », confirme : une nouvelle révision « Retour à la révision N » apparaît, rien n'a disparu de la liste, la photo et les sources sont intactes.

### Scénario 11 · Photo

1. « Informations et sources », « Ajouter une photo » : choisis le PNG. La pastille montre l'image.
2. « Remplacer la photo » avec une autre image, puis « Supprimer » et confirme : les initiales reviennent.

### Scénario 12 · Sources

1. Glisse le ZIP et le PDF dans la zone, ou « Choisir des fichiers » : ils apparaissent « Pas encore lu ».
2. Demande à l'agent : « Liste mes sources et lis le CSV du ZIP. »
3. Recharge la page : la source lue affiche « Lu par l’agent le ... ».
4. Supprime une source : une confirmation est demandée.

### Scénario 13 · Téléphone

1. Passe la fenêtre en 375 × 812 (outils du navigateur) et ouvre `/data`.
2. La liste des rubriques s'affiche, avec le premier fait à vérifier en tête s'il y en a un.
3. Ouvre une rubrique, confirme un fait, reviens avec le lien « Data ».
4. « Déposer une source » mène à la zone Sources. Rien ne déborde horizontalement.

### Scénario 14 · Anglais

1. « Compte », langue « English », puis « Data ».
2. Rubriques (« Experience »...), boutons, statuts (« Confirmed », « To check ») et messages sont en anglais. Ce que tu as saisi reste tel quel.
3. Limite connue : dans l'historique, le texte comparé reste en français.

### Cas limites

- Fichier de 21 Mo dans les Sources : refusé avec son nom et « Ce fichier est trop lourd. », les autres fichiers du même envoi passent.
- PDF choisi comme photo (choisir « tous les fichiers » dans la fenêtre du système) : « Ce type de fichier n’est pas accepté. ».
- Fichier texte renommé en `.png` : refusé aussi, le type est lu dans le contenu.
- ZIP sans CSV : accepté ; l'agent voit la liste des fichiers, et demander `Positions.csv` répond que le fichier est absent de l'archive. Lister le ZIP suffit à marquer la source lue, une demande en échec ne la marque pas.
- Opération sur une entrée supprimée (agent : `add_fact` sur un `entryId` disparu) : « Opération 1 : L'entrée ... est introuvable », aucune opération du lot n'est enregistrée.
- Second compte : il ne voit ni la Data, ni la photo, ni les sources du premier.
- Comparaison avec une révision qui ne diffère que par une vérification : « Aucune différence de texte avec la version actuelle. » (limite connue).

### Checklist finale

- [ ] Un fait saisi dans l'app est « Confirmé », source « Saisie dans flowcv ».
- [ ] Un fait `github` seul est « À vérifier » jusqu'à confirmation.
- [ ] Un conflit ne perd ni la saisie ni le changement de l'autre.
- [ ] Revenir à une révision crée une nouvelle révision.
- [ ] Photo : dépôt, remplacement, suppression.
- [ ] Sources : dépôt, « Pas encore lu » puis « Lu par l’agent le ... », suppression.
- [ ] Les fichiers trop lourds ou de mauvais type sont refusés avec un message clair.
- [ ] Un autre compte ne voit rien.
- [ ] Téléphone et anglais utilisables.
- [ ] `npm run check` passe.

## Bloc 2 · La candidature

### Prérequis

- `npm run seed` puis `npm run dev`, connecté en Camille (voir le bloc 1).
- Un accès agent créé dans « Compte » et branché dans une nouvelle conversation. Si l'agent était déjà connecté avant la mise à jour, reconnecte-le : il garde sinon l'ancienne liste d'outils.
- Une offre **fictive**, par exemple : « Norda Énergie cherche une personne en backend. Indispensable : Python, PostgreSQL. Apprécié : Kubernetes, Rust. »

### Scénario 15 · Le mode d'emploi vient du serveur

1. Dans un dossier sans le skill, demande : « Appelle get_guide et donne-moi le titre de ses sections. » La première est « Règle qui prime sur tout ».
2. Dans une nouvelle conversation, colle l'offre sans autre consigne : l'agent appelle `get_guide` avant d'écrire.
3. Arrête le serveur, renomme provisoirement `.agents/skills/flowcv-candidature/SKILL.md`, relance : il refuse de démarrer et nomme le fichier manquant. Remets le nom d'origine.

### Scénario 16 · Une candidature complète

1. Colle l'offre fictive et demande une candidature.
2. L'agent crée la variante, range exigences et recherche, puis pose des questions sur ce qui n'est pas prouvé.
3. Réponds « non, jamais utilisé » pour Rust : Rust n'apparaît pas dans le CV, et l'agent le liste sans preuve.
4. Il rend le lien de la révision, celui du PDF, les exigences sans preuve et les points de vigilance. Relis le PDF.

### Scénario 17 · L'onglet Offre

1. Ouvre la variante, onglet « Offre » : exigences « Relevées par » l'agent, entreprise, points de vigilance, questions.
2. Passe une exigence en obligatoire, supprimes-en une, « Enregistrer les exigences », recharge : tes corrections sont là.

### Scénario 18 · Un fait à vérifier est refusé

1. Demande à l'agent de citer dans le CV un fait « À vérifier ».
2. La sauvegarde est refusée et nomme le fait. Aucune révision n'est ajoutée.

### Cas limites

- Entreprise inventée, sans avis : l'agent dit qu'il n'a rien trouvé, aucun point de vigilance n'est affiché.
- CV sans offre liée : l'onglet propose d'en lier une, sans exigences ni recherche.
- Téléphone (375 × 812) : l'onglet Offre tient sans défilement horizontal.
- Anglais : tous les intitulés de l'onglet sont traduits, le contenu écrit par l'agent reste dans sa langue.
- Thème sombre : textes et champs restent lisibles.

### Checklist finale

- [ ] `get_guide` répond sans skill installé, et le serveur refuse de démarrer sans le fichier.
- [ ] Une candidature va de l'offre au PDF.
- [ ] Aucune exigence sans preuve n'est dans le CV.
- [ ] Un fait à vérifier est refusé.
- [ ] Les exigences corrigées sont gardées.
- [ ] L'onglet Offre est lisible sur téléphone, en anglais et en sombre.

## Bloc 3 · Retour visuel et notes ATS

### Prérequis

- Les mêmes que le bloc 2. Reconnecte l'agent : l'outil `check_revision` est nouveau.
- Une offre **fictive** avec un choix, par exemple : « Norda Énergie. Indispensable : Python. Au moins une compétence parmi Docker et Kubernetes. Apprécié : Rust. »
- Dans la Data : deux faits confirmés qui nomment Python et Docker, rien sur Kubernetes ni Rust.

### Scénario 19 · L'agent corrige avec les notes

1. Demande une candidature. L'agent met Docker et Kubernetes dans un même groupe, avec un minimum de 1.
2. Il enregistre, lit `check`, corrige, puis appelle `check_revision` avant l'export.
3. Au rendu, il donne les deux notes. Python et Docker dans le CV : correspondance **86** (3 + 3 sur 7). Rust est annoncé sans preuve et n'est pas dans le CV.

### Scénario 20 · L'onglet Contrôle

1. Ouvre la variante : deux pastilles en haut. Clique sur l'une, l'onglet « Contrôle » s'ouvre.
2. Vérifie les pages, le remplissage, « Voir le texte lu dans le PDF », puis chaque point avec sa correction.
3. Modifie une ligne sans enregistrer : l'onglet dit que les notes portent sur la version enregistrée.

### Scénario 21 · Une note qui suit les exigences et la Data

1. Onglet « Offre » : retire Rust, enregistre. La correspondance passe à **100**.
2. Demande « au moins 2 » dans le groupe, enregistre : **67**.
3. Dans la Data, supprime le fait Docker, puis rouvre le CV : la note baisse et Docker devient « Sans preuve », écrit dans le CV sans fait confirmé.

### Scénario 22 · Historique et comparaison

1. Une révision jamais contrôlée propose « Contrôler ». Clique : ses pastilles apparaissent.
2. Coche deux révisions : « Notes ATS » montre « avant → après » et les points qui changent.
3. Ouvre le lien d'une révision (page de révision) : le détail est au-dessus de l'aperçu.

### Cas limites

- CV sans offre : la lisibilité seule, avec une phrase qui explique pourquoi.
- CV vide : lisibilité basse, « Le CV n'a aucun contenu visible ».
- Deux colonnes : si les lignes se mélangent, le point « Ordre de lecture » le dit.
- Supprimer un membre d'un groupe : le nombre demandé redescend au nombre restant.
- Téléphone (375 × 812) : les pastilles passent sous le titre, rien ne déborde.
- Anglais : tout est traduit, sauf les noms d'exigences et les faits.

### Checklist finale

- [ ] Les deux notes sont les mêmes dans l'app et chez l'agent.
- [ ] Une exigence sans fait confirmé ne compte jamais.
- [ ] Un groupe « N parmi M » ne pénalise pas au-delà de N.
- [ ] La note change après une correction des exigences ou de la Data.
- [ ] L'agent n'écarte aucune offre à cause d'une note.
- [ ] Aucun numéro de révision ni nom d'agent à l'écran.
- [ ] `npm run check` passe.

## Bloc 4 · Templates et mise en page

### Prérequis

- Une copie locale de la base, jamais la production.
- Un compte fictif avec un CV de base et au moins une variante.
- Pour l'agent : reconnecter flowcv, la liste des outils a changé.

### Scénario 23 · La migration

1. Avant la mise à niveau, note le rendu d'un CV et télécharge son PDF.
2. Lance la nouvelle version, ouvre « Templates » : « Ancien CV de base » est là.
3. Rouvre le CV et le PDF : rien n'a changé, l'historique est complet.

### Scénario 24 · Gérer les templates

1. « Nouveau template », choisis « Deux colonnes », nomme-le, crée.
2. Change un style de titre : l'aperçu suit aussitôt. Quitte sans enregistrer : une confirmation s'affiche.
3. Enregistre, reviens à la liste, duplique, renomme, supprime la copie.
4. Crée un template depuis un de tes CV : aucun texte du CV n'apparaît dans l'aperçu.

### Scénario 25 · Appliquer et reprendre

1. Ouvre un CV, onglet « Mise en page ». Choisis un template, « Appliquer » : l'aperçu change, le texte non. Enregistre.
2. Modifie ce template, puis rouvre le CV : il n'a pas bougé et l'onglet annonce que le template a changé.
3. « Reprendre la dernière version », enregistre : le CV suit.
4. Supprime le template : le CV garde sa mise en page.

### Scénario 26 · Les réglages

1. Ouvre chaque groupe du panneau et change un réglage : l'aperçu suit.
2. Passe en « Mixte », mets une section en pleine largeur et deux côte à côte.
3. Pose un saut de page et un numéro de page, exporte : le PDF a les mêmes pages que l'aperçu.
4. Compare les deux révisions dans l'historique : les réglages changés sont nommés en clair.

### Scénario 27 · L'agent choisit

1. Demande une candidature. L'agent lit `list_templates`, choisit selon l'offre et applique avec `apply_template`.
2. Il ne change jamais le texte en appliquant.
3. Si la lisibilité baisse à cause des colonnes, il propose un template à une colonne.

### Scénario 28 · Téléphone (375 × 812)

1. L'icône des templates est en haut. La liste tient sans déborder.
2. Dans un CV, l'onglet « Mise en page » propose seulement le choix du template.

### Cas limites

- Compte sans template : la page propose d'en créer un, l'onglet du CV le dit aussi.
- Photo activée sans photo dans la Data : des initiales, dans l'aperçu comme dans le PDF.
- Niveaux sans fait confirmé : le nom seul, sans points ni barres.
- Template d'un autre compte : « introuvable ».
- Section absente du template : elle reste, à la fin.
- Anglais : tous les réglages sont traduits.

### Checklist finale

- [ ] Un ancien CV garde exactement son rendu.
- [ ] Appliquer un template ne change aucun mot.
- [ ] Modifier ou supprimer un template ne change aucun CV.
- [ ] Aperçu et PDF identiques sur une et deux colonnes.
- [ ] Aucun numéro de révision ni nom d'agent à l'écran.
- [ ] `npm run check` passe.
