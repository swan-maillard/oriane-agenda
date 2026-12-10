# Modèle de données et contrat de l'API

Le contrat entre les trois briques : `packages/domain` (types et règles en TypeScript),
`api/` (PHP + MySQL) et `app/` (Vue). Un champ ajouté ou renommé change ici d'abord, puis dans les
trois briques, dans le même commit.

## Conventions

- Identifiants : UUID v4 en texte (`CHAR(36)`), créés par le client. Une occurrence de récurrence a
  un UUID v5 déterministe (espace = id de la récurrence, nom = `occurrenceDate`) : la créer deux
  fois ne fait pas de doublon.
- Dates de calendrier : `YYYY-MM-DD` (`DATE`), sans fuseau. Instants : ISO 8601 en UTC
  (`DATETIME(3)` en UTC). « Aujourd'hui » se calcule dans le fuseau `Europe/Paris`.
- JSON en camelCase ; colonnes MySQL en snake_case. L'API fait la correspondance, rien d'autre.
- Rien n'est effacé sauf la purge de la corbeille (30 jours, ou à la demande avec confirmation).

## Entités

### Task — une tâche (ou une occurrence matérialisée d'une récurrence)

| Champ | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `title` | string 1–200 | seul champ obligatoire saisi |
| `status` | `todo` \| `follow` \| `done` | défaut `todo` |
| `priority` | `urgent` \| `moderate` \| `low` | défaut `moderate` |
| `categoryId` | uuid \| null | une catégorie au plus ; supprimer la catégorie met `null` |
| `plannedDate` | date \| null | obligatoire si `status = follow` |
| `slot` | `morning` \| `afternoon` \| `none` | défaut `none` |
| `dueDate` | date \| null | date limite ; jamais changée automatiquement |
| `description` | string | texte libre |
| `subtasks` | `{ id, title, done }[]` | JSON |
| `recurrenceId` | uuid \| null | occurrence d'une récurrence |
| `occurrenceDate` | date \| null | date théorique de l'occurrence (avant report jour non travaillé) |
| `slotRank` | number | ordre manuel dans sa demi-journée (plus petit en haut) |
| `priorityRank` | number \| null | ordre manuel dans son groupe de priorité ; `null` = classement automatique |
| `createdAt` | instant | |
| `completedAt` | instant \| null | posé à la finalisation, retiré à la réouverture |
| `deletedAt` | instant \| null | non nul = dans la corbeille |
| `updatedAt` | instant | posé par le serveur |

Les commentaires ne sont pas un champ : ce sont des événements `comment` de l'historique.

### TaskEvent — l'historique, en ajout seul

| Champ | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `taskId` | uuid | |
| `type` | voir ci-dessous | |
| `at` | instant | moment de l'action |
| `data` | objet JSON | `{ from, to }` pour un changement, détails sinon |
| `comment` | string \| null | commentaire facultatif saisi avec l'action |
| `undone` | bool | `true` quand l'action a été annulée : ignorée par le bilan, montrée barrée |

Types : `created`, `status_changed`, `planned_changed` (date et/ou demi-journée, par la fiche),
`postponed` (report manuel : glisser-déposer vers un autre jour ou une autre demi-journée, bouton
de report), `due_changed`, `priority_changed`, `category_changed`, `title_changed`,
`follow_started` (« Suivre »), `reminder_done` (« Relance effectuée »), `check_done`
(« Vérification effectuée »), `completed`, `reopened`, `comment`, `deleted`, `restored`,
`duplicated_from`.

Un événement garde dans `data` le titre et le nom de catégorie du moment (`titleAtEvent`,
`categoryNameAtEvent`) : un bilan ancien reste juste après un renommage.

### Category

`id`, `name` (1–60, unique sans casse), `color` (clé de la palette : `rose-petale`,
`rose-bonbon`, `lilas`, `bleu-ciel`, `bleu-glacier`, `vert-menthe`, `vert-pomme`, `jaune-vanille`,
`orange-abricot`), `position` (ordre), `updatedAt`.

### Recurrence — une règle ; ses occurrences sont des Task

| Champ | Type | Règle |
|---|---|---|
| `id` | uuid | |
| `template` | `{ title, description, priority, categoryId, slot, subtasks }` | copié dans chaque occurrence |
| `frequency` | `workdays` \| `weekly` \| `biweekly` \| `monthly` \| `weekdays` | |
| `weekdays` | number[] (1 = lundi … 7 = dimanche) | `weekly`, `biweekly`, `weekdays` |
| `monthDay` | 1–31 \| null | `monthly` ; 31 → dernier jour du mois |
| `startDate` | date | |
| `endDate` | date \| null | |
| `nonWorkingRule` | `postpone` \| `skip` | jour non travaillé : prochain jour travaillé (défaut) ou rien |
| `pausedFrom` | date \| null | suspension en cours ; aucune occurrence créée de `pausedFrom` à `pausedUntil` |
| `pausedUntil` | date \| null | `null` avec `pausedFrom` posé = suspendue jusqu'à reprise |
| `createdAt`, `updatedAt` | instant | |

