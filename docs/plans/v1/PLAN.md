# Plan — version 1 (desktop app, one computer)

## North star

Oriane opens the app on her work computer in the morning, sees her week by half-day in a soft pastel
notebook, creates a task in a few seconds, drags it to another half-day, turns it into a follow-up
with a date, logs a reminder, and on Friday afternoon reads four numbers about her week. Nothing is
lost when she closes the app, nothing but its own updates touches the Internet, and every rule of
`specs.md` holds except those the owner moved out of v1 (below).

## Acceptance criteria

| Id | Criterion | Measure |
|---|---|---|
| A1 | Every requirement of `specs.md` §2–§11 is implemented | coverage matrix below: every row ticked with evidence (test name or screenshot) |
| A2 | The six user journeys of §8 run end to end | one Playwright test per journey group (≤ 8 browser tests in total), green |
| A3 | Domain rules are correct | `packages/domain` ≥ 90 % coverage on each measure; one test per rule of §4–§6, §9, §12 |
| A4 | Fast | create a task ≤ 3 interactions after the title; any action visible ≤ 100 ms (optimistic); INP < 200 ms on a week with 60 tasks |
| A5 | Accessible | axe: 0 serious/critical on every route; full keyboard path for create / complete / postpone / follow / reminder / move between half-days |
| A6 | Survives | app killed mid-write → file intact; daily copy made; restore a copy → identical data; corrupted file → offered the latest copy — met: `desktop/e2e/backup.spec.ts` |
| A7 | Looks right | browser audit at 320, 390, 820, 1440 px: no overflow, no wrapped label, palette of §11.2, nothing above AA rules that hurts the look |

## Constraints that would force a redo (settled defaults, owner may overturn)

| # | Question | Default taken | Why it matters |
|---|---|---|---|
| D1 | Platform | **Owner:** Electron desktop app for Windows, no admin rights; per-user installer since D14 | S9 |
| D2 | Storage (§2.4) | **Owner:** one JSON file on the computer, nothing online | S5 |
| D3 | Access (§2.5, §12.4) | **Owner:** PIN 4–8 digits, lock after 15 min (adjustable, can be off), recovery code shown once; no account | S5 |
| D4 | Backups (§2.6, §12.2) | **Owner (keep it simple):** daily copy of the file to a visible folder (changeable, may be a network drive), 14 kept, « Sauvegarder maintenant », restore from the list or a file; no encryption | S8 |
| D5 | Holidays zone | **Owner:** Metropolitan France only; no zone choice | |
| D6 | Undo window | 8 s bandeau, also Ctrl+Z for the last action | |
| D7 | Whether a reminder's new date counts as « reportée » in the review | No: reminders count only as follow-ups | §7.13 counts |
| D8 | Past weeks' late count (§12.10) | Recomputed by replaying history to the week's end; no stored snapshot | |
| D9 | Palette (§7.14 « palette générale ») | **Owner:** one pastel palette only; no palette setting | F3.2 |
| D10 | Sub-tasks and first comment at creation (§3.3) | **Owner:** only in the task sheet, never in quick create | F4.4 |
| D11 | Title of the repetitions list in Paramètres (§7.14) | **Owner:** « Répétitions », listing active and paused ones | F3.1 |
| D12 | Calendrier screen (§7.1, §7.9) duplicates the Planning | **Owner:** no Calendrier screen; the Planning gets a « Mois » view (switch Semaine · Jour · Verticale · Mois, same toolbar, filters and card cues); a day opens in Jour with « Retour au mois »; the chosen view is kept; « Mois » can be the start view; `/calendrier` leads to the month | F-month |
| D13 | « Dates affichées » (Prévues / Limites / Terminées) in the month (§7.9) | **Owner:** none; the month shows planned, not done tasks only | F-month |
| D14 | Updates | **Owner:** automatic, from GitHub Releases of `swan-maillard/oriane-agenda`; per-user NSIS installer; Internet for updates only; downloaded in the background, pill « Nouvelle version prête » with « Redémarrer », else installed on quit | U1 |
| D15 | Repo visibility | **Owner:** the repo is made public by the owner at the first release (the updater reads public releases) | U1 |

