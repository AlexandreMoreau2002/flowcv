# Passe 5 · Guide de test en prod

Adresse : **https://flowcv.51.178.37.35.nip.io**. Données fictives uniquement pendant les essais.

## Déjà vérifié automatiquement (10 décembre 2026)

- [x] Pages en HTTPS avec certificat valide, en-têtes CSP et HSTS.
- [x] `/api/me` et `/mcp` répondent 401 sans session ni jeton.
- [x] Inscription d’un compte fictif : cookie `Secure`, création d’un CV, export PDF (`%PDF-`), jeton agent, MCP `initialize` puis `list_cvs`.
- [x] Page de connexion au format 375 × 812 : polices chargées, aucune erreur de console.

## 1. Ton compte

1. Sur le téléphone, ouvrir l’adresse et créer ton compte.
2. Créer un CV, le modifier, exporter le PDF et le télécharger.

## 2. Brancher les agents sur la prod

Les apps pointent aujourd’hui sur `http://localhost:8787/mcp`, avec des jetons de comptes locaux.

1. Page **Compte** → créer un accès « Claude Code », puis coller le message proposé dans Claude Code. Il remplace l’entrée `flowcv` de la config MCP par l’adresse de prod et le nouveau jeton.
2. Même chose avec un accès « Codex » (entrée `[mcp_servers.flowcv]` de `~/.codex/config.toml`).
3. Dans une nouvelle session de chaque app, demander « liste mes CV flowcv » : ton CV doit apparaître.

## 3. Scénario de candidature dans les environnements cloud

Rejouer `docs/e04-finitions/checklist-locale.md` avec l’adresse de prod au lieu du Wi‑Fi local :

- [ ] Claude Code sur le web : l’agent lit la bibliothèque, crée une variante, le lien s’ouvre sur le téléphone, le PDF se télécharge.
- [ ] Codex cloud : même parcours.

## Cas limites

- [ ] Lien de révision ouvert en navigation privée : demande de connexion, puis retour sur la révision.
- [ ] Jeton révoqué depuis la page Compte : l’agent reçoit un refus.
- [ ] Après un redéploiement (`scripts/deploy-prod.sh`), les CV et les PDF sont toujours là (volume conservé).
