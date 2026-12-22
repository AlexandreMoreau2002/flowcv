---
name: flowcv-candidature
description: Créer un CV de base dans flowcv depuis une capture, ou en adapter une variante à une offre à partir des expériences sourcées d’Alexandre, par le serveur MCP local de flowcv.
---

# Candidature flowcv

## Prérequis

flowcv tourne sur le Mac (`npm run dev`). Le serveur MCP `flowcv` est branché dans le client avec un jeton créé sur la page Compte (« Accès des agents ») :

- App Claude (onglet Code) ou Claude Code : la page Compte donne un message à coller dans une conversation : l’agent lance `claude mcp add --scope user …`, puis on ouvre une nouvelle session.
- App Codex : la page Compte donne un message à coller dans une conversation : l’agent ajoute `[mcp_servers.flowcv]` (url et `http_headers`) à `~/.codex/config.toml`, puis on ouvre une nouvelle conversation.

Le jeton reste dans la configuration du client. Ne jamais l’écrire dans un fichier du dépôt, un CV ou le chat. Si un appel répond 401, l’accès a été révoqué : demander à Alexandre d’en créer un nouveau.

## Outils

| Outil | Usage |
|---|---|
| `list_cvs` | Trouver le CV de base et les variantes existantes. |
| `get_cv` | Lire le document courant et son `revision.id` (base de la prochaine sauvegarde). |
| `create_cv` | Créer un CV vide (révision 1) avec un titre. |
| `create_variant` | Copier un CV et lier l’offre (`application.text` obligatoire). |
| `save_revision` | Enregistrer un document complet, avec un libellé court qui dit ce qui change. |
| `export_pdf` | Figer une révision en PDF et obtenir son lien. |

| `get_data` | Lire la Data du candidat (profil complet, faits avec sources et statut) et sa `revision.id`. Facultatif : `section`. |
| `apply_data_changes` | Écrire un lot d’opérations dans la Data (`baseRevisionId`, `label`, `operations`). |
| `set_photo` | Déposer ou remplacer la photo, en base64 (5 Mo au plus). |
| `list_data_history` | Lister les révisions de la Data. |
| `restore_data` | Revenir à une révision antérieure de la Data. |
| `list_source_files` | Lister les fichiers déposés dans la zone Sources. |
| `get_source_file` | Lire une source : image, texte d’un PDF, liste puis contenu (`entry`) d’un ZIP. Si `nextOffset` n’est pas nul, rappeler avec `offset`. |

**Un fait à vérifier n’entre jamais dans un CV.** Un fait `to_verify` (sources GitHub ou recherche seules) reste hors du CV tant qu’Alexandre ne l’a pas confirmé. N’appeler `confirm_fact`, ou ajouter une source `chat`, qu’après sa réponse explicite. Quand deux sources se contredisent, lui poser la question. Conflit sur la Data : relire `get_data`, puis rejouer le lot.

Chaque outil d’écriture de CV renvoie `links.revision` (la révision dans l’historique) et, pour l’export, `links.pdf`.

## Document

`save_revision` attend le document entier, au format renvoyé par `get_cv` : `header { name, role, contacts }`, `layout` (voir « Mise en page » ; à garder tel quel pour une retouche ou une variante), `sections[]` avec `id`, `title`, `col` (`main` ou `side`), `vis`, `items[]`. Un élément utilise `h` (intitulé), `s` (structure), `d` (dates), `l` (lieu), `t` (texte), `b` (puces), `k` (mots-clés). Partir toujours du document lu par `get_cv` et ne modifier que ce qui doit changer. Un document hors format est refusé : corriger d’après le message et réessayer.

## Mise en page

Le rendu ne connaît que ces réglages. Un CV créé par `create_cv` part de la mise en page par défaut, **sur une colonne** : il faut la régler.

| Réglage | Valeurs | Effet |
|---|---|---|
| `cols` | `1` ou `2` | Sur une colonne, `col` est ignoré et les sections s’empilent dans l’ordre du tableau. Sur deux, les sections `main` vont à gauche, les `side` à droite. |
| `font` | `Source Sans 3`, `Inter`, `Lora`, `Josefin Sans` | Toute autre police devient Source Sans 3 : prendre la plus proche (Lora pour une police à empattements). |
| `base` | pt, 9 à 10,5 en général | Taille du texte courant. |
| `name`, `head` | pt ajoutés à `base` | Taille du nom (plus 10 px) et des titres de section. |
| `lh` | 1,1 à 1,4 | Interligne. |
| `mx`, `my` | mm | Marges horizontales et verticales. |
| `gap` | px | Espace entre les sections. |
| `datePos` | `below` ou `right` | Dates sous l’intitulé ou alignées à droite. |
| `hStyle` | `line`, `fill`, `plain` | Titre souligné d’un filet, sur fond de couleur, ou nu. |
| `caps` | `true` ou `false` | Titres de section en capitales. |
| `accent` | couleur `#RRGGBB` | Couleur des titres et des filets. |
| `align` | `left` ou `center` | Alignement de l’en-tête. |
| `photo` | `true` ou `false` | Pastille aux initiales (pas de vraie photo). |

