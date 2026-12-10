# flowcv — Document de cadrage produit

**Statut** · Proposition de V1, 8 décembre 2026

**Utilisateur principal** · Alexandre, développeur qui candidate à des offres variées

**Nom du projet** · flowcv

## Objectif

Pouvoir partir d’une fiche de poste reçue sur téléphone et obtenir, dans la même session Claude Code Cloud ou Codex Cloud, un lien vers un CV adapté et prêt à relire et télécharger. Le Mac personnel peut être éteint pendant tout le parcours. Alexandre choisit quand et à qui envoyer le PDF.

Aujourd’hui, le CV de départ est dans FlowCV. Adapter souvent une seule version oblige à remplacer du contenu, puis à se souvenir des formulations et du PDF envoyés à chaque entreprise. Le produit doit permettre de retrouver exactement le document associé à une candidature et de repartir du profil complet pour l’offre suivante.

## Parcours de référence

1. Alexandre demande à l’agent de créer son CV de base dans un configurateur vide. Une capture lisible de son CV actuel, jointe au chat, suffit comme référence. L’agent crée les sections, saisit leur contenu, règle la mise en page et sauvegarde une première version entièrement modifiable.
2. Sur son téléphone, il ouvre une session cloud préparée pour le dépôt et colle une annonce, par exemple « Adapte mon CV à cette offre backend. Garde une page si c’est lisible ».
3. L’agent crée une variante du CV de base et lit l’offre ainsi que les sources du profil choisies par Alexandre. Il identifie les expériences pertinentes, conserve la provenance des faits, puis sélectionne et reformule les passages. En cas de doute sur une compétence, il peut demander une précision dans le chat.
4. L’agent ou son sous-agent applique le brouillon dans le configurateur et sauvegarde une révision liée au poste. Le chat retourne le lien privé vers cette révision et son PDF.
5. Alexandre peut télécharger immédiatement, demander une retouche dans le chat ou corriger le document dans l’éditeur. Après l’envoi, il peut retrouver le PDF exact, même si son profil ou le modèle de mise en page a évolué.

## Acteurs et besoins fonctionnels

Les références F1 à F10 relient le graphe aux critères de recette ci-dessous. Le recruteur et son ATS reçoivent uniquement le document qu’Alexandre décide de transmettre.

```mermaid
flowchart TD
    U["Alexandre · téléphone ou ordinateur"]
    S["Sources choisies · LinkedIn, Malt, GitHub, notes"]
    A["Agent principal · Codex Cloud ou Claude Code Cloud"]
    D["Sous-agent de configuration · facultatif"]
    P["F1 · Créer le CV de base modifiable"]
    O["F2 · Enregistrer l’offre"]
    M["F3 · Rapprocher exigences et réalisations"]
    E["F4 · Modifier le contenu et la mise en page"]
    V["F5 · Sauvegarder une révision par candidature"]
    X["F6 · Générer et contrôler le PDF"]
    T["F7 · Relire et télécharger sur mobile"]
    C["F8 · Accéder au service depuis une session cloud"]
    L["F9 · Se connecter et gérer son compte"]
    B["F10 · Gérer sa bibliothèque de CV"]
    U --> L --> B
    B --> E
    B --> V
    R["Recruteur ou ATS"]
    U -->|peut joindre une capture de référence| A
    A -->|crée les sections et règle la mise en page| P
    S --> M
    U -->|colle la fiche de poste| A
    A --> C --> O
    O --> M
    P -->|sert de base à la variante| M
    M -->|modifications proposées| E
    A -->|peut déléguer| D --> E
    U -->|peut éditer à la main| E
    E --> V --> X --> T
    T -->|Alexandre envoie le PDF| R
```

## Exigences de la V1

