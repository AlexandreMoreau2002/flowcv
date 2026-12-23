# Mise en ligne des blocs 0 et 1

**Exécutée le 23 décembre 2026** : version 1.2.0, tag `v1.2.0`, commit `c00c6fd`. La procédure reste valable pour les prochaines versions.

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

Contrôlé le 23 décembre 2026 :

- [x] `/api/me`, `/api/data` et `/mcp` répondent 401 sans session ni jeton.
- [x] Migrations appliquées, base intègre, les 5 révisions existantes se relisent au format 2.
- [x] nginx laisse passer 5 Mo et refuse 22,5 Mo (413).
- [x] Dans le conteneur de production, sur une base jetable : connexion, export PDF, photo de 4 Mo, bascule anglais puis français, `get_data` avec un jeton agent.
- [x] `list_cvs` répond depuis l'agent déjà connecté.

À contrôler à partir de la v1.3.0 (bloc 2) :

- [ ] Avant l'envoi, l'archive contient `.agents/skills/flowcv-candidature/SKILL.md`. Sans lui, le serveur ne démarre pas.
- [ ] `initialize` renvoie des instructions qui commencent par « Avant toute candidature ».
- [ ] `get_guide` répond en production avec la bonne version. Compare l'empreinte SHA-256 du texte reçu à celle du skill au tag déployé, sans son en-tête (adapter le tag) :

```bash
git show v1.3.0:.agents/skills/flowcv-candidature/SKILL.md | python3 -c "import sys,hashlib; print(hashlib.sha256(sys.stdin.read().split('---\n',2)[2].lstrip().encode()).hexdigest())"
```

Reste à voir :

- [ ] Ouvrir l'app avec son vrai compte, sur téléphone et sur ordinateur.
- [ ] Après le premier dépôt de fichier, l'archive `files` de la sauvegarde nocturne contient bien ce fichier.

## Revenir en arrière

La version 1.1.0 ne sait pas relire les CV au format 2 : il faut remettre l'ancienne base **et** l'ancienne version. Tout ce qui a été saisi depuis serait perdu. Sur le VPS :

- `~/flowcv-avant-v1.2.0/` : base, PDF et numéro de version d'avant le déploiement.
- Images Docker `flowcv-server:v1.1.0` et `flowcv-web:v1.1.0`.

À supprimer quand la version 1.2.0 aura fait ses preuves.
