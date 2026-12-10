import { expect, test } from '@playwright/test'
import { expectNoSeriousViolation, makeTask, menuByKeys, openAgenda, savedFile } from './agenda'

const TITLE = 'Appeler l’étudiant — dossier de stage'

// specs §8.2, keyboard only: the student does not answer, so the call moves to tomorrow.
test('reporter un appel étudiant à demain sans toucher à la date limite', async ({ page }) => {
  await openAgenda(page, '/', {
    settings: { startView: 'week' },
    tasks: [
      makeTask({
        id: '0b1f6a5e-0c53-4e0a-9a43-6f2b0a6d1001',
        title: TITLE,
        plannedDate: '2026-12-10',
        slot: 'morning',
        dueDate: '2026-12-14',
      }),
    ],
  })
  const today = page.getByRole('group', { name: 'jeudi 10 décembre, matin' })
  await expect(today.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
  await expectNoSeriousViolation(page)

  await menuByKeys(page, TITLE, 'Reporter')
  const dialog = page.getByRole('dialog', { name: 'Reporter' })
  await expect(dialog.getByText(TITLE)).toBeVisible()
  await expectNoSeriousViolation(page)
  await dialog.getByRole('button', { name: /^Demain/ }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()

  // Carried to Friday morning; the due date is untouched; the undo banner is offered.
  const tomorrow = page.getByRole('group', { name: 'vendredi 11 décembre, matin' })
  await expect(tomorrow.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
  await expect(today.getByRole('button', { name: TITLE, exact: true })).toBeHidden()
  await expect
    .poll(async () => (await savedFile(page)).tasks[0])
    .toMatchObject({ plannedDate: '2026-12-11', slot: 'morning', dueDate: '2026-12-14' })

  // « Annuler » brings it back to Thursday morning.
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(today.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
})
