# E07 : guide de test manuel

Données fictives uniquement. Prérequis : `npm run dev`, un compte de test, un CV de base, un agent branché sur le MCP local. Reconnecter le client MCP pour voir les nouveaux outils.

## 1. Liens dans l'éditeur

1. Ouvrir un CV, onglet Contenu, « Ajouter un lien » sous les coordonnées.
2. Saisir seulement l'adresse `https://www.linkedin.com/in/camille-demo/`. Attendu : l'aperçu affiche `linkedin.com/in/camille-demo`, cliquable.
3. Texte affiché : `gitlab.com/autre`. Attendu : une alerte sous la ligne, l'enregistrement reste possible.
4. Adresse : `javascript:alert(1)`. Attendu : alerte, et aucun lien dans l'aperçu.
5. Ajouter un lien dans un élément (un projet). Attendu : il s'affiche en dernière ligne de l'élément.
6. Enregistrer, ouvrir le PDF. Attendu : les liens s'ouvrent, leur texte se copie.
7. Ouvrir un CV existant sans lien. Attendu : aucun changement.

## 2. Relire et corriger par l'agent

1. Demander « relis le PDF de mon CV de base ». Attendu : l'agent appelle `review_pdf` et décrit la page qu'il voit.
2. Demander de changer un seul mot. Attendu : l'agent appelle `edit_cv`, une seule révision apparaît dans l'historique, le reste du CV est identique.
3. Modifier le CV dans l'app pendant que l'agent travaille. Attendu : l'agent reçoit un conflit, relit, puis recommence. Rien n'est écrasé.

## 3. Candidature complète

1. Coller une offre fictive dont une exigence n'est pas dans la Data. Attendu : l'agent pose 3 à 5 questions (moins s'il manque moins de preuves) et s'arrête.
2. Répondre à une question, « passe » pour le reste. Attendu : la réponse est dans la Data, source chat, et le CV est composé.
3. Contrôler le rendu : lien de la révision, lien du PDF, exigences sans preuve, écarts en une ligne.

## 4. Oublis signalés

1. Demander une variante depuis une autre variante. Attendu : l'agent reçoit un avertissement « Départ ».
2. Lui demander d'enregistrer un CV sans lien LinkedIn, avec l'e-mail fictif `dominique@exemple.org` en référence. Attendu : `warnings` cite les deux, sans recopier l'e-mail.
3. Demander l'export sans relecture. Attendu : « PDF exporté sans relecture ».
4. Tout corriger, puis relire. Attendu : `warnings` est vide.

## Checklist

- [ ] Lien cliquable dans l'aperçu et dans le PDF
- [ ] Alerte sur un texte affiché trompeur
- [ ] CV existants inchangés
- [ ] L'agent voit les pages du PDF
- [ ] Une correction crée une seule révision
- [ ] L'agent attend les réponses avant de composer
- [ ] Les oublis reviennent dans `warnings` et disparaissent une fois corrigés
