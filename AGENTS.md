# Agenda d'Oriane — consignes pour les agents

Application personnelle d'organisation pour une gestionnaire universitaire : planning par
demi-journée, suivis et relances, priorités, bilan hebdomadaire. Une seule utilisatrice, un
ordinateur, hors connexion. Pile : PWA Vue 3.5 + Vite + TypeScript + Pinia · règles métier en
TypeScript (`packages/domain`) · API PHP 8.3 (Slim 4) · MySQL 8.4. Le cahier des charges est
[`specs.md`](specs.md) : il fait foi pour chaque règle.

## Commandes

```bash
npm run db:start         # MySQL local du projet (port 3307, données dans .local/mysql)
npm run dev              # API sur 127.0.0.1:8080 + client sur http://localhost:5173
npm run ci               # tout : types, lint, format, conventions, tests (domaine, client, API), construction, navigateur
npm run test -w packages/domain     # tests du domaine
npm run test -w app                 # tests du client
composer test -d api                # tests de l'API (base de test oriane_test)
npm run e2e              # parcours critiques dans le navigateur (Playwright)
npm run format           # Prettier ; jamais à la main
```

Un changement est terminé quand `npm run ci` passe, sortie à l'appui, et, s'il se voit, quand il a
été regardé dans le navigateur (recette ci-dessous).

## Où chercher

| Besoin | Lire |
|---|---|
| Les règles fonctionnelles, écran par écran | [`specs.md`](specs.md) |
| Le plan en cours, les lots, les décisions qui attendent la propriétaire | [`docs/plans/v1/PLAN.md`](docs/plans/v1/PLAN.md) |
| Les briques, le flux des données, la sécurité | [`docs/technical/architecture.md`](docs/technical/architecture.md) |
| Entités, événements d'historique, API et commandes | [`docs/technical/data-model.md`](docs/technical/data-model.md) |
| Tokens, composants à réutiliser, pièges CSS | [`docs/technical/design-system.md`](docs/technical/design-system.md) |
| Accessibilité, ton des textes, références externes | [`docs/technical/accessibility.md`](docs/technical/accessibility.md), [`docs/technical/writing.md`](docs/technical/writing.md), [`docs/references/`](docs/references/) |
| Toute la doc, un fichier par ligne | [`docs/README.md`](docs/README.md) |

## Règles

### Façon de travailler

- Une branche par sujet ; les agents travaillent dans un worktree sous `.claude/worktrees/<sujet>`,
  sur `feat/v1-<sujet>`, partent du commit que leur brief nomme (`git reset --hard <base>`) et
  installent leurs dépendances pour de vrai (`npm ci`, `composer install`), jamais par lien.
- Un commit par changement logique : `type(scope): résumé au présent, en minuscules` (types
  `feat`, `fix`, `refactor`, `test`, `docs`, `style`, `build`, `ci`, `chore` ; résumé en
  français, 72 caractères au plus). Jamais de commit sur `main`, jamais de push en force, jamais
  de hook contourné.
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
- Toute écriture passe par la file de commandes (`app/src/data/`), jamais un `fetch` dans un
  composant.
- PHP : `declare(strict_types=1)`, requêtes préparées seulement, PHPStan niveau 8 sans erreur,
  PSR-12.
- Commentaires : seulement un piège que le code ne dit pas, en une ligne.
- Aucun secret dans un fichier suivi ; la configuration locale est dans `.env.local` (ignoré).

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
- L'API : un test par commande et par règle de validation, sur la base de test.
- Le navigateur tient huit parcours critiques au plus.
- Aucun test ne joint le réseau ni ne dort : horloge simulée.

### Documentation

- Le même commit met à jour la doc qu'il rend fausse : `docs/functional/` (pour l'utilisatrice,
  en mots simples), `docs/technical/` (structure, flux, ce qui casse), le système de design pour un
  token ou un composant. L'état actuel seulement, ni historique ni récit.
- Lignes de Markdown de 100 caractères au plus (hors tableaux, titres, blocs de code, URL).

## Pièges

- Sous Windows, le serveur de développement verrouille `node_modules` : l'arrêter avant `npm ci`.
- Une date de calendrier n'est pas un instant : `YYYY-MM-DD` partout, « aujourd'hui » vient du
  domaine (fuseau `Europe/Paris`).
- Une occurrence de récurrence a un id UUID v5 déterministe : ne jamais lui en donner un autre.
- Une commande rejouée garde son `id` : c'est ce qui la rend idempotente.
