# Passe 6 · Le produit complet

**Statut** · Design validé par Alexandre le 15 décembre 2026, à planifier

**Objectif** · Être prêt à prospecter à fond en janvier 2027 : une offre collée dans le chat suffit pour obtenir une variante juste, contrôlée et belle, sans rien ressaisir.

**Sources** · [PRD](../PRD.md), [Évolutions après la V1](../evolutions.md), inventaire des réglages de FlowCV relevé le 15 décembre 2026 sur le compte d'Alexandre (annexe A).

## Décisions de cadrage

| Sujet | Décision |
|---|---|
| Interface de la Data | Édition complète dans l'app, en plus de l'accès MCP |
| Note ATS | Deux notes distinctes : lisibilité du PDF et correspondance avec l'offre |
| CV de base | Devient un template : mise en page, plan des sections, ton. Il ne porte plus de faits |
| Provenance | Par fait (réalisation, compétence, contexte), pas seulement par entrée |
| Écriture dans la Data | Mixte : ce qui vient d'Alexandre est confirmé, ce qui est déduit est à vérifier, journal avec annulation |
| Lecture des sources | Côté agent. Le serveur stocke et contrôle, il n'analyse pas |
| Templates | Plusieurs templates réutilisables, l'agent en choisit un par offre |
| i18n | Toute l'app est traduite par défaut (français, anglais) : critère de recette de chaque écran |
| Plus tard | Génération de CV en anglais, réponses aux formulaires de candidature |
| Exclu | Toute consigne cachée dans le PDF visant à influencer l'évaluation du recruteur ou de son outil |

## 1. La Data

### Modèle

Un document JSON par compte, versionné en révisions immuables sur le modèle des révisions de CV.

```
Data (révisions immuables, auteur + libellé + date)
├─ infos      : nom, titre, email, téléphone, adresse, liens, photo (fichier privé)
├─ entrées[]  : id stable, rubrique, champs propres à la rubrique, dernière vérification
│   └─ faits[] : id stable, type (réalisation | compétence | contexte), texte,
│               niveau (compétence, facultatif), statut (confirmé | à vérifier)
│               └─ sources[] : type (cv | linkedin | github | chat | saisie | recherche | fichier),
│                              libellé, référence (url, nom de fichier, date du message), date
```

Rubriques, dans l'ordre d'un CV : informations, profil, expériences, compétences, soft skills, projets, formations et certifications, langues, centres d'intérêt, références.

Une entrée d'expérience est identifiée par poste, employeur et dates. Plusieurs sources qui décrivent la même entrée y sont rattachées au lieu de créer un doublon. Un fait peut avoir plusieurs sources.

### Règles

- Un fait issu d'Alexandre (CV fourni, export LinkedIn, réponse dans le chat, saisie dans l'app) est **confirmé**.
- Un fait déduit (GitHub, recherche) est **à vérifier**. Il ne peut pas entrer dans un CV tant qu'il n'est pas confirmé.
- Deux sources contradictoires (dates, intitulé) ne sont jamais tranchées par l'agent : il pose la question.
- Chaque écriture crée une révision. Annuler revient à restaurer une révision antérieure (qui crée une nouvelle révision).
- Écrire avec une révision de base périmée produit un conflit, comme pour les CV.
- Modifier la Data n'a aucun effet sur les variantes existantes.

### Accès MCP

| Outil | Rôle |
|---|---|
| `get_data` | Lire toute la Data ou une rubrique, avec la révision courante |
| `apply_data_changes` | Appliquer un lot d'opérations validées par le serveur, en une seule révision : ajouter, modifier, supprimer une entrée ou un fait ; ajouter une source ; confirmer ; fusionner deux entrées |
| `set_photo` | Déposer la photo (image, taille limitée) |
| `list_data_history`, `restore_data` | Relire le journal, revenir à une révision |
| `list_source_files`, `get_source_file` | Lire les fichiers déposés dans la zone Sources |

### Dans l'app

- Un élément « Data » dans la navigation, une page par rubrique, avec des formulaires d'ajout, de modification et de suppression.
- Sur chaque fait : ses sources, son statut, un bouton « Confirmer » pour ce qui est à vérifier.
- Filtre « à vérifier », date de dernière vérification par entrée.
- Historique et comparaison des révisions de la Data, en réutilisant les écrans d'historique des CV.
- Zone **Sources** : dépôt de fichiers (ZIP LinkedIn, PDF, captures) stockés en privé, pour que le cadrage marche depuis le téléphone.
- Photo : ajout, remplacement, suppression.

## 2. L'agent et le skill de candidature

Le skill `flowcv-candidature` est réécrit en trois parcours. Le serveur MCP envoie un court mode d'emploi à la connexion pour un agent qui n'a pas le skill.

### Premier lancement (cadrage)

