# Évolutions après la V1

Décisions prises par Alexandre le 10 décembre 2026, après le premier import réel d'un CV de base en production. Rien n'est encore planifié : ce document sert de point de départ au prochain cadrage (brainstorming, puis PRD et épopées).

**Mise à jour du 15 décembre 2026** : le cadrage a eu lieu. Le design de la passe 6 est dans [Passe 6 · Le produit complet](e06-produit-complet/design.md) ; il prime sur ce document en cas d'écart.

## Constat

L'agent n'a aujourd'hui que le CV de base et ce qui est collé dans le chat. Le MCP n'expose que des opérations sur les CV (`list_cvs`, `get_cv`, `create_cv`, `save_revision`, `export_pdf`, `create_variant`). Aucune source de profil n'est stockée ni lisible. Personne n'a envie de réécrire son dossier de compétences à chaque candidature.

## 1. La notion de « Data »

Une base de données du candidat, complète et à jour, distincte des CV.

- **Navigation :** un nouvel élément « Data » dans l'application. Ses rubriques reprennent les sections d'un CV, dans le même ordre : informations (nom, adresse, email, téléphone, liens, photo), profil, expériences, compétences, soft skills, projets, formations et certifications, langues, centres d'intérêt, références.
- **Exhaustive :** la Data contient tout, sans sélection. C'est à l'agent de juger, pour chaque offre, s'il faut tout reprendre pour étoffer un CV ou sélectionner pour un profil très spécialisé (un poste de dev senior, par exemple).
- **Source de vérité :** la Data contient les dernières informations, comme l'adresse ou l'email. Faire évoluer la Data ou le CV de base n'a aucun effet rétroactif sur les variantes déjà produites.
- **Accès agent :** l'agent lit la Data et la remplit lui-même par MCP (lecture et écriture), en conservant la provenance de chaque fait (CV, export LinkedIn, GitHub, réponse dans le chat, etc.).
- **Photo :** elle fait partie des informations, car un candidat utilise la même photo pour tous ses CV. Alexandre l'ajoute dans l'interface ou la fournit à l'agent, qui l'enregistre. Pour le stockage, viser le plus simple : un fichier privé sur le serveur, rattaché au compte.

## 2. L'agent et le skill de candidature

- **Cadrage au premier lancement :** l'agent recueille tout ce qui servira ensuite : le CV actuel, l'export de données LinkedIn (le ZIP de CSV), un accès GitHub et toute autre source utile. Il remplit la Data à partir de ces sources.
- **Sources réalistes :**
  - **LinkedIn :** pas d'API pour lire son propre profil complet, et le scraping est exclu. Passer par l'export de données, ou par la lecture de la page dans le navigateur connecté quand l'agent tourne sur le Mac.
  - **GitHub :** par l'API (dépôts, langages, README, activité).
  - Les projets professionnels absents de GitHub restent à documenter dans la Data.
- **Enrichissement continu :** chaque précision donnée dans le chat (par exemple « oui, j'ai fait du Kubernetes sur tel projet ») est enregistrée dans la Data avec sa source, pour ne plus reposer la question.
- **Questions orientées entreprise :** quand une offre est transmise, l'agent fait aussi des recherches sur l'entreprise. Il pose ensuite au candidat des questions ciblées pour faire ressortir ce qui compte pour ce poste et n'est pas encore dans la Data.

## 3. Mise en page et modèles

- **Modèles :** séparer le modèle (mise en page et placement des sections) du contenu. Un modèle s'applique à n'importe quel CV. Outils MCP pour lister les modèles, en appliquer un et régler la mise en page.
- **Rattraper les possibilités de FlowCV :**
  - répartition des colonnes en pourcentage et ordre des sections par colonne ;
  - styles d'en-tête ;
  - icônes de contact et liens cliquables ;
  - compétences en pastilles ;
  - couleur d'accent par élément ;
  - photo (forme, taille, position, masquable par variante).
- **Inventaire :** relever toutes les options de mise en page de FlowCV à partir de captures, pour n'en oublier aucune.

## 4. Outillage de l'agent

- **Retour visuel :** l'agent obtient un aperçu en image et le nombre de pages après chaque révision, pour détecter un débordement ou une mise en page cassée.
- **Lisibilité ATS :** vérifier l'ordre du texte extrait du PDF, surtout en deux colonnes, et prévoir si besoin un mode ATS sur une colonne.

## 5. Plus tard, ou en option

- **Version anglaise :** en réglage annexe, pas nécessaire pour l'instant. L'agent traduit intelligemment les données au besoin. Toute l'application doit de toute façon être internationalisée (i18n).
- **Réponses aux formulaires de candidature :** possible plus tard, pour les questions que posent certaines entreprises. Pas de lettres de motivation pour le moment.

## Écarté

- **Suivi des candidatures façon CRM** (statut, date d'envoi, relances) : flowcv n'est pas un CRM.
- **Répercussion des changements du CV de base sur les variantes :** chaque variante reste figée.
- **Jetons agent par usage** (lecture seule ou écriture) : inutile pour l'instant.
