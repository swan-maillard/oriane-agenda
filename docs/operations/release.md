# Publier une version

Une version publiée arrive seule chez Oriane : l'agenda la télécharge en arrière-plan et
l'installe au redémarrage ([décision](../decisions/2026-12-10-auto-updates.md)).

1. Sur `main` à jour, `npm run ci` vert.
2. Changer `version` dans `desktop/package.json` (semver : `1.0.1` correctif, `1.1.0` nouveauté).
   Si le format du fichier change, monter `FILE_VERSION` et ajouter la conversion dans
   `app/src/data/file.ts`.
3. Ajouter une ligne à [`docs/functional/whats-new.md`](../functional/whats-new.md), en mots
   simples ; commit `chore(release): version 1.0.1`.
4. Publier : `GH_TOKEN=$(gh auth token) npm run release`. Le jeton reste dans l'environnement,
   jamais dans un fichier. `electron-builder` crée la version `v1.0.1` et y dépose
   `Agenda-Oriane-Setup-1.0.1.exe`, son `.blockmap` et `latest.yml`.
5. Ouvrir <https://github.com/swan-maillard/oriane-agenda/releases> : la version est là, non
   brouillon, avec ses trois fichiers.

Le dépôt doit être public : l'agenda lit les versions sans jeton. Une version ne se republie
pas sous le même numéro : corriger, c'est publier le numéro suivant.