All other open questions of §12 follow the spec's recommendation.

## Waves and slices

Agents work in worktrees on `feat/v1-<topic>` from the base commit named in their brief; the
session folds each finished branch into `feat/v1` (rebase, no merge commits). Heartbeat every
10 min checks every running agent.

### Wave 1 — foundations (parallel)

- [x] **S1 Tooling & scaffold** — evidence: `npm run ci` green at 2330ab5 (format, lint,
  typecheck, tests, build, e2e + axe); (sonnet, 40 min) — root npm workspaces, `app/`
  Vite+Vue+TS+Pinia+router+Vitest+Playwright+ESLint+Prettier, PWA manifest and hand-written service worker,
  `scripts/db.mjs` (local MySQL 8.4 on 3307 in `.local/mysql`), `npm run dev|ci|format|e2e`,
  conventions check (raw colours, line length, img sizes), GitHub Actions CI.
  Done when: `npm run ci` green on the empty app; `npm run db:start` + `npm run dev` serve a page.
- [x] **S2 Domain** — evidence: 114 tests, coverage 99.3/94.7/98.7/99.5 %, ci green at
  5810470; (opus, 60 min) — `packages/domain`: types of the data model, calendar (French
  holidays incl. Easter-based, Alsace-Moselle, absences, workdays, next workday), task selectors
  (overdue, due soon in 2 workdays, carry-over to next workday without duplicates, week/day/
  vertical grouping by slot), commands that return `{ task, events }` (create, complete, reopen,
  follow, reminder, check, postpone, move, duplicate, delete, restore, undo), priority sorting
  rules §5.3 with manual rank, recurrence expansion (all frequencies, end date, pause, 31st →
  last day, non-working rule, UUID v5), weekly review counters §7.13/§12.10 incl. closure
  snapshots, validation warnings §9.3/9.6/9.7/9.8.
  Done when: ≥ 90 % coverage, one named test per rule.
- [x] ~~**S3 API & schema**~~ — superseded by D1/D2 (desktop app); removed.
- [x] **S4 Design system & shell** — evidence: 24 tests, 9 e2e + axe, ci green at fdee5b4;
  (opus, 50 min) — tokens from §11.2, typography (self-hosted
  font), components (Button, IconButton, Field, Select, DatePicker popover opening on click,
  SegmentedControl, Disclosure, Popover menu, Dialog/Sheet, Toast-with-undo bandeau, Chip,
  Badge, EmptyState, TaskCard with the three colour modes), collapsible sidebar with the nine
  entries, top bar with search, filter icon and « + Nouvelle tâche », `/design-system` dev page,
  `docs/technical/design-system.md`.
- [x] ~~**S5 Data layer & sign-in**~~ (server version) — replaced by S5b.
- [x] **S5b Local data layer & PIN lock** (opus, 60 min) — storage adapter (Electron IPC / browser
  `localStorage` / memory), load at start, `dispatch` applied in memory then atomic file write,
  local search/history/review queries, trash purge, PIN setup/unlock/auto-lock/change/recovery,
  daily copy + restore logic; screens keep calling the same stores and composables.
  evidence: unit tests, 16 browser tests on local storage, shots at 320/390/1440; folded at f1eaedd.

### Wave 3 — screens (parallel, all on S4+S5)

- [x] **S6a Planning** (opus) — week grid (§7.2: columns = workdays, rows = slots, labels once,
  today highlighted, sticky day headers, growing rows, collapse a slot with count, compact mode,
  manual reorder in a slot, « + » per day and per slot, late tasks carried to today with origin
  date, done-today section collapsed), navigation (prev/next/date picker/today), day view (§7.3),
  vertical view (§7.4), À planifier panel (§7.5), drag-and-drop between slots/days/panel with
  keyboard equivalent, Friday review shortcut (§7.13, §12.11).
  evidence: 4 unit files + planning e2e, Chrome at 5 sizes, folded at bd96459.
