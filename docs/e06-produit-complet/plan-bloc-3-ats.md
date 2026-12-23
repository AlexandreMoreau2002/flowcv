# Passe 6 · Bloc 3 : retour visuel et notes ATS, plan d'implémentation

**Objectif :** chaque révision reçoit un contrôle calculé par le serveur : pages, remplissage, texte extrait, lisibilité ATS sur 100 et correspondance avec l'offre sur 100, avec une correction par point.

**Architecture :** les deux notes sont des fonctions pures dans `packages/cv/src/check/`. Le serveur mesure le PDF figé de la révision (`render/measure.ts`), appelle ces fonctions et range le résultat dans `revision_checks`. L'agent le lit par `check_revision` et dans la réponse de `save_revision` et `edit_cv` ; l'app par `GET /api/cvs/:id/revisions/:revisionId/check`.

**Stack :** inchangée. Aucune dépendance ajoutée.

**Spec :** [design.md](design.md), sections 3 et 5. **Maquettes :** [EditorCheck](maquettes/EditorCheck.dc.html), [PhoneCheck](maquettes/PhoneCheck.dc.html), sans numéro de révision ni nom d'agent.

**Règles :** pas de tiret cadratin ni demi-cadratin, imports en escalier, données fictives, textes d'interface en `fr.ts` et `en.ts`, branche `passe-6`, aucun push.

## Lisibilité ATS (100 points)

| Contrôle | Points | Réussi si |
|---|---|---|
| Ordre de lecture | 30 | Chaque titre, intitulé, texte et puce se retrouve dans l'ordre, dans le flux du PDF **et** en lisant ligne par ligne, comme un logiciel qui ignore les colonnes |
| Titres de section | 15 | Chaque titre est retrouvé et porte un nom courant (français ou anglais) |
| Coordonnées | 20 | E-mail, téléphone et adresse de chaque lien d'en-tête lisibles en texte |
| Caractères | 15 | Aucun caractère perdu, aucune icône ni emoji |
| Texte visible | 10 | 8 pt au moins, contraste de 4,5 au moins, rien hors de la page, aucun caractère invisible |
| Longueur | 10 | Deux pages au plus |

Un contrôle raté garde une partie de ses points, selon la part correcte. Chaque problème porte un code stable : l'app le traduit, le serveur l'écrit en français pour l'agent.

## Correspondance (100 points)

- Une exigence est **couverte** si son nom ou une variante est dans le texte du PDF **et** dans un fait confirmé (texte du fait ou intitulé de son entrée).
- **À ajouter** : prouvée par la Data, absente du CV. **Sans preuve** : le reste, avec la raison (dans le CV mais non prouvée, à vérifier, absente).
- Poids : obligatoire 3, souhaitée 1. Note = poids couvert / poids total.
- Groupe « N parmi M » : il compte pour N exigences, pas pour M. Les couvertes au-delà de N n'ajoutent rien, les manquantes ne coûtent rien une fois N atteint.

## Choix faits dans ce plan

| Sujet | Choix | Pourquoi |
|---|---|---|
| Groupe | Champ facultatif `group { name, min }` sur l'exigence | Les exigences enregistrées restent valides sans migration, le groupe suit la ligne quand le candidat la corrige |
| Groupe incohérent | Refusé : même nom avec deux minimums, ou minimum supérieur au nombre d'exigences | Une note ne doit pas dépendre d'une saisie ambiguë |
| PDF contrôlé | Celui de `exports`, figé au premier contrôle | Un seul rendu, et la note porte sur le PDF réellement téléchargé |
| « PDF non relu » | Nouvelle colonne `exports.reviewed_at`, remplie par `review_pdf` et `check_revision` avec images | Avant, un export existant valait relecture. Ce n'est plus vrai si `save_revision` crée l'export |
| Lisibilité | Calculée une fois, avec une version d'algorithme | Une révision ne change jamais. Si les règles changent, la version relance le calcul |
| Correspondance | Stockée avec une empreinte des exigences et de la révision de la Data, revérifiée à chaque lecture | La note affichée ne peut pas être périmée |
| Rendu impossible | Révision gardée, `check: null` et un avertissement | Un contrôle ne doit jamais faire perdre un travail enregistré |
| Texte extrait | Dans `check_revision`, pas dans `save_revision` | L'agent vient d'écrire ce texte, inutile de le lui renvoyer à chaque fois |
| Anciennes révisions | Contrôlées à l'ouverture ou sur un bouton dans l'historique | Ouvrir un long historique ne lance pas des dizaines de rendus |
| Brouillon de l'éditeur | Les notes portent sur la dernière révision enregistrée, et l'onglet le dit | La note vient du PDF réel, pas de l'aperçu |

**Limites assumées :** la correspondance compare des mots, pas du sens : une exigence formulée en phrase a besoin de variantes. Le niveau (« 5 ans », « courant ») n'est pas jugé. La note imite des règles connues de lisibilité, pas un logiciel précis.

## Étapes

- [x] **1. Notes** : `packages/cv/src/check/{text,readability,match}.ts` et tests ; groupe dans `application/schema.ts` et tests.
- [x] **2. Serveur** : migration `0008`, `render/measure.ts`, `domain/checks.ts`, route HTTP, notes dans la liste des révisions, tests (dont un vrai PDF).
- [x] **3. MCP** : `check_revision`, contrôle joint à `save_revision` et `edit_cv`, `mcp/checkText.ts`, avertissement de relecture, tests.
- [x] **4. App** : `features/check/` (pastilles, panneau, comparaison), onglet Contrôle, historique, page de révision, groupes dans la carte des exigences, FR et EN, tests navigateur.
- [x] **5. Textes** : skill, instructions MCP, `fonctionnement.md`, `guide-test.md`, `.http`, CHANGELOG.
- [x] **6. Vérification** : `npm run check`, essai avec une offre fictive et un vrai PDF, durée de `save_revision`, relecture d'ensemble.

## Mesures (Mac, base temporaire, CV d'une page)

| Appel | Durée |
|---|---|
| `save_revision` avec contrôle, premier rendu (Chromium démarre) | 429 ms |
| `save_revision` avec contrôle, ensuite | 86 à 109 ms |
| Même enregistrement sans contrôle (route HTTP de l'app) | 3 à 5 ms |
| `check_revision`, images comprises | 203 ms |

Le serveur de production n'a pas été mesuré.
