# Domaine — `packages/domain`

Toutes les règles métier, en fonctions pures TypeScript, importées par l'application Vue comme
source (`@oriane/domain`, sans construction). Ni Vue, ni DOM, ni réseau, ni horloge cachée.

```bash
npm run test -w packages/domain       # Vitest + couverture (90 % au moins sur chaque mesure)
npm run typecheck -w packages/domain
```

## Les modules

| Module | Rôle |
|---|---|
| `model` | types du [modèle de données](data-model.md), `defaultSettings`, union `Command` |
| `dates`, `format` | calcul sur `YYYY-MM-DD`, `todayIn(now)` à Paris ; libellés français (`Intl` `fr-FR`) |
| `calendar` | fériés de métropole (Pâques par l'algorithme grégorien anonyme), `createWorkCalendar(settings, absences)` : `dayInfo`, `isWorkday`, `workdayOnOrAfter`, `nextWorkday`, `addWorkdays`, `workdaysInWeek`, `lastWorkdayOfWeek` |
| `task-state` | `isActive`, retards (date prévue, date limite), `dueState` (`overdue`, `today`, `soon` = dans les 2 jours ouvrés), `displayDate` (report visuel) |
| `views` | données de chaque écran : semaine, jour, vue verticale, À planifier, Suivis, Catégories, Terminées, calendrier mensuel |
| `sorting` | vue Priorités (§5.3), ordre manuel par `priorityRank` et dans une demi-journée par `slotRank` |
| `events`, `actions`, `actions-misc` | chaque action rend `{ task, events }` ou `{ error }` |
| `warnings` | avertissements avant d'enregistrer une date (§9.2, 9.3, 9.6, 9.7) et échéances pendant un congé proche (§9.8) |
| `recurrence`, `recurrence-edit` | occurrences, matérialisation, aperçus, modification des occurrences futures, suspension |
| `review` | les quatre compteurs du bilan, retards à la clôture, lien du vendredi |
| `absences` | contrôle d'un congé, tri, date de purge de la corbeille (30 jours) |
| `filters`, `colors` | recherche et filtres combinés (§7.11), couleur d'une tâche selon le mode (§11.3) |

## Conventions

- **Dates** : une date de calendrier est une chaîne `YYYY-MM-DD`, calculée en UTC en interne pour
  qu'aucun changement d'heure ne la décale ; une comparaison de chaînes suffit. Un instant
  (`createdAt`, `completedAt`, `at`) est en ISO UTC et se ramène à sa date de Paris par
  `dateOfInstant`. « Aujourd'hui » vient de `todayIn(now)`.
- **Contexte d'action** `ctx = { now, today, newId, categories? }` : l'horloge, la fabrique
  d'identifiants (UUID v4 dans l'application) et les catégories (pour `categoryNameAtEvent`).
  Les tests passent une horloge fixe et des identifiants prévisibles.
- **Erreurs** : une règle violée rend `{ error: code }` (`follow_requires_date`,
  `title_required`…), jamais d'exception ; l'interface traduit le code.
- **Événements** : un changement porte `data.from` et `data.to` en champs partiels de la tâche ;
  tout événement porte `titleAtEvent` et `categoryNameAtEvent`.
- **Annuler** : `undo(avant, événements)` rend la tâche d'avant et les ids à marquer `undone`
  (commande `event.undo`).
- **Occurrences** : id = UUID v5 (espace = id de la règle, nom = date théorique).

## Règles tranchées

