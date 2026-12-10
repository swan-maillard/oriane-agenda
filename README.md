# Agenda d'Oriane

Application personnelle d'organisation professionnelle : planning par demi-journée, suivis,
priorités, bilan hebdomadaire. Installée sur l'ordinateur, utilisable hors connexion, protégée par
un code PIN ; Internet sert seulement à ses mises à jour.

Le cahier des charges est [`specs.md`](specs.md) ; les consignes de travail sont dans
[`AGENTS.md`](AGENTS.md) ; la doc dans [`docs/`](docs/README.md).

## Démarrer

Prérequis : Node 24 ; Rust stable pour l'application de bureau.

```bash
npm ci
npm run dev           # l'interface dans le navigateur, http://localhost:5173
```

Toutes les commandes : [`docs/development/workflow.md`](docs/development/workflow.md).
