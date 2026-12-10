# Modèle de données

Le contrat entre `packages/domain` (types et règles en TypeScript) et `app/` (Vue, stockage).
Un champ ajouté ou renommé change ici d'abord, puis dans le code, dans le même commit.

## Conventions

- Identifiants : UUID v4 en texte. Une occurrence de récurrence a
  un UUID v5 déterministe (espace = id de la récurrence, nom = `occurrenceDate`) : la créer deux
  fois ne fait pas de doublon.
- Dates de calendrier : `YYYY-MM-DD`, sans fuseau. Instants : ISO 8601 en UTC. « Aujourd'hui »
  se calcule dans le fuseau `Europe/Paris`.
- JSON en camelCase.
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
| `updatedAt` | instant | posé à chaque écriture |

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

Types : `created`, `status_changed`, `planned_changed` (date et/ou demi-journée, par la fiche,
ou première date d'une tâche à planifier), `postponed` (report manuel d'une tâche déjà datée :
glisser-déposer vers un autre jour ou une autre demi-journée, bouton de report), `due_changed`,
`priority_changed`, `category_changed`, `title_changed`, `follow_started` (« Suivre »),
`reminder_done` (« Relance effectuée »), `check_done` (« Vérification effectuée »), `completed`,
`reopened`, `comment`, `deleted`, `restored`, `duplicated_from`.

Un événement garde dans `data` le titre et le nom de catégorie du moment (`titleAtEvent`,
`categoryNameAtEvent`) : un bilan ancien reste juste après un renommage.

Dans un changement, `from` et `to` sont des champs partiels de la tâche, avec leurs noms :
`{ from: { plannedDate, slot }, to: { plannedDate, slot } }`,
`{ from: { status }, to: { status } }`, `{ from: { deletedAt }, to: { deletedAt } }`… Le bilan
rejoue l'historique à rebours avec `from`. Détails en plus : `postponed.via` (`drag` \| `menu`),
`created.to` (statut et date de départ), `created.recurrenceId` et `created.occurrenceDate` pour
une occurrence, `duplicated_from.sourceId`.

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
  "extraHolidays": [],
  "removedHolidays": [],
  "fridayReviewHour": 15,
  "autoLockMinutes": 15,
  "sidebarCollapsed": false,
  "collapsedSlots": [],
  "backup": { "folder": null, "keep": 14 }
}
```

`startView` : `week`, `day`, `vertical` ou `month`. Les jours fériés sont ceux de métropole ; un
`holidayZone` est retiré à la lecture.
`autoLockMinutes` : `0` désactive le verrouillage. `backup.folder` et `backup.keep` ne
servent pas : le bureau retient le dossier (`config.json`) et garde 14 copies.

## Le fichier de données

Un seul document JSON, `%APPDATA%\Agenda d'Oriane\agenda.json`, écrit par la crate
`agenda-storage` ([bureau](desktop.md#flux-et-fichiers)) :

```json
{
  "version": 1,
  "savedAt": "2026-12-10T09:30:00.000Z",
  "tasks": [], "events": [], "categories": [], "recurrences": [], "absences": [],
  "resources": [], "templates": [], "settings": {},
  "lock": {
    "pinHash": "…", "recoveryHash": "…", "salt": "…", "iterations": 210000,
    "failedAttempts": 0, "blockedUntil": null
  }
}
```

`lock` vaut `null` tant qu'aucun code PIN n'est choisi. Hachages et sel en base64 ;
`failedAttempts` et `blockedUntil` (instant) gardent l'attente après des codes faux. Un fichier
sans `version`, d'une version plus récente ou dont une liste n'est pas un tableau est illisible :
il n'est jamais réécrit.

Les tâches dans la corbeille depuis plus de 30 jours sont retirées au démarrage, avec leur
historique. Une copie de sauvegarde est ce même fichier, nommé `agenda-AAAA-MM-JJ.json` (`-HHmm`
en plus pour une copie manuelle).

### Commandes

Toute écriture passe par `dispatch(type, payload)` (`app/src/data/`), qui l'applique à l'état
en mémoire puis programme l'écriture du fichier. `type` et `payload` :

- `task.upsert` `{ task, events[] }` — crée ou remplace la tâche, ajoute les événements.
- `task.delete` `{ id, event }` · `task.restore` `{ id, event }` · `task.purge` `{ id }`
  (retire aussi son historique).
- `event.undo` `{ eventIds[] }` — marque des événements `undone`.
- `category.upsert` `{ category }` · `category.delete` `{ id }` (détache les tâches) ·
  `category.reorder` `{ ids[] }`.
- `recurrence.upsert` `{ recurrence }` · `recurrence.delete` `{ id }` (les occurrences restent).
- `absence.upsert` `{ absence }` · `absence.delete` `{ id }`.
- `resource.upsert` `{ resource }` · `resource.delete` `{ id }` · `template.upsert`
  `{ template }` · `template.delete` `{ id }`.
- `settings.set` `{ settings }` (fusion superficielle).

Les règles (suivi sans date refusé, titre vide refusé…) sont vérifiées par le domaine avant la
commande ; `dispatch` ne fait qu'appliquer.
