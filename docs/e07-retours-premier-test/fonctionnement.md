# E07 : retours du premier test réel

## L'idée, simplement

Imagine que quelqu'un écrit une lettre pour toi.

- Avant, il postait la lettre **sans pouvoir la relire** une fois imprimée. Maintenant il tient la feuille imprimée devant lui (`review_pdf`).
- Avant, pour corriger une faute, il **recopiait toute la lettre**. Maintenant il gomme un mot (`edit_cv`).
- Avant, l'adresse de ton site était **dessinée** sur la feuille. Maintenant on peut appuyer dessus (les liens).

Et avant d'écrire, il te pose ses questions et attend tes réponses (le skill).

## Flux 1 : relire le PDF

```
agent ── review_pdf(cvId) ──► serveur
                                │ le PDF de cette révision existe ?
                                ├─ non ─► Chromium l'imprime, il est figé
                                └─ oui ─► on reprend le même fichier
                                │
                                ▼
                    pdfjs lit CE fichier : pages, texte, liens
                                │
agent ◄── JSON + une image PNG par page (5 au plus)
```

Le PDF n'a aucune adresse publique. L'image passe dans la réponse MCP, avec le jeton de l'agent.

## Flux 2 : corriger une ligne

```
get_cv ──► révision A, document
             │
edit_cv { baseRevisionId: A, operations: [ update_item … ] }
             │
   A est toujours la révision courante ? ── non ──► conflit, rien n'est écrit
             │ oui
   chaque opération est possible ? ─────── non ──► refus, numéro de l'opération
             │ oui
   les faits cités sont confirmés ? ────── non ──► refus, faits nommés
             │ oui
   une seule nouvelle révision
```

`itemIndex` désigne la place dans le document lu. Retirer l'élément 0 ne décale donc pas l'élément 1 pour la suite du lot.

## Flux 3 : les liens

```
{ label?, url }
     │
     ├─ texte affiché = label, sinon l'adresse courte (linkedin.com/in/camille-demo)
     └─ cible = url si http, https, mailto ou tel ; sinon simple texte, pas de lien
```

Une alerte s'affiche dans l'éditeur, et revient à l'agent dans `linkWarnings`, si le texte affiché ressemble à une autre adresse que la vraie. Les CV sans liens s'affichent comme avant.

## Flux 4 : les oublis signalés

Comme un correcteur orthographique : il souligne, il n'empêche pas d'écrire.

```
create_variant / save_revision / edit_cv / review_pdf / export_pdf
     │
     ├─ offre liée sans exigences ? sans recherche ?
     ├─ e-mail, téléphone, liens de la Data présents et cliquables ?
     ├─ e-mail ou téléphone d'une autre personne dans une section visible ?
     ├─ variante créée depuis une autre variante ?      (create_variant)
     └─ PDF exporté avant toute relecture ?             (export_pdf)
     │
     ▼
warnings: [ ... ]   l'agent corrige avec edit_cv, puis relit
```

Limites : le serveur ne juge ni les phrases, ni les exagérations, ni la mise en page. Il repère les coordonnées d'un tiers, pas son nom. Un PDF déjà téléchargé dans l'app compte comme relu.

## Fichiers

| Fichier | Rôle |
|---|---|
| `packages/cv/src/schema/links.ts` | Adresse sûre, adresse courte, alertes |
| `packages/cv/src/schema/operations.ts` | Opérations ciblées sur un document |
| `packages/cv/src/render/index.ts` | Liens dans l'aperçu, le PDF et le texte extrait |
| `apps/server/src/render/pages.ts` | Pages du PDF en images, adresses cliquables |
| `apps/server/src/domain/revisions.ts` | Un document entier ou des opérations, mêmes contrôles |
| `apps/server/src/mcp/server.ts` | Outils `edit_cv` et `review_pdf` |
| `packages/cv/src/schema/review.ts` | Coordonnées comparées à la Data |
| `apps/server/src/mcp/warnings.ts` | Avertissements renvoyés à l'agent |
| `apps/web/src/features/editor/LinksField.tsx` | Saisie des liens |
| `.agents/skills/flowcv-candidature/SKILL.md` | Questions, relecture, usage des outils |