Limites à signaler, sans chercher à les contourner : la colonne latérale est toujours à droite, avec un rapport fixe d’environ 62 / 38 ; pas de photo réelle ; pas de style propre à une section ; quatre polices seulement.

## CV de base depuis une capture

Le but est un CV qui ressemble à la capture, pas seulement qui en reprend le texte.

1. `list_cvs` : s’il existe déjà un CV de base, demander à Alexandre s’il faut le remplacer ou créer un nouveau CV.
2. `create_cv` avec le titre « CV de base », puis `get_cv` pour obtenir la révision 1 et la mise en page par défaut.
3. Relever la mise en page sur la capture, avant le texte : nombre de colonnes et ce que contient chacune, police (avec ou sans empattements), tailles relatives du nom, des titres et du texte, marges, interligne, position des dates, style et casse des titres, couleur d’accent, alignement de l’en-tête. Remplir tout le `layout` d’après ce relevé.
4. Retranscrire la capture **section par section, telle qu’elle est découpée** : mêmes titres, même ordre, même colonne (`col: 'side'` pour la colonne étroite). Ne pas fusionner ni scinder de sections, ne pas en renommer, ne pas réordonner. Garder dans chaque élément la même répartition qu’à l’écran (intitulé, structure, dates, lieu, puces, mots-clés). Ne rien inventer ; marquer `[illisible]` un passage qu’on ne peut pas lire.
5. `save_revision` avec le libellé « CV de base depuis la capture ».
6. `export_pdf`, puis comparer le PDF à la capture : colonnes, ordre et découpage des sections, longueur (une page si la capture tient sur une page), tailles et espacements. Corriger le `layout` (tailles, marges, `gap`, `lh`) et ressauvegarder, deux ou trois fois au plus, avec un libellé qui dit ce qui change (« Mise en page ajustée sur la capture »).
7. Rendre `links.revision`, `links.pdf`, les passages illisibles et les écarts qui restent avec la capture, en distinguant ceux qui viennent des limites du rendu.

## Variante pour une offre

1. `list_cvs` puis `get_cv` sur le CV de base. Les sources autorisées sont ce CV et les éléments qu’Alexandre fournit dans la conversation.
2. Relever les exigences de l’offre. Pour chacune, chercher une preuve dans les sources : expérience, projet, formation.
3. `create_variant` depuis le CV de base, titre « <Poste> · <Entreprise> », avec l’offre en `application` (texte complet, entreprise, poste, lien si fourni).
4. `get_cv` sur la variante, puis réordonner et reformuler pour mettre en avant les expériences prouvées. Dates, intitulés, responsabilités et résultats restent fidèles aux sources.
5. Une exigence sans preuve n’entre jamais dans le CV. Elle va dans la liste « à confirmer » rendue à Alexandre. Une compétence voisine prouvée peut être valorisée sous son vrai nom. Exemple : l’offre demande Kubernetes, les sources ne montrent que Docker → mettre Docker en avant, signaler « Kubernetes : à confirmer », ne pas écrire Kubernetes.
6. `save_revision` avec un libellé comme « Variante adaptée à l’offre <Entreprise> ».
7. Si Alexandre le demande, `export_pdf`.

## Rendu à Alexandre

- Le lien de la révision (`links.revision`), et celui du PDF s’il a été produit.
- Pour un CV de base, les écarts de forme qui restent avec la capture.
- Les exigences à confirmer, une par ligne, avec la preuve manquante.
- Ce qui a été mis en avant et pourquoi, en deux ou trois phrases.

## Incidents

- Conflit à la sauvegarde : quelqu’un a enregistré entre-temps. Relire `get_cv`, réappliquer les changements sur la nouvelle révision, ressauvegarder. Ne jamais forcer.
- Après une interruption, relire `get_cv` avant de réessayer, pour ne pas doubler une révision.
- Serveur injoignable : remettre le brouillon dans le chat et préciser ce qui reste à enregistrer.
- Si un sous-agent applique les modifications, lui transmettre l’id du CV, la révision de départ et l’offre.
