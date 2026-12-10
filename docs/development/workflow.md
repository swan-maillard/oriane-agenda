# Travailler sur le projet

## Prérequis

Node 24, rien d'autre.

## Commandes

| Commande                                     | Effet                                                                     |
| -------------------------------------------- | ------------------------------------------------------------------------- |
| `npm ci`                                     | installe les dépendances de tous les espaces de travail                   |
| `npm run dev`                                | l'interface sur localhost:5173 (`DEV_PORT_OFFSET=n` : 5173+n)             |
| `npm run build`                              | construit `app/dist` (l'interface)                , autonome             |
| `npm run format` / `format:check`            | Prettier, jamais à la main                                                |
| `npm run lint`                               | ESLint (Vue, accessibilité) + conventions du dépôt                        |
| `npm run typecheck`                          | `vue-tsc` dans chaque espace de travail                                   |
| `npm test`                                   | tests des scripts et de chaque espace de travail                          |
| `npm run e2e`                                | parcours Playwright (construit puis lance `vite preview`)                 |
| `npm run check:changed -- <fichiers>`        | types + tests liés aux fichiers donnés                                    |
| `npm run ci`                                 | tout, dans l'ordre, arrêt au premier échec                                |

`npm run dev` s'arrête avec Ctrl+C (les deux serveurs). Sous Windows, l'arrêter avant `npm ci`.

## Branches et worktrees

Un sujet, une branche `feat/v1-<sujet>`, un commit par changement logique. Les agents travaillent
dans `.claude/worktrees/<sujet>`, partent du commit nommé par leur brief et installent leurs
dépendances pour de vrai. `main` reçoit une branche en un seul commit regroupé, après CI verte.

Message de commit : `type(scope): résumé` en français, au présent, 72 caractères au plus, sans
ligne `Co-Authored-By`. Types : `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `style`,
`build`, `ci`, `chore`, `revert` ; `!` après le type pour un changement incompatible.

## Hooks (husky)

- `pre-commit` : Prettier et ESLint sur les fichiers indexés, puis les conventions du dépôt.
- `commit-msg` : format du message ci-dessus.

Ne jamais les contourner : corriger la cause.

## Conventions vérifiées

Aucune couleur brute (`#hex`, `rgb(`, `hsl(`) dans `app/src` hors `styles/tokens/` ; lignes de
Markdown de 100 caractères au plus ; `<img>` avec `width` et `height` ; liens relatifs de la doc
valides. `node scripts/checks/conventions.mjs [fichiers]` les lance à la main.

## Ce que lance `npm run ci`

1. `format:check`, 2. `lint`, 3. `typecheck`, 4. `npm test` (couverture du domaine incluse),
5. `build`, 6. `e2e`.

GitHub Actions lance la même commande sur chaque pull request (Ubuntu, Node 24). Reproduire un échec
en local, jamais par une nouvelle exécution.