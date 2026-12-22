# Mise en ligne des blocs 0 et 1

Préparée le 22 décembre 2026, **pas encore exécutée**. À faire sur feu vert d'Alexandre, après lecture du document d'exploitation du VPS.

## Ce qui change en production

- Deux migrations (0005 : langue du compte ; 0006 : révisions de la Data et fichiers), appliquées seules au démarrage du serveur. Elles ajoutent, elles ne suppriment rien.
- Un nouveau dossier `files/` dans le volume de données (photos et sources).
- nginx accepte des envois de 21 Mo au lieu de 2 Mo (`deploy/nginx.conf`). Sans ce changement, une photo ou un export LinkedIn de plus de 2 Mo serait refusé en production alors qu'il passe en local.
- Aucune variable d'environnement ni aucun secret à ajouter.

## Avant

1. Dérouler `guide-test.md` en local, puis fusionner `passe-6` dans `main` et poser un tag (la production se déploie depuis un tag de `main`).
2. Vérifier la sauvegarde nocturne. Le script du dépôt cloudbreak (`infra/backup-databases.sh`) archive tout le dossier de données hors base, donc `files/` est couvert. Confirmer que la copie installée sur le VPS est identique.
3. Lancer une sauvegarde à la main juste avant. C'est le vrai retour arrière : la version 1.1.0 ne sait pas lire les CV enregistrés au format 2.
4. Vérifier l'espace disque du VPS, et qu'aucun autre build n'est en cours.

## Déployer

```bash
scripts/deploy-prod.sh
```

Le script construit l'app sur le Mac, envoie la version puis déclenche Dokploy par son API. Compter environ 3 minutes de build sur le VPS.

## Après

- [ ] `/api/me` et `/mcp` répondent 401 sans session ni jeton.
- [ ] Connexion, puis ouverture d'un CV existant et export PDF.
- [ ] `/data` s'ouvre, un fait s'ajoute.
- [ ] Une photo de 3 à 5 Mo est acceptée (contrôle de la limite nginx).
- [ ] Bascule en anglais, puis retour en français.
- [ ] `get_data` répond depuis un agent.
- [ ] Le lendemain, l'archive `files` de la sauvegarde contient la photo.
- [ ] Documentation du VPS et page Notion mises à jour avec la nouvelle version.
