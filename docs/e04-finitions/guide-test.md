# Passe 4 · Guide de test manuel

## Prérequis

- Base de démonstration propre et `npm run dev` lancé (web sur http://localhost:5173, serveur sur http://localhost:8787). Garde la console du serveur visible : le lien de récupération s’y affiche.
- Comptes fictifs : `camille.demo@exemple.fr` / `demo-camille` et `louis.demo@exemple.fr` / `demo-louis`.
- Pour le scénario téléphone : le téléphone et le Mac sur le même Wi-Fi, puis `npm run dev:lan` à la place de `npm run dev`.
- Tu peux jouer `http/e04-finitions.http` (REST Client) pour vérifier l’API sans navigateur.

## Scénario 1 · Modifier son profil

1. Connecte-toi en Camille, puis ouvre « Compte ».
2. La carte « Profil » montre le nom et l’adresse e-mail. Remplace le nom par « Camille Essai », puis « Enregistrer ».
3. Recharge la page : le nouveau nom est toujours là, et l’en-tête le reprend.
4. Remplace l’adresse par `louis.demo@exemple.fr`, puis « Enregistrer » : un toast « Enregistrement impossible · Cette adresse est déjà utilisée » s’affiche et rien n’est enregistré.

## Scénario 2 · Changer son mot de passe

1. Ouvre une fenêtre de navigation privée et connecte-toi aussi en Camille : tu as maintenant deux sessions.
2. Dans la fenêtre normale, ouvre « Compte », puis, dans la carte « Mot de passe », « Changer le mot de passe ».
3. Saisis un mot de passe actuel faux : le message « Le mot de passe actuel est incorrect » s’affiche.
4. Saisis `demo-camille`, puis le nouveau mot de passe `demo-camille-2`, et valide : la fenêtre se ferme et tu restes connecté.
5. Dans la fenêtre privée, recharge la page : la session est fermée et tu reviens à la connexion.
6. Déconnecte-toi, puis reconnecte-toi avec `demo-camille-2` : ta bibliothèque est intacte.

## Scénario 3 · Récupérer son accès

1. Déconnecté, sur la page de connexion, clique « Mot de passe oublié ».
2. Saisis `camille.demo@exemple.fr`, puis envoie : un message neutre confirme la demande, sans dire si le compte existe.
3. Refais la demande avec `personne@exemple.fr` : le message est exactement le même.
4. Dans la console du serveur, copie le lien « Lien de réinitialisation pour camille.demo@exemple.fr : … » et ouvre-le.
5. Choisis `demo-camille` comme nouveau mot de passe et valide, puis connecte-toi avec.
6. Rouvre le même lien et réessaie : « Ce lien n’est plus valable. Demande un nouveau lien. ».

## Scénario 4 · Le lien d’une révision sur téléphone

1. Lance `npm run dev:lan` et note l’adresse « URL téléphone » affichée.
2. Sur le Mac, en Camille, crée un accès agent sur « Compte » et branche l’app Claude (voir le guide de la passe 3). Demande-lui une petite retouche du CV de base. Elle renvoie un lien `http://<IP>:5173/cv/…/revisions/…`.
3. Ouvre ce lien sur le téléphone, dans une navigation privée : la page de connexion s’affiche. Connecte-toi, et tu arrives directement sur la fiche de la révision.
4. Vérifie l’en-tête (titre, puce `rN`), l’aperçu qui tient dans la largeur sans défilement horizontal, et la carte « Ce qui a changé » (libellé, « Claude Code », date).
5. « Voir le texte extrait » : le nom, puis les coordonnées, puis les rubriques, dans cet ordre.
6. « Télécharger le PDF » : le fichier arrive sur le téléphone. Joins-le à un formulaire (un brouillon d’e-mail suffit).
7. « Ouvrir dans l’éditeur » ouvre l’éditeur, et la flèche retour mène à l’historique.

## Scénario 5 · Le premier essai de bout en bout

Suis [checklist-locale.md](checklist-locale.md) avec l’app Claude, puis avec l’app Codex sur une autre offre. Note chaque écart dans la section « Écarts relevés ».

## Cas limites (couverts par les tests automatiques)

| Cas | Attendu |
|---|---|
| Lien de récupération plus vieux qu’une heure | 400, lien refusé |
| Deux demandes de lien de suite | Seul le dernier lien marche |
| Récupération réussie | Toutes les sessions sont fermées |
| `/connexion?suite=https://ailleurs.example` | Retour à la bibliothèque, jamais vers un autre site |
| Louis ouvre le lien d’une révision de Camille | « introuvable » (404) |
| Ancien lien `…/historique?revision=…` | L’historique s’ouvre, ligne surlignée |
| Après une retouche, le premier PDF | Identique octet pour octet (INV-4) |

## Checklist finale

- [ ] Le nom et l’adresse se modifient, et une adresse prise est refusée.
- [ ] Changer le mot de passe ferme les autres sessions, pas la tienne.
- [ ] Le lien de récupération s’affiche dans la console, marche une fois, et la réponse ne trahit pas l’existence du compte.
- [ ] Le lien de l’agent s’ouvre sur le téléphone, sans défilement horizontal.
- [ ] Déconnecté, le lien renvoie à la connexion puis revient à la fiche.
- [ ] Le PDF se télécharge sur le téléphone et se joint à un formulaire.
- [ ] La checklist locale est jouée avec Claude puis Codex, et les écarts sont notés.
