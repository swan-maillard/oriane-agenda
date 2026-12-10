# Documentation

Un fichier, une ligne.

## Fonctionnel — ce que fait chaque écran, pour l'utilisatrice

- [Planning](functional/planning.md) — semaine, jour, liste, mois, À planifier, déplacer une tâche
- [Les tâches](functional/tasks.md) — créer, la fiche, suivre, reporter, terminer, répéter
- [Les listes](functional/lists.md) — Priorités, Suivis, Catégories, Tâches terminées
- [Recherche et filtres](functional/search-filters.md) — la recherche, les filtres
- [Ressources, Bilan et Paramètres](functional/resources-review-settings.md) — liens, messages
  types, bilan de la semaine, réglages et corbeille
- [Code PIN et sauvegardes](functional/lock-and-backups.md) — verrou, code de secours,
  enregistrement, copies et restauration
- [Nouveautés](functional/whats-new.md) — ce que change chaque version

## Technique

- [Architecture](technical/architecture.md) — Tauri, le fichier, le flux des données, la sécurité
- [Application de bureau](technical/desktop.md) — Tauri : structure, commandes, sécurité, paquet
- [Modèle de données](technical/data-model.md) — entités, historique, fichier et commandes
- [Domaine](technical/domain.md) — les règles métier en TypeScript, conventions, pièges
- [Système de design](technical/design-system.md) — tokens, composants, contrastes mesurés, pièges CSS
- [Couche de données](technical/data-layer.md) — stores, commandes, stockage, verrou, annulation
- [Accessibilité](technical/accessibility.md) — le niveau attendu et ses règles
- [Rédaction](technical/writing.md) — les règles des textes affichés et le vocabulaire
- [Références](references/) — Apple HIG, Material 3, RGAA 4.1, DSFR, Google style, FALC, NN/g,
  web.dev, copiés pour une lecture hors ligne

## Exploitation

- [Installer et mettre à jour](operations/install.md) — installer, premier lancement, mises à
  jour, données, nouvel ordinateur
- [Publier une version](operations/release.md) — numéro, nouveautés, publication sur GitHub

## Développement

- [Travailler sur le projet](development/workflow.md) — prérequis, commandes, commits, hooks, CI
- [Tests](development/tests.md) — niveaux, règles, les huit parcours, mesures de performance
- [Recette d'une interface](development/qa.md) — mesurer, regarder zoomé, interagir, noter

## Décisions

- [Application de bureau, fichier local](decisions/2026-12-10-desktop-app-local-file.md) —
  application de bureau, un fichier JSON, code PIN, copies quotidiennes, ce qui sort de la v1
- [Mises à jour automatiques](decisions/2026-12-10-auto-updates.md) — installateur par
  utilisateur, GitHub Releases, Internet pour les mises à jour seulement
- [Tauri 2 remplace Electron](decisions/2026-12-10-tauri.md) — WebView2 du système, mises à jour
  signées, passage depuis la 1.0.0

## Plans

- [Version 1](plans/v1/PLAN.md) — décisions de la propriétaire, lots, matrices de couverture et
  de recette
