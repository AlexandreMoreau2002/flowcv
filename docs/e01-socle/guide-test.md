# Guide de test · passe 1 (Socle et comptes)

Ce guide se joue à la main, dans l’ordre, en une quarantaine de minutes. Il couvre les deux stories du socle : le compte et la bibliothèque (scénarios 1 à 7), puis l’isolation entre deux comptes (scénarios 8 à 10). Toutes les données sont fictives.

## Prérequis

- Le dépôt est sur la branche `feat/e01-socle`.
- nvm est installé. Dans le dossier du projet :

```bash
nvm install && nvm use
```

```bash
npm install
```

```bash
npx playwright install chromium
```

- Pour partir d’une base vide, supprimer le dossier `apps/server/data/` s’il existe (il est ignoré par git).
- Navigateur : Chrome ou Safari, avec une fenêtre normale et une fenêtre privée.
- Optionnel : l’extension VS Code REST Client pour [http/e01-socle.http](../../http/e01-socle.http).

## Scénario 1 · Démarrage

1. Lancer `npm run dev`.
2. Attendu : deux processus démarrent (serveur et Vite), sans erreur. Vite annonce son adresse (par défaut http://localhost:5173).
3. Ouvrir cette adresse.
4. Attendu : un court loader (une feuille qui glisse sur une pile, un filet qui court, « Ouverture de ta bibliothèque… »), puis l’écran de connexion. Si le serveur répond très vite, le loader peut ne pas apparaître : c’est voulu (seuil de 300 ms).

## Scénario 2 · Inscription

1. Sur l’écran de connexion, cliquer sur « Créer un compte ».
2. Saisir l’e-mail `camille.test@exemple.fr`.
3. Dans « Mot de passe », taper `abc`.
4. Attendu : pas de niveau, mais le nombre de caractères manquants (ici 2).
5. Compléter en `abcde`.
6. Attendu : trois segments, un seul rempli en rouge, « Faible · accepté » et un conseil. Le bouton « Créer mon compte » reste actif.
7. Remplacer par une longue phrase variée, par exemple `Bloc-8a-au-Sappey!`.
8. Attendu : trois segments verts, « Fort ».
9. Cliquer sur l’œil à droite du champ : le mot de passe devient lisible ; l’œil barré le recache.
10. Cliquer sur « Créer mon compte ».
11. Attendu : le bouton se désactive pendant l’envoi, puis la bibliothèque vide s’affiche.

## Scénario 3 · Bibliothèque vide

1. Attendu : titre « Mes CV », « Aucun CV pour l’instant », feuille en pointillé, titre « Commence par ton CV de base », deux choix (« Demander à l’agent », « Créer un CV vide »).
2. Les choix ne font encore rien d’utile : la création arrive en passe 2.

## Scénario 4 · Session persistante

1. Recharger la page (Cmd + R).
2. Attendu : la bibliothèque revient, sans repasser par la connexion.
3. Fermer l’onglet, rouvrir l’adresse.
4. Attendu : toujours la bibliothèque.

## Scénario 5 · Déconnexion et reconnexion

1. Cliquer sur « Se déconnecter » dans l’en-tête.
2. Attendu : l’écran de connexion.
3. Taper directement l’adresse `/bibliotheque`.
4. Attendu : retour à l’écran de connexion.
5. Se connecter avec `camille.test@exemple.fr` et un **mauvais** mot de passe.
6. Attendu : un bandeau d’erreur en tête du formulaire (« E-mail ou mot de passe incorrect » ou équivalent), l’e-mail toujours rempli.
7. Se connecter avec un e-mail inconnu, `personne@exemple.fr`.
8. Attendu : exactement le même message qu’à l’étape 6.
9. Se connecter avec le bon mot de passe, en double-cliquant vite sur « Se connecter ».
10. Attendu : la bibliothèque vide. Dans l’onglet Réseau des outils de développement, une seule requête `login`.

## Scénario 6 · Erreurs de formulaire à l’inscription

1. Se déconnecter, aller sur « Créer un compte ».
2. Saisir `camille.test@exemple.fr` (déjà pris) et `abcde`, envoyer.
3. Attendu : bandeau « Cette adresse e-mail est déjà utilisée ».
4. Saisir un nouvel e-mail et `abcd` (4 caractères), envoyer.
5. Attendu : le navigateur bloque l’envoi (5 caractères minimum). Le refus côté serveur (400) se vérifie avec la requête 5 du fichier HTTP.

## Scénario 7 · Serveur injoignable

1. Avec la bibliothèque ouverte, arrêter `npm run dev` (Ctrl + C), puis relancer seulement Vite : `npm run dev -w apps/web`.
2. Recharger la page.
3. Attendu : « Le serveur ne répond pas », une phrase qui rassure sur les données, un bouton « Réessayer » et une ligne avec l’heure de l’échec. Pas de rouge, pas de spinner.
4. Arrêter Vite, relancer `npm run dev`, cliquer sur « Réessayer ».
5. Attendu : la bibliothèque revient.

## Scénario 8 · Données fictives

1. Arrêter `npm run dev`, lancer `npm run seed`.
2. Attendu : la console affiche deux comptes fictifs et leur mot de passe de démonstration :
   - `camille.demo@exemple.fr` · `demo-camille` · 2 CV
   - `louis.demo@exemple.fr` · `demo-louis` · 1 CV
3. Relancer `npm run seed`.
4. Attendu : la même sortie, sans erreur ni doublon (la bibliothèque de Camille garde 2 CV au scénario suivant).
5. Relancer `npm run dev`.

## Scénario 9 · Liste et ouverture d’un CV

1. Se connecter avec `camille.demo@exemple.fr` / `demo-camille`.
2. Attendu : « Mes CV », « 2 documents · le CV de base et ses variantes par candidature », deux cartes comme dans la maquette : vignette de la feuille, pilule « CV de base » ou « Variante », titre, ligne `r1 · Créé le …`, bouton « Ouvrir ».
3. Cliquer sur la vignette de « Front-end · Atelier Exemple ».
4. Attendu : l’adresse devient `/cv/…`, le titre du CV, la mention « lecture seule » et la feuille A4 (Camille Exemple, titres de section sur fond bleu clair). Aucun champ modifiable.
5. Ralentir le réseau (outils de développement, onglet Réseau, « 3G lente ») et recharger.
6. Attendu : après un court instant, une feuille grise au format A4 qui respire, puis le CV à la même place, sans saut de page.
7. Remettre le réseau normal et revenir à la bibliothèque par « ← Bibliothèque ».

## Scénario 10 · Un second compte ne voit rien du premier

1. Avec Camille, ouvrir « CV de base » et copier l’adresse de la page.
2. Ouvrir une fenêtre privée, se connecter avec `louis.demo@exemple.fr` / `demo-louis`.
3. Attendu : une seule carte, « CV de base » de Louis Fictif (police à empattements, deux colonnes). Aucun CV de Camille.
4. Coller l’adresse copiée à l’étape 1 dans la fenêtre privée.
5. Attendu : une feuille en pointillé marquée « 404 », « Ce CV est introuvable », un bouton sombre « Retour à la bibliothèque ». L’onglet s’intitule « CV introuvable · flowcv ».
6. Remplacer la fin de l’adresse par un identifiant inventé (`/cv/abc`).
7. Attendu : exactement la même page.
8. Cliquer sur « Retour à la bibliothèque » : la carte de Louis revient.

## Scénario 11 · Contrôle complet

1. Arrêter `npm run dev`.
2. Lancer `npm run check`.
3. Attendu : typecheck, lint, Vitest puis Playwright passent ; code de sortie 0.
4. Lancer `git status`.
5. Attendu : ni `data/` ni `.env` dans la liste.

## Cas limites

- E-mail avec majuscules (`Camille.Test@Exemple.fr`) : reconnu comme le même compte que `camille.test@exemple.fr`.
- Mot de passe d’exactement 5 caractères : accepté, niveau « Faible ».
- Ancien cookie rejoué après déconnexion : refusé (requête 13 du fichier HTTP).
- `GET /api/me` sans cookie : 401 (requête 8 du fichier HTTP).
- Rejouer `npm run seed` alors que `npm run dev` tourne : aucune erreur, les données restent identiques.
- `GET /api/cvs/:id` d’un CV de Camille avec la session de Louis : 404 `NOT_FOUND`, même corps qu’un identifiant inconnu (requêtes 18 et 19 du fichier HTTP).
- Thème sombre du système : les écrans restent lisibles (tokens `light-dark()`).

## Checklist finale

- [ ] `npm run dev` démarre le serveur et l’éditeur
- [ ] Inscription, avec l’indicateur faible puis fort, sans blocage
- [ ] Bibliothèque vide conforme à la maquette
- [ ] Session conservée après rechargement
- [ ] Déconnexion, puis `/bibliotheque` renvoie à la connexion
- [ ] Mauvais mot de passe et e-mail inconnu : même message, e-mail conservé
- [ ] Double clic : une seule requête
- [ ] E-mail déjà pris et mot de passe de 4 caractères refusés
- [ ] Serveur arrêté : erreur de page, puis Réessayer fonctionne
- [ ] `npm run seed` deux fois : deux comptes, aucun doublon
- [ ] Camille voit ses 2 CV en cartes, Louis son seul CV
- [ ] Ouverture d’un CV : titre et aperçu A4 en lecture seule, squelette au format A4 si lent
- [ ] URL d’un CV de Camille ouverte par Louis : page « CV introuvable », identique pour un identifiant inventé
- [ ] `npm run check` vert, `git status` propre
