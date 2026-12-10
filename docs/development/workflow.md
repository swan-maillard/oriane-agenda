# Travailler sur le projet

## Prérequis

Node 24. Pour l'application de bureau et le groupe `rust` de la CI : Rust stable (MSVC), avec
`%USERPROFILE%\.cargo\bin` dans le `PATH` ; pour construire l'installateur, les outils C++ de
Visual Studio 2022.

## Commandes

| Commande                              | Effet                                                              |
| ------------------------------------- | ------------------------------------------------------------------ |
| `npm ci`                              | installe les dépendances de tous les espaces de travail            |
| `npm run dev`                         | l'interface sur localhost:5173 (`DEV_PORT_OFFSET=n` : 5173+n)      |
| `npm run desktop`                     | l'application de bureau en développement (`tauri dev`)             |
| `npm run build`                       | types puis construction de chaque espace de travail (`app/dist`)   |
| `npm run format` / `format:check`     | Prettier, jamais à la main                                         |
| `npm run lint`                        | ESLint (Vue, accessibilité) + conventions du dépôt                 |
| `npm run typecheck`                   | `vue-tsc` / `tsc` dans chaque espace de travail                    |
| `npm test`                            | tests des scripts et de chaque espace de travail                   |
| `npm run test:desktop`                | `cargo test` de la crate `agenda-storage`                          |
| `npm run e2e`                         | parcours Playwright (construit puis lance `vite preview`)          |
| `npm run perf -w app`                 | temps de réponse sur un an de données ([tests](tests.md#lancer))   |
| `npm run check:changed -- <fichiers>` | types + tests liés aux fichiers donnés                             |
| `npm run package`                     | l'installateur, non signé, dans `dist-desktop/`                    |
| `npm run release`                     | publie une version ([procédure](../operations/release.md))         |
| `npm run ci`                          | tout, en quatre groupes parallèles, chacun arrêté à son premier échec |

Sous Windows, arrêter `npm run dev` (Ctrl+C) avant `npm ci`.

## Commits

Message : `type(scope): résumé` en français, au présent, 72 caractères au plus, sans ligne
`Co-Authored-By`. Types : `feat`, `fix`, `perf`, `refactor`, `test`, `docs`, `style`, `build`,
`ci`, `chore`, `revert` ; `!` après le type pour un changement incompatible. `main` reçoit une
branche en un seul commit regroupé, après CI verte.

## Hooks (husky)

- `pre-commit` : Prettier et ESLint sur les fichiers indexés, puis les conventions du dépôt.
- `commit-msg` : format du message ci-dessus.

Ne jamais les contourner : corriger la cause.

## Conventions vérifiées

Aucune couleur brute (`#hex`, `rgb(`, `hsl(`) dans `app/src` hors `styles/tokens/` ; lignes de
Markdown de 100 caractères au plus ; `<img>` avec `width` et `height` ; liens relatifs de la doc
valides. `node scripts/checks/conventions.mjs [fichiers]` les lance à la main.

## Ce que lance `npm run ci`

Quatre groupes, lancés côte à côte (`node scripts/ci.mjs <groupe>` en lance un seul) :

- `static` : `format:check`, `lint`, `typecheck` ;
- `unit` : `npm test` (couverture du domaine incluse) ;
- `e2e` : `build:bundles` (l'interface, sans le contrôle des types déjà fait par `static`), puis
  `e2e` sur ce build (`E2E_PREBUILT=1`) ;
- `rust` : `cargo fmt`, `clippy` et `cargo test` de la crate `agenda-storage` (sans Tauri ni
  WebView).

GitHub Actions lance chaque groupe dans son propre job sur chaque pull request (Ubuntu, Node 24) :
la durée est celle du plus lent. Installation sans scripts (`--ignore-scripts`) ni Husky ;
`node_modules` (clé : `package-lock.json`) et la compilation Rust viennent d'un cache. Les tests
du navigateur utilisent le Chrome de la machine (`E2E_CHANNEL=chrome`) au lieu de télécharger
Chromium. Reproduire un échec en local, jamais par une nouvelle exécution.
