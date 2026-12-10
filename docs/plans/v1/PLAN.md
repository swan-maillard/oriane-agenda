# Plan — version 1 (local, no deployment)

## North star

Oriane opens the installed app in the morning, sees her week by half-day in a soft pastel
notebook, creates a task in a few seconds, drags it to another half-day, turns it into a follow-up
with a date, logs a reminder, and on Friday afternoon reads four numbers about her week. Nothing
is lost when she closes the app, nothing needs the Internet, and every rule of `specs.md` holds.

## Acceptance criteria

| Id | Criterion | Measure |
|---|---|---|
| A1 | Every requirement of `specs.md` §2–§11 is implemented | coverage matrix below: every row ticked with evidence (test name or screenshot) |
| A2 | The six user journeys of §8 run end to end | one Playwright test per journey group (≤ 8 browser tests in total), green |
| A3 | Domain rules are correct | `packages/domain` ≥ 90 % coverage on each measure; one test per rule of §4–§6, §9, §12 |
| A4 | Fast | create a task ≤ 3 interactions after the title; any action visible ≤ 100 ms (optimistic); INP < 200 ms on a week with 60 tasks |
| A5 | Accessible | axe: 0 serious/critical on every route; full keyboard path for create / complete / postpone / follow / reminder / move between half-days |
| A6 | Survives | kill the server mid-action → no lost change after restart (outbox); backup → wipe DB → restore → identical data |
| A7 | Looks right | browser audit at 320, 390, 820, 1440 px: no overflow, no wrapped label, palette of §11.2, nothing above AA rules that hurts the look |

## Constraints that would force a redo (settled defaults, owner may overturn)

| # | Question | Default taken | Why it matters |
|---|---|---|---|
| D1 | Can the employer's IT install PHP + MySQL + a PWA on the work computer (§12.1)? | Built as a local server; an install script and a portable bundle come in S9 | Otherwise: hosted server, or a different packaging |
| D2 | Where do external backups go (§12.2)? | A folder path in settings (network share or a synced professional folder), encrypted file | A specific storage API would change S8 |
| D3 | PIN format | 4 to 8 digits, 6 suggested | Short PINs are weak; the recovery code and lockout compensate |
| D4 | Auto-lock (§12.4) | 15 min, configurable, can be turned off | |
| D5 | Holidays zone | Metropolitan France; Alsace-Moselle selectable | Workplace rule §6.6 |
| D6 | Undo window | 8 s bandeau, also Ctrl+Z for the last action | |
| D7 | Whether a reminder's new date counts as "reportée" in the review | No: reminders count only as follow-ups | §7.13 counts |

All other open questions of §12 follow the spec's recommendation.

## Waves and slices

Agents work in worktrees on `feat/v1-<topic>` from the base commit named in their brief; the
session folds each finished branch into `feat/v1` (rebase, no merge commits). Heartbeat every
10 min checks every running agent.

### Wave 1 — foundations (parallel)

- [ ] **S1 Tooling & scaffold** (sonnet, 40 min) — root npm workspaces, `app/` Vite+Vue+TS+Pinia
  +router+Vitest+Playwright+ESLint+Prettier, PWA manifest and hand-written service worker,
  `scripts/db.mjs` (local MySQL 8.4 on 3307 in `.local/mysql`), `npm run dev|ci|format|e2e`,
  conventions check (raw colours, line length, img sizes), GitHub Actions CI.
  Done when: `npm run ci` green on the empty app; `npm run db:start` + `npm run dev` serve a page.
- [ ] **S2 Domain** (opus, 60 min) — `packages/domain`: types of the data model, calendar (French
  holidays incl. Easter-based, Alsace-Moselle, absences, workdays, next workday), task selectors
  (overdue, due soon in 2 workdays, carry-over to next workday without duplicates, week/day/
  vertical grouping by slot), commands that return `{ task, events }` (create, complete, reopen,
  follow, reminder, check, postpone, move, duplicate, delete, restore, undo), priority sorting
  rules §5.3 with manual rank, recurrence expansion (all frequencies, end date, pause, 31st →
  last day, non-working rule, UUID v5), weekly review counters §7.13/§12.10 incl. closure
  snapshots, validation warnings §9.3/9.6/9.7/9.8.
  Done when: ≥ 90 % coverage, one named test per rule.
