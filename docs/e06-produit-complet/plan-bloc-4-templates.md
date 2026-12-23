# Bloc 4 · Templates et mise en page : plan d'implémentation

> Exécution enchaînée sans validation intermédiaire, à la demande d'Alexandre. Les étapes utilisent des cases à cocher.

**Objectif :** plusieurs templates réutilisables par compte, appliqués à un CV sans toucher à son texte, et tous les réglages de mise en page relevés sur FlowCV (annexe A du design).

**Architecture :** `packages/cv` porte les réglages (schéma), leur rendu, la mise en pages et les fonctions pures des templates. Le serveur stocke les templates et le lien de chaque CV vers le sien. L'aperçu et le PDF exécutent le même HTML, le même CSS et la même fonction de mise en pages.

**Stack :** celle du projet, plus huit familles de polices `@fontsource`. Aucune autre dépendance.

**Spec :** `design.md`, sections 4 et 5, annexe A. Maquettes `Templates.dc.html` et `EditorLayoutV2.dc.html`.

## Règles

### Document et rendu

- Tous les nouveaux réglages sont **facultatifs**. Absents, le rendu est celui d'avant, au caractère près : `unchanged.golden.json` contient le HTML produit avant le bloc et un test compare.
- Le document reste en version 2. Aucune révision n'est réécrite.
- `layout` reçoit les réglages du document, `section.view`, `section.brk` et `section.icon` ceux d'une rubrique, `item.lv` le niveau.
- Une valeur inconnue pour un nouveau réglage est refusée par le schéma.

### Templates

| Action | Effet sur le CV | Effet sur le template |
|---|---|---|
| Appliquer | Nouvelle révision : mise en page et plan remplacés, texte identique | Aucun |
| Modifier un template | Aucun. L'éditeur signale que le template a changé | Mise en page et plan |
| Reprendre la dernière version | Comme « Appliquer » | Aucun |
| Supprimer un template | Aucun, le lien disparaît | Supprimé |
| Régler un CV à la main | Nouvelle révision | Aucun |

- La copie figée de la mise en page est le document de la révision, déjà immuable.
- Le plan retrouve une rubrique par sa nature (profil, expérience, compétences…), déduite du titre en français ou en anglais, sinon par son titre exact. Une rubrique absente du plan reste à la fin. Une rubrique du plan absente du CV est ignorée.
- Le texte libre du pied de page est du contenu : il n'entre pas dans un template et n'est jamais remplacé.

### Niveaux

`item.lv` est calculé à l'enregistrement depuis les faits de la Data cités par l'élément. Une valeur envoyée par un agent ou par l'app est écrasée. Si les faits cités n'ont pas de niveau, ou pas le même, rien ne s'affiche.

### Mise en pages

Les pages gérées (`paginateSheet`) s'activent seulement si un réglage en a besoin : saut de page, pied de page, couleur de zone, en-tête sur le côté. La fonction pousse les blocs coupés par un bas de page et tourne à l'identique dans l'aperçu et dans Chromium avant l'impression.

## Annexe A : réglage par réglage

| Groupe | Réglage | Champ | Tâche |
|---|---|---|---|
| Document | Langue | `layout.lang` | 1, 2 |
| Document | Format de date | `layout.dateFmt` | 1, 2 |
| Document | Format de page | `layout.fmt` (existant) | 7 |
| Modèles | Galerie en un clic | `TEMPLATE_MODELS` | 3, 7 |
| Modèles | Création depuis un CV | `templateFromDocument` | 3, 4, 7 |
| Mise en page | Une, deux, mixte | `layout.cols`, `layout.mix`, `section.col = full` | 1, 2 |
| Mise en page | Position de l'en-tête | `layout.headPos` | 1, 2 |
| Mise en page | Ordre par colonne, sauts de page | ordre de `sections`, `section.col`, `section.brk` | 1, 2, 7 |
| Mise en page | Largeur des colonnes | `layout.colW` | 1, 2 |
| Tailles | Texte, nom, titres | `base`, `name`, `head` (existants) | 7 |
| Tailles | Titre du poste, en-tête d'entrée | `layout.roleSize`, `layout.entrySize` | 1, 2 |
| Espacements | Interligne, éléments, marges | `lh`, `gap`, `mx`, `my` (existants) | 7 |
| Entrées | Pleine largeur ou colonnes | `layout.entry` | 1, 2 |
| Entrées | Date et lieu à droite ou dessous | `layout.datePos` (existant) | 7 |
| Entrées | Styles sous-titre, date, lieu | `subStyle`, `dateStyle`, `placeStyle` | 1, 2 |
| Entrées | Retrait, puces ou tirets | `indent`, `bullet` | 1, 2 |
| Entrées | Ordre date-lieu | `dateOrder` | 1, 2 |
| Entrées | Sous-titre et lieu, même ligne ou dessous | `subPos`, `placePos` | 1, 2 |
| Titres de section | 8 styles | `layout.hStyle` | 2 |
| Titres de section | Casse | `layout.caps` (existant) | 7 |
| Titres de section | Icônes | `layout.hIcon`, `section.icon` | 1, 2 |
| Polices | Texte, nom | `layout.font`, `layout.nameFont` | 1, 2, 5 |
| Couleurs | Zone | `layout.zone` | 1, 2 |
| Couleurs | Mode | `layout.colorMode`, `text`, `bg`, `pattern` | 1, 2 |
| Couleurs | Accent par élément | `layout.accentOn` | 1, 2 |
| En-tête | Alignement | `layout.align` | 2 |
| En-tête | Contacts | `layout.contact` | 1, 2 |
| En-tête | 7 styles d'icône | `layout.iconStyle` | 1, 2 |
| En-tête | Style du nom et du titre | `nameStyle`, `roleStyle` | 1, 2 |
| En-tête | Titre même ligne ou dessous | `layout.rolePos` | 1, 2 |
| Photo | Affichée | `layout.photo` (existant), vraie photo de la Data | 2, 5 |
| Photo | Gris, position, taille, forme | `photoGray`, `photoPos`, `photoSize`, `photoShape` | 1, 2 |
| Liens | Soulignés, bleus, icône | `linkUnderline`, `linkBlue`, `linkIcon` | 1, 2 |
| Liens | Par contact | `layout.linkFor` | 1, 2 |
| Pied de page | Numéros, email, nom, texte | `layout.footer` | 1, 2 |
| Par section | Grille, lignes, compact, pastilles, niveaux | `section.view.as`, `view.level` | 1, 2 |
| Par section | Séparateurs, 1 à 4 colonnes | `view.sep`, `view.n` | 1, 2 |
| Par section | Ordre poste-employeur, regroupement | `view.order`, `view.group` | 1, 2 |
| Par section | Profil dans l'en-tête, titre affiché | `view.head`, `view.title` | 1, 2 |

