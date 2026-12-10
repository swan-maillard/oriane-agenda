# Couche de données du client

Tout l'état vit en mémoire (Pinia) et dans un seul fichier JSON (format :
[modèle de données](data-model.md)). Un composant ne touche jamais au stockage : il lit un store
et appelle une action.

## Les pièces

| Pièce | Rôle |
|---|---|
| `data/storage/` | l'interface `Storage` et ses trois adaptateurs : `bridge.ts` (`window.agendaDesktop`, type dans `desktop.d.ts`, créé par `tauri.ts` dans la fenêtre Tauri), `keyed.ts` sur `localStorage` (navigateur : développement, e2e) ou sur une `Map` (tests) ; `getStorage()` choisit le bureau si le pont existe |
| `data/file.ts` | `AgendaFile`, `parseFile` (vérifie, complète les réglages, migrations par `version`), `UnreadableFileError` |
| `data/upgrade.ts` | au chargement, copie `agenda-avant-mise-a-jour-….json` d'un fichier de `version` plus ancienne, avant sa conversion |
| `stores/data.ts` | les listes, `settings`, `lock`, `status`, `lastSavedAt`, `saveError`, `backupStatus`, `ctx()`, `calendar` |
| `data/apply.ts` | applique une commande à l'état en mémoire, historique compris |
| `data/commands.ts` | `dispatch(type, payload)` : applique, puis programme l'écriture |
| `data/save.ts` | écriture différée (300 ms), `flushSave()`, vidage à la fermeture |
| `data/session.ts` | `openData()` au démarrage : lit, vide la vieille corbeille, matérialise, copie du jour |
| `data/backups.ts` | copies, restauration, import, fichier illisible mis de côté |
| `data/queries.ts` | recherche, historique d'une tâche, événements d'une période, `backups` |
| `stores/lock.ts`, `data/lock/` | code PIN, code de secours, attente après erreurs, verrouillage automatique |
| `router/guard.ts` | `installLockGuard(router)` : fichier illisible, premier code, verrou, retour à l'écran demandé |
| `composables/` | `useTaskActions`, actions des autres entités, `useUndo` |

## Démarrage

1. Le premier passage du routeur appelle `bootData()` : `openData()` lit le fichier. Pas de
   fichier : agenda vide avec `defaultSettings`. Puis `useLockStore().sync()`.
2. Fichier lisible : corbeille de plus de 30 jours purgée, occurrences échues créées, copie du
   jour faite en arrière-plan si elle manque (`agenda-AAAA-MM-JJ.json`). Ces étapes reviennent
   quand la date de Paris change, l'application restée ouverte (`refreshIfNewDay`, chaque minute).
3. Le garde envoie vers `/fichier-illisible`, `/premier-code` ou `/verrou` (avec `?redirect=`).
   Tant que le verrou n'est pas ouvert, `App.vue` ne monte pas le shell.

## Écrire

1. L'action appelle le domaine ; une règle refusée rend `{ error }` et rien ne change.
2. `dispatch` applique la commande en mémoire tout de suite et programme l'écriture.
3. 300 ms après le dernier changement, le fichier entier est réécrit. Le bureau (Rust) écrit dans
   `agenda.json.tmp` puis renomme. Échec : `saveError`, « Enregistrement impossible » dans la
   barre du haut, nouvel essai 10 s plus tard.
4. Fenêtre cachée, `pagehide` ou fermeture du bureau (`onBeforeQuit`) : `flushSave()` écrit tout
   de suite ce qui attend.

## Annuler

`useUndo().undo()` envoie `task.upsert` avec l'image d'avant, puis `event.undo` : le bilan ignore
les événements annulés.

## Sauvegardes

- `backups.create()` : copie manuelle `agenda-AAAA-MM-JJ-HHmm.json`. Le dossier est celui que le
  bureau retient (`config.json`) ; il garde les 14 plus récentes (`settings.backup` n'y sert
  pas).
- `backups.restore(name)` et `backups.import()` : la copie est lue et vérifiée, l'état actuel
  copié (`…-avant-restauration.json`), puis l'état remplacé et écrit. Le verrou actuel est gardé.
- `backups.chooseFolder()` ne touche pas au fichier : le bureau est seul à connaître le dossier,
  restaurer une vieille copie ne le déplace donc jamais.

## Le verrou

- PBKDF2-SHA-256 (WebCrypto), sel de 16 octets, 210 000 itérations, comparaison à temps
  constant ; le code de secours est haché de même, sans tirets ni casse.
- Les essais faux sont comptés dans le fichier (`failedAttempts`, `blockedUntil`) : redémarrer
  n'efface pas l'attente.
- `installAutoLock()` : minuteur relancé par le clavier et le pointeur (une fois par seconde au
  plus), et contrôle au retour d'une fenêtre cachée.

## Ce qui casse facilement

- Un fichier illisible n'est jamais réécrit : `flushSave()` ne fait rien tant que `status` n'est
  pas `ready`. Ne pas contourner.
- L'historique est en ajout seul : un événement de même `id` n'est pas ajouté deux fois.
- Les listes du store (`tasks`, `events`, `categories`…) sont des `shallowRef` d'objets simples :
  `applyCommand` remplace la liste et l'élément changé, jamais en place. Modifier un objet ou
  faire `push` ne rafraîchit aucune vue et fausse la recherche, mise en cache par identité dans
  le domaine (`searchText`). Mesurer avec `npm run perf -w app` avant et après.
- Les occurrences purgées de la corbeille ne renaissent pas : la fenêtre de matérialisation est
  plus courte que 30 jours. Ne pas filtrer la corbeille hors de `data.tasks`.
- Les occurrences à venir sont des aperçus (`virtualOccurrences`) hors du store. `useTaskActions`
  les crée (`prepareOccurrence`, même id) juste avant la première action qui réussit : passer
  par lui, jamais par `data.tasksById` seul, pour agir sur une tâche venue d'une vue.
- `flushSave()` prend l'image avant tout `await` : `localStorage` est écrit pendant `pagehide`.
- Les tests de bout en bout amorcent `localStorage` (`app/e2e/agenda.ts`) avec un code PIN connu.