« Modifier toutes les occurrences futures » : la règle est close (`endDate` = la veille) et une
nouvelle règle commence à la date choisie ; les occurrences futures déjà matérialisées et non
terminées reçoivent les nouveaux champs. Les occurrences passées ne changent jamais.

### Absence — congés et absences

`id`, `kind` (`leave` congé \| `absence`), `startDate`, `endDate` (inclus), `label`, `updatedAt`.

### ResourceLink et MessageTemplate

- `ResourceLink` : `id`, `name`, `url`, `categoryId`, `description`, `favorite`, `position`,
  `updatedAt`.
- `MessageTemplate` : `id`, `title`, `subject` (objet du courriel, facultatif), `body`,
  `categoryId`, `favorite`, `position`, `updatedAt`.

### Settings — un seul objet JSON

```json
{
  "colorMode": "category",
  "palette": "pastel",
  "density": "normal",
  "startView": "week",
  "workdays": [1, 2, 3, 4, 5],
  "holidayZone": "metropole",
  "extraHolidays": [],
  "removedHolidays": [],
  "fridayReviewHour": 15,
  "autoLockMinutes": 15,
  "sidebarCollapsed": false,
  "collapsedSlots": [],
  "backup": { "autoLocal": true, "externalPath": null, "keep": 14 }
}
```

`holidayZone` : `metropole` ou `alsace-moselle` (Vendredi saint et 26 décembre en plus).

### WeekSnapshot — le bilan d'une semaine close

`weekStart` (lundi), `lateTaskIds` (uuid[]), `closedAt`. Écrit par le client à la première
ouverture après la fin de la semaine, à partir de l'historique (situation à la clôture). Les autres
compteurs du bilan se recalculent toujours depuis l'historique.

## API

Base `/api`, JSON, session par cookie `HttpOnly; SameSite=Strict`. Tout sauf `/api/auth/*` et
`/api/health` répond `401` sans session ouverte. Écoute sur `127.0.0.1` seulement.

| Méthode et chemin | Rôle |
|---|---|
| `GET /health` | `{ ok, version, pinSet }` |
| `POST /auth/setup` `{ pin }` | premier code PIN (si aucun) ; rend `{ recoveryCode }`, montré une fois |
| `POST /auth/login` `{ pin }` | ouvre la session ; après 5 échecs, attente croissante (`429` + `retryAfter`) |
| `POST /auth/logout` | ferme la session (verrouillage) |
| `POST /auth/change-pin` `{ currentPin, newPin }` | |
| `POST /auth/recover` `{ recoveryCode, newPin }` | PIN oublié |
| `GET /bootstrap` | tout l'état utile : tâches non supprimées sauf les terminées de plus de 60 jours, catégories, récurrences, absences, ressources, messages, réglages, instantanés de semaine, `serverTime` |
| `POST /commands` `[{ id, type, payload, at }]` | applique des commandes dans l'ordre, en une transaction chacune ; idempotent par `id` ; rend `[{ id, ok, error? }]` |
| `GET /tasks?q=&status=&priority=&categoryId=&plannedFrom=&plannedTo=&dueFrom=&dueTo=&doneFrom=&doneTo=&overdue=&undated=&deleted=&limit=&offset=` | recherche et filtres, y compris les tâches anciennes |
| `GET /tasks/{id}/events` | l'historique d'une tâche |
| `GET /events?from=&to=` | les événements d'une période (bilan) |
| `GET /backups` · `POST /backups` | liste · sauvegarde manuelle |
| `POST /backups/{id}/restore` `{ confirm: true }` | restaure (remplace tout) |
| `POST /backups/import` (fichier) `{ recoveryCode, confirm }` | restaure un fichier d'un autre ordinateur |
| `GET /backups/{id}/download` | le fichier chiffré, pour un transfert |

### Commandes

`type` et `payload` :

- `task.upsert` `{ task, events[] }` — crée ou remplace la tâche, ajoute les événements.
- `task.delete` `{ id, event }` · `task.restore` `{ id, event }` · `task.purge` `{ id }`.
- `event.undo` `{ eventIds[] }` — marque des événements `undone`.
- `category.upsert` `{ category }` · `category.delete` `{ id }` (détache les tâches) ·
  `category.reorder` `{ ids[] }`.
- `recurrence.upsert` `{ recurrence }` · `recurrence.delete` `{ id }` (les occurrences restent).
- `absence.upsert` · `absence.delete`.
- `resource.upsert` · `resource.delete` · `template.upsert` · `template.delete`.
- `settings.set` `{ settings }` (fusion superficielle).
- `snapshot.upsert` `{ snapshot }`.

Le client décide des règles (domaine) et écrit les événements ; l'API valide la forme, les
contraintes (suivi sans date refusé, titre vide refusé) et l'idempotence, puis enregistre.