- **Report visuel** (§6.4) : une tâche active dont la date prévue est passée s'affiche sur
  `workdayOnOrAfter(aujourd'hui)`, marquée `carried` avec sa date d'origine, dans le groupe `late`
  du jour (hors demi-journées, la plus ancienne d'abord) dans toutes les vues ; sa date n'est pas
  modifiée. Une tâche prévue un jour non travaillé à venir reste où elle est.
- **Vue jour** (§7.3) : chaque tâche n'y paraît qu'une fois ; les demi-journées tiennent les
  tâches à faire du jour, `late` les tâches reportées visuellement, « suivis prévus ce jour » les
  suivis du jour.
- **Ordre automatique** (§5.3), dans un groupe : date limite dépassée, puis date prévue dépassée,
  puis échéance proche (aujourd'hui ou dans les 2 jours ouvrés, comme §5.2), puis les autres
  tâches datées par leur plus proche date (prévue ou limite), puis les tâches sans date. Dès
  qu'un groupe a un rang manuel, les tâches classées passent devant, les autres suivent dans
  l'ordre automatique.
- **Nouvelle tâche** : `slotRank` = l'instant de création en ms, donc sous les tâches déjà
  rangées à la main (rangs 0…n).
- **Report** (§6.5) : déplacer une tâche datée crée `postponed` ; poser une tâche sans date dans
  le planning crée `planned_changed` (première programmation, pas un report) ; même jour et même
  demi-journée : simple réordonnancement, sans événement. La date limite n'est jamais touchée.
  « Cet après-midi » n'est proposé que si aujourd'hui est travaillé.
- **Bilan** (§7.13, §12.10) : terminées = tâches distinctes ayant un `completed` dans la semaine ;
  suivis = chaque `reminder_done` et `check_done` ; reportées = tâches distinctes ayant un
  `postponed` ou un `planned_changed` d'une date vers une autre (« reprogrammées ou
  reportées ») ; une relance n'est pas un report. Les événements `undone` sont ignorés ; un
  événement compte à sa date de Paris. En retard : semaine en cours = situation actuelle ;
  semaine close = situation à la fin de son dimanche, reconstruite par `lateAt` en défaisant
  avec `data.from`, du plus récent au plus ancien, les événements postérieurs.
- **Lien du bilan** (§12.11) : le dernier jour travaillé de la semaine (congés et fériés
  compris), à partir de `fridayReviewHour`, heure de Paris.
- **Échéances pendant un congé** (§9.8) : congés et absences qui commencent dans les 5 prochains
  jours ouvrés.
- **Récurrences** : une occurrence un jour non travaillé est reportée au prochain jour travaillé
  ou sautée, selon la règle ; deux occurrences sur un même jour restent deux tâches. La
  fréquence `workdays` ne produit que des jours travaillés. `biweekly` compte les semaines à
  partir de celle de `startDate`. Sans `weekdays`, le jour de `startDate` ; sans `monthDay`, son
  quantième.
- **Reprendre une récurrence** : la suspension se ferme la veille ; les jours suspendus ne sont
  jamais rattrapés. Une suspension pas encore commencée est supprimée.
- **Occurrences futures** : les occurrences déjà créées à partir de la date choisie passent à la
  nouvelle règle (même id, même date théorique) ; celles qui ne sont ni terminées ni supprimées
  reçoivent seulement les champs du modèle qui ont changé.

## Ce qui casse facilement

- **Matérialisation** : `materializeDue` ne regarde que 28 jours en arrière, moins que la purge
  de la corbeille (30 jours). Une fenêtre plus longue ferait renaître une occurrence purgée.
  Lui passer toutes les tâches, corbeille comprise, sinon une occurrence supprimée revient.
- **Doublons d'occurrences** : l'existence se vérifie par id et par le couple
  (`recurrenceId`, `occurrenceDate`) ; changer l'un des deux à la main crée un doublon.
- **`lateAt`** a besoin de tous les événements des tâches depuis la fin de la semaine visée,
  sinon un retard passé est mal reconstruit. Un événement qui change le
  statut, la date prévue, la date limite ou la corbeille sans `data.from` fausse le bilan.
- **Fuseau** : ne jamais tirer une date de `toISOString()` ; passer par `todayIn` ou
  `dateOfInstant`.
- **Calendrier** : `createWorkCalendar` met les fériés en cache par année ; le recréer quand les
  réglages ou les absences changent.
