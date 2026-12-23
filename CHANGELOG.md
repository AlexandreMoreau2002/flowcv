# Journal des versions

## v1.5.0 · à mettre en ligne

Fin de la passe 6.

- Bibliothèque et éditeur : une variante liée à une offre mais jamais modifiée affiche « Pas encore adapté ».
- Éditeur sur ordinateur : la page ne défile plus, seuls le panneau de gauche et l'aperçu défilent.
- Une coupure réseau passagère ne ferme plus l'éditeur : la saisie non enregistrée reste à l'écran.
- Deux notes ATS sur 100, calculées par le serveur sur le vrai PDF : lisibilité et correspondance avec l'offre, avec une correction proposée par point. Une exigence ne compte que si elle est visible dans le CV et prouvée par un fait confirmé.
- Les notes s'affichent dans l'éditeur (onglet « Contrôle »), l'historique, la comparaison et la page de révision. La correspondance se recalcule quand les exigences ou la Data changent.
- Exigences « N parmi M » : plusieurs exigences peuvent former un groupe avec un nombre minimum, modifiable dans l'onglet « Offre ».
- Agent : nouvel outil `check_revision`, contrôle joint à `save_revision` et `edit_cv`. Reconnecter flowcv pour le voir.
- Skill : corriger avec les notes avant le rendu, sans jamais les gonfler ni écarter une offre à cause d'elles.
- Templates : une mise en page et un plan de sections réutilisables, sans texte. Nouvelle page « Templates » (galerie de six modèles, création depuis un CV, duplication, renommage, suppression).
- Appliquer un template ne change jamais le texte. Le modifier ou le supprimer ne change aucun CV : « Reprendre la dernière version » se fait à la demande. Le CV de base de chaque compte donne son premier template.
- Mise en page : une, deux colonnes ou mixte, en-tête sur le côté, 12 polices, couleurs par zone et par élément, icônes, vraie photo, pied de page, sauts de page et affichage par section. Un CV existant garde exactement son rendu.
- Niveaux en points, en barres ou en texte, seulement si un fait confirmé de la Data les donne.
- Polices servies par flowcv : plus d'appel externe pour afficher ou exporter un CV.
- Notes ATS : règles de lisibilité mises à jour pour ces réglages. Une lecture gênée par les colonnes propose un template à une colonne.
- Agent : outils `list_templates`, `get_template`, `save_template`, `apply_template`. Reconnecter flowcv pour les voir.

## v1.4.1 · 23 décembre 2026

Retours du deuxième test réel.

- Le serveur signale les oublis à l'agent (`warnings`) à la création d'une variante, à l'enregistrement, à la relecture et à l'export : exigences ou recherche absentes, coordonnées de la Data manquantes ou en simple texte, coordonnées d'un tiers, PDF exporté sans relecture, variante créée depuis une autre variante. Rien n'est bloqué.
- Ces messages passent aussi par les anciens outils : un client dont la liste d'outils est périmée est prévenu qu'il faut reconnecter flowcv.
- Skill : partir du CV de base, traiter les avertissements, reprendre les résultats déjà dans la Data, pas d'exagération.

## v1.4.0 · 23 décembre 2026

Retours du premier test réel.

- Interface : les numéros de révision et le nom de l'agent source disparaissent partout, une révision se repère à sa date. Le nom du fichier PDF ne contient plus « rN ».
- Skill de candidature : questions obligatoires avant la composition, relecture obligatoire avant le rendu, écarts avec l'offre signalés sans jamais l'écarter.
- Liens cliquables dans l'en-tête et les éléments du CV (champ facultatif `links`) : adresse courte par défaut, alerte si le texte affiché ressemble à une autre adresse. Les CV existants ne changent pas.
- Outil MCP `review_pdf` : l'agent relit le PDF livré (nombre de pages, texte, adresses cliquables, image de chaque page) sans lien public.
- Outil MCP `edit_cv` : corriger l'en-tête, une section ou un élément sans renvoyer tout le CV, une révision par lot.

## v1.3.0 · 23 décembre 2026

Passe 6, bloc 2 : la candidature.

### Bloc 2 · La candidature
- Le serveur fournit lui-même le skill : outil MCP `get_guide`, lu dans `.agents/skills/flowcv-candidature/SKILL.md`. Le serveur refuse de démarrer si ce fichier manque.
- Consignes envoyées à l'agent dès la connexion : appeler `get_guide`, n'utiliser que des faits confirmés.
- Skill réécrit en trois parcours : premier lancement, candidature, mise à jour. Il se suit sans accès au dépôt.
- Exigences de l'offre et recherche sur l'entreprise rangées avec la candidature (`set_application_details`, colonne `applications.details`), avis de salariés et points de vigilance compris.
- Une révision d'agent qui cite un fait inconnu ou à vérifier est refusée ; les éléments sans fait lié sont signalés.
- Onglet Offre : exigences à corriger, entreprise, points de vigilance, questions d'entretien.
- Usage depuis une session cloud documenté dans `docs/e06-produit-complet/agents-cloud.md`.

