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
| A2 | The six user journeys of §8 run end to end | ≤ 8 Playwright journeys, green |
| A3 | Domain rules are correct | `packages/domain` ≥ 90 % coverage on each measure; one test per rule of §4–§6, §9, §12 |
| A4 | Fast | create a task ≤ 3 interactions after the title; any action visible ≤ 100 ms; INP < 200 ms on a week with 60 tasks; `npm run perf -w app` on a year of data |
| A5 | Accessible | axe: 0 serious/critical on every screen reached; full keyboard path for create / complete / postpone / follow / reminder / move between half-days |
| A6 | Survives | atomic write, `.bak` kept, daily copy, restore, corrupted file never overwritten — `cargo test -p agenda-storage` |
| A7 | Looks right | browser audit at 320, 390, 820, 1440 px: no overflow, no wrapped label, palette of §11.2, nothing above AA rules that hurts the look |

## Owner decisions and settled defaults

| # | Question | Decision |
|---|---|---|
| D1 | Platform | **Owner:** Tauri 2 desktop app for Windows, per-user installer, no admin rights |
| D2 | Storage (§2.4) | **Owner:** one JSON file on the computer, nothing online |
| D3 | Access (§2.5, §12.4) | **Owner:** PIN 4–8 digits, lock after 15 min (adjustable, can be off), recovery code shown once; no account; file not encrypted |
| D4 | Backups (§2.6, §12.2) | **Owner:** daily copy to a visible folder (changeable, may be a network drive), 14 kept, « Sauvegarder maintenant », restore from the list or a file |
| D5 | Holidays zone | **Owner:** Metropolitan France only; no zone choice |
| D6 | Undo window | 8 s bandeau, also Ctrl+Z for the last action |
| D7 | Whether a reminder's new date counts as « reportée » in the review | No: reminders count only as follow-ups |
| D8 | Past weeks' late count (§12.10) | Recomputed by replaying history to the week's end; no stored snapshot |
| D9 | Palette (§7.14 « palette générale ») | **Owner:** one pastel palette only; no palette setting |
| D10 | Sub-tasks and first comment at creation (§3.3) | **Owner:** only in the task sheet, never in quick create |
| D11 | Title of the repetitions list in Paramètres (§7.14) | **Owner:** « Répétitions », listing active and paused ones |
| D12 | Calendrier screen (§7.1, §7.9) | **Owner:** no Calendrier screen; the Planning has a « Mois » view; a day opens in Jour with « Retour au mois »; `/calendrier` leads to the month |
| D13 | « Dates affichées » in the month (§7.9) | **Owner:** none; the month shows planned, not done tasks only |
| D14 | Updates | **Owner:** automatic and signed, from GitHub Releases of `swan-maillard/oriane-agenda` (public); Internet for updates only; pill « Nouvelle version prête » with « Redémarrer » |

All other open questions of §12 follow the spec's recommendation. Records:
[desktop app](../../decisions/2026-12-10-desktop-app-local-file.md),
[updates](../../decisions/2026-12-10-auto-updates.md), [Tauri](../../decisions/2026-12-10-tauri.md).

## Slices

- [x] S1 Tooling, S2 Domain, S4 Design system and shell, S5b Local data and PIN lock, S6a–e
  Screens, S7 Browser journeys, S8 Backup and restore, S9 Desktop shell, U1 Automatic updates,
  S10 Docs, S13 Fold — `feat(v1)` squashed on `main`, released as `v1.0.0`.
- [x] T1 Tauri 2 shell, signed updates and the Electron 1.0.0 transition; perf tooling and fixes
  on a year of data; CI in four parallel jobs with caches — `feat/v1-optim`, `feat/v1-docs`.
- [ ] S11 UI/UX/a11y audit — matrix below at 320/390/820/1440 + 844×390; keyboard paths; axe;
  wording review; findings fixed and re-checked ([recipe](../../development/qa.md)).
- [ ] S12 Drift review (fresh agent) — reads `specs.md`, this plan and the running app, not the
  builders' reports; fills the coverage matrix; lists every unmet requirement.

## Spec coverage matrix

Ticked only with evidence (test name, or screenshot path in this folder).

| § | Requirement | Slice | Evidence |
|---|---|---|---|
| 2.4 | All features without Internet (Internet only for updates, D14) | S5b, S9, T1 (D2) | |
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
| 7.9 | Monthly calendar (Planning « Mois », D12) | S6d | |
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
| Planning month, Recherche + filtres (no result) | | | | | |
| Ressources, Bilan (+ detail), Paramètres | | | | | |
