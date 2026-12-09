# Design system flowcv

Source : l’artefact « Personal Brand - Design System » (https://claude.ai/artifact/Waji3RqzitdhXn27mnumV7). Ce fichier en reprend ce qui sert à l’interface de flowcv. Il note aussi les écarts acceptés pour ce projet. La [maquette](../maquette/index.html) est l’implémentation de référence.

## Principes

- Luxe sobre. Neutres chauds, l’anthracite n’est jamais un noir pur.
- Contraste WCAG AA partout.
- Pas d’emoji, pas de néon, pas de couleur froide ou saturée dans l’interface.
- Majuscule en début de phrase seulement, partout (titres, boutons, navigation). Les petites majuscules espacées (`0.18em`) sont réservées au micro-libellé « eyebrow ».
- Le point médian ` · ` sert de séparateur en micro-typographie. Le tiret cadratin `—` sert aux incises.

## Écarts acceptés pour flowcv

1. **Bouton principal en `#86624A`** en clair (`#D2BA9C` en sombre) au lieu de l’umber `#B28C6E`, pour la lisibilité du texte sur le bouton. L’umber reste l’accent des filets et des états.
2. **Libellés de champ en 13 px**, avec seule la première lettre en majuscule (pas de capitales espacées).

## Tokens

Les variables CSS sont celles de la maquette. Elles utilisent `light-dark()` pour gérer les deux thèmes.

| Rôle | Variable | Clair | Sombre |
|---|---|---|---|
| Fond | `--bg` | `#E9E4DA` | `#1A1A1A` |
| Surface | `--sf` | `#F7F5F1` | `#232220` |
| Surface 2 | `--sf2` | `#FBF9F6` | `#353334` |
| Texte | `--ink` | `#1A1A1A` | `#F7F5F1` |
| Texte atténué | `--mut` | `#5E5E5E` | `#B6B0A6` |
| Filet | `--line` | `rgba(26,26,26,.10)` | `rgba(247,245,241,.10)` |
| Filet appuyé | `--lines` | `rgba(26,26,26,.22)` | `rgba(247,245,241,.22)` |
| Accent | `--ac` | `#B28C6E` | `#C9A484` |
| Bouton principal | `--act` | `#86624A` | `#D2BA9C` |
| Accent doux | `--acs` | `rgba(178,140,110,.2)` | `rgba(201,164,132,.18)` |
| Succès | `--ok` | `#2F6B4A` | `#9BD0AE` |
| Avertissement | `--warn` | `#8F5410` | `#E8BC78` |

Palette de marque d’origine : linen whisper `#E9E4DA`, soft oak `#D2BA9C`, warm umber `#B28C6E`, deep anthracite `#1A1A1A`, ivory highlight `#F7F5F1`, paper grain beige `#EFE8DC`, soft graphite line `#5E5E5E`.

### Typographie

- **Titres** : Josefin Sans, graisse 300 ou 400, interlettrage `-0.01em` à `-0.015em`.
- **Texte et interface** : Inter, graisse 400, 500 ou 600. Corps de texte en 16 px, interligne 1.6.
- **Code et chiffres précis** : JetBrains Mono.
- Échelle : display `clamp(48px, 6vw, 88px)`, h1 `clamp(36px, 4vw, 56px)`, h2 `clamp(28px, 3vw, 40px)`, h3 22, lead 20, body 16, small 14, micro 12. Libellés de champ en 13 (voir l’écart 2).

### Espacement, rayons, ombres

- Espacements : 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96.
- Rayons : 4 · 8 · 14 (boutons, champs) · 22 (cartes) · 32 · pilule (étiquettes seulement). Jamais d’angle droit.
- Ombres en trois niveaux, teintées chaud : `--sh1` au repos, `--sh` au survol, `--shl` pour les modales.
- Les bordures sont des filets de 1 px. Les boutons et les champs prennent une ombre interne plutôt qu’une bordure épaisse.

### Mouvement

- Easing `cubic-bezier(.22,.61,.36,1)`. 140 ms au survol, 240 ms par défaut, 480 ms pour les transitions lentes.
- Fondus et translations de 4 à 12 px. Pas de rebond, pas de ressort, pas de spinner.
- Survol d’une carte : l’ombre monte d’un niveau, translation de 2 px vers le haut. Appui : translation de 1 px vers le bas, jamais d’échelle sous 0.98.

### Icônes

Lucide, trait de 1.5 px, jamais rempli, en `--mut`. Tailles 16, 20 ou 24, alignées sur la hauteur de ligne du texte voisin. Les icônes ne prennent jamais la couleur d’accent.

## Accents du CV

Le PDF généré n’est pas l’interface : il propose ses propres couleurs d’accent (encre `#1A1A1A`, sable `#86624A`, ardoise `#2F4B6E`, sapin `#3C5A45`, bordeaux `#7A2E3A`). Voir la maquette.