- [ ] **S3 API & schema** (opus, 60 min) — `api/`: Slim 4, migrations runner, schema of
  data-model.md, PIN auth (Argon2id, lockout, recovery code, sessions), `/bootstrap`,
  `/commands` (idempotent, validated), `/tasks` search+filters, `/events`, backups (sodium
  encrypted, local versions kept, external path copy with retry, restore, import, download),
  trash purge after 30 days, PHPUnit + PHPStan 8.
  Done when: `composer test` and `composer stan` green against the local MySQL.

### Wave 2 — shell and core interactions

- [ ] **S4 Design system & shell** (opus, 50 min) — tokens from §11.2, typography (self-hosted
  font), components (Button, IconButton, Field, Select, DatePicker popover opening on click,
  SegmentedControl, Disclosure, Popover menu, Dialog/Sheet, Toast-with-undo bandeau, Chip,
  Badge, EmptyState, TaskCard with the three colour modes), collapsible sidebar with the nine
  entries, top bar with search, filter icon and « + Nouvelle tâche », `/design-system` dev page,
  `docs/technical/design-system.md`.
- [ ] **S5 Data layer** (sonnet, 40 min) — API client, auth store, lock screen + PIN setup with
  recovery code, bootstrap into Pinia, outbox in IndexedDB with replay, optimistic apply and
  rollback, undo stack, recurrence materialisation and week snapshots on open, auto-lock timer.

### Wave 3 — screens (parallel, all on S4+S5)

- [ ] **S6a Planning** (opus) — week grid (§7.2: columns = workdays, rows = slots, labels once,
  today highlighted, sticky day headers, growing rows, collapse a slot with count, compact mode,
  manual reorder in a slot, « + » per day and per slot, late tasks carried to today with origin
  date, done-today section collapsed), navigation (prev/next/date picker/today), day view (§7.3),
  vertical view (§7.4), À planifier panel (§7.5), drag-and-drop between slots/days/panel with
  keyboard equivalent, Friday review shortcut (§7.13, §12.11).
- [ ] **S6b Task dialogs & actions** (opus) — quick create (§3.3), detail sheet (§3.4, autosave,
  « Informations complémentaires », subtasks, recurrence editor, history collapsed, comments),
  Suivre (§4.4), Relance/Vérification effectuée (§4.5), Report menu (§6.5), complete with undo,
  reopen (§9.11), duplicate (§9.12), delete to trash, all warnings of §9.3/9.6/9.7/9.8.
- [ ] **S6c Lists** (sonnet) — Priorités (§7.6, drag reorder, back to automatic), Suivis (§7.7),
  Catégories (§7.8 + management), Tâches terminées (§7.10).
- [ ] **S6d Calendar, search & filters** (sonnet) — monthly calendar (§7.9), global search and
  combinable filters panel (§7.11, §9.18).
- [ ] **S6e Resources, review, settings** (sonnet) — Ressources (§7.12), Bilan (§7.13, past
  weeks), Paramètres (§7.14: appearance incl. three colour modes, work organisation, categories,
  security & data incl. backups, restore, trash).

### Wave 4 — hardening

- [ ] **S7 Browser journeys** (sonnet) — ≤ 8 Playwright tests covering §8.1–§8.6 + lock/restore.
- [ ] **S8 Backup & restore end to end** (sonnet) — A6 measured; external folder unavailable →
  discreet indicator, resumes later.
- [ ] **S9 Install on Windows** (sonnet) — `docs/operations/install.md`, a PowerShell script that
  registers the API + MySQL to start at logon and opens the PWA install; data transfer to a new
  computer.
- [ ] **S10 Docs** — functional docs per module (French, for Oriane), technical docs per module.

### Wave 5 — audit and fix (session drives Chrome)

- [ ] **S11 UI/UX/a11y audit** — matrix below at 320/390/820/1440 + 844×390; keyboard paths;
  axe; wording review; findings fixed by agents on disjoint files; re-checked.
