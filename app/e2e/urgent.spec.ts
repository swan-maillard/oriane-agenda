import { expect, test } from '@playwright/test'
import {
  expectNoSeriousViolation,
  makeTask,
  openAgenda,
  pickDateByKeys,
  savedFile,
  tabTo,
} from './agenda'

const TITLE = 'Traiter le dossier étudiant n°125'

// specs §8.4, keyboard only: an urgent request tops Priorités, is followed, then completed.
test('gérer une demande urgente : créer, suivre, terminer, annuler, terminer', async ({ page }) => {
  await openAgenda(page, '/', {
    settings: { startView: 'week' },
    tasks: [
      makeTask({
        id: '0b1f6a5e-0c53-4e0a-9a43-6f2b0a6d2001',
        title: 'Relire le règlement des examens',
        priority: 'moderate',
      }),
    ],
  })

  await page.keyboard.press('n')
  const dialog = page.getByRole('dialog', { name: 'Nouvelle tâche' })
  await page.keyboard.type(TITLE)
  await dialog.getByRole('radio', { name: 'Modérée' }).focus()
  await page.keyboard.press('ArrowLeft')
  await expect(dialog.getByRole('radio', { name: 'Urgente' })).toBeChecked()
  await pickDateByKeys(page, dialog.getByRole('button', { name: 'Date prévue' }), [])
  await expect(dialog.getByRole('button', { name: 'Date prévue' })).toHaveText(/aujourd’hui|jeudi/)
  await tabTo(page, dialog.getByRole('button', { name: 'Créer la tâche' }))
  await page.keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(page.getByRole('button', { name: TITLE, exact: true })).toBeVisible()

  // Priorités: the urgent group comes first and holds the new task.
  await page.getByRole('link', { name: 'Priorités' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name: 'Priorités' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(/Urgentes/)
  await expect(page.locator('.task-card__title').first()).toHaveText(TITLE)
  await expectNoSeriousViolation(page)

  // « Suivre »: the task becomes a follow-up and stays urgent.
  await page.getByRole('button', { name: 'Suivre', exact: true }).first().focus()
  await page.keyboard.press('Enter')
  const follow = page.getByRole('dialog', { name: 'Suivre' })
  await pickDateByKeys(page, follow.getByRole('button', { name: 'Prochaine vérification' }), [
    'ArrowRight',
  ])
  await expectNoSeriousViolation(page)
  await tabTo(page, follow.getByRole('button', { name: 'Suivre', exact: true }))
  await page.keyboard.press('Enter')
  await expect(follow).toBeHidden()
  await expect
    .poll(async () => (await savedFile(page)).tasks.find((t) => t.title === TITLE))
    .toMatchObject({ status: 'follow', priority: 'urgent' })

  // Complete with Space, undo from the banner, complete again.
  const box = page.getByRole('checkbox', { name: `Terminer : ${TITLE}` })
  await box.focus()
  await page.keyboard.press('Space')
  await expect
    .poll(async () => (await savedFile(page)).tasks.find((t) => t.title === TITLE)?.status)
    .toBe('done')
  await page.getByRole('button', { name: 'Annuler' }).focus()
  await page.keyboard.press('Enter')
  await expect
    .poll(async () => (await savedFile(page)).tasks.find((t) => t.title === TITLE)?.status)
    .toBe('follow')
  await box.focus()
  await page.keyboard.press('Space')
  await expect
    .poll(async () => (await savedFile(page)).tasks.find((t) => t.title === TITLE)?.status)
    .toBe('done')
})