Aucun réglage n'est écarté. Deux sont adaptés :

- **Image** : quatre motifs dessinés par l'app dans la couleur d'accent, pas d'image importée. Une image libre nuit à la lecture et ajouterait un stockage de fichiers.
- **Langue** : elle règle la langue déclarée du document et les mois. Un niveau affiché en texte reste un chiffre (« 4/5 »). Elle ne traduit pas le texte du CV.

## Tâches

- [x] 1. Schéma des réglages, opérations `set_layout` et `update_section` (`packages/cv/src/schema`)
- [x] 2. Rendu, icônes, mise en pages, preuve d'un rendu inchangé (`packages/cv/src/render`)
- [x] 3. Fonctions pures des templates et galerie (`packages/cv/src/template`)
- [x] 4. Table `templates`, migration `0009`, domaine et routes HTTP
- [x] 5. Polices, photo et niveaux côté serveur
- [x] 6. Outils MCP, instructions, skill, règles ATS en version 2
- [x] 7. App : page Templates, panneau par groupes, choix sur téléphone, traductions
- [x] 8. Tests navigateur, PDF fictifs regardés, documentation, HTTP, CHANGELOG, Docker

## Choix faits dans ce plan

1. **Le CV de base reste un CV.** La migration en tire un template « Ancien CV de base » et ne supprime rien : il porte encore le contenu dupliqué par les variantes.
2. **Les variantes existantes sont rattachées au template migré** sans être modifiées et sans alerte de changement.
3. **Renommer un template n'est pas le modifier** : seule une nouvelle mise en page ou un nouveau plan déclenche « Le template a changé ».
4. **Appliquer peut masquer une rubrique** si le plan la masque. Le texte reste dans le CV, l'affichage se rétablit d'un clic.
5. **En-tête sur le côté** : sa colonne reçoit aussi les rubriques de la colonne latérale. Le mode mixte s'applique avec un en-tête en haut.
6. **Les aperçus de templates montrent un CV fictif**, jamais le contenu du compte.
7. **Photo activée sans photo enregistrée** : le carré avec les initiales reste, comme avant.
8. **Le PDF n'embarque que les familles utilisées** ; l'app charge les polices par fichier, à la demande.
9. **Seul un fait confirmé donne un niveau.** Un fait à vérifier n'en donne pas.
10. **Un titre de rubrique masqué coûte un point de lisibilité**, sauf pour le profil, qui se comprend sans titre.
11. **Appliquer un template déjà en place et identique ne crée pas de révision.**
12. **Créer un template depuis un CV rattache ce CV au template** s'il n'en avait pas.
13. **Dans l'éditeur, « Appliquer » change le brouillon** : l'aperçu montre le résultat, rien n'est écrit avant « Enregistrer ».
14. **Sur téléphone, un template s'ouvre mais ne se règle pas** : seuls le choix du template d'un CV et la gestion de la liste y sont proposés.
15. **Revenir à la valeur d'origine d'un réglage le retire du document**, pour retrouver exactement le rendu de départ.

## Limites assumées

- Un CV sans nouveau réglage garde l'ancien découpage des pages, donc pas de marge en haut de la page 2.
- Une date écrite librement que l'app ne comprend pas reste telle quelle, quel que soit le format choisi.
- Le panneau de mise en page classe et déplace les sections par boutons, sans glisser-déposer.
- L'image Docker n'a pas été construite pendant ce bloc : les polices y arrivent par `npm ci` du serveur, vérifié dans `package-lock.json`.