```
CV (capture ou PDF) ─┐
Export LinkedIn (ZIP) ├─► l'agent lit, rapproche les entrées ─► apply_data_changes
GitHub (accès agent) ─┘     (CV et LinkedIn : confirmé ; GitHub : à vérifier)
                                         │
                    entretien d'approfondissement, expérience par expérience
                    (contexte, stack, chiffres, résultats) ─► faits confirmés, source chat
                                         │
                    premier template créé d'après la mise en page de la capture
```

Les questions arrivent par petits lots. Alexandre peut s'arrêter à tout moment ; la Data est utilisable même incomplète.

### Candidature

1. Alexandre colle l'offre.
2. L'agent fait des recherches sur l'entreprise : site, produit, stack, actualité, et **avis des salariés** (sources accessibles sans connexion). Il en tire des **points de vigilance** : les critiques qui reviennent (management, turnover, charge, salaires, ambiance), avec le nombre d'avis et les sources, pas un avis isolé. Il propose quelques questions à poser en entretien. Tout cela est rangé avec la candidature, pas dans la Data, et n'influence pas le CV.
3. Il relève les exigences de l'offre (obligatoire ou souhaitée, mots-clés et variantes) et les enregistre avec la candidature.
4. Il cherche une preuve dans la Data pour chaque exigence et pose **3 à 5 questions ciblées** sur ce qui manque ou reste à vérifier. Les réponses entrent dans la Data, confirmées, source chat.
5. Il choisit un template, compose la variante en ne reprenant que des faits confirmés, chaque élément relié à ses faits.
6. Il sauvegarde, lit le retour de `check_revision` et corrige deux ou trois fois au plus.
7. Il rend : lien de la révision, PDF, les deux notes, les exigences sans preuve, les points de vigilance.

### Mise à jour

Sur demande (« mets à jour ma Data ») : relecture de GitHub, revue des faits à vérifier et des entrées anciennes, questions.

### Règle invariante

Un fait sans preuve ou à vérifier n'entre jamais dans un CV. Une compétence voisine prouvée peut être valorisée sous son vrai nom.

## 3. Retour visuel et notes ATS

### `check_revision`

Renvoie, pour une révision (et joint au résultat de `save_revision`) :

- l'aperçu de chaque page en image (rendu par le même Chromium que l'export) ;
- le nombre de pages et le taux de remplissage de la dernière ;
- le texte extrait du PDF ;
- les deux notes et leur détail.

Le résultat est calculé une fois par révision et conservé.

### Note de lisibilité ATS (sur 100)

Calculée par le serveur, de façon déterministe. Chaque contrôle a un poids et, en cas d'échec, une correction proposée :

- ordre des sections et des entrées respecté dans le texte extrait (pas de colonnes entremêlées) ;
- titres de section retrouvés et de nom standard ;
- email, téléphone et liens lisibles en texte ;
- aucun caractère perdu (icônes, ligatures, symboles) ;
- aucun texte caché ou illisible (taille minimale, contraste) ;
- deux pages au plus.

Une note dégradée par les colonnes propose de passer à un template sur une colonne.

### Note de correspondance avec l'offre (sur 100)

- Entrées : les exigences enregistrées par l'agent, modifiables par Alexandre dans l'app.
- Une exigence est couverte si elle figure dans le texte visible du CV **et** s'appuie sur un fait de la Data. Les exigences obligatoires pèsent plus que les souhaitées.
- Détail par exigence : couverte (avec la preuve), dans la Data mais absente du CV, sans preuve.
- Calcul par le serveur, pas par l'agent : même résultat à chaque fois.

### Dans l'app

Deux pastilles de note sur chaque révision (éditeur, historique, page de révision), un panneau de détail, et la comparaison des notes entre deux révisions.

## 4. Templates et mise en page

### Document de CV v2

```
Template (réutilisable)            Variante (figée)
├─ nom                            ├─ template d'origine + copie figée de sa mise en page
├─ mise en page v2                ├─ contenu : sections → éléments, chacun avec ses factIds
└─ plan : rubriques, ordre,       └─ candidature : offre, exigences, entreprise, vigilance
   colonne, affichage par section
```

- Appliquer un template remplace la mise en page et le plan d'une variante, sans toucher au texte.
- Modifier un template ne change pas les variantes existantes. Une action « Reprendre la dernière version du template » le fait à la demande.
- Migration : chaque CV v1 passe en v2 automatiquement ; l'ancien CV de base devient le premier template. Les révisions et les PDF exportés restent intacts.

### Mise en page v2

Tous les réglages de l'annexe A. Polices : une douzaine de familles courantes hébergées sur le serveur. Les niveaux de compétence (points, barres) viennent de la Data et ne s'affichent que s'ils sont renseignés.

### Dans l'app