## v1.2.0 · 23 décembre 2026

Passe 6, blocs 0 et 1 : le socle bilingue et la Data.

### Bloc 0 · Socle
- Interface en français et en anglais : dictionnaires, pluriels, dates localisées, détecteur de textes en dur dans `npm run lint`.
- Langue rattachée au compte (`PUT /api/me/locale`, colonne `users.locale`), avec repli sur le dernier choix local puis sur le navigateur.
- Chaque erreur serveur porte un `reason` stable que l'app web traduit.
- Document de CV en version 2 (`factIds` facultatifs) : les révisions v1 sont relues et exportées en v2 sans être réécrites.
- Documentation dans `docs/e06-produit-complet/` et requêtes dans `http/e06-produit-complet.http`.

### Bloc 1 · La Data
- Nouvelle page « Data » : le profil complet par rubrique, chaque fait avec ses sources et son statut (confirmé ou à vérifier), sur ordinateur et téléphone, en français et en anglais.
- Data versionnée : écritures par lots d'opérations, conflits refusés sans rien écraser, historique, comparaison et retour à une révision.
- Un fait confirmé dont l'agent change le texte repasse « à vérifier ».
- Photo et zone Sources privées (images, PDF, ZIP), type contrôlé sur le contenu.
- Outils MCP `get_data`, `apply_data_changes`, `set_photo`, `list_data_history`, `restore_data`, `list_source_files` et `get_source_file`.
- Data fictive pour le compte de démonstration Camille, parcours e2e dans `e2e/data.spec.ts`.
- nginx accepte des envois de 21 Mo ; mise en ligne préparée dans `docs/e06-produit-complet/mise-en-ligne.md`.

### Téléphone
- La navigation reste accessible en portrait : icône Data et pastille du compte dans l'en-tête.

## v1.1.0 · 10 décembre 2026

Mise en production de flowcv (passe 5) sur https://flowcv.51.178.37.35.nip.io.

### Passe 5 · Déploiement
- Images Docker du serveur et de l’app web (nginx), compose Dokploy et script `scripts/deploy-prod.sh`.
- Le serveur écoute sur `FLOWCV_HOST` ; le cookie de session est `Secure` en HTTPS.
- Smoke test en production : inscription, CV, export PDF, jeton agent, MCP `initialize` puis `list_cvs`.
- Documentation dans `docs/e05-deploiement/`.

## v1.0.0 · 10 décembre 2026

Première version complète de flowcv, terminée et vérifiée en local (passes 1 à 4 du PRD). Le déploiement sur le serveur d’Alexandre fait l’objet de la passe 5.

### Passe 1 · Socle
- Monorepo npm : schéma CV partagé (`packages/cv`), serveur Hono et SQLite (`apps/server`), app React (`apps/web`).
- Comptes, sessions et séparation stricte entre comptes : un CV d’un autre compte répond « introuvable ».
- Bibliothèque : créer, renommer, dupliquer et supprimer des CV, le CV de base et ses variantes par candidature.

### Passe 2 · Cœur
- Éditeur avec aperçu fidèle au gabarit partagé.
- Historique des révisions : parcourir, comparer deux révisions, restaurer.
- Export PDF figé par révision, avec empreinte SHA-256 et texte extrait pour vérifier l’ordre de lecture.

### Passe 3 · Agents
- Jetons agents révocables pour Claude Code et Codex, gérés depuis la page Compte.
- Serveur MCP : lire la bibliothèque, créer, retoucher et exporter des CV ; chaque révision est signée par son agent.
- Branchement guidé des apps Claude et Codex par un message à coller, adresse lue dans `FLOWCV_MCP_URL`.
- Skill de candidature branché sur le MCP local.

### Passe 4 · Finitions
- Profil et mot de passe modifiables ; un changement de mot de passe ferme les autres sessions.
- Récupération d’accès par lien à usage unique, affiché dans la console du serveur local.
- Page d’une révision lisible sur téléphone, avec retour à la page après connexion ; les liens des agents y mènent.
- `npm run dev:lan` pour tester depuis un téléphone sur le Wi-Fi.
- Parcours complet rejoué de bout en bout en e2e, comme un agent MCP.
- Texte extrait du PDF : les mots d’une même ligne restent ensemble.

### Limites connues
- L’éditeur ne donne pas accès à l’historique sous 640 px ; la page révision couvre la consultation sur téléphone.
- Aucun envoi d’e-mail : le lien de récupération s’affiche dans la console du serveur.
