# Agenda d'Oriane

Application personnelle d'organisation professionnelle : planning par demi-journée, suivis,
priorités, bilan hebdomadaire. Installée sur l'ordinateur, hors connexion, protégée par un code PIN.

Le cahier des charges est [`specs.md`](specs.md) ; les consignes de travail sont dans
[`AGENTS.md`](AGENTS.md) ; la doc dans [`docs/`](docs/README.md).

## Démarrer

Prérequis : Node 24, PHP 8.3 (extensions `pdo_mysql`, `sodium`, `intl`), Composer, MySQL 8.4.

```bash
npm ci && composer install -d api
npm run db:start      # première fois : crée la base locale
npm run dev           # http://localhost:5173
```
