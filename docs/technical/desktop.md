# Application de bureau (`desktop/`)

Une coquille Tauri 2 en Rust autour de l'interface : fenêtre WebView2 (celle de Windows 11),
fichier de données, copies, mises à jour. Le contrat avec l'interface est l'interface
`AgendaDesktop` (`app/src/data/storage/desktop.d.ts`) ; `app/src/data/storage/tauri.ts` la
réalise par `invoke` vers les commandes Rust, aux mêmes noms en `snake_case`.

## Structure

| Fichier | Rôle |
|---|---|
| `storage/` (crate `agenda-storage`) | `agenda.json` (atomique, `.bak`), sauvegardes, `config.json`, contrôles des entrées ; sans Tauri, testé par `cargo test` |
| `src/lib.rs` | les commandes, la fenêtre, la fermeture, les mises à jour, les extensions Tauri |
| `src/webview.rs`, `src/zoom.rs` | réglages WebView2 (menu contextuel, zoom gardé) ; lecture et écriture de `zoom.json` |
| `build.rs` | déclare chaque commande : elle devient une permission `allow-<commande>` |
| `capabilities/main.json` | ce que la page peut appeler : ces commandes et l'écoute d'événements, rien d'autre |
| `tauri.conf.json` | nom, identifiant `fr.oriane.agenda`, CSP, installateur NSIS, clé publique des mises à jour |
| `installer-hooks.nsh` | désinstalle la version Electron 1.0.0 avant d'installer ; relance après une mise à jour venue d'elle |
| `icons/` | générés par `npx tauri icon ../app/public/icons/icon.svg -o icons` |
| `scripts/bundle.mjs` | `npm run package` (installateur seul) et `npm run release` (signé, publié) |

## Flux et fichiers

- L'interface vient de `app/dist`, incluse dans l'exécutable et servie par
  `http://tauri.localhost`.
- Dossier de données : `%APPDATA%\Agenda d'Oriane\` (`agenda.json`, `agenda.json.bak`,
  `config.json`) ; copies par défaut dans `Documents\Agenda d'Oriane\Sauvegardes`. Ce sont aussi
  les dossiers de la version Electron 1.0.0 : ses données sont lues telles quelles.
  `AGENDA_USER_DATA` et `AGENDA_BACKUP_DIR` les remplacent, en construction de développement
  seulement.
- La taille et la place de la fenêtre sont gardées par l'extension `window-state`, le zoom
  (0,25 à 5) par `zoom.json` (`%APPDATA%\fr.oriane.agenda\`, `src/zoom.rs`), écrit à la fermeture
  et rétabli au démarrage ; un arrêt brutal garde le zoom précédent. WebView2 garde son profil
  dans `%LOCALAPPDATA%\fr.oriane.agenda\`.
- Écriture : un verrou sérialise les écritures (l'interface n'en envoie qu'une à la fois) ;
  fichier `.tmp` voisin, `fsync`, renommage refait jusqu'à 8 fois sur refus d'accès ; l'ancien
  fichier est copié en `.bak` seulement s'il est du JSON valide.
- Sauvegardes : `write_backup` garde les 14 copies datées (`agenda-AAAA-MM-JJ[-HHmm].json`) les
  plus récentes ; les autres fichiers ne sont jamais supprimés.
- Fermeture (`CloseRequested`) : la fenêtre se cache, Rust émet `agenda:before-quit-request`,
  attend `before_quit_done` (5 s au plus), puis la fin de toute écriture (5 s au plus), et
  détruit la fenêtre.
- Mises à jour (construction de publication seulement) : 30 s après le démarrage puis toutes les
  6 h, `tauri-plugin-updater` lit `latest.json` de la dernière version GitHub, télécharge et
  vérifie la signature, puis émet `agenda:update-ready` (`update_ready_version` pour une page
  abonnée plus tard). `restart_to_update` : même vidage qu'à la fermeture, puis l'installateur
  se lance en mode `passive` (barre de progression, sans question) et relance l'agenda.
  Hors connexion : une ligne sur la sortie d'erreur, rien à l'écran.

## Sécurité

- La page n'a que les permissions de `capabilities/main.json` : aucune extension (fichiers,
  dialogues, ouverture, mise à jour) ne lui est ouverte ; les dialogues et l'ouverture de
  dossiers passent par les commandes Rust.
- CSP de `tauri.conf.json` : `default-src 'none'`, `script-src 'self'`, `connect-src` vers l'IPC
  seulement ; rien de distant.
- Chaque commande vérifie taille (20 Mo) et nom de fichier (lettres, chiffres, `_.-`, `.json`).
  `open_external` : `https`, `http`, `mailto` seulement.
- Navigation hors de l'application refusée (`on_navigation`) ; les liens vont au navigateur.
  Instance unique : un second lancement ramène la fenêtre. Outils de développement absents de la
  construction de publication.
- Mises à jour signées (minisign) : clé publique dans `tauri.conf.json`, clé privée hors dépôt
  (`.secrets/updater.key`, ignoré par Git).

## Ce qui casse facilement

- Une commande ajoutée doit l'être à trois endroits : `generate_handler!` (`lib.rs`), `build.rs`
  et `capabilities/main.json` ; sinon la page reçoit un refus.
- Les noms d'arguments : `invoke('write_backup', { name, json })` doit suivre les paramètres Rust.
- `npm run release` sans `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` échoue : la signature est exigée.
- Une perte de la clé privée empêche toute mise à jour automatique : la garder en lieu sûr.
- Construction de publication seulement : pas de raccourcis du navigateur (F5, Ctrl+R, Ctrl+P,
  touches précédent/suivant : `browser_accelerator_keys(false)`) ni de menu contextuel de WebView2
  hors des champs de texte (`src/webview.rs`, événement `ContextMenuRequested`, `IsEditable`).
  Le menu natif des champs (copier, coller, correction) reste.
- Couper les raccourcis du navigateur coupe aussi Ctrl +/-/0 : un script d'initialisation
  (`ZOOM_KEYS`, `lib.rs`) les renvoie à la commande `zoom_step` (pas de 0,1 ; 0 remet à 1). Ctrl +
  molette reste celui de WebView2.
- Sans certificat, SmartScreen avertit au premier lancement de l'installateur.
