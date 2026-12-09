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

### Indicateur de robustesse du mot de passe

Sous le champ « Mot de passe » de l’inscription (et du changement de mot de passe). Indicatif seulement : il ne bloque ni la saisie ni l’envoi, et le bouton « Créer mon compte » reste actif. Seule une longueur sous 5 caractères est refusée, à l’envoi, par une erreur inline.

- **Calcul** : un point à 8 caractères, un autre à 12 ; un point si le mot de passe mêle 2 familles (minuscules, majuscules, chiffres, symboles), un autre à 3. 0 ou 1 point : faible ; 2 : moyen ; 3 ou 4 : fort. Sous 5 caractères, pas de niveau mais le nombre de caractères manquants, en `--mut`.
- **Forme** : trois segments de 4 px sur une piste `--line`, écart 4 px. Faible : 1 segment `--err` ; moyen : 2 segments `--warn` ; fort : 3 segments `--ok`. En dessous, une ligne de 13 px : le niveau en gras dans sa couleur, puis « · accepté » et un conseil. Le mot porte le sens, jamais la couleur seule.
- **Accessibilité** : la ligne est reliée au champ par `aria-describedby` et annoncée en `aria-live="polite"` ; les segments sont `aria-hidden`. Une icône d’œil, placée à droite dans le champ, affiche ou masque le mot de passe : bouton en `aria-pressed`, nommé « Afficher le mot de passe » ou « Masquer le mot de passe », œil barré quand le mot de passe est visible.
- **Mouvement** : les segments changent de couleur en 240 ms, sans transition sous `prefers-reduced-motion`.

## Accents du CV

Le PDF généré n’est pas l’interface : il propose ses propres couleurs d’accent (encre `#1A1A1A`, sable `#86624A`, ardoise `#2F4B6E`, sapin `#3C5A45`, bordeaux `#7A2E3A`). Voir la maquette.
