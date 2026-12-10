import { expect, test } from '@playwright/test'
import { expectNoSeriousViolation, openAgenda, pickDateByKeys, savedFile, tabTo } from './agenda'

// specs §8.1, keyboard only: create a follow-up, find it in Planning and Suivis, log a reminder.
test('programmer une relance auprès d’enseignants, la relancer, la terminer', async ({ page }) => {
  await openAgenda(page, '/', { settings: { startView: 'week' } })
  await expect(page.getByRole('heading', { level: 1, name: 'Planning' })).toBeVisible()
  await expectNoSeriousViolation(page)

  // Create: « n », the name, the status Suivi, the date 21 December (+11 days), then the button.
  await page.keyboard.press('n')
  const dialog = page.getByRole('dialog', { name: 'Nouvelle tâche' })
  await expect(dialog.getByLabel('Nom de la tâche')).toBeFocused()
  await page.keyboard.type('Suivi mails enseignants')
  await page.keyboard.press('Tab')
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('radio', { name: 'Suivi' })).toBeChecked()
  await pickDateByKeys(page, dialog.getByRole('button', { name: 'Date de vérification' }), [
    'ArrowDown',
    'ArrowRight',
    'ArrowRight',
    'ArrowRight',
    'ArrowRight',
  ])
  await expect(dialog.getByRole('button', { name: 'Date de vérification' })).toHaveText(
    /lundi 21 décembre/,
  )
  await expectNoSeriousViolation(page)
  await tabTo(page, dialog.getByRole('button', { name: 'Créer la tâche' }))
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()

  // Planning, week of 21 December: the card is in the Monday column.
  await page.getByRole('button', { name: 'Semaine suivante' }).focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(
    page.getByRole('button', { name: 'Suivi mails enseignants', exact: true }),
  ).toBeVisible()

  // Suivis lists it under « À venir ».
  await page.getByRole('link', { name: 'Suivis' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Suivis' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: /À venir/ })).toBeVisible()
  await expectNoSeriousViolation(page)

  // The card's « Relance effectuée » quick action, shown on focus, with a comment and a new date.
  await page.getByRole('button', { name: 'Relance effectuée' }).first().focus()
  await page.keyboard.press('Enter')
  const reminder = page.getByRole('dialog', { name: 'Relance ou vérification' })
  await expect(reminder).toBeVisible()
  await pickDateByKeys(page, reminder.getByRole('button', { name: 'Prochaine vérification' }), [
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
    'ArrowDown',
  ])
  await reminder.getByLabel('Commentaire (facultatif)').focus()
  await page.keyboard.type('Trois enseignants manquants')
  await expectNoSeriousViolation(page)
  await tabTo(page, reminder.getByRole('button', { name: 'Programmer la vérification' }))
  await page.keyboard.press('Enter')
  await expect(reminder).toBeHidden()
  await expect
    .poll(async () => (await savedFile(page)).tasks[0]?.plannedDate)
    .not.toBe('2026-12-21')

  // The sheet keeps the history, comment included.
  await page.getByRole('button', { name: 'Suivi mails enseignants', exact: true }).focus()
  await page.keyboard.press('Enter')
  const sheet = page.getByRole('dialog', { name: 'Fiche de la tâche' })
  await sheet.getByRole('button', { name: 'Historique' }).focus()
  await page.keyboard.press('Enter')
  await expect(sheet.getByText('Trois enseignants manquants')).toBeVisible()
  await expectNoSeriousViolation(page)
  await page.keyboard.press('Escape')

  // All answers are in: Space on the round box completes the follow-up.
  await page.getByRole('checkbox', { name: 'Terminer : Suivi mails enseignants' }).focus()
  await page.keyboard.press('Space')
  await expect.poll(async () => (await savedFile(page)).tasks[0]?.status).toBe('done')
})
