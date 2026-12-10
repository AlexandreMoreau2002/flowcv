# flowcv

Un configurateur de CV personnel et auto-hébergé. Depuis son téléphone ou son ordinateur, Alexandre pourra confier une offre à Claude Code ou Codex, relire la version préparée et récupérer le PDF correspondant.

Le dépôt contient le socle de la V1 : compte, session locale et bibliothèque vide. Le [PRD](docs/PRD.md) décrit le parcours complet.

## Démarrer

```bash
source ~/.nvm/nvm.sh && nvm use
npm install
npm run setup:chromium
npm run dev
```

`setup:chromium` télécharge le Chromium de Playwright, qui imprime les PDF. Sans lui, l’export PDF échoue.

Vite sert l’éditeur sur `http://localhost:5173` et relaie `/api` vers le serveur Hono. Les données locales sont écrites dans `data/`, ignoré par git.

Pour vérifier le projet :

```bash
npm run check
```
