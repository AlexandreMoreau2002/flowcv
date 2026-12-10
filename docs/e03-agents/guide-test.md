# Passe 3 · Guide de test manuel

## Prérequis

- `npm run dev` lancé (web sur http://localhost:5173, serveur et MCP sur http://localhost:8787). L’adresse MCP donnée aux agents vient de `FLOWCV_MCP_URL` (par défaut `http://localhost:<FLOWCV_PORT>/mcp`).
- Compte fictif : `camille.demo@exemple.fr` / `demo-camille` (seed). Second compte : `louis.demo@exemple.fr` / `demo-louis`.
- L’app Claude (onglet Code), et l’app Codex si tu veux tester les deux. Un seul message à coller dans une conversation pour chacune.
- Tu peux jouer `http/e03-agents.http` (REST Client) pour vérifier l’API sans agent.

## Scénario 1 · Créer un accès et brancher l’app Claude

1. Connecte-toi en Camille, clique « Compte » dans l’en-tête.
2. La carte « Accès des agents » affiche « Aucun accès agent ».
3. « Créer un accès » → choisis « Claude Code » → « Créer l’accès ».
4. La fenêtre « Branche Claude Code à flowcv » donne trois étapes. Suis-les :
   - copie le message et colle-le dans une conversation de l’app Claude (onglet Code) : l’agent lance la commande et confirme que flowcv est enregistré ;
   - ouvre une nouvelle conversation ;
   - demande « Liste mes CV flowcv. »
5. « C’est fait », puis recharge la page : la ligne « Claude Code » est là, et le jeton n’apparaît plus nulle part.

## Scénario 2 · Claude lit la bibliothèque

1. Attendu de l’étape 4 : l’app te demande d’autoriser l’outil flowcv, puis liste les CV de Camille (CV de base, variante Atelier Exemple) avec leurs liens.
2. Recharge la page Compte : la ligne affiche « Dernière utilisation : … ».

## Scénario 3 · Claude Code retouche un CV

1. Demande : « Dans mon CV de base flowcv, déplace la section Compétences tout en haut. »
2. Attendu : l’agent lit le CV, enregistre une révision et te rend un lien d’historique.
3. Ouvre le lien : l’historique s’affiche avec la nouvelle révision surlignée, auteur « Claude Code », libellé décrivant le déplacement.
4. Ouvre le CV dans l’éditeur : la section est bien en haut.
5. Demande « Exporte cette révision en PDF » : le lien PDF télécharge le fichier.

## Scénario 4 · Le skill de candidature

1. CV de base depuis une capture : donne à Claude Code une capture d’un CV **fictif** et demande « Avec le skill flowcv-candidature, crée mon CV de base depuis cette capture. » Attendu : un nouveau CV éditable, un lien vers la révision et un PDF. Le PDF reprend la forme de la capture : même nombre de colonnes, mêmes sections dans le même ordre et la même colonne, une page si la capture en fait une. L’agent liste les écarts qui restent, par exemple la largeur de la colonne latérale, que le rendu ne règle pas.
2. Variante sourcée : suis [exemples/offre-kubernetes.md](exemples/offre-kubernetes.md) (ajoute d’abord l’expérience Docker au CV de base si elle n’y est pas).
3. Attendu : une variante avec l’offre liée, Docker mis en avant, **Kubernetes absent du CV** et signalé « à confirmer » dans la réponse.

## Scénario 5 · L’app Codex

1. Page Compte → « Créer un accès » → « Codex ». La fenêtre « Branche Codex à flowcv » donne un message dont la commande ajoute flowcv à `~/.codex/config.toml`.
2. Colle-le dans une conversation de l’app Codex, puis ouvre une nouvelle conversation (relance l’app si flowcv n’y apparaît pas). Demande « Liste mes CV flowcv. »
3. Refais le scénario 4.2 avec Codex : la révision est signée « Codex » dans l’historique.

## Scénario 6 · Révoquer

1. Page Compte → « Révoquer » sur l’accès Claude Code → confirme.
2. La ligne affiche « Accès révoqué ».
3. Redemande à Claude « Liste mes CV flowcv » : l’appel échoue (401, jeton invalide ou révoqué).

## Cas limites (couverts par les tests automatiques, à rejouer si tu veux)

| Cas | Attendu |
|---|---|
| Appel `/mcp` sans en-tête `Authorization` | 401 |
| Jeton de Camille sur un CV de Louis | « Ce CV est introuvable », rien n’est écrit |
| Sauvegarde sur une révision périmée | Conflit avec l’id de la révision courante, rien n’est écrit |
| Document hors schéma | « Le document du CV est invalide », rien n’est écrit |
| Louis révoque l’accès de Camille | 404 |
| Serveur arrêté, page Compte ouverte | État d’erreur avec « Réessayer » |

## Checklist finale

- [ ] Le jeton n’est montré qu’une fois.
- [ ] Claude Code liste les CV avec le jeton.
- [ ] La révision de l’agent est signée « Claude Code » (ou « Codex ») avec un libellé, et le lien l’ouvre surlignée.
- [ ] Le PDF exporté par l’agent se télécharge.
- [ ] Kubernetes est signalé à confirmer, jamais écrit dans le CV.
- [ ] Après révocation, l’agent reçoit 401.
