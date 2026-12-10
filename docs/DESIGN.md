# Design system flowcv

Source : l’artefact « Personal Brand - Design System » (https://claude.ai/artifact/Waji3RqzitdhXn27mnumV7). Ce fichier en reprend ce qui sert à l’interface de flowcv. Il note aussi les écarts acceptés pour ce projet. La [maquette](../maquette/index.html) est l’implémentation de référence.

## Principes

- Luxe sobre. Neutres chauds, l’anthracite n’est jamais un noir pur.
- Contraste WCAG AA partout.
- Pas d’emoji, pas de néon, pas de couleur froide ou saturée dans l’interface.
- Majuscule en début de phrase seulement, partout (titres, boutons, navigation). Les petites majuscules espacées (`0.18em`) sont réservées au micro-libellé « eyebrow ».
- Le point médian ` · ` sert de séparateur en micro-typographie. Le tiret cadratin `—` sert aux incises.

## Écarts acceptés pour flowcv

1. **Bouton principal en `#86624A`** en clair (`#D2BA9C` en sombre) au lieu de l’umber `#B28C6E`, pour la lisibilité du texte sur le bouton. L’umber reste l’accent des filets et des états.
2. **Libellés de champ en 13 px**, avec seule la première lettre en majuscule (pas de capitales espacées).

## Tokens

Les variables CSS sont celles de la maquette. Elles utilisent `light-dark()` pour gérer les deux thèmes.

| Rôle | Variable | Clair | Sombre |
|---|---|---|---|
| Fond | `--bg` | `#E9E4DA` | `#1A1A1A` |
| Surface | `--sf` | `#F7F5F1` | `#232220` |
| Surface 2 | `--sf2` | `#FBF9F6` | `#353334` |
| Texte | `--ink` | `#1A1A1A` | `#F7F5F1` |
| Texte atténué | `--mut` | `#5E5E5E` | `#B6B0A6` |
| Filet | `--line` | `rgba(26,26,26,.10)` | `rgba(247,245,241,.10)` |
| Filet appuyé | `--lines` | `rgba(26,26,26,.22)` | `rgba(247,245,241,.22)` |
| Accent | `--ac` | `#B28C6E` | `#C9A484` |
| Bouton principal | `--act` | `#86624A` | `#D2BA9C` |
| Accent doux | `--acs` | `rgba(178,140,110,.2)` | `rgba(201,164,132,.18)` |
| Succès | `--ok` | `#2F6B4A` | `#9BD0AE` |
| Avertissement | `--warn` | `#8F5410` | `#E8BC78` |

Palette de marque d’origine : linen whisper `#E9E4DA`, soft oak `#D2BA9C`, warm umber `#B28C6E`, deep anthracite `#1A1A1A`, ivory highlight `#F7F5F1`, paper grain beige `#EFE8DC`, soft graphite line `#5E5E5E`.

### Typographie

- **Titres** : Josefin Sans, graisse 300 ou 400, interlettrage `-0.01em` à `-0.015em`.
- **Texte et interface** : Inter, graisse 400, 500 ou 600. Corps de texte en 16 px, interligne 1.6.
- **Code et chiffres précis** : JetBrains Mono.
- Échelle : display `clamp(48px, 6vw, 88px)`, h1 `clamp(36px, 4vw, 56px)`, h2 `clamp(28px, 3vw, 40px)`, h3 22, lead 20, body 16, small 14, micro 12. Libellés de champ en 13 (voir l’écart 2).

### Espacement, rayons, ombres

- Espacements : 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- Rayons : 4 · 8 · 14 (boutons, champs) · 22 (cartes) · 32 · pilule (étiquettes seulement). Jamais d’angle droit.
- Ombres en trois niveaux, teintées chaud : `--sh1` au repos, `--sh` au survol, `--shl` pour les modales.
- Les bordures sont des filets de 1 px. Les boutons et les champs prennent une ombre interne plutôt qu’une bordure épaisse.

### Mouvement

- Easing `cubic-bezier(.22,.61,.36,1)`. 140 ms au survol, 240 ms par défaut, 480 ms pour les transitions lentes.
- Fondus et translations de 4 à 12 px. Pas de rebond, pas de ressort, pas de spinner.
- Survol d’une carte : l’ombre monte d’un niveau, translation de 2 px vers le haut. Appui : translation de 1 px vers le bas, jamais d’échelle sous 0.98.

### Icônes

Lucide, trait de 1.5 px, jamais rempli, en `--mut`. Tailles 16, 20 ou 24, alignées sur la hauteur de ligne du texte voisin. Les icônes ne prennent jamais la couleur d’accent.

## États de chargement, d’erreur et vides

Planche de référence : la section « États » de l’artefact [flowcv · planche des écrans](https://claude.ai/artifact/LqmBynsvZcFiWfCLfVcpqP) (cinq artboards, de « États · loader général » à « États · robustesse du mot de passe »). Les composants sont à prévoir dès la passe 1.

### Tokens propres aux états

| Rôle | Variable | Clair | Sombre |
|---|---|---|---|
| Erreur | `--err` | `#9B2C2C` | `#F2A1A1` |
| Fond d’erreur | `--errs` | `rgba(155,44,44,.08)` | `rgba(242,161,161,.12)` |
| Bloc de squelette | `--skel` | `#E6E0D5` | `#3A3836` |

`--err` reprend la couleur de `.btn.danger` de la maquette. C’est la seule couleur d’erreur : `#8A2F24` (lien « Supprimer le compte ») s’aligne dessus à l’implémentation.

### Règles communes

- **Seuils** : rien ne s’affiche avant 300 ms d’attente. Un loader ou un squelette affiché reste au moins 400 ms, pour ne pas clignoter.
- **Accessibilité** : le conteneur qui charge porte `aria-busy="true"`. Un message de chargement ou un décompte de résultats est en `role="status"`, une erreur en `role="alert"`. Les dessins et blocs décoratifs sont en `aria-hidden="true"`. Le contraste reste AA (`--err` sur `--sf` : 7:1).
- **Mouvement** : `--ease`, durées du design system. Avec `prefers-reduced-motion: reduce`, plus aucune animation : la feuille et les squelettes sont fixes, le filet devient une barre fixe à 40 % d’opacité, le toast apparaît sans glisser.
- **Pas de spinner**, conformément à la section Mouvement.

### Loader général

Le geste commun : une feuille de CV qui glisse de 8 px sur la pile, et un filet `--act` qui court sur une piste `--line`.

| Variante | Quand | Forme et tokens |
|---|---|---|
| Démarrage de l’app | Le serveur local répond et la session est lue. | Plein écran sur `--bg`, centré : pile de deux feuilles (`--sf`, `--sf2`, ombre `--shl`), le mot « flowcv » en Josefin 28, filet de 160 × 3 px, message `role="status"` qui dit ce qui s’ouvre (« Ouverture de ta bibliothèque… »). Glissement 1.6 s. |
| Page ou vue entière | La forme de la vue n’est pas connue (changement de page, ouverture de l’éditeur). | Filet de 2 px sous l’en-tête, qui reste utilisable. Message en fondu (480 ms) au centre si l’attente dure. Dès que la forme est connue, on passe au squelette. |
| Action en cours | Un bouton lance un travail long (PDF, export). | Le libellé passe au présent (« Création du PDF… »), filet de 3 px au pied du bouton, `aria-busy="true"`, largeur figée, clics répétés ignorés. |

### Squelettes de chargement

Quand la forme de la vue est connue mais pas ses données. Blocs `--skel` aux rayons du composant réel (6 pour les lignes, 14 pour les champs, pilule pour les étiquettes), sur la surface réelle. Respiration de l’opacité de 1 à 0.55 en 1.6 s, sans reflet qui balaie. Une phrase masquée en `role="status"` (« Chargement des CV… »).

| Squelette | Où | Forme |
|---|---|---|
| Carte de CV | Bibliothèque | Carte `--sf` rayon 22 : vignette de feuille sur `--bg`, titre à 70 %, méta à 45 %, deux pilules. Autant de cartes que la grille en tient, 6 au plus. |
| Liste de révisions | Historique | Cinq lignes : rond d’auteur 28 px, deux lignes, date courte à droite, séparées par `--line`. |
| Panneau de l’éditeur | Éditeur | Quatre onglets (le premier plus foncé), puis trois sections `--sf2` avec un libellé et deux champs de 40 px. |
| Aperçu A4 | Éditeur, téléchargement | Feuille au ratio 794 × 1123 dès le premier rendu, ombre `--sh` : la page ne saute pas quand l’aperçu arrive. |

### États d’erreur

| Composant | Quand | Forme et tokens |
|---|---|---|
| Erreur de formulaire inline | Champ invalide, au départ du champ ou à l’envoi, jamais pendant la frappe. | Filet interne de 1.5 px `--err`, message 13 px `--err` avec icône cercle-alerte sous le champ, relié par `aria-describedby` ; `aria-invalid="true"`. Une erreur rendue par le serveur (identifiants incorrects) va dans un bandeau `--errs` en tête du formulaire, en `role="alert"`. Le focus va au premier champ fautif. |
| Erreur de page | La vue entière n’a pas pu se charger, par exemple serveur injoignable. | Remplace le contenu sous l’en-tête. Pastille `--acs` avec icône `--mut` (pas de rouge : la personne n’y est pour rien), titre Josefin 28 « Le serveur ne répond pas », phrase qui rassure sur les données, bouton principal « Réessayer » (`--act`), ligne mono avec l’heure de l’échec et le prochain essai automatique. `role="alert"`. |
| CV introuvable (404) | Identifiant de CV ou de révision inconnu, ou appartenant à un autre compte : même message dans les deux cas. | Feuille en pointillé `--ac` marquée « 404 » en Josefin 300 `--act`, titre « Ce CV est introuvable », bouton sombre `--ink` « Retour à la bibliothèque ». Titre de page : « CV introuvable · flowcv ». |
| Toast d’erreur | Une action ponctuelle échoue sans casser la vue : enregistrer, exporter, copier. | Fond `--ink`, texte `--bg`, icône `--err` sombre, ombre `--shl`, rayon 14, largeur 400 px, en bas à droite à 24 px (pleine largeur moins 16 px sur téléphone). Titre court, phrase sur l’état des données, bouton « Réessayer » et bouton « Fermer ». Ne disparaît pas seul. Trois au plus, empilés. Entrée 240 ms, translation de 8 px. `role="alert"`. |

### États vides

Toujours dans cet ordre : un dessin léger (pastille `--acs` 48 px avec une icône Lucide `--mut`, ou la feuille en pointillé `--ac`), un titre Josefin 24 qui nomme ce qui manque, une phrase qui dit pourquoi c’est utile, une seule action. L’action est principale (`--act`) seulement quand c’est le premier pas du parcours.

| État | Où | Contenu |
|---|---|---|
| Bibliothèque vide | Bibliothèque, aucun CV | L’écran « Bibliothèque vide » de la planche fait foi : feuille en pointillé « Ton CV de base ira ici », titre « Commence par ton CV de base », encart de consigne pour l’agent, bouton principal « Créer un CV vide ». |
| Historique sans révision | Colonne de l’historique | Icône historique, « Pas encore de révision », phrase sur comparer et restaurer, bouton secondaire « Retour à l’éditeur ». |
| Aucune offre liée | Onglet Offre d’une variante | Icône lien, « Aucune offre liée », phrase sur l’usage par l’agent, bouton secondaire « Lier une offre ». Sur la carte de CV, une simple ligne « Aucune offre » en `--mut`. Jamais sur le CV de base. |
| Résultat de recherche vide | Recherche de la bibliothèque | Sans dessin : le champ reste visible au-dessus, titre « Aucun CV pour « saisie » », conseil de recherche, bouton secondaire « Effacer la recherche ». Le nombre de résultats est annoncé en `role="status"`. |
| Aucun accès agent | Carte « Accès des agents », page Compte | Pastille `--acs` 48 px avec l’étincelle `--mut`, « Aucun accès agent », phrase sur ce que l’agent pourra faire. L’action reste « Créer un accès » dans l’en-tête de la carte. |

### Indicateur de robustesse du mot de passe

Sous le champ « Mot de passe » de l’inscription (et du changement de mot de passe). Indicatif seulement : il ne bloque ni la saisie ni l’envoi, et le bouton « Créer mon compte » reste actif. Seule une longueur sous 5 caractères est refusée, à l’envoi, par une erreur inline.

- **Calcul** : un point à 8 caractères, un autre à 12 ; un point si le mot de passe mêle 2 familles (minuscules, majuscules, chiffres, symboles), un autre à 3. 0 ou 1 point : faible ; 2 : moyen ; 3 ou 4 : fort. Sous 5 caractères, pas de niveau mais le nombre de caractères manquants, en `--mut`.
- **Forme** : trois segments de 4 px sur une piste `--line`, écart 4 px. Faible : 1 segment `--err` ; moyen : 2 segments `--warn` ; fort : 3 segments `--ok`. En dessous, une ligne de 13 px : le niveau en gras dans sa couleur, puis « · accepté » et un conseil. Le mot porte le sens, jamais la couleur seule.
- **Accessibilité** : la ligne est reliée au champ par `aria-describedby` et annoncée en `aria-live="polite"` ; les segments sont `aria-hidden`. Une icône d’œil, placée à droite dans le champ, affiche ou masque le mot de passe : bouton en `aria-pressed`, nommé « Afficher le mot de passe » ou « Masquer le mot de passe », œil barré quand le mot de passe est visible.
- **Mouvement** : les segments changent de couleur en 240 ms, sans transition sous `prefers-reduced-motion`.

## Écrans de la passe 2 (bibliothèque, éditeur, PDF, historique)

Écarts et précisions par rapport à la maquette, reportés aussi dans la planche des écrans.

| Composant | Où | Forme et tokens |
|---|---|---|
| Actions de carte | Bibliothèque | Trois boutons icône 36 px sous la vignette : Dupliquer, Renommer, Supprimer, nommés « Dupliquer <titre> »… Le clic sur la vignette ouvre le CV. |
| Fenêtres de la bibliothèque | Bibliothèque | Modale rayon 22 : « Créer une variante » (entreprise, poste, lien facultatif, texte de l’offre, titre proposé), « Renommer le CV », « Supprimer « titre » ? » (rappelle le nombre de révisions et de PDF supprimés, bouton sombre `--ink`), « Garder le CV de base » quand des variantes en dépendent (un seul bouton « Compris »). |
| Toast de succès | Partout | Pilule `--ink` sur `--bg`, ombre `--shl`, centrée en bas à 24 px, une phrase (« Révision 3 enregistrée », « CV renommé »). Disparaît seule. `role="status"`. |
| Barre de l’éditeur | Éditeur | Retour, titre, badge mono `rN`, puis trois boutons `sm` : « Historique » (fantôme, masqué sous 640 px), « Enregistrer » (secondaire), « PDF » (principal `--act`). L’alerte « Modifications non enregistrées » est une puce `warn`. |
| Onglets | Éditeur | Contenu, Mise en page, Offre. Ne rétrécissent jamais : la rangée défile horizontalement sur petit écran. Onglet actif `--ink`. |
| Curseurs de taille | Mise en page | La valeur des tailles relatives s’affiche signée, `+9 pt`, pour dire qu’elle s’ajoute à la taille du texte. |
| Bandeau de conflit | Éditeur | Bandeau `--warns`, rayon 14, icône alerte, phrase qui nomme qui a enregistré quelle révision et rassure (« sans l’effacer »), boutons « Recharger » (secondaire) et « Enregistrer quand même » (sombre). `role="alert"`. |
| Puce de pages | Aperçu, fenêtre PDF | « A4 · 1 page » en `plain` ; « Déborde sur N pages » en `warn`. Annoncée en `role="status"`. |
| Bascule Texte extrait | Barre de l’aperçu | Bouton `aria-pressed`. Actif, l’aperçu laisse place à un bloc mono 13 px `--sf2`, rayon 14, et la puce dit « Ordre de lecture du PDF : en-tête, colonne principale, colonne latérale ». |
| Fenêtre « Télécharger le PDF » | Éditeur, historique | En-tête : pastille d’auteur, nom du fichier en gras, « Révision n · auteur · date » en `--mut`. Puis, si besoin, le bandeau « Tes modifications non enregistrées ne sont pas dans ce PDF. » avec « Enregistrer d’abord ». Puce de pages, phrase d’explication, « Texte extrait du PDF » repliable (`details`), début de l’empreinte en mono, « Fermer » et « Télécharger » (principal). Pendant la génération : « Génération sur le serveur… ». |
| Offre liée | Onglet Offre | Groupe `--sf2` nommé « Offre liée », titre « Offre enregistrée » : poste en gras · entreprise, lien en mono, texte de l’offre en `--mut`, bouton « Modifier l’offre » qui rouvre le formulaire. Sur le CV de base sans offre : « Aucune offre liée » et un lien vers la bibliothèque pour dupliquer. |
| Alerte de sortie | Éditeur | Modale « Quitter sans enregistrer ? », boutons « Rester » et « Quitter sans enregistrer » (sombre). Même alerte pour Retour et Historique. |
| Page Historique | Historique | En-tête : retour, titre Josefin « Historique », « titre · N révisions », bouton « Ouvrir dans l’éditeur ». Deux colonnes (420 px et le reste, une seule sous 980 px). |
| Carte de révision | Historique | Carte `--sf`, rayon 14, ombre `--sh1` : rond d’auteur (crayon, étincelle pour l’agent), `rN` mono et puce « Actuelle », libellé en gras, « auteur · canal · date ». Actions sur une ligne : case « Comparer rN » (18 px, accent umber), « PDF » fantôme, « Restaurer » secondaire (absent sur l’actuelle). Sélectionnée : filet `--ac` et halo `--acs` de 4 px. |
| Comparaison | Historique | Les deux feuilles côte à côte, la plus ancienne à gauche (l’une sous l’autre sur téléphone). Carte « Mise en page » : une ligne par réglage modifié, valeur mono `a → b`, ou « Aucun réglage modifié. ». « Contenu · N lignes modifiées » : bloc mono `--sf2`, ajout sur fond `--ok` à 13 % avec `+`, retrait barré sur fond rouge pâle avec `−`, lignes identiques regroupées en italique `--mut`. Sans sélection : « Coche deux révisions pour les comparer. ». |

## Écrans de la passe 3 (page Compte, accès des agents)

La page Compte ne porte pour l’instant que la carte « Accès des agents » ; profil, mot de passe et sources viendront avec E04.

| Composant | Où | Forme et tokens |
|---|---|---|
| Lien « Compte » | En-tête | Lien de navigation à côté de la bibliothèque, même style que les autres liens d’en-tête. |
| Carte « Accès des agents » | Compte | Carte `--sf`, titre Josefin « Accès des agents », phrase `--mut` « Claude Code ou Codex, sur ton Mac, lisent et retouchent tes CV avec ce jeton. », bouton principal « Créer un accès » à droite. Lignes séparées par un filet `--line` : nom du client en gras, puis « Créé le … · Dernière utilisation : … » (ou « Jamais utilisé », « Accès révoqué ») en `--mut`, bouton « Révoquer » sur les accès actifs. Chargement : squelette de carte ; erreur : bloc « Réessayer ». |
| Fenêtre « Créer un accès agent » | Compte | Modale rayon 22 : deux choix pleine largeur, Claude Code et Codex ; le choix actif prend le filet `--ac` et le halo `--acs` de 4 px. Bouton principal « Créer l’accès ». |
| Fenêtre « Branche … à flowcv » | Compte | Titre au nom du client. Rappel `--mut` : le message contient le jeton, qui ne sera plus affiché. Puis une liste numérotée (chiffres `--mut` en gras) de trois étapes écrites pour les apps : coller un message prêt à l’emploi dans une conversation de l’app Claude (onglet Code) ou de l’app Codex, qui lance la commande de branchement et vérifie (bloc à copier : fond `--sf2`, filet `--line`, rayon 12, mono 13 px, retours à la ligne conservés, bouton `sm` « Copier ») ; ouvrir une nouvelle conversation ; demander « Liste mes CV flowcv. ». Sous la liste, en `--mut` : le jeton reste dans la conversation, la révoquer si on la partage. Le jeton seul reste accessible dans un `details` « Afficher le jeton seul ». Un seul bouton « C’est fait ». |
| Fenêtre « Révoquer l’accès … ? » | Compte | « L’agent sera refusé dès son prochain appel. Pour le rebrancher, crée un nouvel accès. », boutons « Annuler » et « Révoquer » (sombre `--ink`). Toast de succès « Accès révoqué ». |
| Révision ouverte depuis un lien | Historique | Avec `?revision=<id>`, la carte de révision défile au centre et prend un filet `--act` de 2 px et le halo `--acs` de 4 px ; `aria-current="true"`. La carte d’une révision d’agent montre l’étincelle et « Claude Code » ou « Codex » comme canal. |

## Accents du CV

Le PDF généré n’est pas l’interface : il propose ses propres couleurs d’accent (encre `#1A1A1A`, sable `#86624A`, ardoise `#2F4B6E`, sapin `#3C5A45`, bordeaux `#7A2E3A`). Voir la maquette.
