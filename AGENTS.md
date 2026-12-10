# Agenda d'Oriane — consignes pour les agents

Application personnelle d'organisation pour une gestionnaire universitaire : planning par
demi-journée, suivis et relances, priorités, bilan hebdomadaire. Une seule utilisatrice, sur
son ordinateur de travail ; Internet sert seulement à télécharger les mises à jour de
l'application. Pile : application de bureau Tauri 2 en Rust, WebView2 du système (installateur
par utilisateur pour Windows, mises à jour signées depuis GitHub Releases) · interface Vue 3.5 +
Vite + TypeScript + Pinia · règles métier en TypeScript (`packages/domain`) · données dans un
fichier JSON. Le cahier des charges est [`specs.md`](specs.md) : il fait foi pour chaque règle,
sauf les décisions de la propriétaire notées dans le [plan](docs/plans/v1/PLAN.md).

## Commandes

```bash
npm run dev              # l'interface dans le navigateur, http://localhost:5173 (données dans localStorage)
npm run ci               # tout : format, lint, types, tests, navigateur, crate Rust (4 groupes parallèles)
npm run test -w packages/domain     # tests du domaine
npm run test -w app                 # tests du client
npm run e2e              # parcours critiques dans le navigateur (Playwright)
npm run test:desktop     # tests Rust du fichier et des copies (cargo test)
npm run desktop          # l'application de bureau en développement (tauri dev)
npm run package          # l'installateur, dans dist-desktop/
npm run format           # Prettier ; jamais à la main
```

Un changement est terminé quand `npm run ci` passe, sortie à l'appui, et, s'il se voit, quand il a
été regardé dans le navigateur (recette ci-dessous).

## Où chercher

| Besoin | Lire |
|---|---|
| Les règles fonctionnelles, écran par écran | [`specs.md`](specs.md) |
| Le plan en cours, les lots, les décisions de la propriétaire | [`docs/plans/v1/PLAN.md`](docs/plans/v1/PLAN.md) |
| Les briques, le flux des données, la sécurité | [`docs/technical/architecture.md`](docs/technical/architecture.md) |
| Entités, événements d'historique, fichier et commandes | [`docs/technical/data-model.md`](docs/technical/data-model.md) |
| Tokens, composants à réutiliser, pièges CSS | [`docs/technical/design-system.md`](docs/technical/design-system.md) |
| Accessibilité, ton des textes, références externes | [`docs/technical/accessibility.md`](docs/technical/accessibility.md), [`docs/technical/writing.md`](docs/technical/writing.md), [`docs/references/`](docs/references/) |
| Toute la doc, un fichier par ligne | [`docs/README.md`](docs/README.md) |

## Règles

### Façon de travailler

- Une branche par sujet ; les agents travaillent dans un worktree sous `.claude/worktrees/<sujet>`,
  sur `feat/v1-<sujet>`, partent du commit que leur brief nomme (`git reset --hard <base>`) et
  installent leurs dépendances pour de vrai (`npm ci`), jamais par lien.
- Un commit par changement logique : `type(scope): résumé au présent, en minuscules`, en
  français, 72 caractères au plus (types et format :
  [`docs/development/workflow.md`](docs/development/workflow.md)). Jamais de commit sur `main`,
  jamais de push en force, jamais de hook contourné.
- **Changer un fait, le changer partout** : `git grep` l'ancienne formulation et corriger chaque
  mention dans le même commit.
- Un bogue : le test qui échoue d'abord. Corriger la cause, pas le symptôme.
- **Regarder le résultat** : un changement visible est ouvert dans Chrome à 390, 820 et 1440 px
  (puis 320 px pour mesurer) avant d'être dit fini ; la recette complète est dans
  [`docs/development/qa.md`](docs/development/qa.md).
- Ne rien créer hors du dossier du projet ; fichiers de travail dans le bloc-notes de la session.
  Arrêter les serveurs qu'on a lancés.

### Code

- Règles métier dans `packages/domain` seulement, en fonctions pures avec leurs tests ; ni Vue ni
  `Date` « maintenant » cachée : l'instant courant est un paramètre.
