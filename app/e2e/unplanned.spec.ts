import { expect, test } from '@playwright/test'
import {
  expectNoSeriousViolation,
  menuByKeys,
  openAgenda,
  pickDateByKeys,
  savedFile,
  tabTo,
} from './agenda'

const TITLE = 'Réorganiser le tableau administratif'

// specs §8.5, keyboard only: a task without a date waits in « À planifier », then takes a half-day.
test('planifier ultérieurement une tâche : de « À planifier » à jeudi après-midi', async ({
  page,
}) => {
  await openAgenda(page, '/', { settings: { startView: 'week' } })
  const panel = page.getByRole('complementary', { name: /À planifier/ })

  await page.getByRole('button', { name: /^À planifier/ }).focus()
  await page.keyboard.press('Enter')
  await expect(panel.getByText('Aucune tâche sans date.')).toBeVisible()

  await page.keyboard.press('n')
  const dialog = page.getByRole('dialog', { name: 'Nouvelle tâche' })
  await page.keyboard.type(TITLE)
  await dialog.getByRole('radio', { name: 'Modérée' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('radio', { name: 'Faible' })).toBeChecked()
  await tabTo(page, dialog.getByRole('button', { name: 'Créer la tâche' }))
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(panel.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
  await expectNoSeriousViolation(page)

  // « Déplacer… » from the card menu: Thursday 10 December, afternoon.
  await menuByKeys(page, TITLE, 'Déplacer…')
  const move = page.getByRole('dialog', { name: 'Déplacer la tâche' })
  await expect(move).toBeVisible()
  await pickDateByKeys(page, move.getByRole('button', { name: 'Date prévue' }), [])
  await move.getByRole('radio', { name: 'Sans horaire' }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(move.getByRole('radio', { name: 'Après-midi' })).toBeChecked()
  await expectNoSeriousViolation(page)
  await tabTo(page, move.getByRole('button', { name: 'Déplacer', exact: true }))
  await page.keyboard.press('Enter')
  await expect(move).toBeHidden()

  const afternoon = page.getByRole('group', { name: 'jeudi 10 décembre, après-midi' })
  await expect(afternoon.getByRole('button', { name: TITLE, exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: TITLE, exact: true })).toBeHidden()
  await expect(panel.getByText('Aucune tâche sans date.')).toBeVisible()
  await expect
    .poll(async () => (await savedFile(page)).tasks.find((t) => t.title === TITLE))
    .toMatchObject({ plannedDate: '2026-12-10', slot: 'afternoon', priority: 'low' })
})
