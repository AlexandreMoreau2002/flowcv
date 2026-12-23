# Utiliser flowcv depuis un agent dans le cloud

Vérifié dans la documentation officielle le 23 décembre 2026. **Aucun des branchements ci-dessous n'a été essayé de bout en bout depuis une session cloud.** Les menus peuvent changer : en cas de doute, la page officielle fait foi.

## Ce qui est commun

- Adresse du serveur MCP : `https://flowcv.51.178.37.35.nip.io/mcp` (HTTP « streamable », port 443).
- Authentification : un en-tête `Authorization: Bearer <jeton>`, et rien d'autre. flowcv ne propose pas OAuth et refuse un jeton placé dans l'adresse.
- Le jeton se crée dans flowcv, page « Compte », « Accès des agents ». Crée un accès par usage : tu pourras révoquer le cloud sans couper ton Mac.
- Le jeton donne accès à toute ta Data et à tes CV. Il ne va jamais dans un dépôt, un message ou un prompt.
- Rien à installer pour le skill : l'agent appelle `get_guide` et reçoit la version du serveur.

## En bref

| Agent | Possible ? | Chemin conseillé |
| --- | --- | --- |
| Claude Code cloud | Oui d'après la documentation, pas testé | Connecteur personnalisé claude.ai |
| Codex local (app, CLI, IDE) | Oui | `~/.codex/config.toml`, message donné par la page Compte |
| Codex cloud | Pas de chemin documenté avec notre jeton | Aucun aujourd'hui, voir plus bas |

## Claude Code cloud

Un serveur ajouté sur le Mac avec `claude mcp add` (portée locale ou utilisateur) **ne suit pas** dans le cloud : il est enregistré dans un fichier du Mac.

### Chemin A, conseillé : le connecteur claude.ai

1. Sur claude.ai, ajoute un connecteur personnalisé avec l'adresse du serveur MCP.
2. Méthode de connexion : « API key » si elle est proposée. Sinon « No sign-in », puis un en-tête sous « Request headers ».
3. En-tête `Authorization`. Dans « Request headers », la valeur est envoyée telle quelle : écris `Bearer`, une espace, puis le jeton.

- **Jeton** : rangé par claude.ai, qui ne le réaffiche plus.
- **Réseau** : rien à ouvrir, les connecteurs passent par les serveurs d'Anthropic.

### Chemin B : un `.mcp.json` dans le dépôt de travail

À réserver au cas où le connecteur ne convient pas. Le fichier ne contient que le nom de la variable :

```json
{
  "mcpServers": {
    "flowcv": {
      "type": "http",
      "url": "https://flowcv.51.178.37.35.nip.io/mcp",
      "headers": { "Authorization": "Bearer ${FLOWCV_AGENT_TOKEN}" }
    }
  }
}
```

- **Jeton** : variable `FLOWCV_AGENT_TOKEN` de l'environnement cloud. Toute personne qui utilise cet environnement peut la lire : garde-le personnel.
- **Réseau** : au niveau « Limited », ajoute `flowcv.51.178.37.35.nip.io` aux domaines autorisés.
- **Limites** : le fichier est lu si la session a démarré avec un seul dépôt et qu'aucun autre n'a été ajouté. Les fils cloud d'un projet claude.ai ne le lisent pas.

La documentation recommande plutôt un « network secret » (type Bearer, site `flowcv.51.178.37.35.nip.io`), que la machine ne voit jamais. Dans ce cas, retire `headers` du fichier. **Non établi** : les pages lues ne disent pas explicitement que ce secret s'applique aux requêtes du client MCP lui-même. À essayer avant de compter dessus.

Sources : [environnements cloud](https://code.claude.com/docs/en/cloud-environments), [MCP dans Claude Code](https://code.claude.com/docs/en/mcp), [connecteur personnalisé](https://claude.com/docs/connectors/custom/remote-mcp).

## Codex cloud

**Pas de branchement documenté avec notre jeton.**

- La configuration MCP de Codex (`config.toml`, avec `bearer_token_env_var` ou `http_headers`) est décrite pour l'app de bureau, le CLI et l'IDE. ChatGPT web ne lit pas ces fichiers.
- Codex cloud utilise les plugins installés sur le compte. Pour un serveur MCP branché de cette façon, OpenAI décrit OAuth ou l'absence d'authentification, et précise que ChatGPT ne peut pas présenter de clé d'API personnalisée. flowcv n'accepte qu'un jeton.
- Les « network secrets » de Codex cloud existent (HTTPS, port 443, domaines autorisés), mais aucune page lue ne dit qu'un serveur MCP déclaré dans `.codex/config.toml` est chargé dans le cloud.

**À ne pas faire** : retirer l'authentification de `/mcp` ou accepter le jeton dans l'adresse pour contourner cette limite.

**En attendant** : Codex sur le Mac, ou Claude Code cloud. Pour ouvrir Codex cloud proprement, il faudrait ajouter OAuth à flowcv. Ce n'est pas prévu dans le bloc 2.

Sources : [MCP dans Codex](https://learn.chatgpt.com/docs/extend/mcp), [environnements cloud](https://learn.chatgpt.com/docs/environments/cloud-environments), [plugins](https://learn.chatgpt.com/docs/plugins), [authentification des plugins](https://developers.openai.com/plugins/build/auth).

## Vérifier un branchement

1. Demande à l'agent : « Quels outils flowcv vois-tu ? » La liste contient `get_guide`.
2. « Appelle get_guide et donne-moi le titre de ses sections. » La première est « Règle qui prime sur tout ».
3. « Liste mes CV. » Une réponse 401 veut dire que le jeton manque, est mal recopié ou a été révoqué.