- [ ] **S12 Drift review** (opus, fresh agent) — reads `specs.md`, this plan and the running app,
  not the builders' reports; lists every unmet requirement. At most 2 fix rounds.
- [ ] **S13 Fold** — squash `feat/v1` into one commit, CI green, owner decides the merge.

## Spec coverage matrix

Ticked only with evidence (test name, or screenshot path in this folder).

| § | Requirement | Slice | Evidence |
|---|---|---|---|
| 2.4 | All features without Internet | S1, S5, S9 | |
| 2.5 | PIN access, no online account | S3, S5 | |
| 2.6 | Autosave, local auto backups, manual backup, external backup when available, restore, transfer, last backup time, discreet failure | S3, S8, S6e | |
| 2.6 | Data protected beyond the PIN | S3, S5 | |
| 3.2 | All task fields | S2, S3, S6b | |
| 3.3 | Quick create: fields, defaults, calendar opens on click, « + » per day/slot | S6b, S6a | |
| 3.4 | Detail sheet, autosave, history collapsed | S6b | |
| 3.5 | Categories CRUD, colour, order, delete keeps tasks | S6c, S6e, S3 | |
| 4.3 | Transitions table, no automatic status change | S2, S6b | |
| 4.4 | Suivre with date, slot, comment | S6b | |
| 4.5 | Relance / Vérification effectuée | S2, S6b | |
| 4.6 | Complete with undo, joins done sections | S6a, S6b | |
| 4.7 | History events | S2, S3 | |
| 5.2 | Due soon / today / past, planned past; priority never auto | S2, S4 | |
| 5.3 | Priority sort + manual reorder + back to automatic | S2, S6c | |
| 6.1 | No notifications | all | |
| 6.4 | Carry-over to next workday, no duplicate, origin date shown | S2, S6a | |
| 6.5 | Drag-and-drop and report menu, logged, due date untouched | S2, S6a, S6b | |
| 6.6 | Weekends, holidays, leave, absences | S2, S6e | |
| 6.7 | Recurrences: all frequencies, edit one/future, pause/resume | S2, S6b, S6e | |
| 7.1 | Collapsible sidebar, nine entries, « + Nouvelle tâche » everywhere | S4 | |
| 7.2 | Week planning (all bullets) | S6a | |
| 7.3 | Day view | S6a | |
| 7.4 | Vertical view | S6a | |
| 7.5 | À planifier | S6a | |
| 7.6 | Priorités | S6c | |
| 7.7 | Suivis | S6c | |
| 7.8 | Catégories | S6c | |
| 7.9 | Monthly calendar | S6d | |
| 7.10 | Tâches terminées | S6c | |
| 7.11 | Search + combinable filters | S6d, S3 | |
| 7.12 | Ressources | S6e | |
| 7.13 | Bilan, past weeks, Friday shortcut | S2, S6e, S6a | |
| 7.14 | Paramètres | S6e | |
| 8.1–8.6 | Journeys | S7 | |
| 9.1–9.18 | Rules and edge cases | S2, S6* | |
| 11 | Look: palette, colour modes, shapes, hierarchy | S4, S11 | |
| 12 | Recommendations applied | all | |

## UI audit matrix (S11)

| Route / state | 320 | 390 | 820 | 1440 | 844×390 |
|---|---|---|---|---|---|
| Lock / PIN setup | | | | | |
| Planning week (empty, 10 tasks in one slot, late tasks) | | | | | |
| Day view, vertical view, À planifier open | | | | | |
| Create dialog, detail sheet (all sections open) | | | | | |
| Priorités, Suivis, Catégories, Terminées | | | | | |
| Calendrier, Recherche + filtres (no result) | | | | | |
| Ressources, Bilan (+ detail), Paramètres | | | | | |

## Decisions

Newest last. A decision here outranks the plan above.

| Date | Decision | Why |
|---|---|---|
| 2026-12-10 | Local server + installed PWA; rules in `packages/domain` | [decision](../../decisions/2026-12-10-local-server-pwa.md) |
