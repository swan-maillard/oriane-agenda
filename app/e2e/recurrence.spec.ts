import { expect, test } from '@playwright/test'
import { expectNoSeriousViolation, openAgenda, pickDateByKeys } from './agenda'

const TITLE = 'Mettre à jour le tableau de suivi'
const EDITED = `${TITLE} (version finale)`

// specs §8.3: a weekly task shows one occurrence per Monday; editing one leaves the others alone.
test('programmer une tâche chaque lundi, modifier une seule occurrence', async ({ page }) => {
  await openAgenda(page, '/', { settings: { startView: 'week' } })
  await page.getByRole('button', { name: 'Nouvelle tâche' }).click()
  const dialog = page.getByRole('dialog', { name: 'Nouvelle tâche' })
  await dialog.getByLabel('Nom de la tâche').fill(TITLE)
  await pickDateByKeys(page, dialog.getByRole('button', { name: 'Date prévue' }), [
    'ArrowRight',
    'ArrowRight',
    'ArrowRight',
    'ArrowRight',
  ])
  await dialog.getByRole('radio', { name: 'Matin' }).click()
  await dialog.getByRole('button', { name: 'Informations complémentaires' }).click()
  await dialog.getByLabel('Répétition').selectOption({ label: 'Toutes les semaines' })
  await expect(dialog.getByRole('checkbox', { name: 'Lundi' })).toBeChecked()
  await expectNoSeriousViolation(page)
  await dialog.getByRole('button', { name: 'Créer la tâche' }).click()
  await expect(dialog).toBeHidden()

  // The first occurrence is Monday 14 December, in the morning; the next Mondays show up too.
  const monday = page.getByRole('group', { name: 'lundi 14 décembre, matin' })
  const nextMonday = page.getByRole('group', { name: 'lundi 21 décembre, matin' })
  await page.getByRole('button', { name: 'Semaine suivante' }).click()
  await expect(monday.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Semaine suivante' }).click()
  await expect(nextMonday.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
  await page.getByRole('radio', { name: 'Mois' }).click()
  const chip = (date: string) => page.locator(`[data-date="${date}"] .day__chip-text`)
  for (const date of ['2026-12-14', '2026-12-21', '2026-12-28'])
    await expect(chip(date)).toHaveText(TITLE)
  await expectNoSeriousViolation(page)

  // Rename the 14 December occurrence only: « Cette occurrence » is the default scope.
  // The planning comes back in the view last chosen, the month.
  await page.getByRole('link', { name: 'Planning' }).click()
  await expect(page.getByRole('radio', { name: 'Mois' })).toBeChecked()
  await page.getByRole('radio', { name: 'Semaine' }).click()
  await page.getByRole('button', { name: 'Semaine suivante' }).click()
  // The quick actions shown on hover cover the end of the first line: click where reading starts.
  await monday.getByRole('button', { name: TITLE, exact: true }).click({ position: { x: 8, y: 8 } })
  const sheet = page.getByRole('dialog', { name: 'Fiche de la tâche' })
  await expect(sheet.getByRole('radio', { name: 'Cette occurrence' })).toBeChecked()
  await expectNoSeriousViolation(page)
  await sheet.getByLabel('Nom de la tâche').fill(EDITED)
  await expect(sheet.getByText('Enregistré', { exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(monday.getByRole('button', { name: EDITED, exact: true })).toBeVisible()
  await page.getByRole('radio', { name: 'Mois' }).click()
  await expect(chip('2026-12-14')).toHaveText(EDITED)
  for (const date of ['2026-12-21', '2026-12-28']) await expect(chip(date)).toHaveText(TITLE)
})
