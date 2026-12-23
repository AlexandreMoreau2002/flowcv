# E07 : retours du premier test réel, conception

Validée par Alexandre le 23 décembre 2026. Le lot 1 (texte du skill) est déjà fait ; ce document couvre le lot 2.

## 1. Relire le PDF

Nouvel outil MCP `review_pdf { cvId, revisionId? }`. Il fige l'export s'il n'existe pas (comme `export_pdf`), puis lit **le fichier stocké**, celui qu'Alexandre télécharge.

- Réponse : un bloc texte JSON (`revision`, `pageCount`, `text`, `links` = adresses réellement cliquables, `imagesShown`), puis une image PNG par page.
- Cinq images au plus. Au-delà, `imagesShown` est inférieur à `pageCount`.
- Aucune adresse publique : tout passe par la réponse MCP, avec le jeton de l'agent et le contrôle du propriétaire.
- `export_pdf` reste l'outil qui donne le lien à Alexandre.

Écarté : une capture du HTML par Chromium (ce ne serait pas le PDF livré), un lien temporaire public (exclu par la demande).

## 2. Corriger une ligne

Nouvel outil MCP `edit_cv { cvId, baseRevisionId, label, operations[1..100], idempotencyKey? }`.

| Opération | Effet |
|---|---|
| `set_header { patch }` | `name`, `role`, `contacts`, `links` |
| `add_section { section, position? }` | identifiant créé s'il manque |
| `update_section { sectionId, patch }` | `title`, `col`, `vis` |
| `remove_section { sectionId }` | |
| `move_section { sectionId, position }` | |
| `add_item { sectionId, item, position? }` | |
| `update_item { sectionId, itemIndex, patch }` | un champ à `null` est retiré |
| `remove_item { sectionId, itemIndex }` | |
| `move_item { sectionId, itemIndex, position }` | |

- Les éléments n'ont pas d'identifiant. `itemIndex` désigne donc **toujours la position dans le document lu à `baseRevisionId`**, même si le lot ajoute, déplace ou retire d'autres éléments. `position` est la place finale voulue, 0 en premier.
- Tout ou rien. Un lot crée une seule révision ; un lot sans effet est refusé.
- Mêmes garde-fous que `save_revision`, dans la même transaction : base périmée, faits inconnus ou à vérifier, clé d'idempotence.
- `save_revision` reste utile pour composer un CV entier.

Écarté : ajouter un identifiant à chaque élément (migration du format pour un gain nul), JSON Patch (peu lisible, index mouvants).

## 3. Liens cliquables

Champ facultatif `links: { label?, url }[]` sur `header` et sur chaque élément (donc les projets). `header.contacts` ne change pas. Aucun CV existant n'est modifié et le document reste en version 2.

- Texte affiché : `label`, sinon l'adresse courte (`https://www.linkedin.com/in/camille-demo/` devient `linkedin.com/in/camille-demo`).
- Adresses acceptées : `http`, `https`, `mailto`, `tel`. Une adresse sans protocole reçoit `https://`. Toute autre adresse s'affiche en simple texte, sans lien.
- Alerte si l'adresse n'est pas valable, ou si le libellé ressemble à une adresse différente de la cible. Elle s'affiche dans l'éditeur et revient à l'agent dans `linkWarnings`. Elle ne bloque pas.
- Les vignettes, déjà contenues dans un lien, n'ont pas de liens internes.
- Comparer deux révisions montre aussi une adresse changée sous un même libellé.

## Limite

Revenir à la v1.3.0 après avoir ajouté des liens les ferait disparaître à l'enregistrement suivant : l'ancienne version ignore ce champ.
