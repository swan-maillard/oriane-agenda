import { expect, test } from '@playwright/test'
import {
  expectNoSeriousViolation,
  makeTask,
  menuByKeys,
  openAgenda,
  pickDateByKeys,
} from './agenda'

const task = (n: number, title: string, over: Record<string, unknown> = {}) =>
  makeTask({
    id: `0b1f6a5e-0c53-4e0a-9a43-6f2b0a6d300${n}`,
    title,
    plannedDate: '2026-12-10',
    ...over,
  })

// specs §8.6: the four counters count what was done during the week, then the Friday shortcut.
test('le bilan du vendredi reflète les actions de la semaine', async ({ page }) => {
  await openAgenda(page, '/', {
    settings: { startView: 'week' },
    tasks: [
      task(1, 'Préparer le jury de diplôme'),
      task(2, 'Relancer le service de scolarité', { status: 'follow' }),
      task(3, 'Appeler le stagiaire'),
      task(4, 'Rendre le rapport de stage', { plannedDate: '2026-12-07' }),
    ],
  })

  // Thursday: complete one task, log one reminder, postpone one call.
  await page.getByRole('checkbox', { name: 'Terminer : Préparer le jury de diplôme' }).click()
  await menuByKeys(page, 'Relancer le service de scolarité', 'Relance effectuée')
  const reminder = page.getByRole('dialog', { name: 'Relance ou vérification' })
  await pickDateByKeys(page, reminder.getByRole('button', { name: 'Prochaine vérification' }), [
    'ArrowRight',
  ])
  await reminder.getByRole('button', { name: 'Programmer la vérification' }).click()
  await expect(reminder).toBeHidden()
  await menuByKeys(page, 'Appeler le stagiaire', 'Reporter')
  await page
    .getByRole('dialog', { name: 'Reporter' })
    .getByRole('button', { name: /^Demain/ })
    .click()

  // Friday 15:30: the shortcut « Bilan de la semaine » appears in the planning.
  await page.clock.setSystemTime(new Date('2026-12-11T14:30:00Z'))
  await page.clock.runFor(60_000)
  await page.getByRole('link', { name: 'Bilan de la semaine' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Bilan' })).toBeVisible()
  const counter = (name: RegExp) => page.getByRole('button', { name })
  await expect(counter(/1 tâche terminée/)).toBeVisible()
  await expect(counter(/1 suivi effectué/)).toBeVisible()
  await expect(counter(/1 tâche reportée/)).toBeVisible()
  await expect(counter(/1 tâche en retard/)).toBeVisible()
  await expectNoSeriousViolation(page)

  // The lists stay closed until a counter is opened.
  const detail = (name: RegExp) => page.getByRole('region', { name })
  await expect(detail(/^\d+ /)).toHaveCount(0)
  await counter(/tâche terminée/).click()
  await expect(detail(/1 tâche terminée/).getByText('Préparer le jury de diplôme')).toBeVisible()
  await counter(/tâche en retard/).click()
  const late = detail(/1 tâche en retard/)
  await expect(late.getByText('Rendre le rapport de stage')).toBeVisible()
  await expectNoSeriousViolation(page)
  // §8.6: the late task is moved to next week from the list itself.
  await late.getByRole('button', { name: 'Reporter', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog', { name: 'Reporter' })).toBeVisible()
  await page.keyboard.press('Escape')
  await late.getByRole('button', { name: 'Fermer le détail' }).click()
  await expect(late).toBeHidden()

  // The previous week has nothing recorded.
  await page.getByRole('button', { name: 'Semaine précédente' }).click()
  await expect(counter(/0 tâche terminée/)).toBeVisible()
  await expect(counter(/0 suivi effectué/)).toBeVisible()
})
