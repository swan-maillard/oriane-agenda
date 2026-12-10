# Application de bureau (`desktop/`)

Le processus principal d'Electron 45 (version fixée à l'identique, à changer au plus tard
quand sa branche arrive en fin de support). Le contrat avec l'interface est `src/contract.ts`
(`window.agendaDesktop`) ; `app/` en a sa propre copie, aux noms identiques.

## Structure

| Fichier | Rôle |
|---|---|
| `src/main.ts` | nom et dossier de données, protocole `app://`, permissions, IPC, fermeture |
| `src/preload.ts` | le seul pont : `contextBridge` expose `agendaDesktop`, jamais `ipcRenderer` |
| `src/storage.ts` | `agenda.json` (file d'écriture, atomique), sauvegardes, `config.json` |
| `src/window.ts`, `window-state.ts` | fenêtre, raccourcis, menu contextuel ; état de la fenêtre |
| `src/updater.ts` | mises à jour : réglages d'`electron-updater`, vérifications, redémarrage, hôtes permis |
| `src/validation.ts` | noms, tailles, adresses externes, chemins, CSP : fonctions pures |
| `build.mjs` | esbuild : `main.cjs`, `preload.cjs` (un seul fichier CommonJS) + copie de `app/dist` et de `build/icon.ico` |
| `build/icon.ico` | le logo (`app/public/icons/icon.svg`) de 16 à 256 px : exécutable, installateur, désinstallateur, raccourcis et fenêtre |
| `electron-builder.yml` | installateur `nsis` x64 par utilisateur (`npm run package`), publication GitHub (`npm run release`) |

## Flux et fichiers

- L'interface est servie par `app://agenda/` depuis `dist-electron/renderer/` (dans l'archive
  `app.asar`) ; un chemin sans extension rend `index.html` (routes de l'application).
- Dossier de données : `%APPDATA%\Agenda d'Oriane\` : `agenda.json`, `agenda.json.bak`,
  `config.json` (dossier de sauvegarde choisi), `window-state.json`. Le chemin est fixé dans
  `main.ts`, indépendant du dossier d'installation (`%LOCALAPPDATA%\Programs\…`) : l'ancien
  portable et l'installateur partagent les données. `AGENDA_USER_DATA` le remplace, seulement
  hors paquet (tests) ; de même `AGENDA_BACKUP_DIR` pour le dossier de sauvegarde par défaut.
- Écriture : file unique, seul le dernier contenu en attente est gardé ; fichier `.tmp` voisin,
  `fsync`, renommage refait jusqu'à 8 fois sur `EPERM`/`EBUSY`/`EACCES` ; l'ancien fichier
  est copié en `.bak` seulement s'il est du JSON valide.
- Sauvegardes : dossier par défaut `Documents\Agenda d'Oriane\Sauvegardes` ; `writeBackup`
  garde les 14 copies datées (`agenda-AAAA-MM-JJ[-HHmm].json`) les plus récentes ; les autres
  fichiers (copie avant restauration, fichier illisible) ne sont jamais supprimés.
- Fermeture : la fenêtre se cache, main demande à l'interface de finir (`onBeforeQuit`, 5 s au
  plus), puis vide sa file d'écriture (5 s au plus) avant de détruire la fenêtre.
- Mises à jour (paquet seulement, jamais hors paquet ni dans les tests) : 30 s après l'affichage
  puis toutes les 6 h, `checkForUpdates` télécharge seul ; erreur ou hors connexion : une ligne
  de journal, rien à l'écran. `update-downloaded` → IPC `updateReady` (renvoyé à une fenêtre qui
  s'abonne plus tard). `restartToUpdate` : même vidage qu'à la fermeture, puis
  `quitAndInstall(true, true)` ; sinon l'installation se fait à la sortie
  (`autoInstallOnAppQuit`). Téléchargement dans `%LOCALAPPDATA%\desktop-updater\`.

## Sécurité

- `sandbox`, `contextIsolation`, pas de Node, pas de `webview`, outils de développement hors
  paquet seulement, vérification orthographique coupée (Windows télécharge ses dictionnaires).
- En-tête CSP envoyé par le protocole (`default-src 'none'`, `script-src 'self'`, rien de
  distant) ; toute requête `http`, `https`, `ws`, `ftp` est annulée dans la session de la fenêtre.
- Le seul réseau : la session `electron-updater` (celle d'`electron-updater`), qui annule tout
  sauf `https` vers `github.com` (flux `releases.atom`, `releases/latest`, `latest.yml`,
  téléchargement) et ses redirections `objects.githubusercontent.com`,
  `release-assets.githubusercontent.com`. `api.github.com` n'est pas appelé pour un dépôt public.
  L'installateur n'est pas signé : seul le sha512 de `latest.yml` le vérifie.
- Chaque appel IPC vérifie la fenêtre et l'adresse de l'appelant, le type, la taille (20 Mo) et
  le nom de fichier (`^[\w.-]+\.json$`). `openExternal` : `https`, `http`, `mailto` seulement.
- Navigation et fenêtres hors de l'application refusées ; les liens vont au navigateur. Toutes
  les permissions sont refusées. Instance unique : un second lancement ramène la fenêtre.
- Fusibles : `runAsNode`, `NODE_OPTIONS` et `--inspect` éteints ; `onlyLoadAppFromAsar` et
  l'intégrité d'`app.asar` allumés. Lire : `npx @electron/fuses read --app <exe>`.

## Ce qui casse facilement

- `new URL('app://agenda/x').origin` vaut `"null"` : comparer `protocol` et `host` (`isAppUrl`).
- `electron-updater` est empaqueté par esbuild dans `main.cjs` (dépendance de développement) :
  `node_modules` n'entre pas dans le paquet. Il lit `resources\app-update.yml`, écrit par
  `electron-builder` depuis `publish`.
- Tester une mise à jour sans GitHub : construire deux versions avec un fournisseur `generic`
  vers un serveur local, et ajouter son hôte à `UPDATE_HOSTS`, le temps du test seulement.
- Les fusibles s'appliquent à la construction ; Playwright lance l'application hors paquet
  (`npm run e2e:desktop` : sauvegardes, restauration, fichier illisible, arrêt brutal, fermeture),
  le `.exe` se vérifie à la main.
- Arrêter `npm run desktop` avant `npm ci` : Windows verrouille `node_modules`.
- La fenêtre reçoit `dist-electron/icon.ico` (option `icon`) : sans elle, `electron.exe` (hors
  paquet) montre le logo d'Electron dans la fenêtre et la barre des tâches. L'identifiant
  `fr.oriane.agenda` (`setAppUserModelId`) doit rester égal à `appId` : la barre des tâches
  regroupe la fenêtre sous le raccourci qui porte ce même identifiant. Windows garde les icônes en
  cache : après un changement de logo, un raccourci ancien peut montrer l'ancienne jusqu'à sa
  recréation.
- Sans certificat, SmartScreen avertit au premier lancement de l'installateur.
- `Agenda-Oriane-Setup-<version>.exe` : le numéro dans le nom permet à `electron-updater` de
  trouver le `.blockmap` de la version installée et de ne télécharger que les blocs changés.