| Réf. | Besoin | Critère de recette |
| --- | --- | --- |
| F1 | Permettre à l’agent de composer et sauvegarder le CV de base section par section. | Depuis un configurateur vide, avec pour seule référence une capture jointe au chat, l’agent recrée le contenu lisible, l’ordre des rubriques et leur présentation. Alexandre peut ensuite modifier une date, déplacer une section et réexporter le CV. |
| F2 | Conserver le texte de l’annonce, l’entreprise, le poste et le lien si disponible. | Deux offres pour le même intitulé chez deux entreprises possèdent chacune leur historique. Le texte collé suffit pour démarrer. |
| F3 | Rapprocher les exigences de l’offre des expériences réelles et reprendre le vocabulaire pertinent. | Pour une offre Kubernetes et une expérience documentée uniquement en Docker, le brouillon valorise Docker et indique à Alexandre que Kubernetes reste à confirmer. Tout chiffre, niveau de responsabilité ou durée ajouté est justifié. |
| F4 | Offrir un éditeur web original avec aperçu A4. Permettre l’édition de texte, l’ordre et la visibilité des sections, ainsi que le réglage de la typographie, des marges et des espacements. | Une retouche faite par l’agent apparaît dans l’éditeur. Une correction manuelle figure dans le prochain export. Une modification concurrente est signalée avant écrasement. |
| F5 | Conserver le CV de base et en dériver des variantes indépendantes pour chaque candidature. Conserver contenu, réglages et export associés. | Après une nouvelle retouche, Alexandre peut comparer les deux révisions et télécharger le premier PDF à l’identique. Une reprise après une coupure ne crée pas deux fois la même révision. |
| F6 | Générer le PDF sur le serveur avec du texte sélectionnable. Fournir un modèle initial à une colonne et une vue du texte extrait pour vérifier l’ordre de lecture. | Les coordonnées, dates et rubriques se lisent dans le bon ordre dans le texte extrait. Un débordement sur une seconde page est visible avant téléchargement. |
| F7 | Consulter une candidature depuis un lien privé, relire l’aperçu et télécharger le fichier sur l’appareil utilisé. | Sur téléphone, Alexandre peut joindre le PDF téléchargé à un formulaire. Sur ordinateur, le navigateur peut l’enregistrer dans Téléchargements. Le lien du chat désigne la révision demandée. |
| F8 | Donner à une session cloud autorisée les opérations nécessaires, y compris lecture des sources sélectionnées, édition, versionnage et export. | Depuis une session neuve de chacun des deux agents, le même scénario aboutit à un PDF accessible dans le navigateur, Mac éteint. |
| F9 | Créer son compte, se connecter, se déconnecter, modifier son profil et récupérer son accès. | Après reconnexion, Alexandre retrouve sa bibliothèque. Un second compte ne peut ouvrir ni ses CV, ni leurs révisions ou PDF, même avec leur URL. |
| F10 | Créer, lister, ouvrir, modifier, dupliquer et supprimer ses CV depuis la bibliothèque. | Dupliquer un CV crée une variante indépendante. Supprimer cette variante après confirmation la retire de la bibliothèque et préserve le CV de base. |

### Historique dans l’interface

Depuis un CV, ouvrir la liste de ses révisions datées et identifier l’auteur de chaque sauvegarde (Alexandre ou agent). Sélectionner deux révisions pour comparer leur contenu et leur mise en page. Restaurer une ancienne révision crée une nouvelle entrée dans l’historique. En recette, vérifier que les deux révisions comparées et leurs PDF restent consultables après la restauration.

## Accès des agents et répartition proposée

| Élément | Rôle |
| --- | --- |
| Serveur d’Alexandre | Héberge l’éditeur responsive, l’API HTTPS, le profil, les candidatures, les révisions et les PDF privés. Le rendu utilisé pour l’aperçu et l’export partage les mêmes règles de mise en page. |
| Dépôt GitHub du projet | Distribue le code et les instructions de candidature communes aux agents. Les points d’entrée de chaque client renvoient à la même procédure. Les CV personnels, exports de profils et secrets sont conservés hors du dépôt. |
| Skill de candidature | Explique quand lire les sources, comment justifier une reformulation, quand demander une précision, puis comment enregistrer et retourner la version. Le sous-agent peut reprendre le même identifiant de candidature. |
| Environnement cloud de chaque agent | Configure le domaine autorisé, l’adresse du service et l’authentification dans le gestionnaire de secrets ou de connecteurs du fournisseur. Une nouvelle session doit pouvoir utiliser ces réglages sans recopier de jeton dans le chat. |
| API et connecteur MCP distant | L’API fournit les opérations communes à l’éditeur et aux agents. Un connecteur MCP peut exposer ces mêmes opérations aux clients compatibles. Code Mode, lorsqu’il est disponible, peut enchaîner des appels. |
| Alexandre | Choisit les sources accessibles, corrige le profil, révoque un accès agent et décide de l’envoi du document. |

Le choix proposé pour la première version est de garder la conversation dans Claude Code ou Codex. L’éditeur web sert à consulter, retoucher et télécharger. Une URL accessible au téléphone et aux environnements cloud est nécessaire. Le domaine, la méthode de déploiement et l’authentification exacte seront choisis en fonction du serveur disponible.

## Du PRD au déploiement

