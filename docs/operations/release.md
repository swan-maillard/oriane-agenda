# Publier une version

Une version publiée arrive seule chez Oriane : l'agenda la télécharge en arrière-plan et
l'installe au redémarrage ([décision](../decisions/2026-12-10-tauri.md)).

Il faut, une fois : les [prérequis du bureau](../development/workflow.md#prérequis), `gh`
connecté, et la clé de signature des mises à jour dans `.secrets/updater.key` (ignoré par Git ;
sa clé publique est dans `desktop/tauri.conf.json`). Sans cette clé, aucune mise à jour ne
s'installe.

1. Sur `main` à jour, `npm run ci` vert.
2. Changer `version` dans `desktop/package.json` (semver : `1.0.1` correctif, `1.1.0` nouveauté) ;
   `desktop/Cargo.toml` suit au même numéro. Si le format du fichier change, monter
   `FILE_VERSION` et ajouter la conversion dans `app/src/data/file.ts`.
3. Ajouter une ligne à [`docs/functional/whats-new.md`](../functional/whats-new.md), en mots
   simples ; commit `chore(release): version 1.0.1`.
4. Publier :
   `TAURI_SIGNING_PRIVATE_KEY_PASSWORD=… GH_TOKEN=$(gh auth token) npm run release`.
   Le mot de passe et le jeton restent dans l'environnement, jamais dans un fichier ; une autre
   clé se donne par `TAURI_SIGNING_PRIVATE_KEY` (chemin). Le script construit l'installateur,
   le signe, et crée la version `v1.0.1` (non brouillon) avec `Agenda-Oriane-Setup-1.0.1.exe`,
   `latest.json` (agenda Tauri) et `latest.yml` (agenda Electron 1.0.0).
5. Ouvrir <https://github.com/swan-maillard/oriane-agenda/releases> : la version est là, non
   brouillon, avec ses trois fichiers.

`npm run package` construit l'installateur seul, sans signature, dans `dist-desktop/`.

Le dépôt doit être public : l'agenda lit les versions sans jeton. Une version ne se republie
pas sous le même numéro : corriger, c'est publier le numéro suivant.

## Passage depuis Electron 1.0.0

La première version Tauri (numéro supérieur à `1.0.0`) porte `latest.yml` : l'agenda Electron
installé la trouve, télécharge l'installateur Tauri (vérifié par son sha512) et le lance en
silence au redémarrage. L'installateur désinstalle la version Electron (données gardées : même
dossier `%APPDATA%\Agenda d'Oriane\`) puis relance l'agenda. `latest.yml` peut cesser d'être
publié quand plus aucun poste n'a la 1.0.0.

Si ce passage échoue sur un poste (réseau bloqué, installation interrompue) : télécharger
`Agenda-Oriane-Setup-<version>.exe` depuis la page des versions et le lancer ; il fait la même
chose. Les réglages d'affichage du menu (replié ou non) repartent de zéro, une seule fois.
