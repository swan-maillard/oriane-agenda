# Un serveur local et une PWA installée, les règles dans le client

**Contexte** — Le cahier des charges demande une application installée, utilisable sans Internet,
pour une seule utilisatrice, protégée par un code PIN ; la pile voulue est une PWA, une API PHP et
MySQL.

**Décision** — L'API PHP et MySQL tournent sur l'ordinateur de travail ; la PWA est installée
depuis `http://localhost` (contexte sûr), dans sa propre fenêtre. Les règles métier vivent dans
`packages/domain` en TypeScript : le client calcule les tâches et leurs événements, l'API valide et
enregistre. Les écritures passent par une file de commandes idempotentes, persistée dans
IndexedDB. Écarté : une synchronisation hors ligne complète avec résolution de conflits (une seule
utilisatrice, un seul poste, et le serveur est local) ; des règles dupliquées en PHP.

**Conséquences** — Pas besoin d'Internet pour tout le périmètre de la version 1. Une version
mobile demandera d'héberger l'API et d'ajouter la synchronisation. Les règles se testent une seule
fois, en TypeScript.