- Vue : `<script setup lang="ts">`, props et émissions typées, composants en PascalCase de
  plusieurs mots, ~150 lignes de template ou de script au plus avant de découper. Les données
  descendent, les événements remontent. État partagé → store Pinia ; logique partagée →
  composable ou domaine.
- Toute écriture passe par `dispatch` (`app/src/data/`), jamais par le stockage directement.
- Tauri : le Rust (`desktop/`) ne fait que le fichier, les copies, la fenêtre et les mises à
  jour ; l'interface n'a ni réseau ni extension et ne lui parle que par ses commandes
  (`desktop/capabilities/main.json`). La logique de fichier reste dans `desktop/storage`, sans
  Tauri.
- Commentaires : seulement un piège que le code ne dit pas, en une ligne.
- Aucun secret dans un fichier suivi.

### Interface

- Réutiliser les tokens et composants du système de design ; un composant réutilisable nouveau y
  est ajouté. Jamais de couleur, rayon, ombre ou taille brute hors des tokens.
- Les informations sont disponibles sans être affichées : détails repliés, actions secondaires dans
  un petit menu, rien de répété que le contexte dit déjà.
- Aucune notification, aucun son, aucune fenêtre surgissante pour une action courante : un
  bandeau discret avec « Annuler » après une action réversible.
- Accessible (RGAA 4.1 / WCAG 2.1 AA) : éléments sémantiques, tout au clavier (le glisser-déposer a
  toujours un équivalent par bouton), focus visible, un libellé sur chaque contrôle, contraste AA,
  la couleur jamais seule porteuse de sens, cibles de 24 px au moins (zone élargie invisible
  plutôt qu'espacement visible).
- Textes en français, vouvoiement, majuscule au premier mot seulement, voix active, dates en
  toutes lettres : [`docs/technical/writing.md`](docs/technical/writing.md).

### Tests

- Toute logique nouvelle ou modifiée a ses tests unitaires à côté d'elle (`__tests__/`).
  `packages/domain` reste à 90 % ou plus de couverture sur chaque mesure.
- Le stockage : un test par commande et pour l'écriture atomique, la copie et la restauration.
- Le navigateur tient huit parcours critiques au plus.
- Aucun test ne joint le réseau ni ne dort : horloge simulée.

### Documentation

- Le même commit met à jour la doc qu'il rend fausse : `docs/functional/` (pour l'utilisatrice,
  en mots simples), `docs/technical/` (structure, flux, ce qui casse), le système de design pour un
  token ou un composant ; l'apparence (couleurs, états visuels) n'est décrite que là. L'état
  actuel seulement, ni historique ni récit.
- Lignes de Markdown de 100 caractères au plus (hors tableaux, titres, blocs de code, URL).

## Pièges

- Sous Windows, le serveur de développement verrouille `node_modules` : l'arrêter avant `npm ci`.
- Le groupe `rust` de `npm run ci`, `npm run test:desktop` et `npm run package` appellent
  `cargo` : `%USERPROFILE%\.cargo\bin` doit être dans le `PATH` (Rust stable MSVC ; construire
  l'installateur demande aussi les outils C++ de Visual Studio).
- Une commande Rust nouvelle se déclare à trois endroits :
  [`docs/technical/desktop.md`](docs/technical/desktop.md#ce-qui-casse-facilement).
- Une date de calendrier n'est pas un instant : `YYYY-MM-DD` partout, « aujourd'hui » vient du
  domaine (fuseau `Europe/Paris`).
- Une occurrence de récurrence a un id UUID v5 déterministe : ne jamais lui en donner un autre.
- L'ordinateur cible est un poste de travail géré : pas de droits d'administrateur (installateur
  par utilisateur), Internet seulement pour les mises à jour, et l'application doit tout faire
  hors connexion. Tout ce dont elle a besoin est dans l'installateur.
- Publier une version : [`docs/operations/release.md`](docs/operations/release.md) ; une version
  qui change le format du fichier ajoute sa conversion (`app/src/data/file.ts`).