- Page « Templates » : liste, création depuis un CV, duplication, renommage, suppression.
- Panneau de mise en page de l'éditeur réorganisé par groupes, avec aperçu en direct.
- Sur téléphone : changer de template ; les réglages fins restent sur ordinateur.

### Accès MCP

`list_templates`, `get_template`, `save_template`, `apply_template`. Le skill documente chaque réglage.

## 5. i18n, sécurité, tests, livraison

### i18n

- Tous les textes de l'interface dans des fichiers de traduction, français par défaut et anglais, y compris les écrans existants.
- Le serveur renvoie des codes d'erreur traduits côté app. Dates et nombres par `Intl`.
- Langue de l'interface réglable dans Compte (langue du navigateur par défaut), distincte de la langue d'un CV (réglage du template).
- Recette : un test échoue si une clé manque dans une langue ; le lint signale les textes en dur dans les composants ; un passage e2e en anglais couvre les parcours principaux.

### Sécurité et données

- Photo, fichiers Sources et aperçus : privés, rattachés au compte, servis seulement après authentification. Types limités (images, PDF, ZIP) et tailles plafonnées.
- Chaque outil MCP ne voit que les données du compte lié au jeton.
- Les nouveaux fichiers entrent dans la sauvegarde nocturne du VPS.

### Tests

- Unitaires : opérations de la Data, migration v2, calcul des deux notes, rendu des réglages de mise en page.
- E2e : parcours de l'app sur ordinateur et téléphone, dans les deux langues.
- E2e agent MCP : cadrage, offre, variante, contrôle, export, dans le prolongement de celui de la passe 4.

### Ordre de livraison

Chaque bloc est déployé dès qu'il est terminé.

| # | Bloc | Apport |
|---|---|---|
| 0 | Socle i18n, document v2 et migration | Les nouveaux écrans naissent traduits |
| 1 | Data : stockage, MCP, écrans, photo, Sources | Le profil complet en un seul endroit |
| 2 | Skill réécrit : cadrage, candidature, avis salariés | Une offre collée suffit |
| 3 | Retour visuel et deux notes ATS | Des CV contrôlés avant l'envoi |
| 4 | Templates et mise en page au niveau de FlowCV | Des CV aussi soignés que sur FlowCV |

Les blocs 0 à 3 sont prioritaires pour janvier. Le bloc 4 peut se terminer en janvier sans bloquer la prospection.

Chaque bloc suit le workflow habituel : plan, implémentation, puis `fonctionnement.md`, `guide-test.md` et fichier `.http` dans `docs/e06-produit-complet/` et `http/`.

## Annexe A · Réglages de mise en page de FlowCV

Relevés le 15 décembre 2026 dans l'onglet Customize, sans modification du CV.

| Groupe | Réglages |
|---|---|
| Document | Langue, format de date, format de page (A4, Letter) |
| Modèles | Galerie de modèles appliqués en un clic, création d'un modèle depuis un CV |
| Mise en page | Colonnes : une, deux, mixte ; position de l'en-tête : haut, gauche, droite ; ordre des sections par colonne avec sauts de page ; largeur des colonnes en pourcentage |
| Tailles | Texte de base (pt), nom, titre du poste, titres de section, en-tête d'entrée (écart en pt) |
| Espacements | Interligne, espace entre éléments, marges gauche-droite et haut-bas (mm) |
| Entrées | Structure pleine largeur ou en colonnes ; date et lieu à droite ou sous l'intitulé ; style du sous-titre, de la date, du lieu ; retrait du corps ; puces ou tirets ; ordre date-lieu ; sous-titre et lieu sur la même ligne ou dessous |
| Titres de section | 8 styles (filets, cadres, fonds) ; casse : capitalisée ou majuscules ; icônes : aucune, contour, pleine |
| Polices | Police du texte, police du nom |
| Couleurs | Zone : page, en-tête, bordure ; mode : une couleur, multicolore (accent, texte, fond), image ; accent appliqué par élément : nom, titre, titres, filets des titres, icônes de l'en-tête, points-barres-bulles, dates, intitulé, sous-titre, icônes de lien |
| En-tête | Alignement ; disposition des contacts : icône, puce, barre, séparateur ; 7 styles d'icône ; style du nom et du titre ; titre sur la même ligne ou dessous |
| Photo | Affichée, niveaux de gris ; position : gauche, haut, droite ; tailles XS à XL ; formes : ronde, carrée, carrée arrondie, portrait, portrait arrondi |
| Liens | Soulignés, en bleu, icône de lien ; réglage par contact (email, téléphone, GitHub, LinkedIn, site) |
| Pied de page | Numéros de page, email, nom, texte libre |
| Par section | Affichage grille, lignes, compact, pastilles, niveaux (texte, points, barres), séparateurs (puce, virgule) ; 1 à 4 colonnes ; ordre poste-employeur ; regroupement des postes chez un même employeur ; profil dans l'en-tête, titre du profil affiché ou non |
