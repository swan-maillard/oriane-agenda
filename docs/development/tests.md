# Tests

## Les niveaux

| Niveau     | Outil                             | Où                              | Ce qu'il couvre                       |
| ---------- | --------------------------------- | ------------------------------- | ------------------------------------- |
| Domaine    | Vitest                            | `packages/domain/**/__tests__`  | une règle métier par test nommé       |
| Client     | Vitest, Vue Test Utils, happy-dom | `app/src/**/__tests__`          | composants, stores, file de commandes |
| Scripts    | Vitest                            | `scripts/**/*.test.mjs`         | conventions, format des commits       |
| Navigateur | Playwright + axe                  | `app/e2e`                       | huit parcours critiques au plus       |
| Stockage   | `cargo test`                      | `desktop/storage/src`           | fichier, copies, contrôles d'entrée   |

La pyramide reste large en bas : une logique se teste au niveau le plus bas où elle vit. Un
parcours navigateur ne sert qu'à vérifier qu'un enchaînement d'écrans tient de bout en bout.

## Règles

- `packages/domain` : couverture de 90 % ou plus sur chaque mesure (lignes, branches,
  fonctions, instructions) ; `npm test -w packages/domain` échoue en dessous.
- Aucun test ne joint le réseau ni le vrai fichier de données : le stockage est en mémoire (en
  Rust, un dossier temporaire).
- Aucun test ne dort et aucun ne lit l'heure réelle : l'instant courant est un paramètre, ou
  l'horloge est simulée (`vi.useFakeTimers`, `vi.setSystemTime`).
- Un bogue : le test qui échoue d'abord, puis la correction.
- Chaque parcours Playwright passe aussi axe : aucune violation grave ou critique.

## Les huit parcours du navigateur

Un fichier par parcours dans `app/e2e`, tiré des parcours types du cahier des charges (§8). Chacun
tourne sur le jeudi 10 décembre 2026, 9 h (`page.clock`), avec le fichier de données posé par
`agenda.ts`, et passe axe sur chaque écran atteint.

| Fichier | Parcours | Clavier seul |
|---|---|---|
| `follow-up` | §8.1 : créer un suivi, le voir au planning et dans Suivis, relance, historique, terminer | oui |
| `postpone` | §8.2 : reporter un appel à demain, date limite intacte, annuler | oui |
| `recurrence` | §8.3 : répétition hebdomadaire, aperçus au calendrier, modifier une occurrence | non |
| `urgent` | §8.4 : tâche urgente, première dans Priorités, suivre, terminer, annuler | oui |
| `unplanned` | §8.5 : « À planifier » puis « Déplacer… » vers une demi-journée | oui |
| `review` | §8.6 : les quatre compteurs du bilan, le raccourci du vendredi, semaine précédente | non |
| `lock` | premier lancement, code de secours, rechargement, mauvais code, « Verrouiller » | non |
| `search` | recherche dans un commentaire sans accents, filtre, vue Mois, jour férié et retour au mois | non |

Les six actions du clavier (créer, terminer, reporter, suivre, relance, déplacer entre demi-
journées) sont couvertes par `follow-up`, `postpone`, `urgent` et `unplanned`.

## Lancer

```bash
npm test                         # scripts + tous les espaces de travail
npm run test -w packages/domain  # un espace de travail
npm run e2e                      # navigateur (construit l'application)
npm run test:desktop             # crate Rust agenda-storage
npm run perf -w app              # temps de réponse sur un an de données (hors CI)
```

Les tests du navigateur utilisent le port `E2E_PORT` (4173 par défaut ; 4209 pour `perf`).
`app/perf` génère un agenda lourd et déterministe (3 000 tâches, 30 catégories, historique) et
donne la médiane de cinq essais par mesure (`PERF_RUNS`, `PERF_OUT` pour garder le tableau).
Chaque mesure attend d'abord que la page soit calme (300 ms sans tâche longue).
`PERF_PROFILE=<dossier>` construit sans minifier et y écrit un profil CPU par action (premier
essai) et `summary.txt`, les fonctions les plus coûteuses. À lancer avant et après un changement
qui touche le store, une vue de liste ou la recherche.