1. **PRD** — définir les parcours et leurs critères de recette.
2. **Maquette interactive (artefact)** — le 9 décembre 2026, Alexandre prévoit de demander à Claude de relever les parcours de FlowCV à partir de captures d’écran. Utiliser ces références pour comprendre les interactions, puis dessiner des écrans originaux dans la direction artistique d’Alexandre. Recueillir ses références de DA au début de la séance.
3. **Implémentation** — partir de la maquette retenue pour construire les comptes, le CRUD des CV, l’historique, le configurateur et l’export PDF. Exposer aux agents les mêmes opérations métier que dans l’interface.
4. **Tests** — vérifier les parcours sur ordinateur et téléphone, la séparation entre comptes, la restauration d’une révision et le rendu PDF.
5. **Déploiement** — publier sur le serveur d’Alexandre, configurer le domaine et les accès des agents, puis vérifier depuis le téléphone qu’un CV de test peut être créé, retrouvé et téléchargé. Rejouer ensuite le scénario de candidature dans chacun des deux environnements cloud, qui n’atteignent le service qu’une fois celui-ci en ligne.

**Décision du 10 décembre 2026 : tout en local jusqu’à la fin de la passe 4.** Le produit se termine sur le Mac d’Alexandre : app web, serveur, MCP et agents de l’app Claude (onglet Code) ou de l’app Codex, branchés sur `localhost`. L’étape 5, le déploiement sur le serveur d’Alexandre et l’accès depuis les sessions cloud et le téléphone, vient après la passe 4. Le code y est préparé : `FLOWCV_WEB_URL` et `FLOWCV_MCP_URL` donneront les adresses publiques.

**Brief de maquette pour Claude.** Avec des données fictives, relier la connexion, la bibliothèque, l’éditeur avec aperçu A4, l’historique avec comparaison et restauration, le téléchargement et les réglages du compte. Montrer la bibliothèque vide puis remplie. Sur téléphone, rendre le trajet « ouvrir le brouillon de l’agent → relire → récupérer le PDF » directement testable dans l’artefact.

### Objectifs d’apprentissage d’Alexandre

- **Génération PDF** — en lien avec le travail en cours chez OTC, exporter un CV court puis un CV de deux pages. Examiner les sauts de page, les polices, l’ordre du texte extrait et les écarts entre aperçu et fichier final.
- **MCP** — exposer d’abord une opération simple de lecture, la tester depuis un agent cloud authentifié, puis ajouter sauvegarde et export sur une candidature de test.
- **Code Mode** — une fois les outils disponibles, expérimenter l’enchaînement lecture, sauvegarde et export depuis une session Claude compatible. Observer le nombre d’allers-retours et le comportement si l’export échoue après la sauvegarde.

## Premier essai de bout en bout

Utiliser un profil de test représentatif et une offre réelle. Effectuer un premier passage depuis Codex Cloud, puis répéter depuis Claude Code Cloud sur une candidature distincte.

Pour l’adaptation locale jusqu’à la fin de la passe 4, suivre la [checklist locale](e04-finitions/checklist-locale.md).

- [ ] Démarrer depuis le téléphone, Mac éteint. Vérifier que la session retrouve le skill et peut lire le profil autorisé.
- [ ] Joindre une capture lisible d’un CV de test à la session. Demander à l’agent de créer le CV de base depuis zéro. Vérifier que le texte, les sections et les réglages sont éditables.
- [ ] Coller l’offre et demander un brouillon. Vérifier une réalisation reprise, sa source et une exigence sans preuve.
- [ ] Demander une modification de section dans le chat. Vérifier le résultat dans l’aperçu A4.
- [ ] Ouvrir le lien de la révision sur téléphone, télécharger le PDF et vérifier son texte extrait.
- [ ] Modifier une phrase dans l’éditeur, exporter à nouveau, puis récupérer le premier PDF et comparer les fichiers.
- [ ] Ouvrir le lien privé depuis une session déconnectée et vérifier que l’accès exige une authentification.

## Décisions à reprendre après ce premier essai

Évaluer la synchronisation directe des sources selon les accès réellement disponibles, l’intérêt de modèles supplémentaires et l’utilité d’un chat intégré. Comparer la première version à la capture de référence pour identifier les réglages de mise en page qui manquent au configurateur.

Les décisions prises après le premier import réel (Data du candidat, cadrage par l'agent, modèles de mise en page, photo, retour visuel) sont consignées dans [Évolutions après la V1](evolutions.md).

Le contrôle ATS porte sur le texte visible et son extraction. La demande de consigne cachée visant à influencer l’évaluation du recruteur est exclue du périmètre.

## Références techniques

- [Claude Code — connecteurs MCP](https://code.claude.com/docs/en/mcp)
- [Claude Code — Code Mode](https://code.claude.com/docs/en/code-mode)
- [Codex Cloud — environnements et accès aux services](https://learn.chatgpt.com/docs/cloud)
- [Greenhouse — difficultés d’extraction du contenu des CV](https://support.greenhouse.io/hc/en-us/articles/200989175-Unsuccessful-resume-parse)