- [x] **S6b Task dialogs & actions** (opus) — quick create (§3.3), detail sheet (§3.4, autosave,
  « Informations complémentaires », subtasks, recurrence editor, history collapsed, comments),
  Suivre (§4.4), Relance/Vérification effectuée (§4.5), Report menu (§6.5), complete with undo,
  reopen (§9.11), duplicate (§9.12), delete to trash, all warnings of §9.3/9.6/9.7/9.8.
  evidence: 14 unit tests + task e2e, Chrome at 5 sizes, folded at a000811.
- [x] **S6c Lists** (sonnet) — Priorités (§7.6, drag reorder, back to automatic), Suivis (§7.7),
  Catégories (§7.8 + management), Tâches terminées (§7.10).
  evidence: unit tests + lists e2e, Chrome at 4 sizes, folded at 4832c77.
- [x] **S6d Calendar, search & filters** (sonnet) — monthly calendar (§7.9), global search and
  combinable filters panel (§7.11, §9.18).
  evidence: unit tests + calendar-search e2e, Chrome at 4 sizes, folded at 2e74193.
- [x] **S6e Resources, review, settings** (sonnet) — Ressources (§7.12), Bilan (§7.13, past
  weeks), Paramètres (§7.14: appearance incl. three colour modes, work organisation, categories,
  security & data incl. backups, restore, trash).
  evidence: unit tests + settings e2e, Chrome at 4 sizes; security & data in S5b;
  suspended recurrences left to S12.

### Wave 4 — hardening

- [x] **S7 Browser journeys** (sonnet) — ≤ 8 Playwright tests covering §8.1–§8.6 + lock/restore.
  evidence: 8 journeys in `app/e2e/`, axe on every screen, six keyboard actions, ci green.
- [x] **S8 Backup & restore end to end** (sonnet) — A6 measured in the desktop app and in
  Paramètres.
  evidence: `desktop/e2e/backup.spec.ts`, e2e:desktop 11/11 (copy, restore, kill, corrupt, flush).
- [x] **S9 Electron shell & packaging** (sonnet) — `desktop/` main + preload (narrow IPC: read,
  write, copy, list, open folder, open external link), security per
  [`docs/references/electron-desktop.md`](../../references/electron-desktop.md), window state,
  single instance; `npm run desktop` (dev) and `npm run package` → portable `.exe`; Playwright
  Electron smoke test; `docs/operations/install.md`. Removes `api/`, MySQL scripts, PHP CI.
  evidence: 43 desktop tests, e2e:desktop 4/4, portable exe (98 MB) launched, fuses read back.
- [ ] **U1 Automatic updates** (D14, D15) — per-user NSIS installer instead of the portable
  `.exe`; `electron-updater` in main (30 s after start, then every 6 h; silent offline), pill
  « Nouvelle version prête » / « Redémarrer »; copy before converting an older file;
  `npm run release`, [`docs/operations/release.md`](../../operations/release.md).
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
| 2.4 | All features without Internet (Internet only for updates, D14) | S5b, S9 (D2) | |
| 2.5 | Single user, PIN access, no online account | S5b (D3) | |
| 2.6 | Autosave, local auto backups, manual backup, backup folder (network drive allowed), restore, transfer, last backup time, discreet failure | S5b, S8, S6e (D4) | |
| 2.6 | Data protected beyond the PIN | out of v1 by owner (D3): PIN only, file not encrypted | |
| 3.2 | All task fields | S2, S5b, S6b | |
| 3.3 | Quick create: fields, defaults, calendar opens on click, « + » per day/slot | S6b, S6a | |
| 3.4 | Detail sheet, autosave, history collapsed | S6b | |
| 3.5 | Categories CRUD, colour, order, delete keeps tasks | S6c, S6e, S5b | |
| 4.3 | Transitions table, no automatic status change | S2, S6b | |
| 4.4 | Suivre with date, slot, comment | S6b | |
| 4.5 | Relance / Vérification effectuée | S2, S6b | |
| 4.6 | Complete with undo, joins done sections | S6a, S6b | |
| 4.7 | History events | S2, S5b | |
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
| 7.11 | Search + combinable filters | S6d, S5b | |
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
| PIN lock / PIN setup | | | | | |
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
| 2026-12-10 | Electron desktop app, one JSON file, PIN, daily copies; rules in `packages/domain` | [decision](../../decisions/2026-12-10-desktop-app-local-file.md) |
