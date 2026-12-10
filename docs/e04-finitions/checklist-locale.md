# Checklist locale — premier essai de bout en bout

Cette checklist adapte le premier essai du PRD à la passe locale. Le Mac reste allumé pendant toute la séance. Alexandre commence avec l’app Claude, puis rejoue le parcours avec l’app Codex. Le téléphone rejoint le même réseau Wi‑Fi et l’application locale est lancée avec `npm run dev:lan`.

Le scénario automatisé de référence est [`e2e/journey.spec.ts`](../../e2e/journey.spec.ts). Il vérifie les invariants qui ne demandent pas de jugement humain : appels MCP authentifiés, création et séparation des comptes, révisions, restauration, ordre du texte extrait, export PDF et identité octet pour octet du premier fichier.

## Préparation locale

- [ ] Mac allumé, serveur local démarré avec `npm run dev:lan`.
- [ ] App Claude ouverte et agent local configuré.
- [ ] App Codex ouverte et agent local configuré.
- [ ] Téléphone connecté au même Wi‑Fi que le Mac.
- [ ] Données utilisées pour la séance fictives et reconnaissables comme telles.

## Parcours

| Étape | Automatisé par Playwright | App Claude — jugement d’Alexandre | App Codex — jugement d’Alexandre |
|---|---|---|---|
| Brancher l’agent et lire la bibliothèque | `journey.spec.ts` crée le compte, le jeton sur Compte et appelle `list_cvs` par MCP HTTP. | Ouvrir l’app Claude et vérifier que l’agent comprend où lire la bibliothèque. | Ouvrir l’app Codex et vérifier que l’agent comprend où lire la bibliothèque. |
| Créer le CV de base | `journey.spec.ts` appelle `create_cv`, puis `save_revision` avec un document fictif éditable en deux colonnes. | Fournir une capture fictive et juger la ressemblance du résultat avec la capture. | Fournir la même capture fictive et juger la ressemblance du résultat avec la capture. |
| Vérifier l’éditabilité | `journey.spec.ts` ouvre l’éditeur et vérifie qu’une phrase peut être modifiée et enregistrée. | Juger si les textes, sections et réglages sont suffisamment faciles à reprendre. | Juger si les textes, sections et réglages sont suffisamment faciles à reprendre. |
| Créer un brouillon pour l’offre | `journey.spec.ts` appelle `create_variant` avec une offre Kubernetes qui ne prouve que Docker, puis vérifie la présence des deux éléments dans l’offre. | Demander le brouillon en langage naturel et confirmer les écarts « à confirmer » rendus par l’agent. | Demander le brouillon en langage naturel et confirmer les écarts « à confirmer » rendus par l’agent. |
| Modifier une section dans le chat | La sauvegarde MCP et la révision résultante sont couvertes par le scénario ; le jugement conversationnel reste manuel. | Demander une modification de section et vérifier le résultat dans l’aperçu A4. | Demander une modification de section et vérifier le résultat dans l’aperçu A4. |
| Ouvrir le lien sur téléphone et récupérer le PDF | `journey.spec.ts` ouvre la révision à 375 × 812, déclenche le téléchargement, vérifie `%PDF-` et l’ordre nom → contacts → sections dans le texte extrait. | Refaire le trajet avec le vrai téléphone sur le Wi‑Fi local et juger lisibilité, navigation et téléchargement. | Refaire le trajet avec le vrai téléphone sur le Wi‑Fi local et juger lisibilité, navigation et téléchargement. |
| Retoucher, exporter et restaurer | `journey.spec.ts` exporte la nouvelle révision, récupère le premier PDF, restaure l’ancienne révision et compare les octets. | — | — |
| Ouvrir un lien déconnecté | `journey.spec.ts` utilise un contexte vierge, vérifie `/connexion?suite=`, se reconnecte et vérifie le retour. | Ouvrir le lien en navigation privée sur le téléphone et juger si la demande de connexion est compréhensible. | Ouvrir le lien en navigation privée sur le téléphone et juger si la demande de connexion est compréhensible. |
| Vérifier l’étanchéité entre comptes | `journey.spec.ts` crée un second compte et vérifie les `404` sur la révision et le PDF du premier compte. | — | — |

## Écarts relevés

Chaque écart observé pendant la séance devient un ticket. Utiliser ce gabarit :

```md
### [Écart] Titre court

- Contexte : Claude / Codex, Mac / téléphone, date
- Préconditions :
- Étapes pour reproduire :
  1.
  2.
  3.
- Résultat attendu :
- Résultat observé :
- Gravité : bloquant / important / mineur
- Capture ou preuve :
- Agent concerné : Claude / Codex / les deux
- Ticket de suivi :
```

### Écart prérempli — historique inaccessible sur téléphone

- Contexte : téléphone, viewport étroit.
- Étapes : ouvrir le CV dans l’éditeur local sur téléphone, puis chercher l’accès à l’historique.
- Résultat attendu : pouvoir ouvrir l’historique et restaurer une révision depuis le téléphone.
- Résultat observé : le bouton « Historique » est masqué par la classe `hide-s` sur petit écran ; l’éditeur n’offre donc aucun accès visible à l’historique.
- Gravité : important.
- Ticket de suivi : à créer après la passe 4.
