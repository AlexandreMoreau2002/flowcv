# Todo

Petits défauts et retouches relevés en usage, hors épopées.

## Bibliothèque

- [x] **Retirer le numéro de révision et l'agent source de toute l'interface** (relevé le 16 décembre 2026, élargi et fait le 23 décembre 2026). Cartes, éditeur, page de révision, historiques et fenêtre PDF n'affichent plus que la date ; le nom du fichier PDF ne contient plus « rN ».

- [x] **Signaler une variante pas encore adaptée** (relevé et fait le 23 décembre 2026). L'agent crée une copie du CV de base avant de la composer : la carte et l'éditeur affichent « Pas encore adapté » jusqu'à la première modification.

## Éditeur de CV

- [x] **Scroll de page en trop** (relevé le 16 décembre 2026, fait le 23 décembre 2026). Sur l'éditeur (onglets Contenu, Mise en page, Offre), toute la page défile en plus du panneau de gauche, qui a déjà son propre ascenseur : deux barres de défilement imbriquées, et un bandeau vide sous l'éditeur. Attendu : l'éditeur tient dans la hauteur de la fenêtre, seuls le panneau de gauche et l'aperçu du CV défilent.

- [x] **Liens cliquables dans les coordonnées et les projets** (relevé et fait le 23 décembre 2026). Les coordonnées sont rendues en texte simple ([index.ts:69](../packages/cv/src/render/index.ts)) : « LinkedIn » ou « Portfolio » n'ouvrent rien dans le PDF. Attendu : un libellé court et une adresse distincte, cliquable dans l'aperçu et le PDF. Pour les ATS, le libellé reste du vrai texte ; signaler un libellé qui ressemble à une adresse différente de la cible.
