# Architecture

Une application installée sur l'ordinateur de travail : un serveur local (PHP + MySQL) sert l'API
et l'application web, que le navigateur installe comme application (PWA, fenêtre à part, sans
barre d'adresse). Rien ne passe par Internet ; Internet ne sert qu'à ouvrir les liens des
ressources et à joindre l'espace de sauvegarde distant quand c'est un partage réseau.

```
app/ (Vue, PWA)  ──/api──▶  api/ (PHP, Slim)  ──PDO──▶  MySQL
   │                            │
   └─ packages/domain (TS)      └─ sauvegardes chiffrées : var/backups + dossier externe
```

## Les briques

| Brique | Rôle | Où |
|---|---|---|
| `packages/domain` | toutes les règles métier, en fonctions pures testées : jours travaillés et fériés, retards et report visuel, récurrences, tris, bilan, événements d'historique | TypeScript, sans dépendance à Vue |
| `app/` | l'interface : écrans, fenêtres, glisser-déposer, verrouillage ; état en mémoire (Pinia), écritures optimistes, file d'attente persistée | Vue 3.5, Vite, Pinia, vue-router |
| `api/` | persistance, validation, idempotence, authentification par code PIN, recherche, sauvegardes | PHP 8.3, Slim 4, PDO |
| MySQL | la source de vérité | MySQL 8.4, base locale du poste |

## Le flux des données

1. À l'ouverture : écran du code PIN → `POST /auth/login` → `GET /bootstrap` charge l'état dans
   Pinia. Le domaine matérialise les occurrences de récurrence échues (jusqu'à aujourd'hui) et écrit
   l'instantané des semaines closes.
2. Une action (terminer, reporter, glisser…) : le domaine calcule la nouvelle tâche et ses
   événements, Pinia l'applique aussitôt (écran à jour en moins de 100 ms), la commande part dans
   la file d'attente (`IndexedDB`), envoyée à `POST /commands`. Une commande échouée par le réseau
   est rejouée (elle est idempotente) ; refusée par l'API, elle est annulée à l'écran avec un
   message.
3. Les vues lisent Pinia et les sélecteurs du domaine. La recherche et les tâches terminées
   anciennes interrogent l'API.
4. Annuler : la commande inverse est envoyée et les événements de l'action marqués `undone`.

## Sécurité

- Code PIN haché en Argon2id côté serveur ; attente croissante après 5 échecs ; session par cookie
  `HttpOnly`, `SameSite=Strict`, l'API n'écoute que `127.0.0.1`.
- Verrouillage après inactivité (15 minutes par défaut) : l'état en mémoire est vidé, la session
  fermée.
- Code de secours (montré une fois à la création du PIN) : remplace le PIN oublié et ouvre une
  sauvegarde sur un autre ordinateur.
- Sauvegardes chiffrées (libsodium, clé dérivée du code de secours) : une copie hors du poste ne
  se lit pas sans lui.
- La session Windows et le chiffrement du disque (BitLocker) du poste protègent la base MySQL ;
  la [doc d'exploitation](../operations/install.md) le rappelle.

## Ce qui casse facilement

- Le fuseau : une date de calendrier n'est jamais un instant ; « aujourd'hui » vient de
  `today()` du domaine, jamais de `new Date().toISOString()`.
- L'idempotence : chaque commande garde son `id` quand elle est rejouée.
- Les occurrences : leur id est un UUID v5 ; un autre calcul crée des doublons.
